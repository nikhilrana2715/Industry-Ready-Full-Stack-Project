import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 3000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshResponse = await axios.post('/api/auth/refresh-token');
        const { token } = refreshResponse.data.data;
        localStorage.setItem('token', token);
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      } catch (refreshError) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.dispatchEvent(new Event('auth-logout'));
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error.response?.data || { message: 'Network error occurred' });
  }
);

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout').finally(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }),
  getProfile: () => api.get('/users/profile'),
  updateProfile: (data) => api.put('/users/profile', data),
  changePassword: (data) => api.put('/users/change-password', data),
  getAllUsers: (page = 1, limit = 10) => api.get(`/users?page=${page}&limit=${limit}`),
};

export const productAPI = {
  getAll: (params) => api.get('/products', { params }),
  getFeatured: () => api.get('/products/featured'),
  getByCategory: (categoryId, page = 1, limit = 10) => api.get(`/products/category/${categoryId}?page=${page}&limit=${limit}`),
  getById: (id) => api.get(`/products/${id}`),
  getBySlug: (slug) => api.get(`/products/slug/${slug}`),
  create: (data) => api.post('/products', data),
  update: (id, data) => api.put(`/products/${id}`, data),
  delete: (id) => api.delete(`/products/${id}`),
};

export const categoryAPI = {
  getAll: () => api.get('/categories'),
  getById: (id) => api.get(`/categories/${id}`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
};

export const reviewAPI = {
  getByProduct: (productId, page = 1, limit = 10) => api.get(`/reviews/product/${productId}?page=${page}&limit=${limit}`),
  create: (productId, data) => api.post(`/reviews/product/${productId}`, data),
  update: (id, data) => api.put(`/reviews/${id}`, data),
  delete: (id) => api.delete(`/reviews/${id}`),
};

export const orderAPI = {
  create: (data) => api.post('/orders', data),
  getMyOrders: (page = 1, limit = 10) => api.get(`/orders/my-orders?page=${page}&limit=${limit}`),
  getById: (id) => api.get(`/orders/${id}`),
  cancel: (id, reason) => api.put(`/orders/${id}/cancel`, { cancellationReason: reason }),
  updateStatus: (id, status) => api.put(`/orders/${id}/status`, { orderStatus: status }),
  getAll: (page = 1, limit = 10, status) => api.get(`/orders?page=${page}&limit=${limit}${status ? `&orderStatus=${status}` : ''}`),
};

export const paymentAPI = {
  process: (data) => api.post('/payments/process', data),
  getById: (id) => api.get(`/payments/${id}`),
  getByOrder: (orderId) => api.get(`/payments/order/${orderId}`),
  getMyPayments: (page = 1, limit = 10) => api.get(`/payments/my-payments?page=${page}&limit=${limit}`),
  refund: (id, amount, reason) => api.post(`/payments/${id}/refund`, { amount, reason }),
  getAll: (page = 1, limit = 10) => api.get(`/payments?page=${page}&limit=${limit}`),
};

export const notificationAPI = {
  getAll: (page = 1, limit = 10, isRead) => api.get(`/notifications?page=${page}&limit=${limit}${isRead !== undefined ? `&isRead=${isRead}` : ''}`),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

export default api;