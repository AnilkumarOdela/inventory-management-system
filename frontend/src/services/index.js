import api from './api';

export const authService = {
  register: async (name, email, password) => {
    const response = await api.post('/auth/register', { name, email, password });
    return response.data;
  },

  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

export const productService = {
  createProduct: async (productData) => {
    const response = await api.post('/products', productData);
    return response.data;
  },

  getProducts: async (params = {}) => {
    const response = await api.get('/products', { params });
    return response.data;
  },

  getProductById: async (id) => {
    const response = await api.get(`/products/${id}`);
    return response.data;
  },

  updateProduct: async (id, productData) => {
    const response = await api.put(`/products/${id}`, productData);
    return response.data;
  },

  deleteProduct: async (id) => {
    const response = await api.delete(`/products/${id}`);
    return response.data;
  },

  getDashboardStats: async () => {
    const response = await api.get('/products/dashboard');
    return response.data;
  },
};

export const stockService = {
  stockIn: async (productId, quantity, note) => {
    const response = await api.post('/stock/in', { productId, quantity, note });
    return response.data;
  },

  stockOut: async (productId, quantity, note) => {
    const response = await api.post('/stock/out', { productId, quantity, note });
    return response.data;
  },

  updateQuantity: async (productId, quantity, note) => {
    const response = await api.put('/stock/quantity', { productId, quantity, note });
    return response.data;
  },

  getStockHistory: async (productId) => {
    const response = await api.get(`/stock/history/${productId}`);
    return response.data;
  },
};
