/* ============================================================
   LUXE — API Client (vanilla JS + Fetch)
   JWT auth · auto-refresh · gateway-routed to Django on :8000
   ============================================================ */
(function (global) {
  'use strict';

  const TOKEN_KEY = 'luxe_access';
  const REFRESH_KEY = 'luxe_refresh';
  const USER_KEY = 'luxe_user';

  // Django + DRF + JWT backend runs on port 8000. The gateway routes
  // any request carrying ?XTransformPort=8000 to localhost:8000.
  const BACKEND_PORT = '8000';

  // Inject XTransformPort into any URL's query string.
  function gw(path) {
    if (path.indexOf('XTransformPort=') !== -1) return path;
    const sep = path.indexOf('?') === -1 ? '?' : '&';
    return path + sep + 'XTransformPort=' + BACKEND_PORT;
  }

  const Auth = {
    get token() { return localStorage.getItem(TOKEN_KEY); },
    get refresh() { return localStorage.getItem(REFRESH_KEY); },
    get user() {
      try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); }
      catch { return null; }
    },
    setSession({ access, refresh, user }) {
      if (access) localStorage.setItem(TOKEN_KEY, access);
      if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    },
    clear() {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(REFRESH_KEY);
      localStorage.removeItem(USER_KEY);
    },
    get isLoggedIn() { return !!this.token; },
    get isAdmin() {
      const u = this.user;
      return u && (u.role === 'admin' || u.role === 'super_admin' || u.is_staff);
    },
  };

  async function _doRefresh() {
    if (!Auth.refresh) return false;
    try {
      const res = await fetch(gw('/api/auth/refresh/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh: Auth.refresh }),
      });
      if (!res.ok) throw new Error('refresh failed');
      const data = await res.json();
      localStorage.setItem(TOKEN_KEY, data.access);
      if (data.refresh) localStorage.setItem(REFRESH_KEY, data.refresh);
      return true;
    } catch {
      Auth.clear();
      return false;
    }
  }

  async function api(path, { method = 'GET', body, auth = true, headers = {} } = {}) {
    const url = gw(path);
    const opts = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };
    if (auth && Auth.token) opts.headers['Authorization'] = `Bearer ${Auth.token}`;
    if (body !== undefined) opts.body = JSON.stringify(body);

    let res = await fetch(url, opts);

    // auto-refresh on 401
    if (res.status === 401 && auth && Auth.refresh) {
      const ok = await _doRefresh();
      if (ok) {
        opts.headers['Authorization'] = `Bearer ${Auth.token}`;
        res = await fetch(url, opts);
      }
    }
    return res;
  }

  async function apiJson(path, opts) {
    const res = await api(path, opts);
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!res.ok) {
      const msg = (data && (data.detail || data.message)) || `Request failed (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  // ---- Endpoint helpers ----
  const API = {
    Auth,
    // accounts
    register: (payload) => apiJson('/api/auth/register/', { method: 'POST', body: payload, auth: false }),
    login: (payload) => apiJson('/api/auth/login/', { method: 'POST', body: payload, auth: false }),
    logout: () => apiJson('/api/auth/logout/', { method: 'POST', body: { refresh: Auth.refresh } }),
    profile: () => apiJson('/api/auth/profile/'),
    updateProfile: (payload) => apiJson('/api/auth/profile/', { method: 'PATCH', body: payload }),
    changePassword: (payload) => apiJson('/api/auth/change-password/', { method: 'POST', body: payload }),
    forgotPassword: (email) => apiJson('/api/auth/forgot-password/', { method: 'POST', body: { email }, auth: false }),
    resetPassword: (payload) => apiJson('/api/auth/reset-password/', { method: 'POST', body: payload, auth: false }),
    verifyOtp: (payload) => apiJson('/api/auth/verify-otp/', { method: 'POST', body: payload, auth: false }),
    resendOtp: (email) => apiJson('/api/auth/resend-otp/', { method: 'POST', body: { email }, auth: false }),
    addresses: () => apiJson('/api/addresses/'),
    addAddress: (payload) => apiJson('/api/addresses/', { method: 'POST', body: payload }),
    updateAddress: (id, payload) => apiJson(`/api/addresses/${id}/`, { method: 'PATCH', body: payload }),
    deleteAddress: (id) => apiJson(`/api/addresses/${id}/`, { method: 'DELETE' }),

    // catalog
    categories: (params = '') => apiJson('/api/categories/' + (params || '') + (params ? '&' : '?') + 'page_size=100'),
    categoryRoots: () => apiJson('/api/categories/roots/'),
    brands: (params = '') => apiJson('/api/brands/' + (params || '') + (params ? '&' : '?') + 'page_size=100'),
    products: (params = '') => apiJson('/api/products/' + (params ? '?' + params : '')),
    product: (slug) => apiJson(`/api/products/${slug}/`),
    featured: () => apiJson('/api/products/featured/'),
    trending: () => apiJson('/api/products/trending/'),
    newProducts: () => apiJson('/api/products/new/'),
    related: (slug) => apiJson(`/api/products/${slug}/related/`),
    banners: () => apiJson('/api/banners/'),
    search: (q) => apiJson('/api/search/?q=' + encodeURIComponent(q)),

    // cart
    cart: () => apiJson('/api/cart/'),
    addToCart: (payload) => apiJson('/api/cart/add/', { method: 'POST', body: payload }),
    updateCart: (payload) => apiJson('/api/cart/update/', { method: 'POST', body: payload }),
    removeFromCart: (payload) => apiJson('/api/cart/remove/', { method: 'POST', body: payload }),
    saveForLater: (payload) => apiJson('/api/cart/save-for-later/', { method: 'POST', body: payload }),
    applyCoupon: (code) => apiJson('/api/cart/apply-coupon/', { method: 'POST', body: { code } }),
    clearCart: () => apiJson('/api/cart/clear/', { method: 'POST' }),

    // wishlist
    wishlist: () => apiJson('/api/wishlist/'),
    addToWishlist: (product_id) => apiJson('/api/wishlist/add/', { method: 'POST', body: { product_id } }),
    removeFromWishlist: (product_id) => apiJson('/api/wishlist/remove/', { method: 'POST', body: { product_id } }),
    moveToCart: (product_id) => apiJson('/api/wishlist/move-to-cart/', { method: 'POST', body: { product_id } }),

    // orders
    orders: () => apiJson('/api/orders/'),
    createOrder: (payload) => apiJson('/api/orders/create/', { method: 'POST', body: payload }),
    cancelOrder: (id) => apiJson(`/api/orders/${id}/cancel/`, { method: 'POST' }),
    trackOrder: (id) => apiJson(`/api/orders/${id}/track/`),
    coupons: () => apiJson('/api/coupons/'),

    // reviews
    reviews: (productId) => apiJson(`/api/reviews/?product=${productId}&page_size=20`),
    createReview: (payload) => apiJson('/api/reviews/create/', { method: 'POST', body: payload }),
    reviewHelpful: (id) => apiJson(`/api/reviews/${id}/helpful/`, { method: 'POST' }),

    // payments
    payments: () => apiJson('/api/payments/'),
    initiatePayment: (payload) => apiJson('/api/payments/initiate/', { method: 'POST', body: payload }),
    verifyPayment: (payload) => apiJson('/api/payments/verify/', { method: 'POST', body: payload }),
    refundPayment: (payload) => apiJson('/api/payments/refund/', { method: 'POST', body: payload }),

    // notifications
    notifications: () => apiJson('/api/notifications/'),
    markAllRead: () => apiJson('/api/notifications/mark-all-read/', { method: 'POST' }),
    unreadCount: () => apiJson('/api/notifications/unread-count/'),

    // blog
    blogPosts: (params = '') => apiJson('/api/blog/posts/' + (params ? '?' + params : '')),
    blogPost: (slug) => apiJson(`/api/blog/posts/${slug}/`),
    blogCategories: () => apiJson('/api/blog/categories/'),
    blogComments: (slug) => apiJson(`/api/blog/posts/${slug}/comments/`),
    addComment: (slug, payload) => apiJson(`/api/blog/posts/${slug}/comments/`, { method: 'POST', body: payload }),

    // dashboard / analytics
    adminDashboard: () => apiJson('/api/dashboard/admin/'),
    customerDashboard: () => apiJson('/api/dashboard/'),
    analytics: () => apiJson('/api/analytics/'),
    analyticsRevenue: (days = 30) => apiJson(`/api/analytics/revenue/?days=${days}`),
    analyticsSales: (days = 30) => apiJson(`/api/analytics/sales/?days=${days}`),
    analyticsUsers: (days = 30) => apiJson(`/api/analytics/users/?days=${days}`),
    analyticsInventory: () => apiJson('/api/analytics/inventory/'),
    analyticsTop: () => apiJson('/api/analytics/top-products/'),
  };

  global.API = API;
})(window);
