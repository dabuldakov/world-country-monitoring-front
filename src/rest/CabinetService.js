import { complianceBaseUrl } from './apiConfig';

const TOKEN_KEY = 'wcm-cabinet-token';

export const getToken = () => {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = (token) => {
  window.localStorage.setItem(TOKEN_KEY, token);
};

export const clearToken = () => {
  window.localStorage.removeItem(TOKEN_KEY);
};

const request = async (path, { method = 'GET', body, token } = {}) => {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${complianceBaseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    let message = `Request failed: ${res.status}`;
    try {
      const payload = await res.json();
      if (payload?.detail) {
        message = typeof payload.detail === 'string' ? payload.detail : message;
      }
    } catch {
      // keep the status-based message
    }
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  if (res.status === 204) {
    return null;
  }
  return res.json();
};

export const register = (payload) =>
  request('/v1/auth/register', { method: 'POST', body: payload });

export const login = (payload) =>
  request('/v1/auth/login', { method: 'POST', body: payload });

export const fetchMe = (token) => request('/v1/auth/me', { token });

export const logout = (token) => request('/v1/auth/logout', { method: 'POST', token });

export const fetchSystems = (token) => request('/v1/me/systems', { token });

export const createSystem = (token, payload) =>
  request('/v1/me/systems', { method: 'POST', body: payload, token });

export const fetchSystem = (token, id) =>
  request(`/v1/me/systems/${encodeURIComponent(id)}`, { token });

export const updateComplianceItem = (token, id, payload) =>
  request(`/v1/me/compliance-items/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
    token,
  });

export const fetchDocuments = (token, itemId) =>
  request(`/v1/me/compliance-items/${encodeURIComponent(itemId)}/documents`, { token });

export const createDocument = (token, itemId, templateKey) =>
  request(`/v1/me/compliance-items/${encodeURIComponent(itemId)}/documents`, {
    method: 'POST',
    body: { template_key: templateKey },
    token,
  });
