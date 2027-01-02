// 購入できる状態かどうか（Stripeのキーが登録済みか）と、商品ごとの販売できる数を返す。
// トップページはこれを見て「カートに入れる」「受注生産のみ」「販売準備中」を切り替える。キーの中身は返さない。
const { PRODUCTS } = require('../lib/products');

exports.handler = async () => ({
  statusCode: 200,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify({
    open: Boolean((process.env.STRIPE_SECRET_KEY || '').trim()),
    stock: Object.fromEntries(Object.entries(PRODUCTS).map(([id, p]) => [id, p.stock])),
  }),
});
