// All communication with the Express API lives here, so components never call fetch directly.
const BASE = import.meta.env.VITE_API_URL || '/api';

const TOKEN_KEY = 'deploylog_token';
export const auth = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request(path, options = {}) {
  let response;
  const token = auth.getToken();
  try {
    response = await fetch(BASE + path, {
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      ...options,
    });
  } catch {
    throw new Error('Cannot reach the server. Check that the API is running.');
  }

  if (response.status === 204) return null;

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    // An expired token sends the person back to the login page.
    if (response.status === 401 && token && !path.startsWith('/auth/')) {
      auth.clear();
      window.location.reload();
    }
    const error = new Error(body.message || 'Request failed');
    error.fieldErrors = body.errors || {};
    throw error;
  }
  return body.data;
}

const toQuery = (params = {}) => {
  const clean = Object.entries(params).filter(([, value]) => value !== '' && value != null);
  return clean.length ? '?' + new URLSearchParams(clean).toString() : '';
};

export const api = {
  register: (data) => request('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => request('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  me: () => request('/auth/me'),

  getStats: () => request('/stats'),

  listIncidents: (params) => request('/incidents' + toQuery(params)),
  createIncident: (data) => request('/incidents', { method: 'POST', body: JSON.stringify(data) }),
  updateIncident: (id, data) => request(`/incidents/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteIncident: (id) => request(`/incidents/${id}`, { method: 'DELETE' }),

  listDeployments: (params) => request('/deployments' + toQuery(params)),
  createDeployment: (data) => request('/deployments', { method: 'POST', body: JSON.stringify(data) }),
  deleteDeployment: (id) => request(`/deployments/${id}`, { method: 'DELETE' }),
};
