const TOKEN_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';

export function getToken() {
  return wx.getStorageSync(TOKEN_KEY);
}

export function setTokens(accessToken, refreshToken) {
  wx.setStorageSync(TOKEN_KEY, accessToken);
  wx.setStorageSync(REFRESH_KEY, refreshToken);
}

export function clearTokens() {
  wx.removeStorageSync(TOKEN_KEY);
  wx.removeStorageSync(REFRESH_KEY);
}

export function getRefreshToken() {
  return wx.getStorageSync(REFRESH_KEY);
}

export function isLoggedIn() {
  return !!getToken();
}
