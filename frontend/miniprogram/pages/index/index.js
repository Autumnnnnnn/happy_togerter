import { get, getFullUrl } from '../../utils/api';
import { clearTokens } from '../../utils/auth';

Page({
  data: {
    activities: [],
    loading: false,
    lat: null,
    lng: null,
    locationText: '未获取位置',
    categories: [
      { id: 'all', name: '全部', color: '#9D174D' },
      { id: 'game', name: '游戏', color: '#F97316' },
      { id: 'sport', name: '运动', color: '#10B981' },
      { id: 'movie', name: '电影', color: '#3B82F6' },
      { id: 'study', name: '学习', color: '#8B5CF6' },
      { id: 'food', name: '美食', color: '#EC4899' },
      { id: 'travel', name: '旅行', color: '#06B6D4' },
    ],
    currentCategory: 'all',
    page: 1,
    hasMore: true,
  },

  onLoad() {
    this.getLocation();
  },

  onShow() {
    this.loadNearby(true);
  },

  getLocation() {
    this.setData({ loading: true });
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          lat: res.latitude,
          lng: res.longitude,
          locationText: '当前位置',
        });
        this.loadNearby(true);
      },
      fail: (err) => {
        this.setData({ loading: false });
        if (err.errMsg && err.errMsg.includes('auth deny')) {
          wx.showModal({
            title: '定位权限被拒绝',
            content: '您可以手动选择位置，或在系统设置中开启定位权限',
            showCancel: false,
          });
        } else {
          wx.showToast({ title: '定位失败，请手动选择位置', icon: 'none' });
        }
        this.loadNearby(true);
      },
    });
  },

  pickLocation() {
    wx.chooseLocation({
      success: (res) => {
        this.setData({
          lat: res.latitude,
          lng: res.longitude,
          locationText: res.name || '已选择位置',
        });
        this.loadNearby(true);
      },
      fail: (err) => {
        if (err.errMsg && err.errMsg.includes('auth deny')) {
          wx.showModal({
            title: '定位权限被拒绝',
            content: '您可以在系统设置中开启定位权限后重试',
            showCancel: false,
          });
        } else {
          wx.showToast({ title: '选择位置失败', icon: 'none' });
        }
      },
    });
  },

  loadNearby(reset = false) {
    if (!this.data.lat || !this.data.lng) return;
    
    const page = reset ? 1 : this.data.page;
    if (!reset && !this.data.hasMore) return;

    this.setData({ loading: true });

    const params = {
      lat: this.data.lat,
      lng: this.data.lng,
      radius: 5000,
      page,
      limit: 10,
    };

    if (this.data.currentCategory !== 'all') {
      params.type = this.data.currentCategory;
    }

    get('/activities/nearby', params)
      .then((data) => {
        const activities = reset ? data : [...this.data.activities, ...data];
        const processedActivities = activities.map((item) => ({
          ...item,
          cover: item.cover ? getFullUrl(item.cover) : 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=social%20activity%20meeting%20colorful%20illustration&image_size=square',
          participants: item.joins ? item.joins.map((j) => ({
            id: j.userId,
            nickname: j.user?.profile?.nickname || '用户',
            avatarColor: `#${Math.floor(Math.random()*16777215).toString(16)}`,
            joinedAt: j.createdAt,
          })) : [],
        }));
        this.setData({
          activities: processedActivities,
          loading: false,
          page: page + 1,
          hasMore: data.length >= 10,
        });
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '加载失败', icon: 'none' });
        this.setData({ loading: false });
      });
  },

  selectCategory(e) {
    const categoryId = e.currentTarget.dataset.id;
    this.setData({ currentCategory: categoryId });
    this.loadNearby(true);
  },

  onSearch() {
    wx.navigateTo({ url: '/pages/search/search' });
  },

  showFilter() {
    wx.showToast({ title: '筛选功能开发中', icon: 'none' });
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/detail/detail?id=${id}` });
  },

  goCreate() {
    wx.navigateTo({ url: '/pages/create/create' });
  },

  onLoadMore() {
    this.loadNearby();
  },

  logout() {
    clearTokens();
    wx.reLaunch({ url: '/pages/login/login' });
  },
});