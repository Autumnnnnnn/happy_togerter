import { post } from '../../utils/api';
import { setTokens } from '../../utils/auth';

Page({
  data: {
    loginTab: 'phone',
    phone: '',
    code: '',
    email: '',
    password: '',
    inviteCode: '',
    loading: false,
    canSendCode: true,
    sendBtnText: '获取验证码',
    showResetModal: false,
    resetEmail: '',
    resetCode: '',
    resetPassword: '',
    resetLoading: false,
    canSendResetCode: true,
    resetSendBtnText: '获取验证码',
  },

  switchTab(e) {
    this.setData({ loginTab: e.currentTarget.dataset.tab });
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value });
  },

  onCodeInput(e) {
    this.setData({ code: e.detail.value });
  },

  onEmailInput(e) {
    this.setData({ email: e.detail.value });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value });
  },

  onInviteCodeInput(e) {
    this.setData({ inviteCode: e.detail.value });
  },

  sendCode() {
    const { phone, canSendCode } = this.data;
    if (!canSendCode || !phone || phone.length !== 11) {
      wx.showToast({ title: '请输入正确手机号', icon: 'none' });
      return;
    }

    this.setData({ canSendCode: false, sendBtnText: '60s' });
    post('/auth/code', { phone }).then((res) => {
      wx.showToast({ title: `验证码已发送: ${res.code}`, icon: 'none' });
    }).catch(() => {
      wx.showToast({ title: '发送失败', icon: 'none' });
    });

    let count = 60;
    const timer = setInterval(() => {
      count--;
      if (count <= 0) {
        clearInterval(timer);
        this.setData({ canSendCode: true, sendBtnText: '获取验证码' });
      } else {
        this.setData({ sendBtnText: `${count}s` });
      }
    }, 1000);
  },

  onLogin() {
    if (this.data.loading) return;

    const { loginTab, phone, code, email, password, inviteCode } = this.data;

    if (loginTab === 'phone') {
      if (!phone || !code) {
        wx.showToast({ title: '请填写完整信息', icon: 'none' });
        return;
      }

      this.setData({ loading: true });
      post('/auth/login/phone', { phone, code, inviteCode: inviteCode || undefined })
        .then((data) => {
          setTokens(data.tokens.accessToken, data.tokens.refreshToken);
          wx.reLaunch({ url: '/pages/index/index' });
        })
        .catch((err) => {
          wx.showToast({ title: err.message || '登录失败', icon: 'none' });
        })
        .finally(() => {
          this.setData({ loading: false });
        });
    } else {
      if (!email || !password) {
        wx.showToast({ title: '请填写完整信息', icon: 'none' });
        return;
      }

      this.setData({ loading: true });
      post('/auth/login/email', { email, password })
        .then((data) => {
          setTokens(data.tokens.accessToken, data.tokens.refreshToken);
          wx.reLaunch({ url: '/pages/index/index' });
        })
        .catch((err) => {
          wx.showToast({ title: err.message || '登录失败', icon: 'none' });
        })
        .finally(() => {
          this.setData({ loading: false });
        });
    }
  },

  onWechatLogin() {
    if (this.data.loading) return;
    this.setData({ loading: true });

    wx.login({
      success: (res) => {
        if (!res.code) {
          wx.showToast({ title: '登录失败', icon: 'none' });
          this.setData({ loading: false });
          return;
        }

        post('/auth/login/wechat', {
          code: res.code,
          inviteCode: this.data.inviteCode || undefined,
        })
          .then((data) => {
            setTokens(data.tokens.accessToken, data.tokens.refreshToken);
            wx.reLaunch({ url: '/pages/index/index' });
          })
          .catch((err) => {
            wx.showToast({ title: err.message || '登录失败', icon: 'none' });
          })
          .finally(() => {
            this.setData({ loading: false });
          });
      },
      fail: () => {
        wx.showToast({ title: '微信登录失败', icon: 'none' });
        this.setData({ loading: false });
      },
    });
  },

  onGuestLogin() {
    if (this.data.loading) return;
    this.setData({ loading: true });

    post('/auth/login/guest')
      .then((data) => {
        setTokens(data.tokens.accessToken, data.tokens.refreshToken);
        wx.reLaunch({ url: '/pages/index/index' });
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '登录失败', icon: 'none' });
      })
      .finally(() => {
        this.setData({ loading: false });
      });
  },

  showResetPassword() {
    this.setData({ showResetModal: true });
  },

  hideResetPassword() {
    this.setData({ showResetModal: false });
  },

  onResetEmailInput(e) {
    this.setData({ resetEmail: e.detail.value });
  },

  onResetCodeInput(e) {
    this.setData({ resetCode: e.detail.value });
  },

  onResetPasswordInput(e) {
    this.setData({ resetPassword: e.detail.value });
  },

  sendResetCode() {
    const { resetEmail, canSendResetCode } = this.data;
    if (!canSendResetCode || !resetEmail || !resetEmail.includes('@')) {
      wx.showToast({ title: '请输入正确邮箱', icon: 'none' });
      return;
    }

    this.setData({ canSendResetCode: false, resetSendBtnText: '60s' });
    post('/auth/email-code', { email: resetEmail })
      .then((res) => {
        wx.showToast({ title: `验证码已发送: ${res.code}`, icon: 'none' });
      })
      .catch(() => {
        wx.showToast({ title: '发送失败', icon: 'none' });
      });

    let count = 60;
    const timer = setInterval(() => {
      count--;
      if (count <= 0) {
        clearInterval(timer);
        this.setData({ canSendResetCode: true, resetSendBtnText: '获取验证码' });
      } else {
        this.setData({ resetSendBtnText: `${count}s` });
      }
    }, 1000);
  },

  onResetPassword() {
    const { resetEmail, resetCode, resetPassword } = this.data;
    if (!resetEmail || !resetCode || !resetPassword) {
      wx.showToast({ title: '请填写完整信息', icon: 'none' });
      return;
    }

    this.setData({ resetLoading: true });
    post('/auth/reset-password', {
      email: resetEmail,
      code: resetCode,
      newPassword: resetPassword,
    })
      .then(() => {
        wx.showToast({ title: '密码重置成功', icon: 'success' });
        this.hideResetPassword();
        this.setData({ resetEmail: '', resetCode: '', resetPassword: '' });
      })
      .catch((err) => {
        wx.showToast({ title: err.message || '重置失败', icon: 'none' });
      })
      .finally(() => {
        this.setData({ resetLoading: false });
      });
  },
});