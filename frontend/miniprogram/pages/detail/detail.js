import { get, post } from '../../utils/api';

Page({
  data: {
    activity: {},
    loading: false,
    isFavorited: false,
    isJoined: false,
    joinButtonText: '立即报名',
  },

  onLoad(options) {
    if (options?.id) {
      this.loadActivity(options.id);
    }
  },

  goBack() {
    wx.navigateBack();
  },

  loadActivity(id) {
    this.setData({ loading: true });
    get(`/activities/${id}`)
      .then((data) => {
        const participants = data.participants || [];
        const isJoined = participants.some((p) => p.id);
        this.setData({
          activity: {
            ...data,
            participants,
          },
          isJoined,
          joinButtonText: isJoined ? '已报名' : '立即报名',
          loading: false,
        });
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '加载失败', icon: 'none' });
        this.setData({ loading: false });
      });
  },

  formatTime(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  },

  goHostProfile() {
    wx.showToast({ title: '查看主页功能开发中', icon: 'none' });
  },

  onShare() {
    return {
      title: this.data.activity.title,
      path: `/pages/detail/detail?id=${this.data.activity.id}`,
    };
  },

  onFavorite() {
    this.setData({ isFavorited: !this.data.isFavorited });
    wx.showToast({
      title: this.data.isFavorited ? '已收藏' : '取消收藏',
      icon: 'none',
    });
  },

  onJoin() {
    if (this.data.isJoined) {
      wx.showToast({ title: '您已报名该活动', icon: 'none' });
      return;
    }

    if (this.data.activity.currentPeople >= this.data.activity.maxPeople) {
      wx.showToast({ title: '活动已满员', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '确认报名',
      content: `确认报名参加「${this.data.activity.title}」吗？`,
      success: (res) => {
        if (res.confirm) {
          this.setData({ loading: true });
          post(`/activities/${this.data.activity.id}/join`)
            .then(() => {
              wx.showToast({ title: '报名成功', icon: 'success' });
              this.setData({
                isJoined: true,
                joinButtonText: '已报名',
                loading: false,
              });
              this.loadActivity(this.data.activity.id);
            })
            .catch((err) => {
              wx.showToast({ title: err.message || '报名失败', icon: 'none' });
              this.setData({ loading: false });
            });
        }
      },
    });
  },
});