import { get, post, getFullUrl } from '../../utils/api';

Page({
  data: {
    activities: [],
    loading: false,
    currentTab: 'created',
    pageTitle: '我的活动',
    page: 1,
    hasMore: true,
  },

  onLoad(options) {
    if (options?.tab) {
      this.setData({ currentTab: options.tab });
    }
    this.loadActivities(true);
  },

  goBack() {
    wx.navigateBack();
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    if (tab === this.data.currentTab) return;
    this.setData({ currentTab: tab, activities: [], page: 1, hasMore: true });
    this.loadActivities(true);
  },

  loadActivities(reset = false) {
    const page = reset ? 1 : this.data.page;
    if (!reset && !this.data.hasMore) return;

    this.setData({ loading: true });

    const url = this.data.currentTab === 'created' 
      ? '/users/me/activities/created' 
      : '/users/me/activities/joined';

    get(url, { page, limit: 10 })
      .then((data) => {
        let list = this.data.currentTab === 'created' 
          ? (data?.activities || data) 
          : ((data?.joins || data).map((j) => j.activity));
        list = list.map((item) => ({
          ...item,
          formattedStartTime: this.formatTime(item.startTime),
          cover: item.cover ? getFullUrl(item.cover) : '',
        }));
        const activities = reset ? list : [...this.data.activities, ...list];
        this.setData({
          activities,
          loading: false,
          page: page + 1,
          hasMore: list.length >= 10,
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
    return `${date.getMonth() + 1}月${date.getDate()}日 ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/detail/detail?id=${id}` });
  },

  goCreate() {
    wx.navigateTo({ url: '/pages/create/create' });
  },

  goIndex() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  cancelJoin(e) {
    const id = e.currentTarget.dataset.id;
    const activity = this.data.activities.find((a) => a.id === id);
    
    wx.showModal({
      title: '取消报名',
      content: `确定要取消报名「${activity.title}」吗？`,
      success: (res) => {
        if (res.confirm) {
          post(`/activities/${id}/leave`)
            .then(() => {
              wx.showToast({ title: '取消成功', icon: 'success' });
              this.loadActivities(true);
            })
            .catch((err) => {
              wx.showToast({ title: err.message || '取消失败', icon: 'none' });
            });
        }
      },
    });
  },

  onLoadMore() {
    this.loadActivities();
  },
});