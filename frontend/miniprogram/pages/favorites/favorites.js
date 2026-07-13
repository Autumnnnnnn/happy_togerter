import { get, post, getFullUrl } from '../../utils/api';

Page({
  data: {
    favorites: [],
    loading: false,
    page: 1,
    hasMore: true,
  },

  onLoad() {
    this.loadFavorites(true);
  },

  goBack() {
    wx.navigateBack();
  },

  loadFavorites(reset = false) {
    const page = reset ? 1 : this.data.page;
    if (!reset && !this.data.hasMore) return;

    this.setData({ loading: true });

    get('/activities/favorites', { page, limit: 10 })
      .then((data) => {
        let list = data?.favorites || data;
        list = list.map((item) => ({
          ...item,
          activity: {
            ...item.activity,
            formattedStartTime: this.formatTime(item.activity.startTime),
            cover: item.activity.cover ? getFullUrl(item.activity.cover) : '',
          },
        }));
        const favorites = reset ? list : [...this.data.favorites, ...list];
        this.setData({
          favorites,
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

  goIndex() {
    wx.switchTab({ url: '/pages/index/index' });
  },

  removeFavorite(e) {
    const id = e.currentTarget.dataset.id;
    
    wx.showModal({
      title: '取消收藏',
      content: '确定要取消收藏这个活动吗？',
      success: (res) => {
        if (res.confirm) {
          post(`/activities/${id}/favorite`)
            .then(() => {
              wx.showToast({ title: '已取消收藏', icon: 'success' });
              this.loadFavorites(true);
            })
            .catch((err) => {
              wx.showToast({ title: err.message || '操作失败', icon: 'none' });
            });
        }
      },
    });
  },

  onLoadMore() {
    this.loadFavorites();
  },
});