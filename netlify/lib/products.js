// 商品マスタ（実際に請求される金額と在庫の正本）。新商品はここに1行足し、index.html にも同じ id で足す。
// stock は販売できる数。0 にすると「売り切れ」と表示され、買えなくなる。★ 在庫を確認していないものは仮に 3
// 注意: 売れても自動では減らない。売れたら、ここの数を直して公開し直す
const PRODUCTS = {
  'akenoumi-hachi': { name: '明けの海 鉢', amount: 5200, stock: 4 },
  'hakumei-hachi': { name: '薄明 鉢', amount: 4500, stock: 1 },
  'komen-ame': { name: '湖面 縁広鉢 飴', amount: 4800, stock: 1 },
  'ruri-izumi': { name: '瑠璃の泉 鉢', amount: 4800, stock: 2 },
  'nagisa-hachi': { name: '渚 鉢', amount: 4800, stock: 2 },
  'yoizora-hachi': { name: '宵空 鉢', amount: 5000, stock: 2 },
  'akane-hachi': { name: '茜空 鉢', amount: 5000, stock: 0 },
  'komen-kuro': { name: '湖面 縁広鉢 黒', amount: 4800, stock: 2 },
  'komen-fukazara': { name: '湖面 深皿', amount: 5200, stock: 1 },
  'hoshikuzu-ao': { name: '星屑 碗 青緑', amount: 4200, stock: 1 },
  'hoshikuzu-sabi': { name: '星屑 碗 錆', amount: 4200, stock: 1 },
  'midori-fuchi': { name: '翠の淵 碗', amount: 4500, stock: 2 },
  'yoizora-tachi': { name: '宵空 マグ', amount: 4200, stock: 1 },
  'yoizora-maru': { name: '宵空 丸マグ', amount: 4200, stock: 1 },
  'asagiri-mug': { name: '朝霧 マグ', amount: 3900, stock: 3 },
  'awayuki-soup': { name: '淡雪 スープカップ', amount: 4200, stock: 1 },
  'awayuki-tsutsu': { name: '淡雪 筒カップ', amount: 3400, stock: 1 },
  'awayuki-kodai': { name: '淡雪 高台カップ', amount: 3200, stock: 3 },
  'awayuki-katakuchi': { name: '淡雪 片口', amount: 4800, stock: 3 },
  'shingetsu-maru': { name: '新月 ゴブレット 丸', amount: 5500, stock: 3 },
  'shingetsu-hoso': { name: '新月 ゴブレット 細', amount: 5500, stock: 1 },
};

const SHIPPING_JPY = 770; // 送料。全国一律で、1回の注文につき1回分（何点でも同じ）

module.exports = { PRODUCTS, SHIPPING_JPY };
