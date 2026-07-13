import { getToken, clearTokens } from './auth';

function getBaseUrl() {
  const app = getApp();
  return app && app.globalData.apiBaseUrl ? app.globalData.apiBaseUrl : 'http://localhost:3000/api';
}

export function request(options) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${getBaseUrl()}${options.url}`,
      method: options.method || 'GET',
      data: options.data,
      header: {
        'Content-Type': 'application/json',
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else if (res.statusCode === 401) {
          clearTokens();
          wx.reLaunch({ url: '/pages/login/login' });
          reject(new Error('登录已过期'));
        } else {
          reject(new Error(res.data?.message || `请求失败 ${res.statusCode}`));
        }
      },
      fail: reject,
    });
  });
}

export function get(url, data) {
  return request({ url, method: 'GET', data });
}

export function post(url, data) {
  return request({ url, method: 'POST', data });
}
