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
      { id: 'all', name: '全部', icon: '' },
      { id: 'food', name: '美食', icon: '🍜', color: '#EC4899', borderColor: '#FCE7F3' },
      { id: 'sport', name: '运动', icon: '🏃', color: '#16A34A', borderColor: '#DCFCE7' },
      { id: 'game', name: '游戏', icon: '🎮', color: '#EA580C', borderColor: '#FFEDD5' },
      { id: 'travel', name: '旅行', icon: '✈️', color: '#0891B2', borderColor: '#CFFAFE' },
      { id: 'movie', name: '电影', icon: '🎬', color: '#2563EB', borderColor: '#DBEAFE' },
      { id: 'study', name: '学习', icon: '📚', color: '#9333EA', borderColor: '#F3E8FF' },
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
        const processedActivities = activities.map((item) => {
          const host = item.creator?.profile;
          const createdAt = new Date(item.createdAt);
          const now = new Date();
          const diffMinutes = Math.floor((now.getTime() - createdAt.getTime()) / 60000);
          let createdTime = '';
          if (diffMinutes < 1) createdTime = '刚刚';
          else if (diffMinutes < 60) createdTime = `${diffMinutes}分钟前`;
          else if (diffMinutes < 1440) createdTime = `${Math.floor(diffMinutes / 60)}小时前`;
          else createdTime = `${Math.floor(diffMinutes / 1440)}天前`;
          
          const startTime = new Date(item.startTime);
          const shortTime = `${['周日','周一','周二','周三','周四','周五','周六'][startTime.getDay()]} ${String(startTime.getHours()).padStart(2,'0')}:${String(startTime.getMinutes()).padStart(2,'0')}`;
          const shortAddress = item.address ? item.address.substring(0, 8) + (item.address.length > 8 ? '...' : '') : '';
          
          return {
            ...item,
            cover: item.cover ? getFullUrl(item.cover) : 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=social%20activity%20meeting%20colorful%20illustration&image_size=square',
            hostNickname: host?.nickname || '用户',
            createdTime,
            location: item.location || '未知地点',
            shortTime,
            shortAddress,
            participants: item.joins ? item.joins.map((j) => ({
              id: j.userId,
              nickname: j.user?.profile?.nickname || '用户',
              avatarColor: `linear-gradient(135deg, #${Math.floor(Math.random()*16777215).toString(16)}, #${Math.floor(Math.random()*16777215).toString(16)})`,
              joinedAt: j.createdAt,
            })) : [],
          };
        });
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