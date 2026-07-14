import { getToken, clearTokens } from './auth';

function getBaseUrl() {
  const app = getApp();
  return app && app.globalData.apiBaseUrl ? app.globalData.apiBaseUrl : 'http://192.168.31.46:3000/api';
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

export function uploadFile(url, filePath, name = 'file') {
  return new Promise((resolve, reject) => {
    const uploadUrl = `${getBaseUrl()}${url}`;
    console.log('上传文件:', uploadUrl, filePath);
    
    wx.uploadFile({
      url: uploadUrl,
      filePath,
      name,
      header: {
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
      success: (res) => {
        console.log('上传响应:', res.statusCode, res.data);
        let data;
        try {
          data = JSON.parse(res.data);
        } catch (e) {
          data = { message: res.data };
        }
        if (parseInt(res.statusCode) >= 200 && parseInt(res.statusCode) < 300) {
          resolve(data);
        } else {
          reject(new Error(data?.message || `上传失败 ${res.statusCode}`));
        }
      },
      fail: (err) => {
        console.error('上传失败:', err);
        reject(new Error(err.errMsg || '上传失败'));
      },
    });
  });
}

export function getFullUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const baseUrl = getBaseUrl();
  const serverUrl = baseUrl.replace('/api', '');
  return `${serverUrl}${path}`;
}
