/* ============================================================
   LUXE — Reusable UI Components (vanilla JS)
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------- Toast ---------- */
  function toast(message, type = 'info', duration = 3500) {
    const wrap = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity .4s, transform .4s';
      el.style.opacity = '0';
      el.style.transform = 'translateX(120%)';
      setTimeout(() => el.remove(), 400);
    }, duration);
  }

  /* ---------- Modal ---------- */
  function modal(contentHTML, { onClose } = {}) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal-card p-8">
        <button class="icon-btn absolute top-4 right-4 modal-x" aria-label="Close">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
        ${contentHTML}
      </div>`;
    const close = () => {
      root.innerHTML = '';
      document.body.classList.remove('no-scroll');
      if (onClose) onClose();
    };
    root.querySelector('.modal-backdrop').addEventListener('click', close);
    root.querySelector('.modal-x').addEventListener('click', close);
    document.body.classList.add('no-scroll');
    return { root, close };
  }

  /* ---------- Skeleton ---------- */
  function skeletonGrid(count = 8) {
    let html = '';
    for (let i = 0; i < count; i++) {
      html += `
        <div class="product-card p-3">
          <div class="skeleton w-full" style="aspect-ratio:4/5;border-radius:0.75rem"></div>
          <div class="skeleton h-4 w-3/4 mt-4 rounded"></div>
          <div class="skeleton h-4 w-1/3 mt-2 rounded"></div>
        </div>`;
    }
    return html;
  }

  /* ---------- Money ---------- */
  function money(v) {
    const exchangeRate = 83;
    const n = Number(v || 0) * exchangeRate;
    return '₹' + n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 });
  }

  /* ---------- Product Card ---------- */
  function productCard(p) {
    const badge = p.discount_percent > 0
      ? `<span class="product-badge sale">-${p.discount_percent}%</span>`
      : p.is_new ? `<span class="product-badge new">New</span>`
      : p.is_featured ? `<span class="product-badge">Featured</span>` : '';
    const compare = p.compare_at_price ? `<span class="text-platinum/40 line-through text-sm">${money(p.compare_at_price)}</span>` : '';
    return `
      <article class="product-card group" data-product-slug="${p.slug}">
        <div class="img-wrap">
          ${badge}
          <button class="wishlist-toggle" data-wishlist="${p.id}" aria-label="Wishlist">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="1.5" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
          </button>
          ${p.main_image
            ? `<img src="${p.main_image}" alt="${p.name}" loading="lazy" />`
            : `<div class="w-full h-full flex items-center justify-center text-platinum/20 font-display text-6xl">L</div>`}
        </div>
        <div class="p-4">
          <div class="text-[0.65rem] tracking-[0.2em] uppercase text-gold/80">${p.brand || 'Maison'}</div>
          <h3 class="font-display text-lg mt-1 text-diamond line-clamp-2">${p.name}</h3>
          <div class="mt-2 flex items-center gap-2">
            <span class="text-diamond font-medium">${money(p.price)}</span>
            ${compare}
          </div>
          <div class="mt-1 flex items-center gap-1 text-xs text-platinum/60">
            <svg class="w-3 h-3 text-gold" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
            ${p.rating || '5.0'} <span class="opacity-50">(${p.review_count || 0})</span>
          </div>
          <button class="btn-gold-sm btn-gold w-full mt-4 quick-add" data-add="${p.id}">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
            Add to Cart
          </button>
        </div>
      </article>`;
  }

  /* ---------- Pagination ---------- */
  function pagination(page, totalPages) {
    if (totalPages <= 1) return '';
    let buttons = '';
    buttons += `<button class="page-btn" ${page <= 1 ? 'disabled' : ''} data-page="${page - 1}">‹</button>`;
    const around = 1;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= page - around && i <= page + around)) {
        buttons += `<button class="page-btn ${i === page ? 'active' : ''}" data-page="${i}">${i}</button>`;
      } else if (i === page - around - 1 || i === page + around + 1) {
        buttons += `<span class="page-btn" style="border:none;cursor:default">…</span>`;
      }
    }
    buttons += `<button class="page-btn" ${page >= totalPages ? 'disabled' : ''} data-page="${page + 1}">›</button>`;
    return `<div class="flex items-center justify-center gap-2 mt-10 flex-wrap">${buttons}</div>`;
  }

  /* ---------- Breadcrumb ---------- */
  function breadcrumb(items) {
    return `<nav class="flex items-center gap-2 text-xs tracking-widest uppercase text-platinum/50 mb-8">
      <a href="/" data-link class="hover:text-gold">Home</a>
      ${items.map(i => `<span class="opacity-30">/</span>${i.link
        ? `<a href="${i.link}" data-link class="hover:text-gold">${i.label}</a>`
        : `<span class="text-gold">${i.label}</span>`}`).join('')}
    </nav>`;
  }

  /* ---------- Empty state ---------- */
  function empty(title, subtitle = '', icon = '◇') {
    return `<div class="text-center py-20">
      <div class="text-6xl text-gold/30 mb-4">${icon}</div>
      <h3 class="font-display text-2xl text-diamond">${title}</h3>
      ${subtitle ? `<p class="text-platinum/50 mt-2">${subtitle}</p>` : ''}
    </div>`;
  }

  /* ---------- Section heading ---------- */
  function sectionHeading(eyebrow, title, subtitle = '') {
    return `<div class="text-center mb-12 reveal">
      ${eyebrow ? `<div class="text-[0.7rem] tracking-[0.4em] uppercase text-gold mb-3">${eyebrow}</div>` : ''}
      <h2 class="font-display text-4xl sm:text-5xl text-diamond">${title}</h2>
      ${subtitle ? `<p class="text-platinum/60 mt-4 max-w-xl mx-auto">${subtitle}</p>` : ''}
    </div>`;
  }

  /* ---------- Magnetic buttons ---------- */
  function initMagnetic() {
    document.querySelectorAll('.magnetic, .btn-gold, .btn-ghost').forEach(el => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal, .text-reveal').forEach(el => io.observe(el));
  }

  /* ---------- Hero 3D (Three.js) ---------- */
  function initHero3D(canvas) {
    if (!canvas || typeof THREE === 'undefined') return;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0a0a, 0.08);

    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 6);

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.15);
    scene.add(ambient);
    const key = new THREE.PointLight(0xc9a24b, 2.5, 30);
    key.position.set(4, 3, 5); scene.add(key);
    const fill = new THREE.PointLight(0xe6c878, 1.5, 30);
    fill.position.set(-5, -2, 3); scene.add(fill);
    const rim = new THREE.PointLight(0xffffff, 1, 20);
    rim.position.set(0, 5, -5); scene.add(rim);

    // central jewel — faceted icosahedron in gold
    const geo = new THREE.IcosahedronGeometry(1.6, 0);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xc9a24b, metalness: 0.95, roughness: 0.15,
      flatShading: true, emissive: 0x3a2a08, emissiveIntensity: 0.4,
    });
    const jewel = new THREE.Mesh(geo, mat);
    scene.add(jewel);

    // wireframe outer shell
    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.4, 0),
      new THREE.MeshBasicMaterial({ color: 0xc9a24b, wireframe: true, transparent: true, opacity: 0.15 })
    );
    scene.add(wire);

    // particle field
    const pcount = 400;
    const pgeo = new THREE.BufferGeometry();
    const pos = new Float32Array(pcount * 3);
    for (let i = 0; i < pcount; i++) {
      pos[i*3] = (Math.random() - 0.5) * 30;
      pos[i*3+1] = (Math.random() - 0.5) * 30;
      pos[i*3+2] = (Math.random() - 0.5) * 30;
    }
    pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const particles = new THREE.Points(pgeo, new THREE.PointsMaterial({
      color: 0xe6c878, size: 0.04, transparent: true, opacity: 0.6,
    }));
    scene.add(particles);

    // floating rings
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.8 + i * 0.4, 0.012, 8, 100),
        new THREE.MeshBasicMaterial({ color: 0xc9a24b, transparent: true, opacity: 0.3 - i * 0.07 })
      );
      ring.rotation.x = Math.random() * Math.PI;
      ring.rotation.y = Math.random() * Math.PI;
      scene.add(ring);
      rings.push(ring);
    }

    // mouse tracking
    let targetX = 0, targetY = 0;
    document.addEventListener('mousemove', (e) => {
      targetX = (e.clientX / window.innerWidth - 0.5);
      targetY = (e.clientY / window.innerHeight - 0.5);
    });

    let t = 0;
    function animate() {
      requestAnimationFrame(animate);
      t += 0.005;
      jewel.rotation.x += 0.003;
      jewel.rotation.y += 0.005;
      wire.rotation.x -= 0.001;
      wire.rotation.y -= 0.002;
      particles.rotation.y += 0.0005;
      rings.forEach((r, i) => {
        r.rotation.x += 0.002 + i * 0.001;
        r.rotation.z += 0.001 + i * 0.0005;
      });
      // dynamic camera
      camera.position.x += (targetX * 2 - camera.position.x) * 0.05;
      camera.position.y += (-targetY * 2 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);
      // pulsing glow
      key.intensity = 2.5 + Math.sin(t * 4) * 0.6;
      renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
    return { scene, camera, renderer };
  }

  /* ---------- Simple bar chart (canvas-free, div-based) ---------- */
  function barChart(values, labels, opts = {}) {
    const max = Math.max(...values, 1);
    const color = opts.color || 'var(--gold)';
    return `<div class="flex items-end gap-1 h-48">
      ${values.map((v, i) => `
        <div class="flex-1 flex flex-col items-center justify-end gap-1 group">
          <div class="text-[0.6rem] text-platinum/50 opacity-0 group-hover:opacity-100 transition">${v}</div>
          <div class="chart-bar w-full rounded-t" style="height:${(v / max) * 100}%;background:${color};min-height:2px"></div>
          <div class="text-[0.55rem] text-platinum/40 -rotate-45 origin-top whitespace-nowrap">${labels[i] || ''}</div>
        </div>`).join('')}
    </div>`;
  }

  global.UI = {
    toast, modal, skeletonGrid, money, productCard, pagination,
    breadcrumb, empty, sectionHeading, initMagnetic,
    initReveal, initHero3D, barChart,
  };
})(window);
