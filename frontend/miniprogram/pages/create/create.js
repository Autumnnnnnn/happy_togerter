import { post, uploadFile } from '../../utils/api';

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
    maxPeople: '6',
    prepayAmount: '0',
    description: '',
    cover: '',
    lat: null,
    lng: null,
    loading: false,
    cancelOptions: [
      { value: 0, label: '不可取消' },
      { value: 2, label: '活动开始前2小时' },
      { value: 6, label: '活动开始前6小时' },
      { value: 24, label: '活动开始前1天' },
    ],
    cancelIndex: 1,
    rules: '',
    disclaimer: '',
    notes: '',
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

  onCancelChange(e) {
    this.setData({ cancelIndex: e.detail.value });
  },

  onRulesInput(e) {
    this.setData({ rules: e.detail.value });
  },

  onDisclaimerInput(e) {
    this.setData({ disclaimer: e.detail.value });
  },

  onNotesInput(e) {
    this.setData({ notes: e.detail.value });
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

  async onSubmit() {
    const { title, address, date, time, maxPeople, prepayAmount, description, lat, lng, selectedType, cancelOptions, cancelIndex, rules, disclaimer, notes, cover } = this.data;
    
    if (!title.trim()) {
      wx.showToast({ title: '请输入活动标题', icon: 'none' });
      return;
    }
    if (!address.trim()) {
      wx.showToast({ title: '请输入活动地点', icon: 'none' });
      return;
    }
    if (!date) {
      wx.showToast({ title: '请选择活动日期', icon: 'none' });
      return;
    }
    if (!time) {
      wx.showToast({ title: '请选择活动时间', icon: 'none' });
      return;
    }
    if (!maxPeople || parseInt(maxPeople) < 1) {
      wx.showToast({ title: '人数上限至少为1人', icon: 'none' });
      return;
    }
    if (!lat || !lng) {
      wx.showToast({ title: '请选择活动位置', icon: 'none' });
      return;
    }

    const typeName = this.data.types.find((t) => t.id === selectedType)?.name || selectedType;
    const startTime = `${date}T${time}:00.000Z`;
    const cancelHoursBefore = cancelOptions[cancelIndex].value;

    this.setData({ loading: true });

    let coverUrl = '';
    if (cover && cover.startsWith('http://tmp')) {
      try {
        const uploadRes = await uploadFile('/uploads/image', cover);
        coverUrl = uploadRes.url;
      } catch (err) {
        wx.showToast({ title: '图片上传失败', icon: 'none' });
        this.setData({ loading: false });
        return;
      }
    }

    post('/activities', {
      type: selectedType,
      title: title.trim(),
      description: description.trim() || '',
      startTime,
      address: address.trim(),
      latitude: lat,
      longitude: lng,
      maxPeople: parseInt(maxPeople, 10),
      prepayAmount: parseFloat(prepayAmount) || 0,
      cancelHoursBefore,
      rules: rules.trim() || '',
      disclaimer: disclaimer.trim() || '',
      notes: notes.trim() || '',
      tags: [typeName],
      cover: coverUrl,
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