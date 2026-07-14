import { get, post, getFullUrl } from '../../utils/api';

Page({
  data: {
    tabs: [
      { id: 'all', name: '全部' },
      { id: 'pending', name: '待支付' },
      { id: 'confirmed', name: '已确认' },
      { id: 'completed', name: '已完成' },
      { id: 'cancelled', name: '已取消' },
    ],
    currentTab: 'all',
    orders: [],
    loading: false,
  },

  onLoad(options) {
    if (options?.status) {
      this.setData({ currentTab: options.status });
    }
    this.loadOrders();
  },

  goBack() {
    wx.navigateBack();
  },

  switchTab(e) {
    const tabId = e.currentTarget.dataset.id;
    this.setData({ currentTab: tabId });
    this.loadOrders();
  },

  loadOrders() {
    this.setData({ loading: true });
    const params = {};
    if (this.data.currentTab !== 'all') {
      params.status = this.data.currentTab;
    }

    get('/orders', params)
      .then((data) => {
        const orders = (data || []).map((item) => {
          const status = this.mapStatus(item.status);
          return {
            ...item,
            status,
            statusText: this.getStatusText(status),
            statusColor: this.getStatusColor(status),
            statusBg: this.getStatusBg(status),
            activityCover: item.activity?.cover ? getFullUrl(item.activity.cover) : '',
            activityTitle: item.activity?.title || '',
            activityTime: this.formatTime(item.activity?.startTime),
            activityAddress: item.activity?.address || '',
            participantName: '当前用户',
          };
        });
        this.setData({ orders, loading: false });
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '加载失败', icon: 'none' });
        this.setData({ loading: false });
      });
  },

  mapStatus(status) {
    const map = {
      PENDING: 'pending',
      PAID: 'confirmed',
      CANCELLED: 'cancelled',
      REFUNDED: 'refunded',
    };
    return map[status] || status?.toLowerCase() || status;
  },

  getStatusText(status) {
    const map = {
      pending: '待支付',
      confirmed: '已确认',
      completed: '已完成',
      cancelled: '已取消',
      refunding: '退款中',
      refunded: '已退款',
    };
    return map[status] || status;
  },

  getStatusColor(status) {
    const map = {
      pending: '#D97706',
      confirmed: '#16A34A',
      completed: '#10B981',
      cancelled: '#6B7280',
      refunding: '#F59E0B',
      refunded: '#EF4444',
    };
    return map[status] || '#271C19';
  },

  getStatusBg(status) {
    const map = {
      pending: '#FEF3C7',
      confirmed: '#DCFCE7',
      completed: '#DCFCE7',
      cancelled: '#F3F4F6',
      refunding: '#FEF3C7',
      refunded: '#FEE2E2',
    };
    return map[status] || '#F3F4F6';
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

  cancelOrder(e) {
    const id = e.currentTarget.dataset.id;
    const encodedId = encodeURIComponent(id);
    wx.showModal({
      title: '取消订单',
      content: '确定要取消这个订单吗？',
      success: (res) => {
        if (res.confirm) {
          post(`/orders/${encodedId}/cancel`)
            .then(() => {
              wx.showToast({ title: '取消成功', icon: 'success' });
              this.loadOrders();
            })
            .catch((err) => {
              wx.showToast({ title: err.message || '取消失败', icon: 'none' });
            });
        }
      },
    });
  },

  payOrder(e) {
    const id = e.currentTarget.dataset.id;
    const encodedId = encodeURIComponent(id);
    wx.showLoading({ title: '支付中...' });

    post(`/orders/${encodedId}/prepay`)
      .then((payParams) => {
        console.log('支付参数:', payParams);
        
        if (payParams.mock) {
          return post(`/orders/${encodedId}/mock-pay`);
        }

        return new Promise((resolve, reject) => {
          wx.requestPayment({
            timeStamp: payParams.timeStamp,
            nonceStr: payParams.nonceStr,
            package: payParams.package,
            signType: payParams.signType,
            paySign: payParams.paySign,
            success: () => resolve({ success: true }),
            fail: (err) => {
              console.error('支付失败:', err);
              reject(new Error(err.errMsg || '支付失败'));
            },
          });
        });
      })
      .then(() => {
        wx.showToast({ title: '支付成功', icon: 'success' });
        this.loadOrders();
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '支付失败', icon: 'none' });
      })
      .finally(() => {
        wx.hideLoading();
      });
  },

  refundOrder(e) {
    const id = e.currentTarget.dataset.id;
    const encodedId = encodeURIComponent(id);
    wx.showModal({
      title: '申请退款',
      content: '确定要申请退款吗？',
      success: (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '处理中...' });
          post(`/orders/${encodedId}/refund`)
            .then(() => {
              wx.showToast({ title: '退款成功', icon: 'success' });
              this.loadOrders();
            })
            .catch((err) => {
              wx.showToast({ title: err.message || '退款失败', icon: 'none' });
            })
            .finally(() => {
              wx.hideLoading();
            });
        }
      },
    });
  },

  leaveReview(e) {
    const id = e.currentTarget.dataset.id;
    wx.showToast({ title: '评价功能开发中', icon: 'none' });
  },

  goIndex() {
    wx.switchTab({ url: '/pages/index/index' });
  },
});