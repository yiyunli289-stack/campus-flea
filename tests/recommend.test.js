const assert = require('node:assert/strict');
const test = require('node:test');
const { recommendGoods } = require('../miniprogram/utils/recommend');
const { recordSearch, recentSearches } = require('../miniprogram/utils/search-interest');

const now = Date.UTC(2026, 10, 28);
const item = (id, cat, days, extra = {}) => ({
  _id: id, cat, createdAt: now - days * 86400000, viewCount: 0, ...extra
});

test('学院教材优先，同时全品类保留其他闲置曝光', () => {
  const goods = [
    item('digital', 'digital', 0),
    item('math', 'book', 2, { college: '数学学院' }),
    item('physics', 'book', 1, { college: '物理学院' }),
    item('english', 'book', 1, { college: '外国语学院' })
  ];
  const result = recommendGoods(goods, { college: '数学学院', now });
  assert.deepEqual(result.map(g => g._id), ['math', 'physics', 'digital', 'english']);
  assert.deepEqual(recommendGoods(goods.filter(g => g.cat === 'book'), {
    college: '数学学院', bookOnly: true, now
  }).map(g => g._id), ['math', 'physics', 'english']);
});

test('新上架与适度热度影响排序，异常日期和热度不破坏结果', () => {
  const goods = [item('old', 'digital', 20, { viewCount: 10000 }),
    item('new', 'digital', 0), item('unknown', 'digital', 0, { createdAt: null, viewCount: -1 })];
  assert.deepEqual(recommendGoods(goods, { now }).map(g => g._id), ['new', 'old', 'unknown']);
  assert.deepEqual(recommendGoods(null), []);
});

test('搜索兴趣提升相关商品，完成购买后停止提升该关键词', () => {
  const goods = [item('other', 'book', 0, { title: '高等数学' }),
    item('book', 'book', 3, { title: '数据结构教材' })];
  const searches = recordSearch([], ' 数据结构 ', now);
  assert.equal(recommendGoods(goods, { now, searches })[0]._id, 'book');
  assert.equal(recommendGoods(goods, { now, searches,
    purchases: [{ status: 'completed', goodsTitle: '数据结构教材' }] })[0]._id, 'other');
  assert.deepEqual(recentSearches(searches, now + 31 * 86400000), []);
});
