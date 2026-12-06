const apiBaseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8080';
const complianceBaseUrl =
  process.env.REACT_APP_CEA_API_URL ||
  (apiBaseUrl.startsWith('http') ? 'http://localhost:8000' : `${apiBaseUrl}/cea`);

const request = async (path) => {
  const res = await fetch(`${complianceBaseUrl}${path}`, {
    headers: { Accept: 'application/json' },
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
