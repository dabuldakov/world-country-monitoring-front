const apiBaseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8080';

export const complianceBaseUrl =
  process.env.REACT_APP_CEA_API_URL ||
  (apiBaseUrl.startsWith('http') ? 'http://localhost:8000' : `${apiBaseUrl}/cea`);
