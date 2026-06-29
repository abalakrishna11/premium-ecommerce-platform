/* ============================================================
   LUXE — Page Renderers (vanilla JS)
   Each page = async function returning HTML string + optional after mount
   ============================================================ */
(function (global) {
  'use strict';
  const { money, productCard, skeletonGrid, pagination, breadcrumb,
          empty, sectionHeading, barChart } = UI;

  const Pages = {};

  /* ============== HOME ============== */
  Pages.home = {
    async render() {
      const [banners, featured, trending, fresh] = await Promise.all([
        API.banners().catch(() => []),
        API.featured().catch(() => []),
        API.trending().catch(() => []),
        API.newProducts().catch(() => []),
      ]);
      const heroBanner = (banners.find(b => b.placement === 'hero') || banners[0] || {});

      return `
        <!-- HERO with 3D -->
        <section class="hero">
          <canvas id="hero-canvas"></canvas>
          <div class="hero-overlay">
            <div class="text-[0.7rem] tracking-[0.5em] uppercase text-gold mb-6 reveal">Maison of Timeless Luxury</div>
            <h1 class="font-display text-6xl sm:text-7xl md:text-8xl text-diamond leading-[0.95] max-w-4xl reveal">
              The Art of<br/><span class="text-gradient-gold">Enduring</span> Desire
            </h1>
            <p class="text-platinum/70 mt-6 max-w-xl text-center reveal">${heroBanner.subtitle || 'Limited-edition timepieces, jewelry and leather — crafted for the discerning few.'}</p>
            <div class="flex flex-wrap gap-4 mt-10 justify-center reveal">
              <a href="/shop" data-link class="btn-gold magnetic">Explore the Collection</a>
              <a href="/collections" data-link class="btn-ghost magnetic">Discover Maisons</a>
            </div>

          </div>
        </section>

        <!-- Marquee -->
        <section class="border-y border-gold/10 py-5 overflow-hidden bg-onyx/40">
          <div class="flex gap-16 animate-[scroll_30s_linear_infinite] whitespace-nowrap" style="animation: marquee 30s linear infinite;">
            ${['AURUM ROYALE','MAISON NOIR','VELURIA','ÉTOILE DORÉE','CRIMSON & CO'].map(b => `<span class="font-display text-2xl tracking-[0.3em] text-platinum/30">${b}</span>`).join('')}
            ${['AURUM ROYALE','MAISON NOIR','VELURIA','ÉTOILE DORÉE','CRIMSON & CO'].map(b => `<span class="font-display text-2xl tracking-[0.3em] text-platinum/30">${b}</span>`).join('')}
          </div>
          <style>@keyframes marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}</style>
        </section>

        <!-- Featured -->
        <section class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-24">
          ${sectionHeading('Curated', 'Featured Pieces', 'A selection of our most coveted objects, each presented in limited numbers.')}
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-5">
            ${(featured.length ? featured : trending).slice(0, 8).map(productCard).join('')}
          </div>
        </section>

        <!-- Category showcase -->
        <section class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-24">
          ${sectionHeading('Explore', 'The Maisons', 'Browse by category of desire.')}
          <div id="home-cats" class="grid grid-cols-2 lg:grid-cols-3 gap-5"></div>
        </section>

        <!-- Trending -->
        <section class="bg-onyx/40 py-24">
          <div class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10">
            ${sectionHeading('Most Desired', 'Trending Now', 'What the world is coveting this season.')}
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-5">
              ${trending.slice(0, 8).map(productCard).join('')}
            </div>
          </div>
        </section>

        <!-- Editorial split -->
        <section class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-24">
          <div class="grid lg:grid-cols-2 gap-12 items-center">
            <div class="reveal">
              <div class="text-[0.7rem] tracking-[0.4em] uppercase text-gold mb-4">The Atelier</div>
              <h2 class="font-display text-5xl text-diamond leading-tight">Crafted by hand,<br/>conceived for eternity.</h2>
              <p class="text-platinum/70 mt-6 leading-relaxed">Every piece begins as a sketch and ends as an heirloom. Our artisans spend hundreds of hours perfecting each detail — from the cut of a diamond to the stitch of a leather panel. This is not production. This is creation.</p>
              <a href="/about" data-link class="btn-ghost magnetic mt-8 inline-flex">Our Story</a>
            </div>
            <div class="reveal grid grid-cols-2 gap-4">
              <div class="neu rounded-2xl p-8 flex flex-col justify-between aspect-[3/4]">
                <div class="text-5xl font-display text-gradient-gold">37</div>
                <div><div class="text-platinum/50 text-xs tracking-widest uppercase">Years of Craft</div></div>
              </div>
              <div class="neu rounded-2xl p-8 flex flex-col justify-between aspect-[3/4] mt-8">
                <div class="text-5xl font-display text-gradient-gold">1:1</div>
                <div><div class="text-platinum/50 text-xs tracking-widest uppercase">Artisan per Piece</div></div>
              </div>
              <div class="neu rounded-2xl p-8 flex flex-col justify-between aspect-[3/4] -mt-8">
                <div class="text-5xl font-display text-gradient-gold">∞</div>
                <div><div class="text-platinum/50 text-xs tracking-widest uppercase">Lifetime Service</div></div>
              </div>
              <div class="neu rounded-2xl p-8 flex flex-col justify-between aspect-[3/4]">
                <div class="text-5xl font-display text-gradient-gold">5y</div>
                <div><div class="text-platinum/50 text-xs tracking-widest uppercase">International Warranty</div></div>
              </div>
            </div>
          </div>
        </section>

        <!-- New arrivals -->
        <section class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-24">
          ${sectionHeading('Just Arrived', 'New In', 'The latest additions to the maison.')}
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-5">
            ${fresh.slice(0, 4).map(productCard).join('')}
          </div>
          <div class="text-center mt-10"><a href="/shop" data-link class="btn-ghost magnetic">View All</a></div>
        </section>

        <!-- Newsletter -->
        <section class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-24">
          <div class="glass-gold rounded-3xl p-12 text-center">
            <h2 class="font-display text-4xl text-diamond">Join the Inner Circle</h2>
            <p class="text-platinum/60 mt-3 max-w-lg mx-auto">Private previews, early access and a 10% welcome offer with code <span class="text-gold">LUXE10</span>.</p>
            <form id="newsletter-form" class="flex flex-col sm:flex-row gap-3 max-w-md mx-auto mt-8">
              <input type="email" required placeholder="Your email" class="field flex-1" />
              <button class="btn-gold magnetic">Subscribe</button>
            </form>
          </div>
        </section>
      `;
    },
    async mount() {
      UI.initHero3D(document.getElementById('hero-canvas'));
      UI.initReveal();
      UI.initMagnetic();
      // home categories
      try {
        const cats = await API.categoryRoots();
        document.getElementById('home-cats').innerHTML = cats.slice(0, 6).map(c => `
          <a href="/shop?category=${c.slug}" data-link class="group relative block aspect-[4/3] rounded-2xl overflow-hidden neu">
            ${c.image ? `<img src="${c.image}" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-700" alt=""/>` : `<div class="absolute inset-0 flex items-center justify-center text-platinum/10 font-display text-7xl">${c.name[0]}</div>`}
            <div class="absolute inset-0 bg-gradient-to-t from-noir via-noir/40 to-transparent z-10"></div>
            <div class="absolute bottom-0 left-0 p-6 z-20">
              <h3 class="font-display text-2xl text-diamond group-hover:text-gold transition">${c.name}</h3>
              <div class="text-xs text-platinum/60 mt-1">${c.product_count} pieces</div>
            </div>
          </a>`).join('');
        if (window.App) App.wireLinks(document.getElementById('home-cats'));
      } catch {}
      const nl = document.getElementById('newsletter-form');
      if (nl) nl.addEventListener('submit', (e) => {
        e.preventDefault();
        UI.toast('Welcome to the inner circle. Use code LUXE10.', 'success');
        nl.reset();
      });
    }
  };

  /* ============== SHOP ============== */
  Pages.shop = {
    async render(params) {
      return `
        <div class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-10">
          ${breadcrumb([{ label: 'Shop' }])}
          <div class="flex flex-col lg:flex-row gap-10">
            <aside class="lg:w-64 flex-shrink-0">
              <div class="glass rounded-2xl p-6 lg:sticky lg:top-28">
                <h3 class="font-display text-2xl text-diamond mb-4">Filters</h3>
                <div class="filter-group">
                  <div class="filter-title">Category</div>
                  <div id="filter-categories" class="space-y-2"></div>
                </div>
                <div class="filter-group">
                  <div class="filter-title">Brand</div>
                  <div id="filter-brands" class="space-y-2"></div>
                </div>
                <div class="filter-group">
                  <div class="filter-title">Price Range</div>
                  <div class="flex items-center gap-2">
                    <input id="price-min" type="number" placeholder="Min" class="field py-2" />
                    <span class="text-platinum/40">—</span>
                    <input id="price-max" type="number" placeholder="Max" class="field py-2" />
                  </div>
                </div>
                <div class="filter-group">
                  <div class="filter-title">Availability</div>
                  <label class="flex items-center gap-2 text-sm text-platinum cursor-pointer">
                    <input type="checkbox" id="filter-instock" class="accent-gold" /> In stock only
                  </label>
                </div>
                <button id="apply-filters" class="btn-gold w-full mt-4 magnetic">Apply</button>
                <button id="clear-filters" class="btn-ghost w-full mt-2 magnetic">Clear</button>
              </div>
            </aside>
            <div class="flex-1">
              <div class="flex items-center justify-between mb-6 flex-wrap gap-3">
                <div>
                  <h1 class="font-display text-4xl text-diamond">The Collection</h1>
                  <p id="result-count" class="text-platinum/50 text-sm mt-1">Loading…</p>
                </div>
                <select id="sort-select" class="field py-2 w-auto">
                  <option value="-created_at">Newest</option>
                  <option value="price">Price: Low to High</option>
                  <option value="-price">Price: High to Low</option>
                  <option value="-rating">Top Rated</option>
                  <option value="-sales_count">Best Selling</option>
                </select>
              </div>
              <div id="product-grid" class="grid grid-cols-2 lg:grid-cols-3 gap-5">${skeletonGrid(9)}</div>
              <div id="pagination-wrap"></div>
            </div>
          </div>
        </div>`;
    },
    async mount(params) {
      const state = {
        page: parseInt(params.page) || 1,
        category: params.category || '',
        brand: params.brand || '',
        search: params.q || '',
        min_price: '', max_price: '', in_stock: false,
        ordering: '-created_at',
      };
      // populate filters
      try {
        const [cats, brands] = await Promise.all([API.categories(), API.brands()]);
        document.getElementById('filter-categories').innerHTML = cats.results.map(c =>
          `<label class="flex items-center gap-2 text-sm text-platinum cursor-pointer">
             <input type="checkbox" value="${c.slug}" class="accent-gold filter-cat" ${state.category === c.slug ? 'checked' : ''}/> ${c.name} <span class="text-platinum/40 text-xs">(${c.product_count})</span>
           </label>`).join('');
        document.getElementById('filter-brands').innerHTML = brands.results.map(b =>
          `<label class="flex items-center gap-2 text-sm text-platinum cursor-pointer">
             <input type="checkbox" value="${b.slug}" class="accent-gold filter-brand" ${state.brand === b.slug ? 'checked' : ''}/> ${b.name}
           </label>`).join('');
      } catch {}

      async function load() {
        const grid = document.getElementById('product-grid');
        grid.innerHTML = skeletonGrid(6);
        const q = new URLSearchParams();
        q.set('page', state.page);
        q.set('page_size', 6);
        q.set('ordering', state.ordering);
        if (state.category) q.set('category', state.category);
        if (state.brand) q.set('brand', state.brand);
        if (state.search) q.set('search', state.search);
        if (state.min_price) q.set('min_price', state.min_price);
        if (state.max_price) q.set('max_price', state.max_price);
        if (state.in_stock) q.set('is_available', 'true');
        try {
          const data = await API.products(q.toString());
          const items = data.results || data;
          document.getElementById('result-count').textContent = `${data.count || items.length} pieces`;
          grid.innerHTML = items.length ? items.map(productCard).join('') : empty('No pieces found', 'Try adjusting your filters', '◇');
          const wrap = document.getElementById('pagination-wrap');
          const totalPages = data.total_pages || Math.ceil((data.count || items.length) / 6);
          wrap.innerHTML = pagination(state.page, totalPages);
          wrap.querySelectorAll('[data-page]').forEach(b => {
            b.addEventListener('click', () => {
              state.page = parseInt(b.dataset.page, 10);
              load();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            });
          });
          UI.initReveal(); UI.initMagnetic();
          if (window.App) App.wireLinks(grid);
        } catch (e) {
          grid.innerHTML = empty('Could not load products', e.message);
        }
      }
      document.getElementById('apply-filters').addEventListener('click', () => {
        const cat = document.querySelector('.filter-cat:checked');
        const br = document.querySelector('.filter-brand:checked');
        state.category = cat ? cat.value : '';
        state.brand = br ? br.value : '';
        state.min_price = document.getElementById('price-min').value;
        state.max_price = document.getElementById('price-max').value;
        state.in_stock = document.getElementById('filter-instock').checked;
        state.page = 1; load();
      });
      document.getElementById('clear-filters').addEventListener('click', () => {
        document.querySelectorAll('.filter-cat, .filter-brand').forEach(c => c.checked = false);
        document.getElementById('price-min').value = '';
        document.getElementById('price-max').value = '';
        document.getElementById('filter-instock').checked = false;
        Object.assign(state, { category: '', brand: '', min_price: '', max_price: '', in_stock: false, page: 1 });
        load();
      });
      document.getElementById('sort-select').addEventListener('change', (e) => {
        state.ordering = e.target.value; load();
      });
      load();
    }
  };

  /* ============== PRODUCT DETAIL ============== */
  Pages.product = {
    async render(params) {
      return `<div class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-10"><div id="pd-breadcrumb"></div><div id="pd" class="grid lg:grid-cols-2 gap-12">${skeletonGrid(2)}</div></div>`;
    },
    async mount(params) {
      const slug = params.slug;
      const el = document.getElementById('pd');
      try {
        const [product, related] = await Promise.all([
          API.product(slug), API.related(slug).catch(() => []),
        ]);
        const images = product.images && product.images.length ? product.images : [{ image: product.main_image }];
        document.getElementById('pd-breadcrumb').innerHTML = breadcrumb([{ label: 'Shop', link: '/shop' }, { label: product.name }]);
        el.innerHTML = `
          <div class="lg:col-span-1">
            <div class="grid grid-cols-1 gap-3">
              <div class="neu rounded-2xl overflow-hidden max-h-[450px] flex items-center justify-center">
                ${product.main_image ? `<img id="main-img" src="${product.main_image}" class="w-full h-full object-cover" alt="${product.name}"/>` : `<div class="text-platinum/10 font-display text-9xl">L</div>`}
              </div>
              <div class="grid grid-cols-4 gap-3">
                ${images.slice(0, 4).map((img, i) => `
                  <button class="neu rounded-lg overflow-hidden aspect-square thumb ${i === 0 ? 'ring-1 ring-gold' : ''}" data-img="${img.image}">
                    ${img.image ? `<img src="${img.image}" class="w-full h-full object-cover" alt=""/>` : ''}
                  </button>`).join('')}
              </div>
            </div>
          </div>
          <div class="lg:col-span-1">
            <div class="text-[0.7rem] tracking-[0.3em] uppercase text-gold">${product.brand || 'Maison'}</div>
            <h1 class="font-display text-4xl sm:text-5xl text-diamond mt-2">${product.name}</h1>
            <div class="flex items-center gap-3 mt-3">
              <div class="flex items-center gap-1 text-gold">${'★'.repeat(Math.round(product.rating || 5))}<span class="text-platinum/40 text-sm ml-1">${product.rating || '5.0'} (${product.review_count || 0})</span></div>
              <span class="text-platinum/40">·</span>
              <span class="text-platinum/60 text-sm">SKU: ${product.sku}</span>
            </div>
            <div class="flex items-center gap-3 mt-5">
              <span class="font-display text-4xl text-diamond">${money(product.price)}</span>
              ${product.compare_at_price ? `<span class="text-platinum/40 line-through text-xl">${money(product.compare_at_price)}</span><span class="product-badge sale">-${product.discount_percent}%</span>` : ''}
            </div>
            <p class="text-platinum/70 mt-6 leading-relaxed">${product.short_description || product.description.slice(0, 200)}</p>

            ${product.variants && product.variants.length ? `
              <div class="mt-6">
                <label class="lbl">Variant</label>
                <div class="custom-select relative" id="variant-select-wrap">
                  <button type="button" id="variant-toggle" class="field w-full text-left flex items-center justify-between">
                    <span id="variant-label">${product.variants[0].name} ${product.variants[0].price ? '— ' + money(product.variants[0].price) : ''}</span>
                    <svg class="w-4 h-4 text-gold flex-shrink-0" fill="currentColor" viewBox="0 0 16 16"><path d="M8 11L3 6h10z"/></svg>
                  </button>
                  <ul id="variant-options" class="hidden absolute left-0 right-0 top-full mt-1 bg-charcoal border border-white/10 rounded-lg overflow-hidden z-30 shadow-luxe max-h-60 overflow-y-auto">
                    ${product.variants.map((v, i) => `<li class="variant-opt px-4 py-3 text-sm cursor-pointer transition hover:bg-gold/10 hover:text-gold ${i === 0 ? 'text-gold bg-white/5' : 'text-diamond'}" data-value="${v.id}" data-price="${v.price}" data-idx="${i}">${v.name} ${v.price ? '— ' + money(v.price) : ''}</li>`).join('')}
                  </ul>
                  <input type="hidden" id="variant-select" value="${product.variants[0].id}" />
                </div>
              </div>` : ''}

            <div class="mt-6">
              <label class="lbl">Quantity</label>
              <div class="flex items-center gap-3">
                <button id="qty-minus" class="icon-btn neu rounded-lg w-11 h-11">−</button>
                <input id="qty-input" type="number" value="1" min="1" class="field w-20 text-center" />
                <button id="qty-plus" class="icon-btn neu rounded-lg w-11 h-11">+</button>
                <span class="text-xs text-platinum/50 ml-2">${product.stock} in stock</span>
              </div>
            </div>

            <div class="flex flex-col sm:flex-row gap-3 mt-8">
              <button id="add-to-cart" class="btn-gold flex-1 magnetic">Add to Cart — ${money(product.price)}</button>
              <button id="add-wishlist-p" class="btn-ghost magnetic">♡ Wishlist</button>
            </div>

            <div class="mt-8 grid grid-cols-3 gap-3 text-center">
              <div class="glass rounded-xl p-4"><div class="text-gold text-xl">🚚</div><div class="text-xs text-platinum/60 mt-1">Free Shipping</div></div>
              <div class="glass rounded-xl p-4"><div class="text-gold text-xl">↩</div><div class="text-xs text-platinum/60 mt-1">30-Day Returns</div></div>
              <div class="glass rounded-xl p-4"><div class="text-gold text-xl">cert</div><div class="text-xs text-platinum/60 mt-1">Certificate</div></div>
            </div>

            <details class="mt-6 glass rounded-xl p-4">
              <summary class="cursor-pointer text-gold text-sm tracking-widest uppercase">Description</summary>
              <p class="text-platinum/70 mt-3 text-sm leading-relaxed">${product.description}</p>
              ${product.specifications ? `<div class="mt-4 space-y-2">${Object.entries(product.specifications).map(([k,v]) => `<div class="flex justify-between text-sm border-b border-white/5 pb-2"><span class="text-platinum/50 capitalize">${k.replace(/_/g,' ')}</span><span class="text-diamond">${v}</span></div>`).join('')}</div>` : ''}
            </details>
          </div>
        `;
        // thumbs
        el.querySelectorAll('.thumb').forEach(t => t.addEventListener('click', () => {
          const img = t.dataset.img;
          const main = document.getElementById('main-img');
          if (img && main) main.src = img;
          el.querySelectorAll('.thumb').forEach(x => x.classList.remove('ring-1', 'ring-gold'));
          t.classList.add('ring-1', 'ring-gold');
        }));
        // custom variant dropdown
        const vToggle = document.getElementById('variant-toggle');
        const vOpts = document.getElementById('variant-options');
        if (vToggle && vOpts) {
          vToggle.addEventListener('click', () => vOpts.classList.toggle('hidden'));
          vOpts.querySelectorAll('.variant-opt').forEach(opt => {
            opt.addEventListener('click', () => {
              document.getElementById('variant-label').textContent = opt.textContent;
              document.getElementById('variant-select').value = opt.dataset.value;
              vOpts.querySelectorAll('.variant-opt').forEach(o => { o.classList.remove('text-gold','bg-white/5'); o.classList.add('text-diamond'); });
              opt.classList.add('text-gold','bg-white/5'); opt.classList.remove('text-diamond');
              vOpts.classList.add('hidden');
            });
          });
          document.addEventListener('click', (e) => { if (!document.getElementById('variant-select-wrap')?.contains(e.target)) vOpts.classList.add('hidden'); });
        }
        // qty
        const qi = document.getElementById('qty-input');
        document.getElementById('qty-minus').addEventListener('click', () => { qi.value = Math.max(1, +qi.value - 1); });
        document.getElementById('qty-plus').addEventListener('click', () => { qi.value = +qi.value + 1; });
        // add to cart
        document.getElementById('add-to-cart').addEventListener('click', async () => {
          if (!API.Auth.isLoggedIn) {
            App.openAuth();
            return;
          }
          const variant = document.getElementById('variant-select');
          try {
            await API.addToCart({ product_id: product.id, variant_id: variant ? variant.value : null, quantity: +qi.value });
            UI.toast('Added to cart', 'success');
            App.refreshBadges();
          } catch (e) { UI.toast(e.message, 'error'); }
        });
        document.getElementById('add-wishlist-p').addEventListener('click', async () => {
          try { await API.addToWishlist(product.id); UI.toast('Added to wishlist', 'success'); App.refreshBadges(); }
          catch (e) { UI.toast(e.message, 'error'); }
        });

        // reviews
        const reviews = await API.reviews(product.id).catch(() => ({ results: [] }));
        el.insertAdjacentHTML('beforeend', `
          <div class="lg:col-span-2 mt-16">
            ${sectionHeading('Voices', 'Reviews', `${reviews.count || 0} verified opinions`)}
            <div id="reviews-list" class="grid md:grid-cols-2 gap-4">${(reviews.results || []).map(r => `
              <div class="glass rounded-xl p-5">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-gold/20 flex items-center justify-center text-gold font-display">${(r.user.display_name||'A')[0]}</div>
                    <div><div class="text-diamond text-sm">${r.user.display_name || 'Anonymous'}</div>
                    ${r.is_verified_purchase ? '<span class="text-[0.6rem] text-green-400">✓ Verified Purchase</span>' : ''}</div>
                  </div>
                  <div class="text-gold text-sm">${'★'.repeat(r.rating)}</div>
                </div>
                <h4 class="font-display text-lg text-diamond mt-3">${r.title || 'Review'}</h4>
                <p class="text-platinum/70 text-sm mt-1">${r.body}</p>
              </div>`).join('') || '<p class="text-platinum/50">No reviews yet. Be the first.</p>'}</div>
            ${API.Auth.isLoggedIn ? `
              <div class="mt-8 glass rounded-xl p-6">
                <h4 class="font-display text-xl text-diamond mb-4">Write a Review</h4>
                <form id="review-form" class="space-y-3">
                  <select id="review-rating" class="field"><option value="5">★★★★★</option><option value="4">★★★★</option><option value="3">★★★</option><option value="2">★★</option><option value="1">★</option></select>
                  <input id="review-title" class="field" placeholder="Title" />
                  <textarea id="review-body" class="field" rows="3" placeholder="Your thoughts…"></textarea>
                  <button class="btn-gold magnetic">Submit Review</button>
                </form>
              </div>` : '<p class="text-center text-platinum/50 mt-6"><a href="#" data-auth class="text-gold">Sign in</a> to write a review.</p>'}
          </div>
          ${related.length ? `
            <div class="lg:col-span-2 mt-16">
              ${sectionHeading('You May Also Desire', 'Related Pieces')}
              <div class="grid grid-cols-2 lg:grid-cols-4 gap-5">${related.map(productCard).join('')}</div>
            </div>` : ''}
        `);
        const rf = document.getElementById('review-form');
        if (rf) rf.addEventListener('submit', async (e) => {
          e.preventDefault();
          try {
            await API.createReview({ product_id: product.id, rating: +document.getElementById('review-rating').value,
                                     title: document.getElementById('review-title').value,
                                     body: document.getElementById('review-body').value });
            UI.toast('Review submitted', 'success');
            Pages.product.mount(params);
          } catch (er) { UI.toast(er.message, 'error'); }
        });
        UI.initReveal(); UI.initMagnetic();
      } catch (e) {
        el.innerHTML = empty('Product not found', e.message);
      }
    }
  };

  /* ============== WISHLIST ============== */
  Pages.wishlist = {
    async render() {
      return `<div class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-10">
        ${breadcrumb([{ label: 'Wishlist' }])}
        <h1 class="font-display text-4xl text-diamond mb-8">Your Wishlist</h1>
        <div id="wl-grid" class="grid grid-cols-2 lg:grid-cols-4 gap-5">${skeletonGrid(4)}</div>
      </div>`;
    },
    async mount() {
      const grid = document.getElementById('wl-grid');
      try {
        const wl = await API.wishlist();
        const items = wl.items || [];
        grid.innerHTML = items.length ? items.map(i => productCard(i.product)).join('')
          : empty('Your wishlist is empty', 'Save pieces you desire here', '♡');
        grid.querySelectorAll('[data-wishlist]').forEach(b => b.classList.add('active'));
        UI.initReveal(); UI.initMagnetic();
      } catch (e) {
        grid.innerHTML = `<div class="col-span-full text-center py-20"><p class="text-platinum/60">Sign in to view your wishlist.</p><button data-auth class="btn-gold magnetic mt-4 flex items-center justify-center gap-2 mx-auto"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3-3l3-3m0 0l-3-3m3 3H9"/></svg></button></div>`;
      }
    }
  };

  /* ============== CART PAGE ============== */
  Pages.cart = {
    async render() {
      return `<div class="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-10 py-10">
        ${breadcrumb([{ label: 'Cart' }])}
        <h1 class="font-display text-4xl text-diamond mb-8">Shopping Cart</h1>
        <div id="cart-page">${skeletonGrid(2)}</div>
      </div>`;
    },
    async mount() {
      await App.renderCartPage(document.getElementById('cart-page'));
    }
  };

  /* ============== CHECKOUT ============== */
  Pages.checkout = {
    async render() {
      return `<div class="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-10 py-10">
        ${breadcrumb([{ label: 'Shop', link: '/shop' }, { label: 'Checkout' }])}
        <h1 class="font-display text-4xl text-diamond mb-8">Checkout</h1>
        <div class="flex items-center gap-3 mb-10" id="steps">
          <div class="step-dot active" data-s="1">1</div><div class="step-line"></div>
          <div class="step-dot" data-s="2">2</div><div class="step-line"></div>
          <div class="step-dot" data-s="3">3</div><div class="step-line"></div>
          <div class="step-dot" data-s="4">4</div>
        </div>
        <div id="checkout-body"></div>
      </div>`;
    },
    async mount() {
      const body = document.getElementById('checkout-body');
      let step = 1;
      const data = { shipping_address_id: null, payment_method: 'cod', customer_note: '' };

      async function render() {
        // step dots
        document.querySelectorAll('#steps .step-dot').forEach(d => {
          const s = +d.dataset.s;
          d.classList.toggle('active', s === step);
          d.classList.toggle('done', s < step);
        });
        document.querySelectorAll('#steps .step-line').forEach((l, i) => l.classList.toggle('done', i + 1 < step));

        if (step === 1) {
          if (!API.Auth.isLoggedIn) {
            body.innerHTML = `<div class="text-center py-16"><p class="text-platinum/70 mb-4">Please sign in to continue checkout.</p><button data-auth class="btn-gold magnetic flex items-center justify-center gap-2 mx-auto"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3-3l3-3m0 0l-3-3m3 3H9"/></svg></button></div>`;
            return;
          }
          const addrs = await API.addresses().catch(() => ({ results: [] }));
          const list = addrs.results || addrs;
          body.innerHTML = `
            <h2 class="font-display text-2xl text-diamond mb-5">Shipping Address</h2>
            ${list.length ? `<div class="space-y-3 mb-6">${list.map(a => `
              <label class="glass rounded-xl p-4 flex items-start gap-3 cursor-pointer block">
                <input type="radio" name="addr" value="${a.id}" class="accent-gold mt-1" ${a.is_default ? 'checked' : ''}/>
                <div><div class="text-diamond">${a.full_name}</div><div class="text-sm text-platinum/60">${a.line1}, ${a.city}, ${a.state} ${a.postal_code}, ${a.country}</div><div class="text-xs text-platinum/40">${a.phone}</div></div>
              </label>`).join('')}</div>` : '<p class="text-platinum/60 mb-4">No addresses yet. Add one:</p>'}
            <details class="glass rounded-xl p-4 mb-6"><summary class="cursor-pointer text-gold text-sm tracking-widest uppercase">+ Add new address</summary>
              <form id="new-addr" class="grid sm:grid-cols-2 gap-3 mt-4">
                <input name="full_name" class="field" placeholder="Full name" required/>
                <input name="phone" class="field" placeholder="Phone" required/>
                <input name="line1" class="field sm:col-span-2" placeholder="Address line 1" required/>
                <input name="city" class="field" placeholder="City" required/>
                <input name="state" class="field" placeholder="State" required/>
                <input name="postal_code" class="field" placeholder="Postal code" required/>
                <input name="country" class="field" placeholder="Country" value="United States" required/>
                <button class="btn-gold sm:col-span-2 magnetic">Save Address</button>
              </form>
            </details>
            <button id="next-1" class="btn-gold magnetic" ${list.length ? '' : 'disabled'}>Continue to Shipping</button>`;
          const sel = document.querySelector('input[name="addr"]:checked');
          if (sel) data.shipping_address_id = sel.value;
          document.querySelectorAll('input[name="addr"]').forEach(r => r.addEventListener('change', () => data.shipping_address_id = r.value));
          const form = document.getElementById('new-addr');
          if (form) form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(form);
            const payload = Object.fromEntries(fd);
            try {
              await API.addAddress(payload);
              UI.toast('Address added', 'success');
              render();
            } catch (er) { UI.toast(er.message, 'error'); }
          });
          document.getElementById('next-1').addEventListener('click', () => { if (data.shipping_address_id) { step = 2; render(); } else UI.toast('Select an address', 'error'); });
        } else if (step === 2) {
          body.innerHTML = `
            <h2 class="font-display text-2xl text-diamond mb-5">Shipping Method</h2>
            <div class="space-y-3">
              <label class="glass rounded-xl p-4 flex items-center gap-3 cursor-pointer block">
                <input type="radio" name="ship" value="standard" class="accent-gold" checked/>
                <div><div class="text-diamond">Standard Express</div><div class="text-sm text-platinum/60">3-5 business days · Free over ₹20,750</div></div>
              </label>
              <label class="glass rounded-xl p-4 flex items-center gap-3 cursor-pointer block">
                <input type="radio" name="ship" value="whiteglove" class="accent-gold"/>
                <div><div class="text-diamond">White Glove Delivery</div><div class="text-sm text-platinum/60">Concierge hand-delivery · ₹6,225</div></div>
              </label>
            </div>
            <div class="flex gap-3 mt-6">
              <button id="back-2" class="btn-ghost magnetic">Back</button>
              <button id="next-2" class="btn-gold magnetic">Continue to Payment</button>
            </div>`;
          document.getElementById('back-2').addEventListener('click', () => { step = 1; render(); });
          document.getElementById('next-2').addEventListener('click', () => { step = 3; render(); });
        } else if (step === 3) {
          body.innerHTML = `
            <h2 class="font-display text-2xl text-diamond mb-5">Payment Method</h2>
            <div class="grid sm:grid-cols-2 gap-3" id="pay-methods">
              ${[['razorpay','Razorpay'],['paypal','PayPal'],['gpay','Google Pay'],['paytm','Paytm'],['phonepe','PhonePe'],['cod','Cash on Delivery']].map(([v,l]) => `
                <label class="glass rounded-xl p-4 flex items-center gap-3 cursor-pointer ${v===data.payment_method?'ring-1 ring-gold':''}">
                  <input type="radio" name="pay" value="${v}" class="accent-gold" ${v===data.payment_method?'checked':''}/>
                  <span class="text-diamond">${l}</span>
                </label>`).join('')}
            </div>
            <div class="flex gap-3 mt-6">
              <button id="back-3" class="btn-ghost magnetic">Back</button>
              <button id="next-3" class="btn-gold magnetic">Review Order</button>
            </div>`;
          document.querySelectorAll('#pay-methods label').forEach(l => l.addEventListener('click', () => {
            document.querySelectorAll('#pay-methods label').forEach(x => x.classList.remove('ring-1','ring-gold'));
            l.classList.add('ring-1','ring-gold');
            data.payment_method = l.querySelector('input').value;
          }));
          document.getElementById('back-3').addEventListener('click', () => { step = 2; render(); });
          document.getElementById('next-3').addEventListener('click', () => { step = 4; render(); });
        } else if (step === 4) {
          let cart;
          try { cart = await API.cart(); } catch { cart = { items: [], total: 0 }; }
          if (!cart.items || !cart.items.length) {
            body.innerHTML = empty('Your cart is empty', 'Add pieces before checkout', '🛒');
            return;
          }
          body.innerHTML = `
            <h2 class="font-display text-2xl text-diamond mb-5">Review &amp; Place Order</h2>
            <div class="glass rounded-xl p-5 mb-5">
              ${cart.items.map(i => `<div class="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                <div class="flex items-center gap-3">
                  <div class="w-12 h-12 rounded bg-onyx flex items-center justify-center">${i.product.main_image ? `<img src="${i.product.main_image}" class="w-full h-full object-cover rounded"/>` : '<span class="text-gold">L</span>'}</div>
                  <div><div class="text-diamond text-sm">${i.product.name}</div><div class="text-xs text-platinum/50">Qty ${i.quantity}</div></div>
                </div>
                <div class="text-diamond">${money(i.line_total)}</div>
              </div>`).join('')}
            </div>
            <div class="glass rounded-xl p-5 mb-5 space-y-2 text-sm">
              <div class="flex justify-between text-platinum/70"><span>Subtotal</span><span>${money(cart.subtotal)}</span></div>
              <div class="flex justify-between text-platinum/70"><span>Discount</span><span>−${money(cart.discount)}</span></div>
              <div class="flex justify-between text-platinum/70"><span>Tax</span><span>${money(cart.tax)}</span></div>
              <div class="flex justify-between text-platinum/70"><span>Shipping</span><span>${cart.shipping == 0 ? 'Free' : money(cart.shipping)}</span></div>
              <div class="gold-divider my-2"></div>
              <div class="flex justify-between font-display text-2xl text-gold"><span>Total</span><span>${money(cart.total)}</span></div>
            </div>
            <textarea id="order-note" class="field mb-5" rows="2" placeholder="Order note (optional)"></textarea>
            <div class="flex gap-3">
              <button id="back-4" class="btn-ghost magnetic">Back</button>
              <button id="place-order" class="btn-gold magnetic">Place Order — ${money(cart.total)}</button>
            </div>`;
          document.getElementById('back-4').addEventListener('click', () => { step = 3; render(); });
          document.getElementById('place-order').addEventListener('click', async () => {
            try {
              const order = await API.createOrder({
                shipping_address_id: data.shipping_address_id,
                payment_method: data.payment_method,
                customer_note: document.getElementById('order-note').value,
              });
              // simulate payment for non-COD
              if (data.payment_method !== 'cod') {
                const pay = await API.initiatePayment({ order_id: order.id, gateway: data.payment_method });
                await API.verifyPayment({ payment_id: pay.id, gateway_payment_id: 'SIM-' + Date.now() });
              }
              step = 5;
              renderSuccess(order);
              App.refreshBadges();
            } catch (e) { UI.toast(e.message, 'error'); }
          });
        }
      }
      function renderSuccess(order) {
        document.querySelectorAll('#steps .step-dot').forEach(d => { d.classList.remove('active'); d.classList.add('done'); });
        document.querySelectorAll('#steps .step-line').forEach(l => l.classList.add('done'));
        body.innerHTML = `
          <div class="text-center py-10">
            <div class="w-20 h-20 rounded-full bg-gold/10 border border-gold flex items-center justify-center mx-auto mb-6">
              <svg class="w-10 h-10 text-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M5 13l4 4L19 7"/></svg>
            </div>
            <h2 class="font-display text-4xl text-diamond">Order Confirmed</h2>
            <p class="text-platinum/60 mt-2">Thank you. Your order <span class="text-gold">${order.order_number}</span> has been placed.</p>
            <div class="flex gap-3 justify-center mt-8">
              <a href="/dashboard" data-link class="btn-gold magnetic">Track Order</a>
              <a href="/shop" data-link class="btn-ghost magnetic">Continue Shopping</a>
            </div>
          </div>`;
      }
      render();
    }
  };

  /* ============== AUTH ============== */
  Pages.auth = {
    async render() { return ''; }, // handled via modal in app.js
    async mount() {}
  };

  /* ============== CUSTOMER DASHBOARD ============== */
  Pages.dashboard = {
    async render() {
      return `<div class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-10">
        ${breadcrumb([{ label: 'Account' }])}
        <div class="grid lg:grid-cols-[240px_1fr] gap-8">
          <aside class="glass rounded-2xl p-4 h-fit lg:sticky lg:top-28">
            <div class="text-[0.65rem] tracking-[0.3em] uppercase text-gold/70 mb-3 px-2">Account</div>
            <nav id="dash-nav" class="flex flex-col gap-1"></nav>
          </aside>
          <div id="dash-body" class="min-h-[60vh]">${skeletonGrid(2)}</div>
        </div>
      </div>`;
    },
    async mount(params) {
      if (!API.Auth.isLoggedIn) {
        const app = document.getElementById('app');
        app.innerHTML = `<div class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-10">
          <div id="dash-body" class="min-h-[60vh] flex items-center justify-center"></div>
        </div>`;
        const body = document.getElementById('dash-body');
        let authMode = 'login';
        function renderAuthForm() {
          body.innerHTML = `<div class="max-w-md mx-auto w-full">
            <div class="glass rounded-2xl p-8">
              <div class="text-center mb-6">
                <div class="font-display text-3xl text-gold tracking-widest">LUXE</div>
                <p class="text-platinum/50 text-sm mt-1" id="inline-auth-subtitle">${authMode === 'login' ? 'Sign in to your account' : 'Create your account'}</p>
              </div>
              <form id="inline-auth-form" class="space-y-3">
                <div id="inline-name-wrap" class="${authMode === 'login' ? 'hidden' : ''}">
                  <label class="lbl">Full Name</label>
                  <input name="full_name" class="field" placeholder="Your name"/>
                </div>
                <div><label class="lbl">Email</label><input name="email" type="email" required class="field" placeholder="you@maison.com"/></div>
                <div><label class="lbl">Password</label><input name="password" type="password" required class="field" placeholder="••••••••"/></div>
                <div id="inline-pass2-wrap" class="${authMode === 'login' ? 'hidden' : ''}">
                  <label class="lbl">Confirm Password</label>
                  <input name="password2" type="password" class="field" placeholder="••••••••"/>
                </div>
                <button class="btn-gold w-full magnetic flex items-center justify-center gap-2" id="inline-auth-submit">${authMode === 'login' ? '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3-3l3-3m0 0l-3-3m3 3H9"/></svg>' : '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z"/></svg>'}</button>
              </form>
              <div class="text-center mt-5 text-sm text-platinum/60">
                <span>${authMode === 'login' ? "Don't have an account?" : "Already a member?"}</span>
                <button id="inline-auth-toggle" class="text-gold hover:underline ml-1">${authMode === 'login' ? 'Sign up' : 'Sign in'}</button>
              </div>
              <div class="mt-6 p-3 rounded-lg bg-white/5 text-xs text-platinum/50 text-center">
                Demo: admin@luxe.com / admin12345 · customer@luxe.com / customer12345
              </div>
            </div>
            <div class="text-center mt-6">
              <a href="/" data-link class="text-platinum/50 hover:text-gold text-sm transition">← Back to Home</a>
            </div>
          </div>`;
          App.wireLinks(body);
          document.getElementById('inline-auth-toggle').addEventListener('click', () => {
            authMode = authMode === 'login' ? 'register' : 'login';
            renderAuthForm();
          });
          document.getElementById('inline-auth-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const payload = Object.fromEntries(fd);
            const submit = document.getElementById('inline-auth-submit');
            try {
              submit.disabled = true; submit.textContent = 'Please wait…';
              if (authMode === 'login') {
                const data = await API.login({ email: payload.email, password: payload.password });
                API.Auth.setSession(data);
                UI.toast('Welcome back, ' + (data.user.display_name || data.user.email), 'success');
                App.updateAuthUI();
                App.refreshBadges();
                if (API.Auth.isAdmin) { App.navigate('/admin/dashboard'); }
                else { App.route(); }
              } else {
                if (payload.password !== payload.password2) throw new Error('Passwords do not match');
                const data = await API.register({ email: payload.email, password: payload.password,
                                                  password2: payload.password2, full_name: payload.full_name });
                API.Auth.setSession(data);
                UI.toast('Account created successfully!', 'success');
                App.updateAuthUI();
                App.refreshBadges();
                App.navigate('/dashboard');
              }
            } catch (er) {
              UI.toast(er.message, 'error');
              submit.disabled = false; submit.innerHTML = authMode === 'login' ? '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3-3l3-3m0 0l-3-3m3 3H9"/></svg>' : '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z"/></svg>';
            }
          });
        }
        renderAuthForm();
        return;
      }
      const tab = params.tab || 'overview';
      const nav = [
        ['overview','Overview'],['orders','Orders'],['wishlist','Wishlist'],
        ['addresses','Addresses'],['notifications','Notifications'],['wallet','Wallet'],
        ['profile','Profile'],['security','Security'],
      ];
      document.getElementById('dash-nav').innerHTML = nav.map(([k,l]) =>
        `<a href="/dashboard/${k}" data-link class="dash-link px-3 py-2 rounded-lg text-sm ${tab===k?'bg-gold/10 text-gold':'text-platinum/70 hover:text-diamond'}">${l}</a>`).join('');

      const body = document.getElementById('dash-body');
      try {
        const dash = await API.customerDashboard();
        if (tab === 'overview') {
          body.innerHTML = `
            <h1 class="font-display text-3xl text-diamond mb-2">Welcome, ${API.Auth.user?.display_name || 'Guest'}</h1>
            <p class="text-platinum/60 mb-6">Here is your account at a glance.</p>
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
              ${[['Orders', dash.kpis.orders],['Total Spent', money(dash.kpis.spent)],['Active Orders', dash.kpis.pending],['Notifications', dash.kpis.unread_notifications]].map(([l,v]) => `
                <div class="glass rounded-xl p-5"><div class="text-xs text-platinum/50 tracking-widest uppercase">${l}</div><div class="font-display text-3xl text-gold mt-2">${v}</div></div>`).join('')}
            </div>
            <h2 class="font-display text-2xl text-diamond mt-10 mb-4">Recent Orders</h2>
            <div class="glass rounded-xl divide-y divide-white/5">
              ${dash.recent_orders.map(o => `<div class="p-4 flex items-center justify-between">
                <div><div class="text-diamond">${o.order_number}</div><div class="text-xs text-platinum/50">${new Date(o.created_at).toLocaleDateString()}</div></div>
                <div class="text-gold">${money(o.total)}</div><span class="text-xs px-2 py-1 rounded bg-gold/10 text-gold capitalize">${o.status}</span>
              </div>`).join('') || '<p class="p-4 text-platinum/50">No orders yet.</p>'}
            </div>`;
        } else if (tab === 'orders') {
          const orders = await API.orders();
          const list = orders.results || orders;
          body.innerHTML = `<h1 class="font-display text-3xl text-diamond mb-6">Your Orders</h1>
            <div class="space-y-3">${(list||[]).map(o => `
              <div class="glass rounded-xl p-5">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <div><div class="text-diamond font-medium">${o.order_number}</div><div class="text-xs text-platinum/50">${new Date(o.created_at).toLocaleString()}</div></div>
                  <div class="text-gold">${money(o.total)}</div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs px-2 py-1 rounded bg-gold/10 text-gold capitalize">${o.status}</span>
                    ${o.status === 'pending' || o.status === 'confirmed' ? `<button class="btn-ghost-sm cancel-order" data-id="${o.id}">Cancel</button>` : ''}
                  </div>
                </div>
                <div class="mt-3 text-sm text-platinum/60">${o.items.length} item(s)</div>
              </div>`).join('') || empty('No orders yet', 'Your purchases will appear here', '📦')}`;
          body.querySelectorAll('.cancel-order').forEach(b => b.addEventListener('click', async () => {
            try { await API.cancelOrder(b.dataset.id); UI.toast('Order cancelled', 'success'); Pages.dashboard.mount({tab:'orders'}); }
            catch (e) { UI.toast(e.message, 'error'); }
          }));
        } else if (tab === 'addresses') {
          const addrs = await API.addresses();
          const list = addrs.results || addrs;
          body.innerHTML = `<div class="flex items-center justify-between mb-6"><h1 class="font-display text-3xl text-diamond">Addresses</h1><button id="add-addr" class="btn-gold-sm btn-gold magnetic">+ Add</button></div>
            <div class="grid sm:grid-cols-2 gap-4">${(list||[]).map(a => `
              <div class="glass rounded-xl p-5"><div class="text-diamond">${a.full_name} ${a.is_default?'<span class="text-xs text-gold">★ Default</span>':''}</div>
              <div class="text-sm text-platinum/60 mt-1">${a.line1}, ${a.city}, ${a.state} ${a.postal_code}</div>
              <div class="text-xs text-platinum/40">${a.country} · ${a.phone}</div>
              <button class="btn-ghost-sm btn-ghost mt-3 del-addr" data-id="${a.id}">Remove</button></div>`).join('') || empty('No addresses','Add your first address','📍')}`;
          document.getElementById('add-addr').addEventListener('click', () => App.openAddressModal(() => Pages.dashboard.mount({tab:'addresses'})));
          body.querySelectorAll('.del-addr').forEach(b => b.addEventListener('click', async () => {
            try { await API.deleteAddress(b.dataset.id); UI.toast('Address removed','success'); Pages.dashboard.mount({tab:'addresses'}); }
            catch(e){ UI.toast(e.message,'error'); }
          }));
        } else if (tab === 'notifications') {
          const notifs = await API.notifications();
          const list = notifs.results || notifs;
          body.innerHTML = `<div class="flex items-center justify-between mb-6"><h1 class="font-display text-3xl text-diamond">Notifications</h1><button id="mark-read" class="btn-ghost-sm btn-ghost magnetic">Mark all read</button></div>
            <div class="space-y-2">${(list||[]).map(n => `
              <div class="glass rounded-xl p-4 flex items-start gap-3 ${n.is_read?'opacity-60':''}">
                <div class="w-2 h-2 rounded-full mt-2 ${n.is_read?'bg-platinum/30':'bg-gold'}"></div>
                <div class="flex-1"><div class="text-diamond">${n.title}</div><div class="text-sm text-platinum/60">${n.message}</div><div class="text-xs text-platinum/40 mt-1">${new Date(n.created_at).toLocaleString()}</div></div>
              </div>`).join('') || empty('No notifications','You are all caught up','🔔')}`;
          document.getElementById('mark-read').addEventListener('click', async () => {
            try { await API.markAllRead(); UI.toast('All marked read','success'); Pages.dashboard.mount({tab:'notifications'}); }
            catch(e){ UI.toast(e.message,'error'); }
          });
        } else if (tab === 'wallet') {
          const profile = await API.profile();
          body.innerHTML = `<h1 class="font-display text-3xl text-diamond mb-6">Wallet</h1>
            <div class="glass-gold rounded-2xl p-8"><div class="text-xs tracking-widest uppercase text-platinum/60">Wallet Balance</div><div class="font-display text-5xl text-gold mt-2">${money(profile.profile?.wallet_balance || 0)}</div></div>
            <div class="glass rounded-2xl p-6 mt-4"><div class="text-xs tracking-widest uppercase text-platinum/60">Loyalty Points</div><div class="font-display text-3xl text-diamond mt-2">${profile.profile?.loyalty_points || 0} pts</div></div>`;
        } else if (tab === 'profile') {
          const profile = await API.profile();
          body.innerHTML = `<h1 class="font-display text-3xl text-diamond mb-6">Profile</h1>
            <form id="profile-form" class="glass rounded-xl p-6 space-y-3 max-w-lg">
              <div><label class="lbl">Full Name</label><input name="full_name" class="field" value="${profile.full_name || ''}"/></div>
              <div><label class="lbl">Email</label><input class="field" value="${profile.email}" disabled/></div>
              <div><label class="lbl">Phone</label><input name="phone" class="field" value="${profile.phone || ''}"/></div>
              <button class="btn-gold magnetic">Save Changes</button>
            </form>`;
          document.getElementById('profile-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            try { await API.updateProfile(Object.fromEntries(fd)); UI.toast('Profile updated','success'); }
            catch(er){ UI.toast(er.message,'error'); }
          });
        } else if (tab === 'security') {
          body.innerHTML = `<h1 class="font-display text-3xl text-diamond mb-6">Security</h1>
            <form id="pw-form" class="glass rounded-xl p-6 space-y-3 max-w-lg">
              <div><label class="lbl">Current Password</label><input name="old_password" type="password" class="field" required/></div>
              <div><label class="lbl">New Password</label><input name="new_password" type="password" class="field" required/></div>
              <button class="btn-gold magnetic">Change Password</button>
            </form>`;
          document.getElementById('pw-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            try { await API.changePassword(Object.fromEntries(fd)); UI.toast('Password changed','success'); e.target.reset(); }
            catch(er){ UI.toast(er.message,'error'); }
          });
        } else if (tab === 'wishlist') {
          await Pages.wishlist.mount();
        }
      } catch (e) {
        body.innerHTML = empty('Could not load dashboard', e.message);
      }
    }
  };

  /* ============== ADMIN DASHBOARD ============== */
  Pages.admin = {
    async render() {
      const user = API.Auth.user || {};
      return `<div class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-10">
        ${breadcrumb([{ label: 'Admin' }])}
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 class="font-display text-4xl text-diamond">Maison Control</h1>
            <p class="text-platinum/50 text-sm mt-1">Signed in as <span class="text-gold">${user.email || 'admin'}</span> · ${user.role || 'admin'}</p>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <a href="/admin/products/product/" target="_blank" rel="noopener" class="btn-ghost-sm btn-ghost magnetic">📦 Edit Products</a>
            <a href="/admin/orders/order/" target="_blank" rel="noopener" class="btn-ghost-sm btn-ghost magnetic">🧾 Orders</a>
            <a href="/admin/accounts/user/" target="_blank" rel="noopener" class="btn-ghost-sm btn-ghost magnetic">👥 Customers</a>
            <a href="/admin/orders/coupon/" target="_blank" rel="noopener" class="btn-ghost-sm btn-ghost magnetic">🏷️ Coupons</a>
            <a href="/admin/" target="_blank" rel="noopener" class="btn-ghost-sm btn-ghost magnetic">⚙️ Django Admin</a>
            <button id="admin-logout" class="btn-gold-sm btn-gold magnetic">⏻ Logout</button>
          </div>
        </div>
        <div id="admin-body">${skeletonGrid(4)}</div>
      </div>`;
    },
    async mount() {
      // Logout handler
      const logoutBtn = document.getElementById('admin-logout');
      if (logoutBtn) logoutBtn.addEventListener('click', async () => {
        try { await API.logout(); } catch {}
        API.Auth.clear();
        UI.toast('Logged out', 'success');
        App.updateAuthUI();
        setTimeout(() => App.navigate('/'), 600);
      });

      if (!API.Auth.isAdmin) {
        document.getElementById('admin-body').innerHTML = `<div class="text-center py-20"><p class="text-platinum/60">Admin access required.</p><p class="text-xs text-platinum/40 mt-2">Sign in as admin@luxe.com / admin12345</p><button data-auth class="btn-gold magnetic mt-6 flex items-center justify-center gap-2 mx-auto"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3-3l3-3m0 0l-3-3m3 3H9"/></svg></button></div>`;
        App.wireLinks(document.getElementById('admin-body'));
        return;
      }
      const body = document.getElementById('admin-body');
      try {
        const [dash, rev, sales, users, inv, top] = await Promise.all([
          API.adminDashboard(), API.analyticsRevenue(14), API.analyticsSales(14),
          API.analyticsUsers(14), API.analyticsInventory(), API.analyticsTop(),
        ]);
        body.innerHTML = `
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            ${[['Revenue', money(dash.kpis.revenue)],['Orders', dash.kpis.orders],['Products', dash.kpis.products],['Low Stock', dash.kpis.low_stock]].map(([l,v]) => `
              <div class="glass rounded-xl p-5"><div class="text-xs text-platinum/50 tracking-widest uppercase">${l}</div><div class="font-display text-3xl text-gold mt-2">${v}</div></div>`).join('')}
          </div>
          <div class="grid lg:grid-cols-2 gap-6 mb-8">
            <div class="glass rounded-xl p-6"><h3 class="font-display text-xl text-diamond mb-4">Revenue (14d)</h3>${barChart(rev.values, rev.labels.map(l => l.slice(5)))}</div>
            <div class="glass rounded-xl p-6"><h3 class="font-display text-xl text-diamond mb-4">Orders (14d)</h3>${barChart(sales.values, sales.labels.map(l => l.slice(5)), {color:'#e6c878'})}</div>
            <div class="glass rounded-xl p-6"><h3 class="font-display text-xl text-diamond mb-4">User Growth</h3>${barChart(users.values, users.labels.map(l => l.slice(5)), {color:'#9a7b2e'})}</div>
            <div class="glass rounded-xl p-6"><h3 class="font-display text-xl text-diamond mb-4">Top Products</h3>
              <div class="space-y-2">${top.map(t => `<div class="flex justify-between text-sm"><span class="text-diamond">${t.name}</span><span class="text-gold">${t.qty} sold</span></div>`).join('')}</div>
            </div>
          </div>
          <div class="glass rounded-xl p-6">
            <h3 class="font-display text-xl text-diamond mb-4">Recent Orders</h3>
            <div class="overflow-x-auto"><table class="w-full text-sm">
              <thead><tr class="text-platinum/50 text-xs uppercase tracking-widest"><th class="text-left pb-3">Order</th><th class="text-left pb-3">Customer</th><th class="text-right pb-3">Total</th><th class="text-right pb-3">Status</th></tr></thead>
              <tbody>${dash.recent_orders.map(o => `<tr class="border-t border-white/5">
                <td class="py-3 text-diamond">${o.order_number}</td><td class="text-platinum/70">${o.customer}</td>
                <td class="text-right text-gold">${money(o.total)}</td><td class="text-right"><span class="text-xs px-2 py-1 rounded bg-gold/10 text-gold capitalize">${o.status}</span></td>
              </tr>`).join('')}</tbody>
            </table></div>
          </div>`;
        UI.initReveal();
      } catch (e) {
        body.innerHTML = empty('Could not load admin data', e.message);
      }
    }
  };

  /* ============== BLOG ============== */
  Pages.blog = {
    async render() {
      return `<div class="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-10 py-10">
        ${breadcrumb([{ label: 'Journal' }])}
        <h1 class="font-display text-5xl text-diamond mb-2">The Journal</h1>
        <p class="text-platinum/60 mb-10">Stories of craft, provenance and desire.</p>
        <div id="blog-grid" class="grid md:grid-cols-2 gap-8">${skeletonGrid(4)}</div>
        <div id="blog-pagination"></div>
      </div>`;
    },
    async mount(params) {
      const page = parseInt(params.page) || 1;
      const grid = document.getElementById('blog-grid');
      try {
        const data = await API.blogPosts(`page=${page}`);
        const posts = data.results || data;
        grid.innerHTML = posts.length ? posts.map(p => `
          <article class="group cursor-pointer" data-blog="${p.slug}">
            <div class="aspect-[16/10] rounded-2xl overflow-hidden neu mb-4 flex items-center justify-center">
              ${p.cover_image ? `<img src="${p.cover_image}" class="w-full h-full object-cover group-hover:scale-105 transition duration-700" alt="${p.title}"/>` : `<div class="font-display text-7xl text-platinum/10">L</div>`}
            </div>
            <div class="text-[0.65rem] tracking-[0.3em] uppercase text-gold">${p.category || 'Editorial'}</div>
            <h2 class="font-display text-2xl text-diamond mt-2 group-hover:text-gold transition">${p.title}</h2>
            <p class="text-platinum/60 mt-2 line-clamp-2">${p.excerpt}</p>
            <div class="text-xs text-platinum/40 mt-3">${p.reading_time_minutes} min read · ${p.views} views</div>
          </article>`).join('') : empty('No articles yet');
        grid.querySelectorAll('[data-blog]').forEach(a => a.addEventListener('click', () => App.navigate(`/blog/${a.dataset.blog}`)));
        const pagWrap = document.getElementById('blog-pagination');
        pagWrap.innerHTML = pagination(page, Math.ceil((data.count||posts.length)/12));
        pagWrap.querySelectorAll('[data-page]').forEach(b => {
          b.addEventListener('click', () => App.navigate(`/blog?page=${b.dataset.page}`));
        });
      } catch (e) { grid.innerHTML = empty('Could not load journal', e.message); }
    }
  };

  Pages.blogDetail = {
    async render(params) {
      return `<div class="mx-auto max-w-[800px] px-4 sm:px-6 lg:px-10 py-10"><div id="bd">${skeletonGrid(1)}</div></div>`;
    },
    async mount(params) {
      const el = document.getElementById('bd');
      try {
        const post = await API.blogPost(params.slug);
        const comments = await API.blogComments(params.slug).catch(() => []);
        el.innerHTML = `
          ${breadcrumb([{ label: 'Journal', link: '/blog' }, { label: post.title }])}
          <div class="text-[0.65rem] tracking-[0.3em] uppercase text-gold">${post.category?.name || 'Editorial'}</div>
          <h1 class="font-display text-4xl sm:text-5xl text-diamond mt-3 leading-tight">${post.title}</h1>
          <div class="text-sm text-platinum/50 mt-4">${post.reading_time_minutes} min read · ${post.views} views</div>
          ${post.cover_image ? `<div class="aspect-[16/9] rounded-2xl overflow-hidden neu my-8"><img src="${post.cover_image}" class="w-full h-full object-cover" alt=""/></div>` : ''}
          <div class="prose prose-invert max-w-none text-platinum/80 leading-relaxed whitespace-pre-wrap text-lg">${post.content}</div>
          <div class="gold-divider my-10"></div>
          <h3 class="font-display text-2xl text-diamond mb-5">Comments (${comments.length})</h3>
          <div class="space-y-4 mb-8">${comments.map(c => `
            <div class="glass rounded-xl p-4"><div class="text-diamond text-sm">${c.user?.display_name || c.name || 'Guest'}</div>
            <div class="text-xs text-platinum/40 mb-2">${new Date(c.created_at).toLocaleString()}</div>
            <p class="text-platinum/70 text-sm">${c.body}</p></div>`).join('') || '<p class="text-platinum/50">No comments yet.</p>'}</div>
          ${API.Auth.isLoggedIn ? `<form id="cmt-form" class="glass rounded-xl p-4 space-y-3">
            <textarea id="cmt-body" class="field" rows="2" placeholder="Add a comment…"></textarea>
            <button class="btn-gold-sm btn-gold magnetic">Post Comment</button>
          </form>` : '<p class="text-platinum/50"><a href="#" data-auth class="text-gold">Sign in</a> to comment.</p>'}
        `;
        const f = document.getElementById('cmt-form');
        if (f) f.addEventListener('submit', async (e) => {
          e.preventDefault();
          try { await API.addComment(params.slug, { body: document.getElementById('cmt-body').value }); UI.toast('Comment posted','success'); Pages.blogDetail.mount(params); }
          catch(er){ UI.toast(er.message,'error'); }
        });
      } catch (e) { el.innerHTML = empty('Article not found', e.message); }
    }
  };

  /* ============== STATIC PAGES ============== */
  Pages.static = {
    async render(params) {
      const slug = params.slug;
      const content = {
        about: { title: 'Our Maison', body: 'Founded on the principle that true luxury is timeless, LUXE curates objects of enduring desire. Each piece is conceived in limited numbers, crafted by hand, and presented with a certificate of authenticity. We believe luxury is not a price — it is a discipline.' },
        contact: { title: 'Contact', body: 'Concierge available 24/7. Reach our atelier at concierge@luxe.com or +1 (555) 0142. For bespoke inquiries, please schedule a private consultation with our master artisans. We aim to respond to all correspondence within one business day.' },
        faq: { title: 'Frequently Asked', body: 'Everything you need to know about shipping, returns, authentication and care. Do you ship internationally? Yes, we offer secure, insured delivery worldwide. How do I authenticate my purchase? Every item arrives with a unique certificate of authenticity and serial number registered in our global database. What is your warranty? We provide a comprehensive 5-year international warranty on all timepieces and a lifetime guarantee on fine jewelry craftsmanship.' },
        shipping: { title: 'Shipping', body: 'We offer complimentary expedited shipping on all orders over ₹20,750. Each piece is meticulously packaged in our signature unboxing experience. Deliveries are fully insured and require a signature upon receipt. Standard delivery typically takes 3-5 business days, while white-glove service is available for bespoke pieces.' },
        returns: { title: 'Returns', body: 'We accept returns within 30 days of delivery for a full refund or exchange. Items must be in their original, unworn condition with all tags and certificates attached. Please contact our concierge to initiate a return and receive a complimentary return shipping label. Custom and engraved pieces are final sale.' },
        privacy: { title: 'Privacy Policy', body: 'We protect your data with the same discretion we apply to our craft. We collect only what is necessary to fulfill your orders and enhance your experience. Your personal information is encrypted and never sold to third parties. You may request deletion of your account and data at any time by contacting our privacy team.' },
        terms: { title: 'Terms & Conditions', body: 'The terms governing your use of the LUXE maison and its services. By accessing this site, you agree to comply with our conditions of sale. All prices are subject to change without notice. We reserve the right to refuse service or cancel orders at our discretion. Intellectual property on this site is owned by LUXE Maison and may not be reproduced without permission.' },
        collections: { title: 'Collections', body: 'Curated capsules, each telling a story of a season, a muse, or a material.' },
        categories: { title: 'Categories', body: 'Browse the maison by category of desire.' },
        brands: { title: 'Maisons', body: 'The houses we represent — each a paragon of its craft.' },
      }[slug] || { title: 'Page', body: 'Content coming soon. We are continually refining our digital atelier.' };
      if (slug === 'categories') return Pages.static.categories();
      if (slug === 'brands') return Pages.static.brands();
      if (slug === 'collections') return Pages.static.collections();
      return `
        <div class="mx-auto max-w-[900px] px-4 sm:px-6 lg:px-10 py-20">
          ${breadcrumb([{ label: content.title }])}
          <h1 class="font-display text-5xl text-diamond mb-6 reveal">${content.title}</h1>
          <div class="gold-divider mb-8"></div>
          <p class="text-platinum/70 text-lg leading-relaxed reveal">${content.body}</p>
          <div class="mt-12 reveal"><a href="/shop" data-link class="btn-gold magnetic">Explore the Collection</a></div>
        </div>`;
    },
    async categories() {
      const cats = await API.categoryRoots().catch(() => []);
      return `<div class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-10">
        ${breadcrumb([{ label: 'Categories' }])}
        ${sectionHeading('Browse', 'All Categories', 'Explore the maison by category.')}
        <div class="grid grid-cols-2 lg:grid-cols-3 gap-5">
          ${cats.map(c => `<a href="/shop?category=${c.slug}" data-link class="group relative block aspect-[4/3] rounded-2xl overflow-hidden neu">
            ${c.image ? `<img src="${c.image}" class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-700" alt=""/>` : `<div class="absolute inset-0 flex items-center justify-center text-platinum/10 font-display text-8xl">${c.name[0]}</div>`}
            <div class="absolute inset-0 bg-gradient-to-t from-noir via-noir/40 to-transparent z-10"></div>
            <div class="absolute bottom-0 left-0 p-6 z-20"><h3 class="font-display text-2xl text-diamond group-hover:text-gold transition">${c.name}</h3><div class="text-xs text-platinum/60 mt-1">${c.product_count} pieces</div></div>
          </a>`).join('')}
        </div></div>`;
    },
    async brands() {
      const data = await API.brands().catch(() => ({ results: [] }));
      const brands = data.results || data;
      return `<div class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-10">
        ${breadcrumb([{ label: 'Maisons' }])}
        ${sectionHeading('Houses', 'The Maisons', 'Each a paragon of its craft.')}
        <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          ${brands.map(b => `<a href="/shop?brand=${b.slug}" data-link class="glass rounded-2xl p-8 group hover:border-gold/30 transition">
            <div class="font-display text-3xl text-diamond group-hover:text-gold transition">${b.name}</div>
            <div class="text-xs text-platinum/50 mt-1">${b.country}</div>
            <p class="text-platinum/60 text-sm mt-3 line-clamp-2">${b.description}</p>
            <div class="text-xs text-gold mt-3">${b.product_count} pieces</div>
          </a>`).join('')}
        </div></div>`;
    },
    async collections() {
      const banners = await API.banners().catch(() => []);
      const [featured, trending] = await Promise.all([API.featured().catch(()=>[]), API.trending().catch(()=>[])]);
      return `<div class="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-10 py-10">
        ${breadcrumb([{ label: 'Collections' }])}
        ${sectionHeading('Capsules', 'Curated Collections', 'Each telling a story.')}
        <div class="grid lg:grid-cols-2 gap-5 mb-16">
          ${banners.filter(b=>b.placement!=='hero').map(b => `<a href="${b.cta_link||'/shop'}" data-link class="group relative block aspect-[16/10] rounded-2xl overflow-hidden neu">
            <div class="absolute inset-0 bg-gradient-to-t from-noir via-noir/50 to-transparent z-10"></div>
            <div class="absolute inset-0 flex items-center justify-center text-platinum/10 font-display text-9xl">◆</div>
            <div class="absolute bottom-0 left-0 p-8 z-20"><h3 class="font-display text-3xl text-diamond group-hover:text-gold transition">${b.title}</h3><p class="text-platinum/60 mt-1">${b.subtitle}</p><div class="mt-3 text-gold text-sm tracking-widest uppercase">${b.cta_text} →</div></div>
          </a>`).join('')}
        </div>
        ${sectionHeading('Featured', 'From the Capsules')}
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-5">${featured.slice(0,4).map(productCard).join('')}</div>
      </div>`;
    },
    async mount() { UI.initReveal(); UI.initMagnetic(); }
  };

  global.Pages = Pages;
})(window);
