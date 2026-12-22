const API = '/api'

function getToken() {
  return localStorage.getItem('eventora_token')
}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers }
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API}${path}`, { ...options, headers })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Request failed')
  return data
}

export const api = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  getProfile: () => request('/auth/me'),
  updateProfile: (body) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(body) }),
  changePassword: (body) => request('/auth/password', { method: 'PUT', body: JSON.stringify(body) }),

  getVenues: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return request(`/venues${qs ? `?${qs}` : ''}`)
  },
  getVenue: (id) => request(`/venues/${id}`),
  getAvailability: (id, date) => request(`/venues/${id}/availability?date=${date}`),
  getVenueReviews: (id) => request(`/venues/${id}/reviews`),

  getBookings: () => request('/bookings'),
  createBooking: (body) => request('/bookings', { method: 'POST', body: JSON.stringify(body) }),
  updateBookingStatus: (id, status) => request(`/bookings/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  getCatering: () => request('/catering'),
  compareCatering: (guests, venueId) => request(`/catering/compare?guests=${guests}&venueId=${venueId || ''}`),
  bookCatering: (body) => request('/catering/book', { method: 'POST', body: JSON.stringify(body) }),
  getDecoration: () => request('/decoration'),
  getAddons: (venueId) => request(`/packages/addons?venueId=${encodeURIComponent(venueId)}`),
  estimatePackage: (body) => request('/packages/estimate', { method: 'POST', body: JSON.stringify(body) }),

  getWishlist: () => request('/wishlist'),
  toggleWishlist: (venueId) => request('/wishlist/toggle', { method: 'POST', body: JSON.stringify({ venueId }) }),

  getNotifications: () => request('/notifications'),
  markNotificationRead: (id) => request(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllNotificationsRead: () => request('/notifications/read-all', { method: 'PATCH' }),

  addReview: (body) => request('/reviews', { method: 'POST', body: JSON.stringify(body) }),

  getBusinessCatering: () => request('/business/catering'),
  createBusinessCatering: (body) => request('/business/catering', { method: 'POST', body: JSON.stringify(body) }),
  updateBusinessCatering: (id, body) => request(`/business/catering/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteBusinessCatering: (id) => request(`/business/catering/${id}`, { method: 'DELETE' }),

  getBusinessDashboard: () => request('/business/my'),
  updateBusinessProfile: (body) => request('/business/profile', { method: 'PUT', body: JSON.stringify(body) }),
  createVenue: (body) => request('/business/venues', { method: 'POST', body: JSON.stringify(body) }),
  updateVenue: (id, body) => request(`/business/venues/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteVenue: (id) => request(`/business/venues/${id}`, { method: 'DELETE' }),
  getVenueImages: (id) => request(`/business/venues/${id}/images`),
  getBusinessVenueAddons: (id) => request(`/business/venues/${id}/addons`),
  createBusinessVenueAddon: (id, body) =>
    request(`/business/venues/${id}/addons`, { method: 'POST', body: JSON.stringify(body) }),
  updateBusinessVenueAddon: (venueId, addonId, body) =>
    request(`/business/venues/${venueId}/addons/${addonId}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteBusinessVenueAddon: (venueId, addonId) =>
    request(`/business/venues/${venueId}/addons/${addonId}`, { method: 'DELETE' }),
  getBusinessVenueAvailability: (id, date) =>
    request(`/business/venues/${id}/availability${date ? `?date=${date}` : ''}`),
  setBusinessVenueAvailability: (id, body) =>
    request(`/business/venues/${id}/availability`, { method: 'PUT', body: JSON.stringify(body) }),

  uploadImage: async (file) => {
    const form = new FormData()
    form.append('image', file)
    const token = getToken()
    const res = await fetch(`${API}/upload/single`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Upload failed')
    return data.url
  },

  uploadImages: async (files) => {
    const form = new FormData()
    Array.from(files).forEach((file) => form.append('images', file))
    const token = getToken()
    const res = await fetch(`${API}/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: form,
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Upload failed')
    return data.urls || []
  },

  getBusinessBookings: () => request('/business/bookings'),
  getBusinessAnalytics: () => request('/business/analytics'),

  getAdminStats: () => request('/admin/stats'),
  getAdminUsers: (role) => request(`/admin/users${role ? `?role=${role}` : ''}`),
  getPendingVerifications: () => request('/admin/pending-verifications'),
  getVerifiedBusinesses: () => request('/admin/verified-businesses'),
  getAdminBookings: () => request('/admin/bookings'),
  verifyBusiness: (id, verified) => request(`/admin/verify/${id}`, { method: 'PATCH', body: JSON.stringify({ verified }) }),
  getAdminReports: () => request('/admin/reports'),

  getConversations: () => request('/chat/conversations'),
  getConversation: (id) => request(`/chat/conversations/${id}`),
  sendChatMessage: (id, body) =>
    request(`/chat/conversations/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),
  startVenueChat: (venueId, message) =>
    request('/chat/start/venue', {
      method: 'POST',
      body: JSON.stringify({ venueId, message }),
    }),
  startSupportChat: (message, subject) =>
    request('/chat/start/support', {
      method: 'POST',
      body: JSON.stringify({ message, subject }),
    }),
  startAdminChat: (userId, role, message) =>
    request('/chat/start/admin', {
      method: 'POST',
      body: JSON.stringify({ userId, role, message }),
    }),
  getChatContacts: () => request('/chat/contacts'),
}
