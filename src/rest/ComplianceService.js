import { complianceBaseUrl } from './apiConfig';

const request = async (path, options = {}) => {
  const headers = { Accept: 'application/json' };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${complianceBaseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    const error = new Error(`Request failed: ${res.status}`);
    error.status = res.status;
    throw error;
  }

  return res.json();
};

export const fetchJurisdictions = () => request('/v1/jurisdictions');

export const fetchJurisdictionProfile = (code) =>
  request(`/v1/jurisdictions/${encodeURIComponent(code)}/profile`);

export const fetchCountryEnergy = (code) =>
  request(`/v1/energy/countries/${encodeURIComponent(code)}`);

export const classifySystem = (payload) =>
  request('/v1/classify', { method: 'POST', body: payload });

export const fetchTopics = () => request('/v1/topics');

export const fetchTopic = (key) => request(`/v1/topics/${encodeURIComponent(key)}`);
