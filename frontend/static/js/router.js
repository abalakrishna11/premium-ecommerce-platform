/* ============================================================
   LUXE — Vanilla SPA Router (history API + hash fallback)
   ============================================================ */
(function (global) {
  'use strict';

  // route patterns -> { page, params keys }
  const routes = [
    { re: /^\/$/,                       page: 'home' },
    { re: /^\/shop\/?$/,                page: 'shop' },
    { re: /^\/product\/([\w-]+)\/?$/,   page: 'product', keys: ['slug'] },
    { re: /^\/cart\/?$/,                page: 'cart' },
    { re: /^\/checkout\/?$/,            page: 'checkout' },
    { re: /^\/wishlist\/?$/,            page: 'wishlist' },
    { re: /^\/dashboard\/?$/,           page: 'dashboard', keys: [], defaults: { tab: 'overview' } },
    { re: /^\/dashboard\/([\w-]+)\/?$/, page: 'dashboard', keys: ['tab'] },
    { re: /^\/admin\/dashboard\/?$/,    page: 'admin' },
    { re: /^\/blog\/?$/,                page: 'blog' },
    { re: /^\/blog\/([\w-]+)\/?$/,      page: 'blogDetail', keys: ['slug'] },
    { re: /^\/(about|contact|faq|privacy|terms|collections|categories|brands)\/?$/, page: 'static', keys: ['slug'] },
  ];

  function parseQuery(search) {
    const params = {};
    new URLSearchParams(search).forEach((v, k) => { params[k] = v; });
    return params;
  }

  function match(path) {
    const [pathname, search = ''] = path.split('?');
    const query = parseQuery(search);
    for (const r of routes) {
      const m = pathname.match(r.re);
      if (m) {
        const params = { ...(r.defaults || {}), ...query };
        (r.keys || []).forEach((k, i) => { params[k] = m[i + 1]; });
        return { page: r.page, params };
      }
    }
    // unknown -> treat as static or home
    return { page: 'home', params: parseQuery(search) };
  }

  global.Router = { match, routes };
})(window);
