import { post, uploadFile } from '../../utils/api';

Page({
  data: {
    types: [
      { id: 'food', name: '美食', icon: '🍜', color: '#EC4899', borderColor: '#FCE7F3' },
      { id: 'sport', name: '运动', icon: '🏃', color: '#16A34A', borderColor: '#DCFCE7' },
      { id: 'game', name: '游戏', icon: '🎮', color: '#EA580C', borderColor: '#FFEDD5' },
      { id: 'travel', name: '旅行', icon: '✈️', color: '#0891B2', borderColor: '#CFFAFE' },
      { id: 'movie', name: '电影', icon: '🎬', color: '#2563EB', borderColor: '#DBEAFE' },
      { id: 'study', name: '学习', icon: '📚', color: '#9333EA', borderColor: '#F3E8FF' },
    ],
    selectedType: 'food',
    title: '',
    address: '',
    date: '',
    time: '',
    endDate: '',
    endTime: '',
    maxPeople: '6',
    prepayAmount: '0',
    description: '',
    images: [],
    genderLimitEnabled: false,
    maleCount: '3',
    femaleCount: '3',
    inviteCode: '',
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
    let value = e.detail.value;
    value = value.replace(/\D/g, '');
    if (value && parseInt(value) > 100) {
      value = '100';
    }
    this.setData({ maxPeople: value });
  },

  onMaleInput(e) {
    let value = e.detail.value;
    value = value.replace(/\D/g, '');
    const maxPeople = parseInt(this.data.maxPeople) || 6;
    const femaleCount = parseInt(this.data.femaleCount) || 0;
    if (value && parseInt(value) > maxPeople - femaleCount) {
      value = String(maxPeople - femaleCount);
    }
    this.setData({ maleCount: value });
  },

  onFemaleInput(e) {
    let value = e.detail.value;
    value = value.replace(/\D/g, '');
    const maxPeople = parseInt(this.data.maxPeople) || 6;
    const maleCount = parseInt(this.data.maleCount) || 0;
    if (value && parseInt(value) > maxPeople - maleCount) {
      value = String(maxPeople - maleCount);
    }
    this.setData({ femaleCount: value });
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
      count: 9 - this.data.images.length,
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        this.setData({ images: [...this.data.images, ...res.tempFilePaths] });
      },
    });
  },

  removeImage(e) {
    const index = e.currentTarget.dataset.index;
    const images = [...this.data.images];
    images.splice(index, 1);
    this.setData({ images });
  },

  decreasePeople() {
    const maxPeople = parseInt(this.data.maxPeople) || 6;
    if (maxPeople > 1) {
      this.setData({ maxPeople: String(maxPeople - 1) });
    }
  },

  increasePeople() {
    const maxPeople = parseInt(this.data.maxPeople) || 6;
    if (maxPeople < 100) {
      this.setData({ maxPeople: String(maxPeople + 1) });
    }
  },

  toggleGenderLimit() {
    this.setData({ genderLimitEnabled: !this.data.genderLimitEnabled });
  },

  decreaseMale() {
    const count = parseInt(this.data.maleCount) || 0;
    if (count > 0) {
      this.setData({ maleCount: String(count - 1) });
    }
  },

  increaseMale() {
    const count = parseInt(this.data.maleCount) || 0;
    const maxPeople = parseInt(this.data.maxPeople) || 6;
    const femaleCount = parseInt(this.data.femaleCount) || 0;
    if (count + femaleCount < maxPeople) {
      this.setData({ maleCount: String(count + 1) });
    }
  },

  decreaseFemale() {
    const count = parseInt(this.data.femaleCount) || 0;
    if (count > 0) {
      this.setData({ femaleCount: String(count - 1) });
    }
  },

  increaseFemale() {
    const count = parseInt(this.data.femaleCount) || 0;
    const maxPeople = parseInt(this.data.maxPeople) || 6;
    const maleCount = parseInt(this.data.maleCount) || 0;
    if (count + maleCount < maxPeople) {
      this.setData({ femaleCount: String(count + 1) });
    }
  },

  onEndDateChange(e) {
    this.setData({ endDate: e.detail.value });
  },

  onEndTimeChange(e) {
    this.setData({ endTime: e.detail.value });
  },

  onInviteCodeInput(e) {
    this.setData({ inviteCode: e.detail.value });
  },

  async onSubmit() {
    const { title, address, date, time, maxPeople, prepayAmount, description, lat, lng, selectedType, cancelOptions, cancelIndex, rules, disclaimer, notes, images } = this.data;
    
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

    let imageUrls = [];
    for (const image of images) {
      if (image.startsWith('http://tmp') || image.startsWith('wxfile://')) {
        try {
          console.log('开始上传图片:', image);
          const uploadRes = await uploadFile('/uploads/image', image);
          console.log('图片上传成功:', uploadRes);
          const url = uploadRes.url || '';
          if (!url) {
            wx.showToast({ title: '图片上传失败：返回URL为空', icon: 'none' });
            this.setData({ loading: false });
            return;
          }
          imageUrls.push(url);
        } catch (err) {
          console.error('图片上传失败:', err);
          wx.showToast({ title: `图片上传失败: ${err.message}`, icon: 'none' });
          this.setData({ loading: false });
          return;
        }
      } else {
        imageUrls.push(image);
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
      cover: imageUrls[0] || '',
      images: imageUrls,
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