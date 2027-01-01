// 購入ボタンが押されたら、その商品の価格でStripe決済ページを動的に生成する。
// 価格はこのサーバー側を「正」とする（クライアントから送られた金額は信用しない＝改ざん防止）。
const Stripe = require('stripe');

// 商品マスタ（価格の正本）。新商品はここに1行足すだけ。
const PRODUCTS = {
  'akenoumi-hachi': { name: '明けの海 鉢', amount: 5200 },
  'hakumei-hachi': { name: '薄明 鉢', amount: 4500 },
  'komen-ame': { name: '湖面 縁広鉢 飴', amount: 4800 },
  'komen-kuro': { name: '湖面 縁広鉢 黒', amount: 4800 },
  'hoshikuzu-ao': { name: '星屑 碗 青緑', amount: 4200 },
  'hoshikuzu-sabi': { name: '星屑 碗 錆', amount: 4200 },
  'yoizora-tachi': { name: '宵空 マグ', amount: 4200 },
  'yoizora-maru': { name: '宵空 丸マグ', amount: 4200 },
  'asagiri-mug': { name: '朝霧 マグ', amount: 3900 },
  'awayuki-soup': { name: '淡雪 スープカップ', amount: 4200 },
  'awayuki-tsutsu': { name: '淡雪 筒カップ', amount: 3400 },
  'awayuki-kodai': { name: '淡雪 高台カップ', amount: 3200 },
  'awayuki-katakuchi': { name: '淡雪 片口', amount: 4800 },
  'shingetsu-maru': { name: '新月 ゴブレット 丸', amount: 5500 },
  'shingetsu-hoso': { name: '新月 ゴブレット 細', amount: 5500 },
};

const SHIPPING_JPY = 770; // 全国一律送料（あとで調整可）

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const key = (process.env.STRIPE_SECRET_KEY || '').trim(); // 貼り付け時の空白・改行を除く
  if (!key) {
    // Stripe未設定（キー未登録）。フロント側で「準備中」を表示させる。
    return { statusCode: 503, body: JSON.stringify({ error: 'not_configured' }) };
  }

  try {
    const { id } = JSON.parse(event.body || '{}');
    const product = PRODUCTS[id];
    if (!product) {
      return { statusCode: 400, body: JSON.stringify({ error: 'unknown_product' }) };
    }

    const stripe = Stripe(key);
    const origin = event.headers.origin || ('https://' + event.headers.host);

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      locale: 'ja',
      line_items: [{
        price_data: {
          currency: 'jpy',
          product_data: { name: product.name },
          unit_amount: product.amount,
        },
        quantity: 1,
      }],
      shipping_address_collection: { allowed_countries: ['JP'] },
      phone_number_collection: { enabled: true }, // 配送伝票に必要
      shipping_options: [{
        shipping_rate_data: {
          type: 'fixed_amount',
          fixed_amount: { amount: SHIPPING_JPY, currency: 'jpy' },
          display_name: '全国一律送料',
        },
      }],
      success_url: origin + '/thanks.html',
      cancel_url: origin + '/#works',
    });

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: session.url }),
    };
  } catch (e) {
    console.error('create-checkout failed:', e.type, e.message); // 詳細はNetlifyの関数ログで確認
    return { statusCode: 500, body: JSON.stringify({ error: 'checkout_failed' }) };
  }
};
