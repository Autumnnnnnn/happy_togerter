import { post } from '../../utils/api';

Page({
  data: {
    types: [
      { id: 'food', name: '美食', color: '#EC4899' },
      { id: 'sport', name: '运动', color: '#10B981' },
      { id: 'game', name: '游戏', color: '#F97316' },
      { id: 'travel', name: '旅行', color: '#06B6D4' },
      { id: 'movie', name: '电影', color: '#3B82F6' },
      { id: 'study', name: '学习', color: '#8B5CF6' },
    ],
    selectedType: 'food',
    title: '',
    address: '',
    date: '',
    time: '',
    maxPeople: '',
    prepayAmount: '',
    description: '',
    cover: '',
    lat: null,
    lng: null,
    loading: false,
  },

  onLoad() {
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    this.setData({ date: dateStr, time: timeStr });

    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({ lat: res.latitude, lng: res.longitude });
      },
    });
  },

  goBack() {
    wx.navigateBack();
  },

  selectType(e) {
    this.setData({ selectedType: e.currentTarget.dataset.id });
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value });
  },

  onAddressInput(e) {
    this.setData({ address: e.detail.value });
  },

  onDateChange(e) {
    this.setData({ date: e.detail.value });
  },

  onTimeChange(e) {
    this.setData({ time: e.detail.value });
  },

  onMaxPeopleInput(e) {
    this.setData({ maxPeople: e.detail.value });
  },

  onPrepayInput(e) {
    this.setData({ prepayAmount: e.detail.value });
  },

  onDescriptionInput(e) {
    this.setData({ description: e.detail.value });
  },

  pickLocation() {
    wx.chooseLocation({
      success: (res) => {
        this.setData({
          address: res.name,
          lat: res.latitude,
          lng: res.longitude,
        });
      },
      fail: (err) => {
        if (err.errMsg && err.errMsg.includes('auth deny')) {
          wx.showModal({
            title: '定位权限被拒绝',
            content: '您可以手动输入活动地址，或在系统设置中开启定位权限',
            showCancel: false,
          });
        } else {
          wx.showToast({ title: '定位失败，请手动输入地址', icon: 'none' });
        }
      },
    });
  },

  chooseImage() {
    wx.chooseImage({
      count: 1,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ cover: res.tempFilePaths[0] });
      },
    });
  },

  removeImage() {
    this.setData({ cover: '' });
  },

  onSubmit() {
    const { title, address, date, time, maxPeople, prepayAmount, description, lat, lng, selectedType } = this.data;
    
    if (!title || !address || !date || !time || !maxPeople || !lat || !lng) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }

    const typeName = this.data.types.find((t) => t.id === selectedType)?.name || selectedType;
    const startTime = `${date}T${time}:00.000Z`;

    this.setData({ loading: true });
    post('/activities', {
      type: selectedType,
      title,
      description: description || '',
      startTime,
      address,
      latitude: lat,
      longitude: lng,
      maxPeople: parseInt(maxPeople, 10),
      prepayAmount: parseFloat(prepayAmount) || 0,
      tags: [typeName],
    })
      .then(() => {
        wx.showToast({ title: '发布成功', icon: 'success' });
        setTimeout(() => wx.navigateBack(), 1000);
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '发布失败', icon: 'none' });
      })
      .finally(() => {
        this.setData({ loading: false });
      });
  },
});