/* ============================================================
   LUXE — Main App Controller
   Navigation · navbar · drawers · search · cart · auth · WS
   ============================================================ */
(function (global) {
  'use strict';

  const App = {
    async navigate(path) {
      if (path === window.location.pathname + window.location.search) return;
      window.history.pushState({}, '', path);
      await this.route();
    },

    async route() {
      const app = document.getElementById('app');
      const { page, params } = Router.match(window.location.pathname + window.location.search);
      const P = Pages[page] || Pages.home;

      // page transition
      app.classList.add('leaving');
      await new Promise(r => setTimeout(r, 200));
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });

      try {
        const html = await P.render(params);
        app.classList.remove('leaving');
        app.innerHTML = html;
        if (P.mount) await P.mount(params);
        // wire product cards + data-links AFTER each render
        this.wireLinks(app);
        this.highlightNav();
      } catch (e) {
        app.classList.remove('leaving');
        app.innerHTML = `<div class="mx-auto max-w-2xl px-6 py-32 text-center">
          <h1 class="font-display text-4xl text-diamond">Something went wrong</h1>
          <p class="text-platinum/60 mt-3">${e.message}</p>
          <a href="/" data-link class="btn-gold magnetic mt-6 inline-flex">Return Home</a>
        </div>`;
        this.wireLinks(app);
      }
    },

    wireLinks(root) {
      // SPA navigation links
      root.querySelectorAll('a[data-link]').forEach(a => {
        const href = a.getAttribute('href');
        if (!href || href.startsWith('http') || href.startsWith('/admin/')) return;
        a.addEventListener('click', (e) => {
          e.preventDefault();
          this.navigate(href);
        });
      });
      // auth trigger
      root.querySelectorAll('[data-auth]').forEach(b => b.addEventListener('click', (e) => { e.preventDefault(); this.openAuth(); }));
      // product cards
      root.querySelectorAll('[data-product-slug]').forEach(card => {
        card.addEventListener('click', (e) => {
          if (e.target.closest('[data-wishlist]') || e.target.closest('[data-add]')) return;
          this.navigate('/product/' + card.dataset.productSlug);
        });
      });
      // quick add to cart
      root.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (!API.Auth.isLoggedIn) {
          this.openAuth();
          return;
        }
        try {
          await API.addToCart({ product_id: b.dataset.add, quantity: 1 });
          UI.toast('Added to cart', 'success');
          this.refreshBadges();
        } catch (er) { UI.toast(er.message, 'error'); }
      }));
      // wishlist toggles
      root.querySelectorAll('[data-wishlist]').forEach(b => b.addEventListener('click', async (e) => {
        e.stopPropagation();
        const id = b.dataset.wishlist;
        const active = b.classList.toggle('active');
        try {
          if (active) { await API.addToWishlist(id); UI.toast('Added to wishlist', 'success'); }
          else { await API.removeFromWishlist(id); UI.toast('Removed from wishlist'); }
          this.refreshBadges();
        } catch (er) {
          b.classList.toggle('active', !active);
          UI.toast(er.message.includes('auth') ? 'Please sign in' : er.message, 'error');
        }
      }));
    },

    highlightNav() {
      const path = window.location.pathname;
      document.querySelectorAll('.nav-link').forEach(l => {
        const href = l.getAttribute('href');
        l.classList.toggle('active', href === path || (href !== '/' && path.startsWith(href)));
      });
    },

    /* ---------- Badges (cart + wishlist counts) ---------- */
    async refreshBadges() {
      const cartBadge = document.getElementById('cart-badge');
      const wlBadge = document.getElementById('wishlist-badge');
      if (API.Auth.isLoggedIn) {
        try {
          const [cart, wl] = await Promise.all([API.cart().catch(()=>null), API.wishlist().catch(()=>null)]);
          if (cart && cart.item_count) { cartBadge.textContent = cart.item_count; cartBadge.classList.remove('hidden'); }
          else cartBadge.classList.add('hidden');
          if (wl && wl.items && wl.items.length) { wlBadge.textContent = wl.items.length; wlBadge.classList.remove('hidden'); }
          else wlBadge.classList.add('hidden');
        } catch {}
      } else {
        cartBadge.classList.add('hidden');
        wlBadge.classList.add('hidden');
      }
    },

    /* ---------- Cart drawer ---------- */
    async openCartDrawer() {
      const drawer = document.getElementById('cart-drawer');
      const items = document.getElementById('cart-items');
      const footer = document.getElementById('cart-footer');
      drawer.classList.remove('hidden');
      document.body.classList.add('no-scroll');
      items.innerHTML = '<div class="flex justify-center py-10"><div class="w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin"></div></div>';
      try {
        const cart = await API.cart();
        if (!cart.items || !cart.items.length) {
          items.innerHTML = UI.empty('Your cart is empty', 'Discover the collection', '🛍️');
          footer.innerHTML = `<a href="/shop" data-link class="btn-gold w-full magnetic" data-close-cart>Shop the Collection</a>`;
        } else {
          items.innerHTML = cart.items.map(i => `
            <div class="flex gap-3 glass rounded-xl p-3">
              <div class="w-16 h-16 rounded bg-onyx flex-shrink-0 overflow-hidden">${i.product.main_image ? `<img src="${i.product.main_image}" class="w-full h-full object-cover"/>` : '<div class="w-full h-full flex items-center justify-center text-gold">L</div>'}</div>
              <div class="flex-1 min-w-0">
                <div class="text-diamond text-sm truncate">${i.product.name}</div>
                <div class="text-xs text-platinum/50">${UI.money(i.unit_price)} × ${i.quantity}</div>
                <div class="flex items-center gap-2 mt-2">
                  <button class="text-platinum/60 hover:text-gold qty-btn" data-item="${i.id}" data-delta="-1">−</button>
                  <span class="text-diamond text-sm">${i.quantity}</span>
                  <button class="text-platinum/60 hover:text-gold qty-btn" data-item="${i.id}" data-delta="1">+</button>
                  <button class="ml-auto text-platinum/40 hover:text-red-400 rm-btn" data-item="${i.id}">✕</button>
                </div>
              </div>
              <div class="text-gold text-sm">${UI.money(i.line_total)}</div>
            </div>`).join('');
          footer.innerHTML = `
            <div class="flex justify-between text-sm text-platinum/70"><span>Subtotal</span><span>${UI.money(cart.subtotal)}</span></div>
            <div class="flex justify-between text-sm text-platinum/70"><span>Shipping</span><span>${cart.shipping==0?'Free':UI.money(cart.shipping)}</span></div>
            <div class="flex justify-between font-display text-xl text-gold pt-2 border-t border-white/10"><span>Total</span><span>${UI.money(cart.total)}</span></div>
            <a href="/cart" data-link class="btn-ghost w-full magnetic">View Cart</a>
            <a href="/checkout" data-link class="btn-gold w-full magnetic">Checkout</a>`;
        }
        this.wireLinks(drawer);
        drawer.querySelectorAll('.qty-btn').forEach(b => b.addEventListener('click', async () => {
          const item = cart.items.find(x => x.id === b.dataset.item);
          if (!item) return;
          const q = Math.max(0, item.quantity + parseInt(b.dataset.delta, 10));
          await API.updateCart({ item_id: b.dataset.item, quantity: q });
          this.openCartDrawer(); this.refreshBadges();
        }));
        drawer.querySelectorAll('.rm-btn').forEach(b => b.addEventListener('click', async () => {
          await API.removeFromCart({ item_id: b.dataset.item });
          this.openCartDrawer(); this.refreshBadges();
        }));
        drawer.querySelectorAll('[data-close-cart]').forEach(b => b.addEventListener('click', () => this.closeCartDrawer()));
      } catch (e) {
        items.innerHTML = `<p class="text-platinum/60 text-center py-8">${e.message}</p>`;
      }
    },
    closeCartDrawer() {
      document.getElementById('cart-drawer').classList.add('hidden');
      document.body.classList.remove('no-scroll');
    },

    /* ---------- Cart page renderer (shared) ---------- */
    async renderCartPage(container) {
      try {
        const cart = await API.cart();
        if (!cart.items || !cart.items.length) {
          container.innerHTML = UI.empty('Your cart is empty', 'Begin your collection', '🛍️') +
            '<div class="text-center mt-6"><a href="/shop" data-link class="btn-gold magnetic">Shop the Collection</a></div>';
          this.wireLinks(container);
          return;
        }
        container.innerHTML = `
          <div class="grid lg:grid-cols-[1fr_360px] gap-8">
            <div class="space-y-3">
              ${cart.items.map(i => `
                <div class="glass rounded-xl p-4 flex gap-4">
                  <div class="w-24 h-24 rounded-lg overflow-hidden bg-onyx flex-shrink-0">${i.product.main_image ? `<img src="${i.product.main_image}" class="w-full h-full object-cover"/>` : '<div class="w-full h-full flex items-center justify-center text-gold text-3xl">L</div>'}</div>
                  <div class="flex-1">
                    <a href="/product/${i.product.slug}" data-link class="text-diamond hover:text-gold">${i.product.name}</a>
                    <div class="text-xs text-platinum/50">${i.product.brand || ''} · ${UI.money(i.unit_price)}</div>
                    <div class="flex items-center gap-2 mt-3">
                      <button class="icon-btn neu rounded-lg w-8 h-8 qty-btn" data-item="${i.id}" data-delta="-1">−</button>
                      <span class="text-diamond w-8 text-center">${i.quantity}</span>
                      <button class="icon-btn neu rounded-lg w-8 h-8 qty-btn" data-item="${i.id}" data-delta="1">+</button>
                      <button class="ml-auto text-platinum/40 hover:text-red-400 text-sm rm-btn" data-item="${i.id}">Remove</button>
                    </div>
                  </div>
                  <div class="text-gold">${UI.money(i.line_total)}</div>
                </div>`).join('')}
            </div>
            <aside class="glass rounded-xl p-6 h-fit lg:sticky lg:top-28">
              <h3 class="font-display text-2xl text-diamond mb-4">Order Summary</h3>
              <div class="flex gap-2 mb-4">
                <input id="coupon-code" class="field py-2 flex-1" placeholder="Coupon code"/>
                <button id="apply-coupon" class="btn-gold-sm btn-gold magnetic">Apply</button>
              </div>
              <div class="space-y-2 text-sm text-platinum/70">
                <div class="flex justify-between"><span>Subtotal</span><span>${UI.money(cart.subtotal)}</span></div>
                <div class="flex justify-between"><span>Discount</span><span>−${UI.money(cart.discount)}</span></div>
                <div class="flex justify-between"><span>Tax</span><span>${UI.money(cart.tax)}</span></div>
                <div class="flex justify-between"><span>Shipping</span><span>${cart.shipping==0?'Free':UI.money(cart.shipping)}</span></div>
              </div>
              <div class="gold-divider my-3"></div>
              <div class="flex justify-between font-display text-2xl text-gold"><span>Total</span><span>${UI.money(cart.total)}</span></div>
              <a href="/checkout" data-link class="btn-gold w-full mt-5 magnetic">Proceed to Checkout</a>
              <a href="/shop" data-link class="btn-ghost w-full mt-2 magnetic">Continue Shopping</a>
            </aside>
          </div>`;
        this.wireLinks(container);
        container.querySelectorAll('.qty-btn').forEach(b => b.addEventListener('click', async () => {
          const item = cart.items.find(x => x.id === b.dataset.item);
          if (!item) return;
          const q = Math.max(0, item.quantity + parseInt(b.dataset.delta, 10));
          await API.updateCart({ item_id: b.dataset.item, quantity: q });
          this.renderCartPage(container); this.refreshBadges();
        }));
        container.querySelectorAll('.rm-btn').forEach(b => b.addEventListener('click', async () => {
          await API.removeFromCart({ item_id: b.dataset.item });
          this.renderCartPage(container); this.refreshBadges();
        }));
        const ac = container.querySelector('#apply-coupon');
        if (ac) ac.addEventListener('click', async () => {
          try {
            await API.applyCoupon(container.querySelector('#coupon-code').value);
            UI.toast('Coupon applied', 'success');
            this.renderCartPage(container);
          } catch (e) { UI.toast(e.message, 'error'); }
        });
      } catch (e) {
        container.innerHTML = `<div class="text-center py-20"><p class="text-platinum/60">${e.message}</p></div>`;
      }
    },

    /* ---------- Auth modal ---------- */
    openAuth(mode = 'login') {
      const { root, close } = UI.modal(`
        <div class="text-center mb-6">
          <div class="font-display text-3xl text-gold tracking-widest">LUXE</div>
          <p class="text-platinum/50 text-sm mt-1" id="auth-subtitle">Sign in to your account</p>
        </div>
        <form id="auth-form" class="space-y-3">
          <div id="auth-name-wrap" class="${mode==='login'?'hidden':''}">
            <label class="lbl">Full Name</label>
            <input name="full_name" class="field" placeholder="Your name"/>
          </div>
          <div><label class="lbl">Email</label><input name="email" type="email" required class="field" placeholder="you@maison.com"/></div>
          <div><label class="lbl">Password</label><input name="password" type="password" required class="field" placeholder="••••••••"/></div>
          <div id="auth-pass2-wrap" class="${mode==='login'?'hidden':''}">
            <label class="lbl">Confirm Password</label>
            <input name="password2" type="password" class="field" placeholder="••••••••"/>
          </div>
          <button class="btn-gold w-full magnetic flex items-center justify-center gap-2" id="auth-submit"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3-3l3-3m0 0l-3-3m3 3H9"/></svg></button>
        </form>
        <div class="text-center mt-5 text-sm text-platinum/60">
          <span id="auth-toggle-text">${mode==='login'?"Don't have an account?":"Already a member?"}</span>
          <button id="auth-toggle" class="text-gold hover:underline ml-1">${mode==='login'?'Sign up':'Sign in'}</button>
        </div>
        <div class="mt-6 p-3 rounded-lg bg-white/5 text-xs text-platinum/50 text-center">
          Demo: admin@luxe.com / admin12345 · customer@luxe.com / customer12345
        </div>
      `);
      let m = mode;
      const toggle = root.querySelector('#auth-toggle');
      const subtitle = root.querySelector('#auth-subtitle');
      const submit = root.querySelector('#auth-submit');
      const toggleText = root.querySelector('#auth-toggle-text');
      const nameWrap = root.querySelector('#auth-name-wrap');
      const pass2Wrap = root.querySelector('#auth-pass2-wrap');
      toggle.addEventListener('click', () => {
        m = m === 'login' ? 'register' : 'login';
        subtitle.textContent = m === 'login' ? 'Sign in to your account' : 'Create your account';
        submit.innerHTML = m === 'login' ? '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3-3l3-3m0 0l-3-3m3 3H9"/></svg>' : '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z"/></svg>';
        toggleText.textContent = m === 'login' ? "Don't have an account?" : 'Already a member?';
        toggle.textContent = m === 'login' ? 'Sign up' : 'Sign in';
        nameWrap.classList.toggle('hidden', m === 'login');
        pass2Wrap.classList.toggle('hidden', m === 'login');
      });
      root.querySelector('#auth-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = Object.fromEntries(fd);
        try {
          submit.disabled = true; submit.textContent = 'Please wait…';
          if (m === 'login') {
            const data = await API.login({ email: payload.email, password: payload.password });
            API.Auth.setSession(data);
            UI.toast('Welcome back, ' + (data.user.display_name || data.user.email), 'success');
            close();
            this.updateAuthUI();
            this.refreshBadges();
            if (API.Auth.isAdmin) {
              this.navigate('/admin/dashboard');
            } else {
              this.route();
            }
          } else {
            if (payload.password !== payload.password2) throw new Error('Passwords do not match');
            const data = await API.register({ email: payload.email, password: payload.password,
                                              password2: payload.password2, full_name: payload.full_name });
            API.Auth.setSession(data);
            UI.toast('Account created successfully!', 'success');
            close();
            this.updateAuthUI();
            this.refreshBadges();
            this.navigate('/dashboard');
          }
        } catch (er) {
          UI.toast(er.message, 'error');
          submit.disabled = false; submit.innerHTML = m === 'login' ? '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3-3l3-3m0 0l-3-3m3 3H9"/></svg>' : '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z"/></svg>';
        }
      });
    },

    openAddressModal(onSaved) {
      const { root, close } = UI.modal(`
        <h3 class="font-display text-2xl text-diamond mb-5">Add Address</h3>
        <form id="addr-form" class="space-y-3">
          <input name="full_name" class="field" placeholder="Full name" required/>
          <input name="phone" class="field" placeholder="Phone" required/>
          <input name="line1" class="field" placeholder="Address line 1" required/>
          <input name="line2" class="field" placeholder="Address line 2 (optional)"/>
          <div class="grid grid-cols-2 gap-3">
            <input name="city" class="field" placeholder="City" required/>
            <input name="state" class="field" placeholder="State" required/>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <input name="postal_code" class="field" placeholder="Postal code" required/>
            <input name="country" class="field" placeholder="Country" value="United States" required/>
          </div>
          <label class="lbl"><input type="checkbox" name="is_default" class="accent-gold"/> Set as default</label>
          <button class="btn-gold w-full magnetic">Save Address</button>
        </form>`);
      root.querySelector('#addr-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const payload = Object.fromEntries(fd);
        payload.is_default = payload.is_default === 'on';
        try {
          await API.addAddress(payload);
          UI.toast('Address added', 'success');
          close(); if (onSaved) onSaved();
        } catch (er) { UI.toast(er.message, 'error'); }
      });
    },

    updateAuthUI() {
      const area = document.getElementById('auth-area');
      const oldBtn = document.getElementById('auth-btn');
      if (!area || !oldBtn) return;

      // Clone to remove old event listeners
      const btn = oldBtn.cloneNode(true);
      oldBtn.parentNode.replaceChild(btn, oldBtn);

      // Remove old dropdown if exists
      const oldDrop = area.querySelector('#auth-dropdown');
      if (oldDrop) oldDrop.remove();

      // Always show the auth area
      area.classList.remove('hidden');
      area.classList.add('sm:inline-flex');

      if (API.Auth.isLoggedIn) {
        const u = API.Auth.user;
        const displayName = u.display_name || u.full_name || u.email.split('@')[0];
        const firstName = displayName.split(' ')[0];

        btn.className = 'flex items-center gap-2 text-sm tracking-wide text-diamond hover:text-gold transition-colors cursor-pointer';
        btn.innerHTML = `
          <svg class="w-4 h-4 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
          <span class="text-diamond font-medium">${firstName}</span>
          <svg class="w-3 h-3 text-platinum/60 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>`;

        // Create dropdown
        const dropdown = document.createElement('div');
        dropdown.id = 'auth-dropdown';
        dropdown.className = 'absolute right-0 top-full mt-2 w-48 glass rounded-xl p-2 shadow-xl z-50 hidden';
        dropdown.innerHTML = `
          <div class="px-3 py-2 border-b border-white/10 mb-1">
            <div class="text-sm text-diamond font-medium">${displayName}</div>
            <div class="text-xs text-platinum/40 truncate">${u.email || ''}</div>
          </div>
          <a href="${API.Auth.isAdmin ? '/admin/dashboard' : '/dashboard'}" data-link class="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-platinum hover:text-gold hover:bg-white/5 transition">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            My Account
          </a>
          <button id="header-logout" class="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-platinum hover:text-red-400 hover:bg-red-500/5 transition">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
            Logout
          </button>
        `;
        area.appendChild(dropdown);
        this.wireLinks(dropdown);

        // Toggle dropdown on button click
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          dropdown.classList.toggle('hidden');
          const chevron = btn.querySelector('svg:last-child');
          if (chevron) chevron.style.transform = dropdown.classList.contains('hidden') ? '' : 'rotate(180deg)';
        });

        // Close dropdown when clicking inside it
        dropdown.addEventListener('click', () => dropdown.classList.add('hidden'));

        // Logout handler
        dropdown.querySelector('#header-logout').addEventListener('click', async () => {
          try { await API.logout(); } catch {}
          API.Auth.clear();
          UI.toast('Logged out', 'success');
          dropdown.classList.add('hidden');
          this.updateAuthUI();
          this.refreshBadges();
          this.navigate('/');
        });
      } else {
        // Show person icon that opens sign-in modal
        btn.className = 'icon-btn';
        btn.innerHTML = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.openAuth();
        });
      }
    },

    /* ---------- Search overlay ---------- */
    openSearch() {
      const ov = document.getElementById('search-overlay');
      ov.classList.remove('hidden');
      document.body.classList.add('no-scroll');
      const input = document.getElementById('search-input');
      input.value = ''; input.focus();
      document.getElementById('search-results').innerHTML = '<p class="text-platinum/40 text-sm">Start typing to search the maison…</p>';
    },
    closeSearch() {
      document.getElementById('search-overlay').classList.add('hidden');
      document.body.classList.remove('no-scroll');
    },
    async doSearch(q) {
      const results = document.getElementById('search-results');
      if (!q.trim()) { results.innerHTML = '<p class="text-platinum/40 text-sm">Start typing…</p>'; return; }
      try {
        const data = await API.search(q);
        if (!data.products.length && !data.categories.length && !data.brands.length) {
          results.innerHTML = '<p class="text-platinum/40 text-sm">No results.</p>';
          return;
        }
        results.innerHTML = `
          ${data.products.length ? `<div class="text-[0.65rem] tracking-[0.3em] uppercase text-gold mb-2">Products</div>
            <div class="space-y-2 mb-5">${data.products.map(p => `
              <button class="search-result w-full flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 text-left" data-slug="${p.slug}">
                <div class="w-10 h-10 rounded bg-onyx overflow-hidden flex-shrink-0">${p.main_image?`<img src="${p.main_image}" class="w-full h-full object-cover"/>`:'<div class="w-full h-full flex items-center justify-center text-gold text-xs">L</div>'}</div>
                <div class="flex-1"><div class="text-diamond text-sm">${p.name}</div><div class="text-xs text-platinum/50">${p.brand||''}</div></div>
                <div class="text-gold text-sm">${UI.money(p.price)}</div>
              </button>`).join('')}</div>` : ''}
          ${data.categories.length ? `<div class="text-[0.65rem] tracking-[0.3em] uppercase text-gold mb-2">Categories</div>
            <div class="flex flex-wrap gap-2 mb-5">${data.categories.map(c=>`<button class="search-result px-3 py-1.5 rounded-lg bg-white/5 text-diamond text-sm hover:bg-gold/10 hover:text-gold" data-cat="${c.slug}">${c.name}</button>`).join('')}</div>`:''}
          ${data.brands.length ? `<div class="text-[0.65rem] tracking-[0.3em] uppercase text-gold mb-2">Maisons</div>
            <div class="flex flex-wrap gap-2">${data.brands.map(b=>`<button class="search-result px-3 py-1.5 rounded-lg bg-white/5 text-diamond text-sm hover:bg-gold/10 hover:text-gold" data-brand="${b.slug}">${b.name}</button>`).join('')}</div>`:''}`;
        results.querySelectorAll('[data-slug]').forEach(b => b.addEventListener('click', () => { this.closeSearch(); this.navigate('/product/' + b.dataset.slug); }));
        results.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => { this.closeSearch(); this.navigate('/shop?category=' + b.dataset.cat); }));
        results.querySelectorAll('[data-brand]').forEach(b => b.addEventListener('click', () => { this.closeSearch(); this.navigate('/shop?brand=' + b.dataset.brand); }));
      } catch {}
    },

    /* ---------- Mega menu ---------- */
    async loadMegaMenu() {
      try {
        const cats = await API.categoryRoots();
        document.getElementById('mega-content').innerHTML = cats.slice(0, 4).map(c => `
          <a href="/shop?category=${c.slug}" data-link class="mega-card">
            <div class="font-display text-2xl text-diamond">${c.name}</div>
            <div class="text-xs text-platinum/50 mt-1">${c.product_count} pieces</div>
            <div class="text-gold text-xs mt-3 tracking-widest uppercase">Explore →</div>
          </a>`).join('');
        this.wireLinks(document.getElementById('mega-content'));
      } catch {}
    },

    /* ---------- WebSocket notifications ---------- */
    connectWS() {
      if (!API.Auth.isLoggedIn) return;
      try {
        const proto = location.protocol === 'https:' ? 'wss' : 'ws';
        const ws = new WebSocket(`${proto}://${location.host}/ws/notifications/?token=${API.Auth.token}&XTransformPort=8000`);
        ws.onmessage = (ev) => {
          try {
            const data = JSON.parse(ev.data);
            if (data.type !== 'connected') {
              UI.toast(data.title || 'Notification', 'info');
              this.refreshBadges();
            }
          } catch {}
        };
        ws.onclose = () => { setTimeout(() => this.connectWS(), 5000); };
      } catch {}
    },

    /* ---------- Init ---------- */
    async init() {
      // year
      document.getElementById('year').textContent = new Date().getFullYear();
      // loader
      const loader = document.getElementById('loader');
      setTimeout(() => { loader.style.transition = 'opacity .6s'; loader.style.opacity = '0'; setTimeout(() => loader.remove(), 600); }, 600);

      this.updateAuthUI();
      this.refreshBadges();
      this.loadMegaMenu();

      // navbar scroll
      const navbar = document.getElementById('navbar');
      window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 30);
      });

      // cart button
      document.getElementById('cart-btn').addEventListener('click', () => this.openCartDrawer());
      document.getElementById('cart-close').addEventListener('click', () => this.closeCartDrawer());
      document.getElementById('cart-backdrop').addEventListener('click', () => this.closeCartDrawer());

      // search
      document.getElementById('search-btn').addEventListener('click', () => this.openSearch());
      document.getElementById('search-close').addEventListener('click', () => this.closeSearch());
      document.getElementById('search-backdrop').addEventListener('click', () => this.closeSearch());
      let searchTimer;
      document.getElementById('search-input').addEventListener('input', (e) => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => this.doSearch(e.target.value), 300);
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { this.closeSearch(); this.closeCartDrawer(); }
        if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') { e.preventDefault(); this.openSearch(); }
      });

      // Close dropdown on outside click
      document.addEventListener('click', (e) => {
        const dropdown = document.getElementById('auth-dropdown');
        if (dropdown && !dropdown.classList.contains('hidden')) {
          const btn = document.getElementById('auth-btn');
          if (btn && e.target !== btn && !btn.contains(e.target) && !dropdown.contains(e.target)) {
            dropdown.classList.add('hidden');
          }
        }
      });

      // mega menu hover
      const megaTrigger = document.querySelector('.nav-link[href="/categories"]');
      const mega = document.getElementById('mega-menu');
      let megaTimeout;
      if (megaTrigger && mega) {
        const openMega = () => {
          clearTimeout(megaTimeout);
          mega.classList.add('open');
        };
        const closeMega = () => {
          clearTimeout(megaTimeout);
          megaTimeout = setTimeout(() => {
            mega.classList.remove('open');
          }, 150);
        };

        megaTrigger.addEventListener('mouseenter', openMega);
        megaTrigger.addEventListener('mouseleave', closeMega);

        mega.addEventListener('mouseenter', openMega);
        mega.addEventListener('mouseleave', closeMega);

        // Close immediately when clicking inside the mega menu (e.g. on a category link)
        mega.addEventListener('click', () => {
          clearTimeout(megaTimeout);
          mega.classList.remove('open');
        });

        // Close immediately when hovering sibling links
        document.querySelectorAll('.nav-link').forEach(link => {
          if (link !== megaTrigger) {
            link.addEventListener('mouseenter', () => {
              clearTimeout(megaTimeout);
              mega.classList.remove('open');
            });
          }
        });
      }

      // mobile menu
      const mm = document.getElementById('mobile-menu');
      const openMobile = () => { mm.classList.remove('hidden'); document.body.classList.add('no-scroll'); this.buildMobileNav(); };
      const closeMobile = () => { mm.classList.add('hidden'); document.body.classList.remove('no-scroll'); };
      document.getElementById('menu-toggle').addEventListener('click', openMobile);
      document.getElementById('menu-close').addEventListener('click', closeMobile);
      document.getElementById('mobile-backdrop').addEventListener('click', closeMobile);

      // browser back/forward
      window.addEventListener('popstate', () => this.route());

      // first route
      await this.route();
      this.connectWS();

      // --- Admin session management ---
      // 1) Detect tab/browser close: clear admin session
      //    sessionStorage survives refresh but NOT tab close
      if (API.Auth.isLoggedIn && API.Auth.isAdmin) {
        const SESSION_FLAG = 'luxe_admin_session';
        if (!sessionStorage.getItem(SESSION_FLAG)) {
          // First load or tab was closed — mark active session
          sessionStorage.setItem(SESSION_FLAG, '1');
        }
        window.addEventListener('beforeunload', () => {
          // sessionStorage is cleared on tab close automatically,
          // so on next load the flag won't exist → triggers logout below
        });
      }
      // If admin was logged in but session flag is gone → tab was closed & reopened
      if (API.Auth.isLoggedIn && API.Auth.isAdmin && !sessionStorage.getItem('luxe_admin_session')) {
        API.Auth.clear();
        this.updateAuthUI();
        this.refreshBadges();
        this.navigate('/');
      }

      // 2) 5-minute idle timeout for admin
      if (API.Auth.isLoggedIn && API.Auth.isAdmin) {
        let idleTimer;
        const IDLE_LIMIT = 5 * 60 * 1000; // 5 minutes
        const resetIdle = () => {
          clearTimeout(idleTimer);
          idleTimer = setTimeout(() => {
            if (API.Auth.isLoggedIn && API.Auth.isAdmin) {
              API.Auth.clear();
              sessionStorage.removeItem('luxe_admin_session');
              UI.toast('Admin session expired due to inactivity', 'error');
              this.updateAuthUI();
              this.refreshBadges();
              this.navigate('/');
            }
          }, IDLE_LIMIT);
        };
        ['mousemove','keydown','click','scroll','touchstart'].forEach(evt =>
          document.addEventListener(evt, resetIdle, { passive: true })
        );
        resetIdle();
      }
    },

    buildMobileNav() {
      const links = [['/','Home'],['/shop','Shop'],['/categories','Categories'],['/brands','Maisons'],['/collections','Collections'],['/blog','Journal'],['/about','About'],['/contact','Contact'],['/faq','FAQ']];
      if (API.Auth.isLoggedIn) links.push(['/dashboard','My Account']);
      if (API.Auth.isAdmin) links.push(['/admin/dashboard','Admin']);
      const nav = document.getElementById('mobile-nav');
      nav.innerHTML = links.map(([h,l]) =>
        `<a href="${h}" data-link class="block py-3 border-b border-white/5 text-platinum hover:text-gold transition">${l}</a>`).join('') +
        (API.Auth.isLoggedIn ? `<button id="mobile-logout" class="block w-full text-left py-3 border-b border-white/5 text-red-400 hover:text-red-300 transition">Logout</button>` : '');
      this.wireLinks(nav);
      nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
        document.getElementById('mobile-menu').classList.add('hidden');
        document.body.classList.remove('no-scroll');
      }));
      const mobileLogout = nav.querySelector('#mobile-logout');
      if (mobileLogout) mobileLogout.addEventListener('click', async () => {
        try { await API.logout(); } catch {}
        API.Auth.clear();
        UI.toast('Logged out', 'success');
        document.getElementById('mobile-menu').classList.add('hidden');
        document.body.classList.remove('no-scroll');
        this.updateAuthUI();
        this.refreshBadges();
        this.navigate('/');
      });
    },
  };

  global.App = App;
  document.addEventListener('DOMContentLoaded', () => App.init());
})(window);
