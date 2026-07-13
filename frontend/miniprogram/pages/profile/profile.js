import { get } from '../../utils/api';
import { clearTokens } from '../../utils/auth';

Page({
  data: {
    user: {},
    wallet: { balance: 0, frozen: 0 },
    stats: {
      createdCount: 0,
      joinedCount: 0,
    },
  },

  onShow() {
    this.loadUserData();
    this.loadWallet();
    this.loadStats();
  },

  loadUserData() {
    get('/users/profile')
      .then((data) => {
        this.setData({ user: data });
      })
      .catch(() => {});
  },

  loadWallet() {
    get('/wallets/balance')
      .then((data) => {
        this.setData({ wallet: data });
      })
      .catch(() => {});
  },

  loadStats() {
    get('/users/activities')
      .then((data) => {
        const created = data && data.created || [];
        const joined = data && data.joined || [];
        const createdCount = created.length || 0;
        const joinedCount = joined.length || 0;
        this.setData({ stats: { createdCount, joinedCount } });
      })
      .catch(() => {});
  },

  goMyActivities() {
    wx.showToast({ title: '我的发布功能开发中', icon: 'none' });
  },

  goJoinedActivities() {
    wx.showToast({ title: '我参与的功能开发中', icon: 'none' });
  },

  goOrders() {
    wx.navigateTo({ url: '/pages/orders/orders' });
  },

  goWallet() {
    wx.showToast({ title: '钱包功能开发中', icon: 'none' });
  },

  goFavorites() {
    wx.showToast({ title: '收藏功能开发中', icon: 'none' });
  },

  goHistory() {
    wx.showToast({ title: '历史记录功能开发中', icon: 'none' });
  },

  goSettings() {
    wx.showToast({ title: '设置功能开发中', icon: 'none' });
  },

  goHelp() {
    wx.showToast({ title: '帮助与反馈功能开发中', icon: 'none' });
  },

  logout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          clearTokens();
          wx.reLaunch({ url: '/pages/login/login' });
        }
      },
    });
  },
});