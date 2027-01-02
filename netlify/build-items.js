// 器ごとのページ（/utsuwa/<id>）と sitemap.xml を作る。Netlify が公開のたびに自動で実行する。
// 品名・説明・サイズ・写真は index.html の GROUPS、金額と在庫は netlify/lib/products.js から読む。
// 見た目（CSS）・ヘッダー・カートも index.html のものをそのまま使うので、直すのは index.html だけでよい。
// 手元で作るとき: node netlify/build-items.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { PRODUCTS, SHIPPING_JPY } = require('./lib/products');
const TEXT = require('./lib/item-text');

const ROOT = path.join(__dirname, '..');
const SITE = 'https://gyosei-utsuwa.netlify.app';
const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

function pick(re, what) {
  const m = index.match(re);
  if (!m) throw new Error('index.html に見つかりません: ' + what);
  return m[0];
}
const style = pick(/<style>[\s\S]*?<\/style>/, 'style');
const fonts = pick(/<link rel="preconnect"[\s\S]*?rel="stylesheet">/, 'fonts');
const header = pick(/<header class="site-header">[\s\S]*?<\/header>/, 'header').replace('aria-current="page"', 'aria-current="true"');
const cart = pick(/<dialog class="cart"[\s\S]*?<\/dialog>\s*<p class="sr"[^>]*><\/p>/, 'cart');
const footer = pick(/<footer>[\s\S]*?<\/footer>/, 'footer');
const script = pick(/<script>\s*\/\*[\s\S]*?<\/script>/, 'script');
const GROUPS = vm.runInNewContext('(' + pick(/const GROUPS = \[[\s\S]*?\n  \];/, 'GROUPS').replace('const GROUPS = ', '').replace(/;$/, '') + ')');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const yen = n => '¥' + n.toLocaleString('ja-JP');
const ld = o => JSON.stringify(o).replace(/</g, '\\u003c');

const items = GROUPS.flatMap(g => g.items.map(p => ({ ...p, group: g.title })));

// 品名・金額が食い違ったまま公開しない
for (const p of items) {
  const s = PRODUCTS[p.id];
  if (!s || s.name !== p.name || yen(s.amount) !== p.price) throw new Error('index.html と products.js が合いません: ' + p.id);
}

const css = `<style>
  .crumb { padding-top:28px; font-size:13px; color:var(--sub); }
  .crumb a { color:inherit; text-underline-offset:4px; display:inline-block; padding:8px 0; }
  .item { display:grid; grid-template-columns:minmax(0,7fr) minmax(0,5fr); gap:clamp(32px,5vw,80px); align-items:start; padding-top:16px; padding-bottom:104px; }
  .shots { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; }
  .shots img { width:100%; height:auto; aspect-ratio:4/5; object-fit:cover; display:block; background:var(--panel); }
  .shots img:only-child { grid-column:1/-1; }
  .side { position:sticky; top:104px; }
  .side h1 { font-family:'Shippori Mincho',serif; font-size:clamp(28px,3vw,40px); font-weight:500; letter-spacing:.08em; line-height:1.5; }
  .side .catch { font-size:16px; color:var(--ink); margin-top:10px; word-break:auto-phrase; }
  .side .about-item { font-size:15px; color:var(--text); margin-top:16px; }
  .side .buyline { display:flex; align-items:center; flex-wrap:wrap; gap:12px 20px; margin-top:26px; padding-top:22px; border-top:1px solid var(--line); }
  .side .price { font-size:22px; font-weight:500; } .side .price small { font-size:13px; font-weight:400; color:var(--sub); margin-left:6px; }
  .side .stock { font-size:14px; color:var(--text); } .side .stock:empty { display:none; }
  .side .buy { width:100%; min-height:52px; font-size:15px; }
  .facts { display:grid; grid-template-columns:auto 1fr; gap:10px 24px; margin-top:24px; font-size:14px; line-height:1.8; }
  .facts dt { color:var(--sub); white-space:nowrap; } .facts dd { color:var(--text); } .facts a { color:inherit; text-underline-offset:4px; }
  .side .handmade { font-size:14px; margin-top:26px; }
  .others { padding-bottom:104px; } .others .card h3 { font-family:'Shippori Mincho',serif; font-size:19px; font-weight:500; letter-spacing:.06em; line-height:1.6; margin-top:14px; }
  .others .card a { color:inherit; text-decoration:none; } .others .card a:hover h3 { text-decoration:underline; text-underline-offset:6px; text-decoration-thickness:1px; }
  .others .price { font-size:15px; font-weight:400; color:var(--text); }
  @media(max-width:820px){
    .crumb { padding-top:12px; }
    .item { grid-template-columns:1fr; gap:24px; padding-top:8px; padding-bottom:72px; } .side { position:static; }
    .shots { gap:8px; } .shots img:first-child { grid-column:1/-1; } .others { padding-bottom:72px; }
    .others .card:first-child:nth-last-child(odd) { grid-column:auto; } .others .card:first-child:nth-last-child(odd) .ph { aspect-ratio:4/5; } .others .card:first-child:nth-last-child(odd) .ph img { object-position:50% 50%; }
    .others .card:nth-child(3) { display:none; }
  }
</style>`;

function page(p) {
  const url = SITE + '/utsuwa/' + p.id;
  const { amount, stock } = PRODUCTS[p.id];
  const t = TEXT[p.id] || {};
  const photos = [p.img, ...(p.more || [])];
  const [size, care = ''] = (p.spec || '').split('／');
  const title = p.name + (t.key ? '（' + t.key + '）' : '') + '｜手作りの陶器 暁星 GYOSEI';
  const text = t.text || p.desc + '。';
  const desc = p.desc + '。' + size + '、' + yen(amount) + '（税込）。ひとつずつ手作りする陶器の店、暁星（ぎょうせい）のうつわです。';
  const same = items.filter(x => x.id !== p.id && x.group === p.group);
  const from = same.findIndex(x => items.indexOf(x) > items.indexOf(p));
  const others = [...same.slice(from < 0 ? 0 : from), ...same.slice(0, from < 0 ? 0 : from), ...items.filter(x => x.group !== p.group)].slice(0, 3);
  const mail = 'mailto:gyosei.utsuwa@gmail.com?subject=' + encodeURIComponent('受注生産の相談：' + p.name);

  const data = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Product', '@id': url + '#product', name: p.name, description: text, sku: p.id, url, material: '陶器', category: p.group,
      image: photos.map(x => SITE + '/' + x), brand: { '@type': 'Brand', name: '暁星 GYOSEI' },
      offers: { '@type': 'Offer', url, price: amount, priceCurrency: 'JPY', itemCondition: 'https://schema.org/NewCondition',
        availability: 'https://schema.org/' + (stock > 0 ? 'InStock' : 'OutOfStock'),
        seller: { '@id': SITE + '/#organization' },
        shippingDetails: { '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: SHIPPING_JPY, currency: 'JPY' }, shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'JP' } } } },
    { '@type': 'Organization', '@id': SITE + '/#organization', name: '暁星 GYOSEI', url: SITE + '/' },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'うつわ', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: p.name, item: url } ] },
  ] };

  return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<base href="/">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#111716">
<link rel="canonical" href="${url}">
<link rel="icon" href="images/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="images/apple-touch-icon.png">
<meta property="og:type" content="product">
<meta property="og:site_name" content="暁星 GYOSEI">
<meta property="og:locale" content="ja_JP">
<meta property="og:title" content="${esc(p.name)}｜暁星 GYOSEI">
<meta property="og:description" content="${esc(p.desc)}。${yen(amount)}（税込）">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/${p.img}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${ld(data)}</script>
${fonts}
${style}
${css}
</head>
<body>
${header}

<main>
<nav class="wrap crumb" aria-label="現在の場所" style="display:block"><a href="/#works">うつわの一覧</a> ／ ${esc(p.name)}</nav>
<article class="wrap item">
  <div class="shots">
    ${photos.map((x, i) => `<img src="${x}" alt="${esc(p.name + (i ? '（別の角度）' : '。' + p.desc))}" width="1000" height="1250"${i ? ' loading="lazy"' : ' fetchpriority="high"'}>`).join('\n    ')}
  </div>
  <div class="side">
    <h1 id="name-${p.id}">${esc(p.name)}</h1>
    <p class="catch">${esc(p.desc)}</p>
    ${t.text ? `<p class="about-item">${esc(t.text)}</p>` : ''}
    <div class="buyline"><span class="price">${p.price}<small>税込</small></span><span class="stock" id="stock-${p.id}"></span>
      <button class="buy" type="button" data-id="${p.id}" id="buy-${p.id}" aria-labelledby="name-${p.id} buy-${p.id}">カートに入れる</button></div>
    <dl class="facts">
      ${size ? `<dt>大きさ</dt><dd>${esc(size)}</dd>` : ''}
      ${care ? `<dt>お手入れ</dt><dd>${esc(care)}</dd>` : ''}
      <dt>送料</dt><dd>全国一律 ${yen(SHIPPING_JPY)}（1回のご注文につき、何点でも同じ）</dd>
      <dt>お届け</dt><dd>ご注文から3〜5営業日以内に発送</dd>
      <dt>受注生産</dt><dd>在庫より多くほしいときや売り切れのときも、約3ヶ月でお作りします。<a href="${esc(mail)}">相談する</a></dd>
    </dl>
    <p class="handmade">すべて職人の手作業のため、一点一点、色合いと形がやや異なります。大きさにも多少の個体差があります。</p>
  </div>
</article>
<section class="wrap others">
  <h2 class="sec-title">ほかのうつわ</h2>
  <div class="row">
    ${others.map(x => `<div class="card"><a href="/utsuwa/${x.id}"><div class="ph"><img src="${x.img}" alt="" width="1000" height="1250" loading="lazy"></div><h3>${esc(x.name)}</h3><span class="price">${x.price}</span></a></div>`).join('\n    ')}
  </div>
</section>
</main>

${cart}

${footer}

${script}
</body>
</html>
`;
}

const out = path.join(ROOT, 'utsuwa');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
items.forEach(p => fs.writeFileSync(path.join(out, p.id + '.html'), page(p)));

const urls = ['/', '/okimono', ...items.map(p => '/utsuwa/' + p.id)];
fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => '  <url><loc>' + SITE + u + '</loc></url>').join('\n') + '\n</urlset>\n');

const missing = items.filter(p => !TEXT[p.id]).map(p => p.id);
console.log('器のページ ' + items.length + '件と sitemap.xml を作りました' + (missing.length ? '（紹介文なし: ' + missing.join(', ') + '）' : ''));
