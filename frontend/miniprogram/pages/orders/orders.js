import { get, post } from '../../utils/api';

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
        this.setData({ orders: data || [], loading: false });
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '加载失败', icon: 'none' });
        this.setData({ loading: false });
      });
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
      pending: '#F97316',
      confirmed: '#3B82F6',
      completed: '#10B981',
      cancelled: '#6B7280',
      refunding: '#F59E0B',
      refunded: '#EF4444',
    };
    return map[status] || '#271C19';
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
    wx.showModal({
      title: '取消订单',
      content: '确定要取消这个订单吗？',
      success: (res) => {
        if (res.confirm) {
          post(`/orders/${id}/cancel`)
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
    wx.showToast({ title: '支付功能开发中', icon: 'none' });
  },

  leaveReview(e) {
    const id = e.currentTarget.dataset.id;
    wx.showToast({ title: '评价功能开发中', icon: 'none' });
  },

  goIndex() {
    wx.switchTab({ url: '/pages/index/index' });
  },
});