const app = getApp();
const { CATEGORY_MAP, CONDITIONS, NOTE_LEVELS, CAMPUS_LIST } = require('../../utils/constants');
const { ALL_COLLEGES } = require('../../utils/colleges');
const {prepareAttempt, uploadPublishImages, submitGoods} = require('../../utils/publish-goods');

Page({
  data: {
    cats: [],
    cat: 'book',
    tradeType: '定价',
    offerDurationHours:48,
    allowBargain: true,
    conditions: CONDITIONS,
    condition: '几乎全新',
    conditionIndex: 1,
    campusList: CAMPUS_LIST,
    campus: '江安校区',
    campusIndex: 0,
    noteLevels: NOTE_LEVELS,
    noteLevel: '无笔记',
    noteIndex: 0,
    colleges: ALL_COLLEGES,
    collegeIndex: 0,
    title: '',
    price: '',
    desc: '',
    images: [],
    innerPhotos: [],
    isbn: '', author: '', publisher: '', edition: '', course: '', noteDesc: '', defects: '',
    submitting: false
  },

  onLoad() {
    const cats = Object.keys(CATEGORY_MAP).map((k) => ({ key: k, name: CATEGORY_MAP[k].name, icon: CATEGORY_MAP[k].icon }));
    const draft = wx.getStorageSync('goodsDraft');
    this._campusEdited = !!draft;
    this._collegeEdited = !!draft;
    if (draft) {
      const { publishAttempt, ...form } = draft;
      this.publishAttempt = publishAttempt;
      this.setData({ ...form, cats, submitting: false });
    } else {
      this.setData({ cats });
    }
  },

  // 从资料页等返回时同步校区/学院，用户手动选过的不覆盖
  onShow() {
    const user = app.globalData.userInfo || {};
    const patch = {};
    if (!this._campusEdited) {
      patch.campus = user.campus || app.globalData.campus;
      patch.campusIndex = Math.max(0, CAMPUS_LIST.indexOf(patch.campus));
    }
    if (!this._collegeEdited) patch.collegeIndex = Math.max(0, ALL_COLLEGES.indexOf(user.college));
    if (Object.keys(patch).length) this.setData(patch);
  },

  goOcr() { wx.navigateTo({ url: '/pages/ocr/ocr' }); },

  onCat(e) { this.setData({ cat: e.currentTarget.dataset.key }); },
  onTrade(e) { this.setData({ tradeType: e.currentTarget.dataset.key }); },
  onBargain(e) { this.setData({ allowBargain: e.detail.value }); },
  onInput(e) { this.setData({ [e.currentTarget.dataset.field]: e.detail.value }); },
  onCondition(e) { const i = Number(e.detail.value); this.setData({ conditionIndex: i, condition: CONDITIONS[i] }); },
  onCampus(e) {
    this._campusEdited = true;
    const i = Number(e.detail.value);
    this.setData({ campusIndex: i, campus: CAMPUS_LIST[i] });
  },
  onNote(e) { const i = Number(e.detail.value); this.setData({ noteIndex: i, noteLevel: NOTE_LEVELS[i] }); },
  onCollege(e) { this._collegeEdited = true; this.setData({ collegeIndex: Number(e.detail.value) }); },

  chooseImages() {
    wx.chooseMedia({
      count: 9 - this.data.images.length,
      mediaType: ['image'],
      success: (res) => {
        const paths = res.tempFiles.map((f) => f.tempFilePath);
        this.setData({ images: this.data.images.concat(paths) });
      }
    });
  },
  chooseInner() {
    wx.chooseMedia({
      count: 6 - this.data.innerPhotos.length,
      mediaType: ['image'],
      success: (res) => {
        const paths = res.tempFiles.map((f) => f.tempFilePath);
        this.setData({ innerPhotos: this.data.innerPhotos.concat(paths) });
      }
    });
  },
  removeImage(e) {
    const arr = this.data.images.slice(); arr.splice(e.currentTarget.dataset.i, 1);
    this.setData({ images: arr });
  },
  removeInner(e) {
    const arr = this.data.innerPhotos.slice(); arr.splice(e.currentTarget.dataset.i, 1);
    this.setData({ innerPhotos: arr });
  },

  storeDraft() {
    wx.setStorageSync('goodsDraft', {...this.data, submitting:false, publishAttempt:this.publishAttempt});
  },

  saveDraft() {
    this.storeDraft();
    wx.showToast({title:'草稿已保存', icon:'success'});
  },

  async onPublish() {
    if (this.data.submitting) return;
    const d = this.data;
    if (!d.title.trim()) return wx.showToast({title:'请填写标题', icon:'none'});
    const price = Number(d.price);
    if (!price || price <= 0) return wx.showToast({title:'请填写有效价格', icon:'none'});

    const payload = {
      cat:d.cat, tradeType:d.tradeType, allowBargain:d.allowBargain,
      title:d.title.trim(), desc:d.desc, price, condition:d.condition, campus:d.campus,
      images:d.images.slice(), innerPhotos:d.innerPhotos.slice(),
      isbn:d.isbn, author:d.author, publisher:d.publisher, edition:d.edition,
      college:d.colleges[d.collegeIndex], course:d.course,
      noteLevel:d.noteLevel, noteDesc:d.noteDesc, defects:d.defects,
      offerDurationHours: Number(d.offerDurationHours) || 48
    };
    this.setData({submitting:true});
    try {
      const user = await app.ensureProfile();
      const attempt = prepareAttempt(this.publishAttempt, user._openid, payload);
      this.publishAttempt = attempt;
      this.storeDraft();
      wx.showLoading({title:'发布中', mask:true});
      await uploadPublishImages(attempt, user._openid, payload);
      this.storeDraft();

      if (await submitGoods(app, attempt)) {
        this.publishAttempt = null;
        wx.removeStorageSync('goodsDraft');
        wx.showToast({title:'发布成功', icon:'success'});
        wx.switchTab({url:'/pages/index/index'});
      }
    } catch (error) {
      wx.hideLoading();
      if (error.message !== '请先完善资料') {
        wx.showToast({title:error.friendly || error.message || '发布失败', icon:'none'});
      }
    } finally {
      this.setData({submitting:false});
    }
  }
});
