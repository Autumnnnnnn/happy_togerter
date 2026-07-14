import { get, post, getFullUrl } from '../../utils/api';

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
    Promise.all([
      get(`/activities/${id}`),
      get(`/activities/${id}/is-favorited`),
    ])
      .then(([data, favData]) => {
        const participants = data.joins ? data.joins.map((j) => ({
          id: j.userId,
          nickname: j.user?.profile?.nickname || '用户',
          avatarColor: `linear-gradient(135deg, #${Math.floor(Math.random()*16777215).toString(16)}, #${Math.floor(Math.random()*16777215).toString(16)})`,
          isHost: j.userId === data.creatorId,
          joinedAt: j.createdAt,
        })) : [];
        
        const isJoined = participants.some((p) => p.id);
        const host = data.creator?.profile;
        const images = data.images ? data.images.map(img => getFullUrl(img)) : [];
        const currentPeople = data.joins ? data.joins.length : 0;
        const maxPeople = data.maxPeople || 1;
        const progressPercent = Math.round((currentPeople / maxPeople) * 100);
        const priceText = data.prepayAmount > 0 ? '¥' + data.prepayAmount + '/人 (预付款)' : '免费';
        
        this.setData({
          activity: {
            ...data,
            cover: data.cover ? getFullUrl(data.cover) : 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=social%20activity%20meeting%20colorful%20illustration&image_size=landscape_16_9',
            images,
            participants,
            host: host ? {
              nickname: host.nickname || '活动发起人',
              level: host.level || 1,
            } : null,
            formattedStartTime: this.formatTime(data.startTime),
            createdTime: this.formatCreatedTime(data.createdAt),
            location: data.location || '未知地点',
            currentPeople,
            maxPeople,
            progressPercent,
            priceText,
          },
          hostNickname: host?.nickname || '活动发起人',
          hostLevel: host?.level || 1,
          isJoined,
          isFavorited: favData.isFavorited || false,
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
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${['周日', '周一', '周二', '周三', '周四', '周五', '周六'][date.getDay()]} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  },

  formatCreatedTime(dateStr) {
    if (!dateStr) return '';
    const now = new Date();
    const created = new Date(dateStr);
    const diff = now.getTime() - created.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return '刚刚';
    if (minutes < 60) return `${minutes}分钟前`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}小时前`;
    const days = Math.floor(hours / 24);
    return `${days}天前`;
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
    post(`/activities/${this.data.activity.id}/favorite`)
      .then((data) => {
        this.setData({ isFavorited: data.favorited });
        wx.showToast({
          title: data.favorited ? '已收藏' : '取消收藏',
          icon: 'none',
        });
      })
      .catch(() => {
        wx.showToast({ title: '操作失败', icon: 'none' });
      });
  },

  onJoin() {
    if (this.data.isJoined) {
      wx.showModal({
        title: '取消报名',
        content: '确定要取消报名吗？活动开始前可免费取消并退款',
        success: (res) => {
          if (res.confirm) {
            this.setData({ loading: true });
            post(`/activities/${this.data.activity.id}/leave`)
              .then(() => {
                wx.showToast({ title: '取消成功', icon: 'success' });
                this.setData({
                  isJoined: false,
                  joinButtonText: '立即报名',
                  loading: false,
                });
                this.loadActivity(this.data.activity.id);
              })
              .catch((err) => {
                wx.showToast({ title: err.message || '取消失败', icon: 'none' });
                this.setData({ loading: false });
              });
          }
        },
      });
      return;
    }

    if (this.data.activity.currentPeople >= this.data.activity.maxPeople) {
      wx.showToast({ title: '活动已满员', icon: 'none' });
      return;
    }

    const activity = this.data.activity;
    const content = activity.prepayAmount > 0 
      ? `确认报名参加「${activity.title}」？需要支付预付款 ¥${activity.prepayAmount}`
      : `确认报名参加「${activity.title}」吗？`;

    wx.showModal({
      title: '确认报名',
      content,
      success: (res) => {
        if (res.confirm) {
          this.setData({ loading: true });
          post(`/activities/${this.data.activity.id}/join`)
            .then(() => {
              if (activity.prepayAmount > 0) {
                wx.showModal({
                  title: '支付提示',
                  content: `预付款 ¥${activity.prepayAmount} 将从钱包余额中扣除`,
                  showCancel: false,
                  success: () => {
                    post('/orders', { activityId: activity.id })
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
                        wx.showToast({ title: err.message || '支付失败', icon: 'none' });
                        this.setData({ loading: false });
                      });
                  },
                });
              } else {
                wx.showToast({ title: '报名成功', icon: 'success' });
                this.setData({
                  isJoined: true,
                  joinButtonText: '已报名',
                  loading: false,
                });
                this.loadActivity(this.data.activity.id);
              }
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