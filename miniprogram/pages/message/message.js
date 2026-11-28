const app = getApp();
const { fmtTime } = require('../../utils/format');

Page({
  data: { list: [], loggedIn: false, loading: false, loadError: '', notificationCount: 0 },

  onShow() {
    this.reload();
    this.timer = setInterval(() => this.reload(), 20000);
  },
  onHide() { clearInterval(this.timer); },
  onUnload() { clearInterval(this.timer); },

  reload() {
    const me = app.globalData.userInfo;
    const owner = me && me.profileComplete ? me._openid : '';
    const patch = { loggedIn: !!owner, loading: !!owner, loadError: '' };
    if (!owner || this._listOwner !== owner) {
      patch.list = [];
      patch.notificationCount = 0;
    }
    this._listOwner = owner;
    this.setData(patch);
    if (!owner) return Promise.resolve();

    app.refreshUnread()
      .then((count) => this.setData({ notificationCount: count || 0 }))
      .catch(() => {});

    return app.call('chat', { action: 'conversations' })
      .then((list) => {
        const items = list.map((c) => ({
          ...c,
          unread: c.sellerId === owner ? c.unreadSeller : c.unreadBuyer,
          timeText: fmtTime(c.updatedAt)
        }));
        this.setData({ list: items, loading: false });
      })
      .catch(() => this.setData({ loading: false, loadError: '会话加载失败，请稍后重试' }));
  },

  goNotifications() { wx.navigateTo({ url: '/pages/notification/notification' }); },
  goChat(e) { app.openChat(e.currentTarget.dataset.id); },
  goLogin() { wx.switchTab({ url: '/pages/mine/mine' }); }
});
