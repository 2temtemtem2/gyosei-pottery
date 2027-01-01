// カートの中身を受け取り、まとめて1回で支払えるStripe決済ページを作る。
// 価格はこのサーバー側を「正」とする（クライアントから送られた金額は信用しない＝改ざん防止）。
const Stripe = require('stripe');

const { PRODUCTS, SHIPPING_JPY } = require('../lib/products');

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

// 注文の中身を { id: 数量 } にそろえる。形がおかしければ null を返す。
// カートからは { items: [{ id, qty }] }、pay.html からは { id } で届く。
function readOrder(body) {
  let data;
  try { data = JSON.parse(body || '{}'); } catch (e) { return null; }
  if (!data || typeof data !== 'object') return null;
  const items = Array.isArray(data.items) ? data.items : [{ id: data.id, qty: 1 }];
  if (!items.length || items.length > 50) return null;
  const order = {};
  for (const item of items) {
    const { id, qty } = item || {};
    if (!Object.prototype.hasOwnProperty.call(PRODUCTS, id)) return null;
    if (!Number.isInteger(qty) || qty < 1) return null;
    order[id] = (order[id] || 0) + qty;
  }
  return order;
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const key = (process.env.STRIPE_SECRET_KEY || '').trim(); // 貼り付け時の空白・改行を除く
  if (!key) {
    // Stripe未設定（キー未登録）。フロント側で「準備中」を表示させる。
    return json(503, { error: 'not_configured' });
  }

  const order = readOrder(event.body);
  if (!order) return json(400, { error: 'invalid_order' });
  const short = Object.keys(order).filter((id) => order[id] > PRODUCTS[id].stock);
  if (short.length) return json(409, { error: 'out_of_stock', ids: short });

  try {
    const stripe = Stripe(key);
    const origin = event.headers.origin || ('https://' + event.headers.host);

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      locale: 'ja',
      line_items: Object.entries(order).map(([id, quantity]) => ({
        price_data: {
          currency: 'jpy',
          product_data: { name: PRODUCTS[id].name },
          unit_amount: PRODUCTS[id].amount,
        },
        quantity,
      })),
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
      cancel_url: origin + '/#cart',
    });

    return json(200, { url: session.url });
  } catch (e) {
    console.error('create-checkout failed:', e.type, e.message); // 詳細はNetlifyの関数ログで確認
    return json(500, { error: 'checkout_failed' });
  }
};
