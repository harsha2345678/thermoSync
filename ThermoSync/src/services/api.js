const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';
const TOKEN_KEY = 'thermosync_token_v1';

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      detail = errBody.detail || errBody.message || detail;
    } catch {
      // ignore non-json error body
    }
    const err = new Error(detail);
    err.status = response.status;
    throw err;
  }

  if (response.status === 204) return null;
  return response.json();
}

export const api = {
  // Auth
  login: (email, password) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  register: (payload) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => request('/api/auth/me'),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  // Dashboards
  getCustomerDashboard: () => request('/api/customer/dashboard'),
  getOwnerDashboard: () => request('/api/owner/dashboard'),

  // Trucks
  getTrucks: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.append(k, String(v));
    });
    const query = qs.toString();
    return request(`/api/trucks${query ? `?${query}` : ''}`);
  },
  getTruck: (id) => request(`/api/trucks/${id}`),
  createTruck: (payload) =>
    request('/api/trucks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTruck: (id, payload) =>
    request(`/api/trucks/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  updateTruckAvailability: (id, availability_status) =>
    request(`/api/trucks/${id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ availability_status }),
    }),

  // Bookings
  getBookings: (statusFilter) =>
    request(
      `/api/bookings${statusFilter && statusFilter !== 'All' ? `?status_filter=${encodeURIComponent(statusFilter)}` : ''}`
    ),
  createBooking: (payload) =>
    request('/api/bookings', { method: 'POST', body: JSON.stringify(payload) }),
  updateBookingStatus: (id, booking_status) =>
    request(`/api/bookings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ booking_status }),
    }),
  cancelBooking: (id) =>
    request(`/api/bookings/${id}/cancel`, { method: 'PATCH' }),

  // Deliveries & Telemetry
  getDeliveries: () => request('/api/deliveries'),
  getDeliveryLocation: (id) => request(`/api/deliveries/${id}/location`),
  getDeliveryTemperature: (id) => request(`/api/deliveries/${id}/temperature`),

  // Alerts
  getAlerts: () => request('/api/alerts'),
  markAlertRead: (id) => request(`/api/alerts/${id}/read`, { method: 'PATCH' }),
  resolveAlert: (id) => request(`/api/alerts/${id}/resolve`, { method: 'PATCH' }),

  // Admin
  getAdminDashboard: () => request('/api/admin/dashboard'),
  getAdminUsers: () => request('/api/admin/users'),
  updateUserStatus: (id, account_status) =>
    request(`/api/admin/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ account_status }),
    }),
  getAdminTrucks: () => request('/api/admin/trucks'),
  verifyTruck: (id, verification_status, rejection_reason = null) =>
    request(`/api/admin/trucks/${id}/verification`, {
      method: 'PATCH',
      body: JSON.stringify({ verification_status, rejection_reason }),
    }),
  getAdminBookings: () => request('/api/admin/bookings'),
  getAdminAlerts: () => request('/api/admin/alerts'),
};
