// 購入できる状態かどうか（Stripeのキーが登録済みか）だけを返す。
// トップページはこれを見て「購入する」と「販売準備中」を切り替える。キーの中身は返さない。
exports.handler = async () => ({
  statusCode: 200,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify({ open: Boolean((process.env.STRIPE_SECRET_KEY || '').trim()) }),
});
