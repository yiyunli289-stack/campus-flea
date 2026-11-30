// 首页只对最近上架的候选商品排序；搜索结果仍按原有筛选和时间顺序。
function timestamp(value) {
  if (typeof value === 'number') return value;
  if (value && typeof value.getTime === 'function') return value.getTime();
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function score(goods, college, now, searches, purchases) {
  const ageDays = Math.max(0, (now - timestamp(goods.createdAt)) / 86400000);
  const freshness = Math.max(0, 30 - Math.min(ageDays, 30));
  const views = Math.min(Math.max(Number(goods.viewCount) || 0, 0), 100);
  const text = [goods.title, goods.author, goods.course, goods.isbn, goods.brand, goods.model]
    .filter(Boolean).join(' ').toLowerCase();
  const interested = searches.some(({ term }) => text.includes(term)
    && !purchases.some(row => String(row.goodsTitle || '').toLowerCase().includes(term)));
  return freshness + Math.log2(views + 1) * 2
    + (goods.cat === 'book' ? 12 : 0)
    + (college && goods.cat === 'book' && goods.college === college ? 24 : 0)
    + (interested ? 18 : 0);
}

function recommendGoods(list, { college = '', bookOnly = false, now = Date.now(), searches = [], purchases = [] } = {}) {
  const ranked = (Array.isArray(list) ? list : []).map((goods, index) => ({
    goods, index, rank: score(goods, college, now, searches, purchases)
  })).sort((a, b) => b.rank - a.rank
    || timestamp(b.goods.createdAt) - timestamp(a.goods.createdAt)
    || a.index - b.index);

  if (bookOnly) return ranked.map(({ goods }) => goods);

  // 全品类流每三件最多连续出现两本书，避免书籍权重淹没其他闲置。
  const books = ranked.filter(({ goods }) => goods.cat === 'book');
  const others = ranked.filter(({ goods }) => goods.cat !== 'book');
  const result = [];
  let consecutiveBooks = 0;
  while (books.length || others.length) {
    const book = books[0];
    const other = others[0];
    const pickBook = !!book && (!other || (consecutiveBooks < 2 && book.rank >= other.rank));
    if (pickBook) {
      result.push(books.shift().goods);
      consecutiveBooks++;
    } else {
      result.push(others.shift().goods);
      consecutiveBooks = 0;
    }
  }
  return result;
}

module.exports = { recommendGoods };
