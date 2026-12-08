/* =====================================================================
   APP — motion, scroll choreography, configurator, timeline, PDF.
   ===================================================================== */
(function () {
  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, SplitText);
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const C = SITE.currency, money = n => C + Math.round(n).toLocaleString('en-US');
  const S = window.SCENE_STATE || {};
  const today = new Date();
  $('#today').textContent = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  $('#yr').textContent = today.getFullYear();
  document.documentElement.classList.add('js');

  /* =========================================================
     1. BACKGROUND — color per chapter + flowing line field
     ========================================================= */
  const BG = { hero: '#07090C', what: '#07090C', process: '#07090C', timeline: '#07090C', packages: '#07090C', build: '#07090C', terms: '#07090C', cta: '#07090C' };
  const bg = $('#bg'), bctx = bg.getContext('2d');
  let bw, bh, bdpr, vel = 0, lastY = scrollY, mx = -9999, my = -9999, gx = -9999, gy = -9999;
  function bgSize() { bdpr = Math.min(devicePixelRatio || 1, 2); bw = innerWidth; bh = innerHeight; bg.width = bw * bdpr; bg.height = bh * bdpr; bctx.setTransform(bdpr, 0, 0, bdpr, 0, 0); }
  bgSize(); addEventListener('resize', bgSize);
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
  // animated background: drifting aurora glows + a particle network + a faint dot grid
  const AUR = [
    { c: '77,159,255', a: 0.16, r: 0.55, sx: 0.00011, sy: 0.00007, ox: 0.78, oy: 0.18, ax: 0.18, ay: 0.14 },
    { c: '99,102,241', a: 0.12, r: 0.5,  sx: 0.00008, sy: 0.00012, ox: 0.15, oy: 0.65, ax: 0.16, ay: 0.2 },
    { c: '34,211,238', a: 0.09, r: 0.42, sx: 0.00013, sy: 0.00009, ox: 0.55, oy: 0.95, ax: 0.25, ay: 0.12 }
  ];
  let NODES = [];
  function seedNodes() {
    const n = bw < 760 ? 26 : Math.min(80, Math.round(bw * bh / 19000));
    NODES = Array.from({ length: n }, () => ({ x: Math.random() * bw, y: Math.random() * bh, vx: (Math.random() - 0.5) * 0.22, vy: (Math.random() - 0.5) * 0.22, r: 0.8 + Math.random() * 1.2 }));
  }
  seedNodes(); addEventListener('resize', seedNodes);
  // circuit traces with light pulses, drifting code glyphs, faint static grain
  let TRACES = [], GLYPHS = [];
  const glowDot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(190,225,255,1)'); r.addColorStop(0.3, 'rgba(77,159,255,.6)'); r.addColorStop(1, 'rgba(77,159,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return c; })();
  const NOISE = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), d = g.createImageData(160, 160);
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() < 0.5 ? 10 : 0; } g.putImageData(d, 0, 0); return c; });
  const GL = ['0x4D', '</>', '{ }', '01', '10', '=>', '#', 'fn()', '&&', '[]', '0b1', 'npm', 'git', 'css', '200', 'ok', ';'];
  function seedTech() {
    const n = bw < 760 ? 6 : 14, step = 34;
    TRACES = Array.from({ length: n }, () => {
      let x = Math.round(Math.random() * bw / step) * step + step / 2, y = Math.round(Math.random() * bh / step) * step + step / 2;
      const pts = [[x, y]]; let horiz = Math.random() < 0.5;
      for (let k = 0; k < 4 + Math.floor(Math.random() * 4); k++) { const len = step * (2 + Math.floor(Math.random() * 5)) * (Math.random() < 0.5 ? -1 : 1); if (horiz) x += len; else y += len; pts.push([x, y]); horiz = !horiz; }
      let L = 0; const seg = []; for (let k = 1; k < pts.length; k++) { const l = Math.abs(pts[k][0] - pts[k - 1][0]) + Math.abs(pts[k][1] - pts[k - 1][1]); seg.push(l); L += l; }
      return { pts, seg, L, t: Math.random(), sp: 0.04 + Math.random() * 0.06 };
    });
    GLYPHS = Array.from({ length: bw < 760 ? 10 : 26 }, () => ({ x: Math.random() * bw, y: Math.random() * bh, vy: 0.12 + Math.random() * 0.25, s: GL[Math.floor(Math.random() * GL.length)], a: 0.06 + Math.random() * 0.12 }));
  }
  seedTech(); addEventListener('resize', seedTech);
  function pointOn(tr, d) { let k = 0; while (k < tr.seg.length && d > tr.seg[k]) { d -= tr.seg[k]; k++; } if (k >= tr.seg.length) return tr.pts[tr.pts.length - 1]; const a = tr.pts[k], b = tr.pts[k + 1], f = d / tr.seg[k]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
  let noiseF = 0;
  function drawTech(t) {
    // traces
    bctx.lineWidth = 1; bctx.strokeStyle = 'rgba(77,159,255,0.08)';
    for (const tr of TRACES) {
      bctx.beginPath(); tr.pts.forEach(([x, y], i) => i ? bctx.lineTo(x, y) : bctx.moveTo(x, y)); bctx.stroke();
      const e = tr.pts[tr.pts.length - 1]; bctx.fillStyle = 'rgba(77,159,255,0.18)'; bctx.fillRect(tr.pts[0][0] - 2, tr.pts[0][1] - 2, 4, 4); bctx.fillRect(e[0] - 2, e[1] - 2, 4, 4);
      if (!reduce) tr.t = (tr.t + tr.sp * 0.016) % 1;
      const d = tr.t * tr.L;
      for (let q = 0; q < 5; q++) { const [px, py] = pointOn(tr, Math.max(0, d - q * 7)); bctx.globalAlpha = 1 - q / 5; bctx.drawImage(glowDot, px - 8, py - 8, 16, 16); }
      bctx.globalAlpha = 1;
    }
    // code glyphs drifting up
    bctx.font = '11px "Geist Mono", ui-monospace, monospace';
    for (const g of GLYPHS) {
      if (!reduce) { g.y -= g.vy; if (g.y < -20) { g.y = bh + 20; g.x = Math.random() * bw; g.s = GL[Math.floor(Math.random() * GL.length)]; } }
      bctx.fillStyle = `rgba(140,194,255,${g.a})`; bctx.fillText(g.s, g.x, g.y);
    }
    // faint static grain + a slow scan band
    if (!reduce) noiseF = (noiseF + 1) % 9;
    const nz = NOISE[Math.floor(noiseF / 3)], ox = (noiseF * 37) % 160, oy = (noiseF * 53) % 160;
    for (let y = -oy; y < bh; y += 160) for (let x = -ox; x < bw; x += 160) bctx.drawImage(nz, x, y);
    const sy = ((t * 0.00006) % 1.2 - 0.1) * bh, sg = bctx.createLinearGradient(0, sy - 60, 0, sy + 60);
    sg.addColorStop(0, 'rgba(77,159,255,0)'); sg.addColorStop(0.5, 'rgba(77,159,255,0.035)'); sg.addColorStop(1, 'rgba(77,159,255,0)');
    bctx.fillStyle = sg; bctx.fillRect(0, sy - 60, bw, 120);
  }
  function drawBg(t) {
    vel += ((scrollY - lastY) - vel) * 0.1; lastY = scrollY;
    if (gx < -999 && mx > -999) { gx = mx; gy = my; } gx += (mx - gx) * 0.1; gy += (my - gy) * 0.1;
    bctx.globalCompositeOperation = 'source-over';
    bctx.fillStyle = '#06080B'; bctx.fillRect(0, 0, bw, bh);
    const tt = reduce ? 0 : t, M = Math.max(bw, bh);
    // aurora
    AUR.forEach(o => {
      const x = (o.ox + Math.sin(tt * o.sx) * o.ax) * bw, y = (o.oy + Math.cos(tt * o.sy) * o.ay) * bh, r = o.r * M;
      const g = bctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${o.c},${o.a})`); g.addColorStop(1, `rgba(${o.c},0)`);
      bctx.fillStyle = g; bctx.fillRect(0, 0, bw, bh);
    });
    // cursor spotlight
    if (gx > -999) { const g = bctx.createRadialGradient(gx, gy, 0, gx, gy, 380); g.addColorStop(0, 'rgba(77,159,255,0.08)'); g.addColorStop(1, 'rgba(77,159,255,0)'); bctx.fillStyle = g; bctx.fillRect(0, 0, bw, bh); }
    // dot grid
    const sp = bw < 760 ? 26 : 34, off = (scrollY * 0.2) % sp;
    bctx.fillStyle = 'rgba(233,236,241,0.05)';
    for (let y = sp - off; y < bh; y += sp) for (let x = sp / 2; x < bw; x += sp) bctx.fillRect(x - 0.5, y - 0.5, 1, 1);
    drawTech(tt);
    // particle network
    const drift = Math.max(-6, Math.min(6, vel * 0.08)), L = bw < 760 ? 110 : 150, L2 = L * L;
    for (const p of NODES) {
      if (!reduce) { p.x += p.vx; p.y += p.vy - drift; }
      const dx = gx - p.x, dy = gy - p.y, d2 = dx * dx + dy * dy;
      if (d2 < 40000 && d2 > 1) { p.x += dx * 0.0025; p.y += dy * 0.0025; }
      if (p.x < -20) p.x = bw + 20; else if (p.x > bw + 20) p.x = -20;
      if (p.y < -20) p.y = bh + 20; else if (p.y > bh + 20) p.y = -20;
    }
    bctx.lineWidth = 1;
    for (let i = 0; i < NODES.length; i++) {
      const a = NODES[i];
      for (let j = i + 1; j < NODES.length; j++) {
        const b = NODES[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
        if (d2 < L2) { bctx.strokeStyle = `rgba(110,170,255,${(1 - Math.sqrt(d2) / L) * 0.2})`; bctx.beginPath(); bctx.moveTo(a.x, a.y); bctx.lineTo(b.x, b.y); bctx.stroke(); }
      }
      const cd = Math.hypot(gx - a.x, gy - a.y), lit = cd < 200 ? 1 - cd / 200 : 0;
      if (lit > 0) { bctx.strokeStyle = `rgba(140,194,255,${lit * 0.35})`; bctx.beginPath(); bctx.moveTo(a.x, a.y); bctx.lineTo(gx, gy); bctx.stroke(); }
      bctx.fillStyle = `rgba(160,205,255,${0.45 + lit * 0.5})`;
      bctx.beginPath(); bctx.arc(a.x, a.y, a.r + lit * 1.2, 0, 6.283); bctx.fill();
    }
  }
  gsap.ticker.add((time) => drawBg(time * 1000));
  function setChapterBg() { document.body.classList.add('is-dark'); }

  /* =========================================================
     2. CURSOR + MAGNETIC
     ========================================================= */
  const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring'), lab = $('.cursor__label');
  if (fine && !reduce) {
    document.body.classList.add('has-cursor');
    const dx = gsap.quickTo(dot, 'x', { duration: 0.08 }), dy = gsap.quickTo(dot, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' });
    addEventListener('pointermove', e => {
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      const el = e.target.closest && e.target.closest('[data-cursor],a,button,summary,label');
      cur.classList.toggle('is-hover', !!el);
      lab.textContent = el ? (el.dataset.cursor || '') : '';
      cur.classList.toggle('is-dark', !!(e.target.closest && e.target.closest('.process,.cta,.sum__in,.pc--feat,.oc.on')) || document.body.classList.contains('is-dark'));
    }, { passive: true });
    addEventListener('pointerdown', () => cur.classList.add('is-down'));
    addEventListener('pointerup', () => cur.classList.remove('is-down'));
  }
  // hover effects that move an element must always return home: reset on leave, when the pointer
  // is anywhere else, on scroll, and when the pointer leaves the page/frame
  const HOVER_RESETS = new Set();
  function resetAllHover(except) { HOVER_RESETS.forEach(f => f(except)); }
  addEventListener('pointermove', e => resetAllHover(e.target), { passive: true });
  addEventListener('scroll', () => resetAllHover(null), { passive: true });
  addEventListener('blur', () => resetAllHover(null));
  document.addEventListener('mouseleave', () => resetAllHover(null));
  document.addEventListener('pointerout', e => { if (!e.relatedTarget) resetAllHover(null); });
  function magnet(el) {
    if (!fine || reduce) return;
    const qx = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3' }), qy = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3' });
    let on = false;
    el.addEventListener('pointermove', e => {
      on = true;
      const r = el.getBoundingClientRect(), x0 = r.left - gsap.getProperty(el, 'x'), y0 = r.top - gsap.getProperty(el, 'y');   // measure from the resting spot
      qx(Math.max(-14, Math.min(14, (e.clientX - x0 - r.width / 2) * 0.25))); qy(Math.max(-10, Math.min(10, (e.clientY - y0 - r.height / 2) * 0.3)));
    });
    const home = () => { if (!on) return; on = false; qx(0); qy(0); };
    el.addEventListener('pointerleave', home); el.addEventListener('pointercancel', home);
    HOVER_RESETS.add(target => { if (!target || !el.contains(target)) home(); });
  }

  /* =========================================================
     3. RENDER CONTENT
     ========================================================= */
  const FEATS = [
    ['Ready for your tools', 'Spots for your CRM form, booking calendar and chat widget.', 'Forms, buttons and sections are built so the CRM, calendar or chat you already use can be plugged in. Setting up those tools and their automations isn\'t included.', 1],
    ['60 days of free edits after launch', 'Text, images, numbers and small layout changes at no extra cost.', 'Launch is when you notice the small things. For two months after go-live, send changes whenever you spot them — they are included.', 1],
    ['Built where you want it', 'Your GoHighLevel account, your WordPress hosting, or managed for you.', 'If you already pay for GoHighLevel, the site lives there with no extra hosting bill. Prefer WordPress or a hands-off managed plan? Both are options.', 1],
    ['You choose what is included', 'Take a package, or pick only the pages and features you need.', 'Every page and feature has its own price in the builder below. Add what you need, skip what you don\'t, and watch the total update live.', 1],
    ['Mobile-first design', 'Fast, clean and clear on phones, tablets and desktops.', 'Most visitors arrive on a phone. Layouts, buttons and forms are designed for thumbs first, then scaled up for big screens.'],
    ['Tracking-ready', 'Clean structure with a place for your analytics code.', 'I add the Google Analytics, Tag Manager or pixel code you provide. Creating the accounts, conversion events and reports isn\'t included.'],
    ['SEO-friendly build', 'Titles, descriptions, headings, alt text and a sitemap.', 'Every page gets a proper title, description and heading structure so search engines can read it. Rankings, SEO tracking and ongoing SEO work aren\'t included.'],
    ['You own it', 'Domain, content and accounts stay in your name.', 'Nothing is locked in. You get a short handover video that shows how to edit text and images yourself, and you can move the site at any time.']
  ];
  const FTIP = [
    'I place the code your tools give you. Their setup, automations and monthly fees stay with you or your provider.',
    'Covers text, images, numbers and small layout changes. New pages or features are quoted first.',
    'GoHighLevel uses your existing account. WordPress needs your hosting (about $10–$30 a month). Managed hosting is $25 a month.',
    'Pick a package or single items in the builder below; the price updates as you go.',
    'Designed for phones first, then checked on tablets and desktops.',
    'You provide the analytics or pixel codes; I place them. Setting up events, conversions and reports isn\'t included.',
    'On-page basics only. No ranking guarantees, and no ongoing SEO or SEO tracking.',
    'Domain, content and accounts stay in your name. You can move the site at any time.'
  ];
  const FICON = [
    '<path d="M9 3v5M15 3v5"/><path d="M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0z"/><path d="M12 17v4"/>',
    '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    '<rect x="4" y="4" width="16" height="6" rx="1.5"/><rect x="4" y="14" width="16" height="6" rx="1.5"/><path d="M8 7h.01M8 17h.01"/>',
    '<path d="M5 6h14M5 12h14M5 18h14"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
    '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
    '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2M14 9l2 2"/>'
  ];
  $('#feats').innerHTML = FEATS.map((f, i) => `<li class="feat${f[3] ? ' hl' : ''}">
    <div class="feat__top"><span class="feat__ic"><svg viewBox="0 0 24 24" aria-hidden="true">${FICON[i]}</svg></span><span class="feat__n">${String(i + 1).padStart(2, '0')}</span></div>
    <h3 class="feat__t" data-tip="${FTIP[i]}">${f[0]}</h3><p class="feat__s">${f[1]}</p><p class="feat__d">${f[2]}</p></li>`).join('');

  // packages
  const itemSum = sel => Object.entries(sel).reduce((a, [id, q]) => a + (ITEM[id] ? ITEM[id].price * q : 0), 0);
  // inside a claude.ai artifact, files go through the downloads capability; on a normal website jsPDF saves directly
  let DL = null; const inArtifact = !!(window.claude && window.claude.use);
  if (inArtifact) window.claude.use('downloads').then(d => { DL = d; }).catch(() => {});
  if (inArtifact) document.documentElement.classList.add('in-artifact');
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ORDER = {}; CATALOG.forEach(c => c.items.forEach(it => ORDER[it.id] = Object.keys(ORDER).length));
  const ITEM = {}; CATALOG.forEach(c => c.items.forEach(it => ITEM[it.id] = Object.assign({ cat: c.cat }, it)));
  $('#pk').innerHTML = PACKAGES.map((p, i) => `<div class="pc-slot" data-i="${i}"><article class="pc${p.featured ? ' pc--feat' : ''}" data-pkg="${p.id}">
    ${p.featured ? '<span class="pc__tag">Most chosen</span>' : ''}
    <div class="pc__name">${p.name}</div><div class="pc__meta" data-tip="Timeline starts once the deposit and your content arrive.">${p.pages} · ${p.time}</div>
    <div class="pc__price">$<span class="count" data-to="${p.price}" data-sep="1">${p.price.toLocaleString('en-US')}</span></div><div class="pc__was" data-tip="What the same items cost picked one by one in the builder. The package price is lower.">item by item <s>${money(itemSum(p.sel))}</s> · save ${money(itemSum(p.sel) - p.price)}</div>
    <ul>${p.bullets.map(b => `<li>${b}</li>`).join('')}</ul>
    <button class="btn mag" data-go="${p.id}" data-cursor="Build">Build from ${p.name}</button></article></div>`).join('')
    + `<div class="pk__nav" role="tablist" aria-label="Packages">${PACKAGES.map((p, i) => `<button role="tab" data-deck="${i}" data-cursor="Show">${p.name}</button>`).join('')}</div>`;
  // layered deck: the front card sits in the middle, the other two tuck in behind on each side
  const slots = $$('.pc-slot');
  let deckFront = Math.max(0, PACKAGES.findIndex(p => p.featured)), deckOpen = false;
  function layoutDeck(animate) {
    const flat = innerWidth < 900;
    $('#pk').classList.toggle('pk--flat', flat);
    if (flat) { slots.forEach(sl => sl.classList.remove('is-right')); gsap.set(slots, { clearProps: 'transform,zIndex,filter' }); return; }
    const w = slots[0].offsetWidth, room = $('#pk').offsetWidth;
    const off = deckOpen ? Math.min(w * 0.8, (room - w) / 2 + w * 0.06) : 0;
    slots.forEach((sl, i) => {
      let rel = i - deckFront; if (rel > 1) rel -= 3; if (rel < -1) rel += 3;
      sl.classList.toggle('is-front', rel === 0); sl.classList.toggle('is-right', rel === 1); sl.setAttribute('aria-hidden', rel !== 0 && innerWidth < 900 ? 'true' : 'false');
      gsap.to(sl, { x: rel * off, y: rel ? 26 : 0, scale: rel ? 0.88 : 1, rotationY: rel * -9, zIndex: rel ? 1 : 3,
        filter: rel ? 'brightness(0.6) saturate(0.85)' : 'brightness(1) saturate(1)', duration: animate ? 0.9 : 0, ease: 'expo.out' });
    });
    $$('[data-deck]').forEach(b => b.classList.toggle('on', +b.dataset.deck === deckFront));
  }
  function deckTo(i) { if (i === deckFront) return; deckFront = i; layoutDeck(true); SCENE && SCENE.react('nod'); }
  slots.forEach((sl, i) => sl.addEventListener('click', e => { if (innerWidth >= 900 && i !== deckFront) { e.preventDefault(); e.stopPropagation(); deckTo(i); } }, true));
  $$('[data-deck]').forEach(b => b.addEventListener('click', () => deckTo(+b.dataset.deck)));
  addEventListener('resize', () => layoutDeck(false));
  layoutDeck(false);
  // package highlights in the hero: one tap jumps to that package, brought to the front of the deck
  if ($('#heroPk')) $('#heroPk').innerHTML = PACKAGES.map((p, i) => `<button class="hpk${p.featured ? ' hpk--feat' : ''}" data-hpk="${i}" data-cursor="See">
    ${p.featured ? '<em>Most chosen</em>' : ''}<span>${p.name}</span><b>$<span class="count" data-to="${p.price}" data-sep="1">${p.price.toLocaleString('en-US')}</span></b><small>${p.pages.replace('Up to ', '≤ ')} · ${p.time.replace('~', '')}</small></button>`).join('');
  $$('[data-hpk]').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.hpk;
    gsap.to(window, { scrollTo: { y: '#packages', offsetY: 40 }, duration: 1.3, ease: 'power3.inOut', onComplete: () => { deckOpen = true; deckFront = -1; deckTo(i); } });
  }));
  $$('[data-go]').forEach(b => b.addEventListener('click', () => { applyPreset(b.dataset.go); gsap.to(window, { scrollTo: { y: '#build', offsetY: 70 }, duration: 1.4, ease: 'power3.inOut' }); }));
  if (fine && !reduce) $$('.pc').forEach(card => {
    let tilted = false;
    const rxq = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3' }), ryq = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3' });
    card.addEventListener('pointermove', e => { tilted = true; const r = card.getBoundingClientRect(); rxq(((e.clientX - r.left) / r.width - 0.5) * 12); ryq(-((e.clientY - r.top) / r.height - 0.5) * 10); });
    card.addEventListener('pointerenter', () => { tilted = true; });
    const flat = () => { if (!tilted) return; tilted = false; rxq(0); ryq(0); };
    card.addEventListener('pointerleave', flat); card.addEventListener('pointercancel', flat);
    HOVER_RESETS.add(target => { if (!target || !card.contains(target)) flat(); });
  });

  // spotlight that follows the cursor inside cards
  const addSpot = () => $$('.pc,.step,.oc,.cat,.gantt,.cmp__bars,.cmp__big,.acc,.feats,.extras').forEach(e => e.classList.add('spot'));
  addEventListener('pointermove', e => { const el = e.target.closest && e.target.closest('.spot'); if (!el) return; const r = el.getBoundingClientRect(); el.style.setProperty('--mx', (e.clientX - r.left) + 'px'); el.style.setProperty('--my', (e.clientY - r.top) + 'px'); }, { passive: true });

  /* =========================================================
     4. CONFIGURATOR
     ========================================================= */
  const st = { sel: {}, opt: { platform: 'ghl', domain: 'connect', upkeep: 'basic' }, sites: 1, yearly: false, preset: null, dirty: false };
  CATALOG.forEach(c => c.items.forEach(it => { if (it.always) st.sel[it.id] = 1; }));

  $('#cats').innerHTML = CATALOG.map((c, ci) => `<div class="cat" data-cat="${ci}">
    <button class="cat__h" data-cursor="Open" aria-expanded="false"><b>${c.cat}</b><span><i data-cc="${ci}">0</i> selected<u class="cat__chev" aria-hidden="true"></u></span></button>
    <div class="cat__sel" data-cs="${ci}" data-cursor="Open"></div>
    <div class="cat__body">${c.items.map(it => `<div class="it" data-id="${it.id}" role="checkbox" aria-checked="false" tabindex="0" data-cursor="${it.always ? 'Free' : 'Add'}">
      <span class="it__box"></span>
      <span class="it__name">${it.name}${it.info ? `<small>${it.info}</small>` : ''}</span>
      ${it.qty ? `<span class="step-q"><button data-q="-1" aria-label="Less">−</button><output>1</output><button data-q="1" aria-label="More">+</button></span>` : '<span></span>'}
      <span class="it__price">${it.price ? money(it.price) : 'Free'}${it.unit ? `<small> / ${it.unit}</small>` : ''}</span></div>`).join('')}</div></div>`).join('');

  const OGTIP = { platform: 'Where the website lives. You can move it later.', domain: 'Your web address. It always stays registered in your company name.', upkeep: 'What happens after the 60 free days of edits. You can change plans later.' };
  $('#opts').innerHTML = OPTIONS.map((g, gi) => `<div class="og" data-og="${g.id}"><h4 data-tip="${OGTIP[g.id] || ''}"><span>${'ABC'[gi]}</span>${g.label}</h4><div class="og__grid">
    ${g.choices.map(ch => `<button class="oc" data-g="${g.id}" data-c="${ch.id}" data-cursor="Pick">${ch.tag ? `<em>${ch.tag}</em>` : ''}<b>${ch.name}</b>
    <span class="oc__p">${ch.monthly ? money(ch.monthly) + ' / mo' : ch.once ? '+' + money(ch.once) : ch.id === 'request' ? money(35) + ' / hr' : '$0'}</span><small>${ch.note}</small></button>`).join('')}</div></div>`).join('');

  // every category starts collapsed; the closed card lists what is selected inside it
  $$('.cat').forEach((c, i) => {
    const body = c.querySelector('.cat__body');
    c.classList.add('closed'); c.querySelector('.cat__sel').addEventListener('click', () => c.querySelector('.cat__h').click());
    c.querySelector('.cat__h').addEventListener('click', () => {
      const closed = c.classList.contains('closed'); c.querySelector('.cat__h').setAttribute('aria-expanded', closed ? 'true' : 'false');
      if (closed) { c.classList.remove('closed'); gsap.fromTo(body, { height: 0 }, { height: 'auto', duration: 0.6, ease: 'power3.inOut', onComplete: () => ScrollTrigger.refresh() }); c.querySelector('.cat__h').dataset.cursor = 'Close'; }
      else { gsap.to(body, { height: 0, duration: 0.5, ease: 'power3.inOut', onComplete: () => { c.classList.add('closed'); gsap.set(body, { clearProps: 'height' }); ScrollTrigger.refresh(); } }); c.querySelector('.cat__h').dataset.cursor = 'Open'; }
    });
  });

  $$('.it').forEach(row => {
    const id = row.dataset.id, it = ITEM[id];
    const toggle = () => {
      if (it.always) { SCENE && SCENE.react('nod'); say('The handover video is <b>always included.</b>'); return; }
      if (st.sel[id]) delete st.sel[id]; else st.sel[id] = 1;
      st.dirty = true; SCENE && SCENE.react('nod'); update(true);
    };
    row.addEventListener('click', e => { if (e.target.closest('.step-q')) return; toggle(); });
    row.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); toggle(); } });
    row.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); st.sel[id] = Math.max(1, Math.min(60, (st.sel[id] || 1) + +b.dataset.q)); st.dirty = true; update(true);
    }));
  });
  $$('.oc').forEach(b => b.addEventListener('click', () => { st.opt[b.dataset.g] = b.dataset.c; SCENE && SCENE.react('nod'); update(true); }));
  $$('[data-sites] button').forEach(b => b.addEventListener('click', () => { st.sites = Math.max(1, Math.min(20, st.sites + +b.dataset.d)); SCENE && SCENE.react(st.sites > 1 ? 'happy' : 'nod'); update(true); }));
  $('#yearly').addEventListener('change', e => { st.yearly = e.target.checked; update(true); });
  $$('[data-preset]').forEach(b => b.addEventListener('click', () => applyPreset(b.dataset.preset)));
  $('#resetBtn').addEventListener('click', () => applyPreset('blank'));
  $('#sum').addEventListener('click', e => { if (innerWidth <= 1080 && !e.target.closest('button,a,input,summary,ul')) $('#sum').classList.toggle('open'); });

  function applyPreset(id, quiet) {
    st.sel = {}; CATALOG.forEach(c => c.items.forEach(it => { if (it.always) st.sel[it.id] = 1; }));
    if (id === 'blank') { st.preset = null; }
    else { const p = PACKAGES.find(x => x.id === id); Object.assign(st.sel, p.sel); st.preset = id; }
    st.dirty = false;
    $$('.cat').forEach(c => { if (c.querySelector('.it.on') || id !== 'blank') {} });
    SCENE && SCENE.react('hop');
    update(true);
    if (id !== 'blank' && !quiet) say(`${PACKAGES.find(x => x.id === id).name} loaded — <b>change anything</b> you like.`);
  }

  function calc() {
    const items = Object.entries(st.sel).filter(([id]) => ITEM[id]).map(([id, q]) => ({ ...ITEM[id], q, total: ITEM[id].price * q })).sort((x, y) => ORDER[x.id] - ORDER[y.id]);
    const itemsSum = items.reduce((a, b) => a + b.total, 0);
    // package pricing holds as long as everything in the package is still selected; additions are charged item by item
    const P = st.preset ? PACKAGES.find(p => p.id === st.preset) : null;
    let pkg = null, extras = 0;
    if (P && Object.entries(P.sel).every(([id, q]) => (st.sel[id] || 0) >= q)) {
      pkg = P; extras = items.reduce((a, i) => a + i.price * Math.max(0, i.q - (P.sel[i.id] || 0)), 0);
    }
    const base = pkg ? pkg.price + extras : itemsSum;
    const pkgName = pkg ? pkg.name + ' package' + (extras ? ' + extras' : '') : 'Custom package';
    const ch = OPTIONS.map(g => ({ g, c: g.choices.find(c => c.id === st.opt[g.id]) }));
    const care = ch.find(x => x.g.id === 'upkeep').c.care;
    let optOnce = 0, monthly = 0;
    ch.forEach(({ c }) => { optOnce += c.once || 0; if (!(c.freeWithCare && care)) monthly += c.monthly || 0; });
    const pages = items.reduce((a, b) => a + (b.pages || 0) * b.q, 0);
    const gross = (base + optOnce) * st.sites;
    const d = SITE.multiDiscount.find(x => st.sites >= x.min); const pct = d ? d.pct : 0;
    let once = gross * (1 - pct / 100);
    const belowMin = once > 0 && once < SITE.minProject;
    if (belowMin) once = SITE.minProject;
    const monthlyAll = monthly * st.sites;
    const yearlyCare = st.yearly && monthlyAll > 0 ? monthlyAll * (12 - SITE.yearlyFreeMonths) : 0;
    const mk = SITE.market;
    const free = Math.max(mk.freelancerMin, pages * mk.freelancerPerPage) * st.sites;
    const agency = Math.max(mk.agencyMin, pages * mk.agencyPerPage) * st.sites;
    const weeks = pages ? Math.max(2, Math.round((4 + pages * 1.25 + (st.sel.migrate ? 3 : 0)) / 5)) : 0;
    return { items, itemsSum, pkg, extras, pkgName, base, ch, care, optOnce, monthly: monthlyAll, pages, pct, gross, once, belowMin, yearlyCare, free, agency, weeks };
  }

  const shown = { once: 0, monthly: 0 };
  let lastOnce = -1;
  function update(animate) {
    const r = calc();
    $$('.it').forEach(row => { const id = row.dataset.id, on = !!st.sel[id]; row.classList.toggle('on', on); row.setAttribute('aria-checked', on); const o = row.querySelector('output'); if (o) o.textContent = st.sel[id] || 1; });
    $$('.cat').forEach((c, ci) => { const picked = CATALOG[ci].items.filter(it => st.sel[it.id] && !it.always);
      $(`[data-cc="${ci}"]`).textContent = picked.length; c.classList.toggle('has-sel', picked.length > 0);
      $(`[data-cs="${ci}"]`).innerHTML = picked.map(it => `<span>${it.name}${it.qty && st.sel[it.id] > 1 ? ` <b>× ${st.sel[it.id]}</b>` : ''}</span>`).join(''); });
    $$('.oc').forEach(b => b.classList.toggle('on', st.opt[b.dataset.g] === b.dataset.c));
    $$('[data-preset]').forEach(b => { const on = b.dataset.preset === st.preset && !!r.pkg; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $('#sites').textContent = st.sites;
    const badge = $('#badge');
    badge.textContent = r.pkg ? r.pkg.name + (r.extras ? ' + extras' : ' package') : (st.preset ? 'Custom (from ' + PACKAGES.find(p => p.id === st.preset).name + ')' : 'Custom');
    badge.classList.toggle('pkg', !!r.pkg);
    $('#pagesN').textContent = r.pages; $('#itemsN').textContent = r.items.filter(i => i.price).length;
    const list = r.items.filter(i => i.price).map(i => `<li><span>${i.name}${i.q > 1 ? ' × ' + i.q : ''}</span><span>${money(i.total)}</span></li>`);
    r.ch.forEach(({ g, c }) => { if (c.once) list.push(`<li><span>${c.name}</span><span>+${money(c.once)}</span></li>`); });
    $('#sumList').innerHTML = list.length ? list.join('') : '<li class="empty">Nothing yet — tick items on the left or start from a package.</li>';
    $('#tSave').innerHTML = [
      r.pkg ? `Package pricing${r.extras ? ' + extras' : ''} — you save <b>${money(r.itemsSum - r.base)}</b> vs item by item.` : '',
      r.pct ? `${r.pct}% multi-site discount applied (${st.sites} websites).` : ''
    ].filter(Boolean).join(' ');
    const care = r.ch.find(x => x.g.id === 'upkeep').c;
    $('#tCmp').innerHTML = r.pages ? `A typical freelancer: about <b>${money(r.free)}</b>. An agency: about <b>${money(r.agency)}</b>. This quote is <b>${Math.max(0, Math.round((1 - r.once / r.free) * 100))}% less</b> than a freelancer.` : '';
    $('#tTime').innerHTML = r.pages ? `Estimated timeline: <b>about ${r.weeks} weeks</b> from kick-off.` : '';
    $('#minNote').textContent = r.belowMin ? `Minimum project is ${money(SITE.minProject)}.` : (r.yearlyCare ? `${care.name} billed yearly: ${money(r.yearlyCare)} (2 months free).` : 'Excludes subscriptions and automation setup.');
    const tgtM = r.yearlyCare ? r.yearlyCare / 12 : r.monthly;
    gsap.to(shown, { once: r.once, monthly: tgtM, duration: animate ? 0.9 : 0, ease: 'power3.out', onUpdate: () => {
      $('#tOnce').textContent = money(shown.once); $('#tMonthly').textContent = money(shown.monthly) + (shown.monthly ? ' / mo' : '');
      $('#navTotal').textContent = shown.once ? '· ' + money(shown.once) : '';
      $('#cgTotal').textContent = money(shown.once); $('#cgMonthly').textContent = shown.monthly ? '+ ' + money(shown.monthly) + ' / mo' : '';
    } });
    if (animate && r.once !== lastOnce) { gsap.fromTo('#tOnce', { scale: 1.08 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1,.5)' }); }
    if (animate && lastOnce >= 0 && r.once !== lastOnce && Math.random() < 0.5) say(`That's <b>${money(r.once)}</b> one-time${r.monthly ? ' + ' + money(tgtM) + '/mo' : ''}.`);
    lastOnce = r.once;
    return r;
  }

  /* =========================================================
     4b. CONCIERGE — the 3D assistant walks the client through the quote
     ========================================================= */
  // one dot per question on the progress line: filled when answered, ringed for the current one
  const cgDots = (done, n) => Array.from({ length: n }, (_, k) => `<em class="${k < done ? 'on' : k === done ? 'now' : ''}" style="left:${((k + 1) / n * 100).toFixed(2)}%"></em>`).join('');
  const cg = { log: $('#cgLog'), ans: $('#cgAns'), prog: $('#cgProg'), step: -1, hist: [], busy: false, timers: [] };
  const snap = () => JSON.stringify({ sel: st.sel, opt: st.opt, sites: st.sites, yearly: st.yearly, preset: st.preset, dirty: st.dirty });
  const restore = s => { const o = JSON.parse(s); st.sel = o.sel; st.opt = o.opt; st.sites = o.sites; st.yearly = o.yearly; st.preset = o.preset; st.dirty = o.dirty; $('#yearly').checked = st.yearly; update(true); };
  const tot = () => { const r = calc(); return `<b>${money(r.once)}</b>${r.monthly ? ' + ' + money(r.yearlyCare ? r.yearlyCare / 12 : r.monthly) + '/mo' : ''}`; };
  const pkgQ = id => { const r = calc(); return r.pkg ? (r.pkg.sel[id] || 0) : 0; };
  const PER_PAGE = { seo: 1, copy: 1 };
  const priceTxt = id => { const it = ITEM[id]; return money(it.price) + (it.unit ? ' / ' + it.unit : ''); };
  const listTxt = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const react = k => window.SCENE && SCENE.react(k);
  const later = (fn, ms) => cg.timers.push(setTimeout(fn, ms));

  const G = {
    feat: [['book', 'Booking calendar spot'], ['chat', 'Chat widget spot'], ['call', 'Click-to-call button'], ['magnet', 'Opt-in section'], ['embed', 'Other tool embed'], ['blog', 'Blog'], ['testi', 'Reviews section'], ['faq', 'FAQ']],
    grow: [['seo', 'SEO-friendly pages'], ['gsc', 'Sitemap file'], ['ga4', 'Analytics code spot'], ['pixel', 'Extra tracking snippet'], ['speed', 'Speed pass'], ['a11y', 'Accessibility pass'], ['cookie', 'Cookie banner']],
    content: [['copy', 'Copy written for me'], ['logo', 'Logo touch-up'], ['stock', 'Stock photos picked'], ['email', 'Business email records']]
  };

  const FLOW = [
    { key: 'goal', type: 'one',
      ask: () => `Hi, I'm <b>Pip</b>. I'll put your quote together with you: a few quick questions, and you'll see the price move as we go.<br><br>First, <b>what are we building?</b>`,
      choices: () => [
        { v: 'starter', l: 'A simple site', sub: 'Up to 5 pages · from ' + money(PACKAGES[0].price) },
        { v: 'business', l: 'A full business site', sub: 'Up to 10 pages · from ' + money(PACKAGES[1].price), tag: 'Most chosen' },
        { v: 'growth', l: 'A site built to grow', sub: 'Up to 15 pages, blog, campaigns · from ' + money(PACKAGES[2].price) },
        { v: 'blank', l: "I'll pick everything", sub: 'Start with a home page' }],
      apply: v => {
        if (v === 'blank') { applyPreset('blank', true); st.sel.home = 1; st.dirty = true; return `A blank canvas. I've added a home page to start, so you're at ${tot()}.`; }
        applyPreset(v, true); const p = PACKAGES.find(x => x.id === v);
        return `Good choice. The <b>${p.name}</b> package is loaded: ${p.pages.toLowerCase()}, ready in ${p.time.replace('~', 'about ')}. That's ${tot()} so far.`;
      } },
    { key: 'pages', type: 'one',
      ask: () => `Do you need <b>more pages</b> than that? Each extra service page is ${money(ITEM.svc.price)}, written to rank and convert.`,
      choices: () => [{ v: 0, l: 'No, that covers it' }, { v: 2, l: '+2 pages', sub: '+' + money(ITEM.svc.price * 2) }, { v: 4, l: '+4 pages', sub: '+' + money(ITEM.svc.price * 4) }, { v: 6, l: '+6 pages', sub: '+' + money(ITEM.svc.price * 6) }],
      apply: v => {
        v = +v; if (!v) return `Lean and focused. I like it.`;
        st.sel.svc = (st.sel.svc || 0) + v; if (st.sel.seo) st.sel.seo += v; if (st.sel.copy) st.sel.copy += v; st.dirty = true;
        return `Added ${v} service pages${st.sel.seo ? ' (with SEO on each)' : ''}. You're at ${tot()}.`;
      } },
    { key: 'feat', type: 'multi', group: 'feat', none: 'None of these',
      ask: () => `Which <b>spots for your tools</b> should I build in? I place the tools you already use; setting up their automations isn't included. Anything already in your package is marked.` },
    { key: 'grow', type: 'multi', group: 'grow', none: 'Skip for now',
      ask: () => `Next, getting <b>found and measured</b>. I build the pages SEO-friendly and place your tracking codes. Running SEO or setting up tracking isn't part of this.` },
    { key: 'content', type: 'multi', group: 'content', none: 'I have everything',
      ask: () => `Do you need help with <b>content</b>? Most clients send their own text and photos, and that's perfectly fine.` },
    { key: 'platform', type: 'opt', g: 'platform',
      ask: () => `Where should the website <b>live</b>? If you already pay for GoHighLevel, hosting costs you nothing extra.` },
    { key: 'domain', type: 'opt', g: 'domain',
      ask: () => `And the <b>domain</b>, your web address. Whatever you pick, it stays in your company's name.` },
    { key: 'migrate', type: 'one',
      ask: () => `Are we <b>replacing an existing website</b>? I move your pages and set up redirects so you keep your Google rankings.${pkgQ('migrate') ? ` Your package already covers ${pkgQ('migrate')} pages.` : ''}`,
      choices: () => [{ v: 0, l: pkgQ('migrate') ? 'Package amount is fine' : 'No, it is brand new' }, { v: 25, l: 'Yes, about 25 pages' }, { v: 50, l: 'Yes, about 50 pages' }],
      apply: v => {
        v = +v; const base = pkgQ('migrate');
        if (!v) return base ? `Covered by the package.` : `Brand new it is, nothing to move.`;
        st.sel.migrate = Math.max(v, base); st.dirty = true;
        return `Got it, ${st.sel.migrate} pages moved with redirects. Total ${tot()}.`;
      } },
    { key: 'upkeep', type: 'opt', g: 'upkeep',
      ask: () => `Last piece of the setup: <b>who looks after the site</b> once the 60 free days of edits are over?` },
    { key: 'sites', type: 'one',
      ask: () => `Is this for <b>one website</b>, or several brands or locations? Two get 10% off, three or more get 15%.`,
      choices: () => [{ v: 1, l: 'Just one' }, { v: 2, l: '2 websites', sub: '10% off' }, { v: 3, l: '3 websites', sub: '15% off' }, { v: 5, l: '5 websites', sub: '15% off' }],
      apply: v => { st.sites = +v; return +v > 1 ? `${v} websites, ${calc().pct}% off the build. Now ${tot()}.` : `One website. Noted.`; } },
    { key: 'yearly', type: 'one', skip: () => !calc().care,
      ask: () => `Would you like to pay <b>Care yearly</b>? You get two months free.`,
      choices: () => [{ v: 1, l: 'Yes, pay yearly', sub: '2 months free' }, { v: 0, l: 'Monthly is fine' }],
      apply: v => { st.yearly = !!+v; $('#yearly').checked = st.yearly; return st.yearly ? `Yearly it is. That's ${money(calc().yearlyCare)} a year instead of ${money(calc().monthly * 12)}.` : `Monthly, no problem. You can switch any time.`; } },
    { key: 'about', type: 'form',
      ask: () => `Almost done. <b>Who should I put on the quote?</b> And tell me anything I should know: goals, a deadline, websites you like, questions.` },
    { key: 'end', type: 'end' }
  ];
  const STEPS = FLOW.filter(f => f.type !== 'end').length;

  function group(i) { let g = cg.log.querySelector(`.cg-grp[data-step="${i}"]`); if (!g) { g = document.createElement('div'); g.className = 'cg-grp'; g.dataset.step = i; cg.log.appendChild(g); } return g; }
  const scrollLog = () => gsap.to(cg.log, { scrollTop: cg.log.scrollHeight, duration: 0.5, ease: 'power2.out' });
  function bot(i, html, then) {
    cg.busy = true;
    const m = document.createElement('div'); m.className = 'cg-msg bot'; m.innerHTML = '<span class="cg-typing"><i></i><i></i><i></i></span>';
    group(i).appendChild(m); scrollLog(); window.SCENE && SCENE.talk && SCENE.talk(0.7);
    const len = html.replace(/<[^>]+>/g, '').length, delay = reduce ? 80 : Math.min(1100, 380 + len * 5);
    later(() => {
      m.innerHTML = html; gsap.from(m, { y: 10, opacity: 0, duration: 0.4, ease: 'power3.out' }); scrollLog();
      window.SCENE && SCENE.talk && SCENE.talk(Math.min(2.6, 0.4 + len / 55));
      cg.busy = false; then && then();
    }, delay);
  }
  function me(i, text) {
    const m = document.createElement('div'); m.className = 'cg-msg me'; m.textContent = text;
    group(i).appendChild(m); gsap.from(m, { x: 18, opacity: 0, duration: 0.4, ease: 'power3.out' }); scrollLog();
  }
  function progress(i) {
    const done = FLOW.slice(0, i).filter(f => f.type !== 'end').length;
    cg.prog.innerHTML = `<span>${Math.min(done + 1, STEPS)} / ${STEPS}</span><div class="cg__track"><i><b style="width:${Math.round(done / STEPS * 100)}%"></b></i><u class="cg__dots">${cgDots(done, STEPS)}</u></div>`;
    $('#cgBack').disabled = i <= 0 || FLOW[i].type === 'end' && false;
  }

  function go(i) {
    while (FLOW[i] && FLOW[i].skip && FLOW[i].skip()) i++;
    const f = FLOW[i]; if (!f) return;
    cg.step = i; cg.hist[i] = snap(); progress(i); cg.ans.innerHTML = '';
    if (f.type === 'end') return finish(i);
    bot(i, f.ask(), () => { renderAns(i); react(f.type === 'multi' ? 'point' : 'nod'); });
  }

  function answer(i, label, fn) {
    if (cg.busy) return;
    cg.ans.innerHTML = ''; me(i, label);
    const reply = fn(); update(true);
    react(FLOW[i].key === 'goal' ? 'hop' : 'nod');
    later(() => bot(i, reply, () => later(() => go(i + 1), 250)), 300);
  }

  function btn(cls, html, onClick) { const b = document.createElement('button'); b.className = cls; b.innerHTML = html; b.dataset.cursor = 'Pick'; b.addEventListener('click', onClick); return b; }
  function renderAns(i) {
    const f = FLOW[i], box = cg.ans; box.innerHTML = '';
    const wrap = document.createElement('div'); wrap.className = 'cg-choices'; box.appendChild(wrap);
    if (f.type === 'one' || f.type === 'opt') {
      const list = f.type === 'opt'
        ? OPTIONS.find(g => g.id === f.g).choices.map(c => ({ v: c.id, l: c.name, sub: c.monthly ? ((c.freeWithCare && calc().care) ? 'Free with Care' : money(c.monthly) + ' / mo') : c.once ? '+' + money(c.once) : c.id === 'request' ? money(35) + ' / hr' : 'No extra cost', tag: c.tag, on: st.opt[f.g] === c.id }))
        : f.choices();
      list.forEach(c => wrap.appendChild(btn('cg-opt' + (c.on ? ' on' : ''), `${c.tag ? `<em>${c.tag}</em>` : ''}<b>${c.l}</b>${c.sub ? `<small>${c.sub}</small>` : ''}`,
        () => answer(i, c.l, () => {
          if (f.type === 'opt') { st.opt[f.g] = c.v; const ch = OPTIONS.find(g => g.id === f.g).choices.find(x => x.id === c.v); return `${ch.note} You're at ${tot()}.`; }
          return f.apply(c.v);
        }))));
    } else if (f.type === 'multi') {
      wrap.classList.add('cg-chips');
      const pick = new Set();
      G[f.group].forEach(([id, l]) => {
        const inc = pkgQ(id) > 0, on = !!st.sel[id];
        if (on) pick.add(id);
        const b = btn('cg-chip' + (on ? ' on' : '') + (inc ? ' locked' : ''), `<span class="cg-tick"></span>${l}<small>${inc ? 'Included' : priceTxt(id)}</small>`, () => {
          if (inc) { react('nod'); return; }
          pick.has(id) ? pick.delete(id) : pick.add(id); b.classList.toggle('on', pick.has(id)); react('nod');
          go2.innerHTML = [...pick].some(x => !st.sel[x]) || [...Object.keys(st.sel)].some(x => G[f.group].some(g => g[0] === x) && !pick.has(x)) ? 'Continue →' : f.none;
        });
        b.setAttribute('role', 'checkbox'); b.setAttribute('aria-checked', on); wrap.appendChild(b);
      });
      const go2 = btn('btn btn--small cg-next', f.none, () => answer(i, (() => { const add = [...pick].filter(x => !st.sel[x]).map(x => G[f.group].find(g => g[0] === x)[1]); return add.length ? listTxt(add) : f.none; })(), () => {
        const before = calc().once, added = [], removed = [];
        G[f.group].forEach(([id, l]) => {
          if (pick.has(id) && !st.sel[id]) { st.sel[id] = PER_PAGE[id] ? Math.max(1, calc().pages) : 1; added.push(l.toLowerCase()); }
          if (!pick.has(id) && st.sel[id] && !pkgQ(id)) { delete st.sel[id]; removed.push(l.toLowerCase()); }
        });
        if (added.length || removed.length) st.dirty = true;
        const diff = calc().once - before;
        if (!added.length && !removed.length) return `No changes. Still ${tot()}.`;
        return `${added.length ? 'Added ' + listTxt(added) : ''}${added.length && removed.length ? ', removed ' : removed.length ? 'Removed ' : ''}${removed.length ? listTxt(removed) : ''} (${diff >= 0 ? '+' : '−'}${money(Math.abs(diff))}). Now ${tot()}.`;
      }));
      box.appendChild(go2);
    } else if (f.type === 'form') {
      wrap.className = 'cg-form';
      wrap.innerHTML = `<label><span>Your name</span><input data-bind="cName" autocomplete="name" placeholder="Jane Doe"></label>
        <label><span>Company</span><input data-bind="cCompany" autocomplete="organization" placeholder="Company LLC"></label>
        <label><span>Email (optional)</span><input data-bind="cEmail" type="email" autocomplete="email" placeholder="you@company.com"></label>
        <label class="cg-form__msg"><span>Your message</span><textarea data-bind="cMsg" rows="4" maxlength="1500" placeholder="Goals, deadline, websites you like, questions…"></textarea><i class="cg-count">0 / 1500</i></label>`;
      wrap.querySelectorAll('[data-bind]').forEach(inp => {
        const src = $('#' + inp.dataset.bind); inp.value = src.value;
        const cnt = () => { const c = wrap.querySelector('.cg-count'); if (inp.tagName === 'TEXTAREA' && c) c.textContent = inp.value.length + ' / 1500'; };
        cnt(); inp.addEventListener('input', () => { src.value = inp.value; cnt(); });
      });
      const fin = btn('btn cg-next', 'Finish my quote →', () => {
        const msg = $('#cMsg').value.trim(), nm = $('#cName').value.trim();
        answer(i, msg ? msg : (nm ? `I'm ${nm}${$('#cCompany').value.trim() ? ' from ' + $('#cCompany').value.trim() : ''}.` : "That's everything."), () =>
          msg ? `Thank you${nm ? ', ' + esc(nm.split(' ')[0]) : ''}. Your message goes on the quote, so I'll read it before we talk.` : `Thank you${nm ? ', ' + esc(nm.split(' ')[0]) : ''}. Let me add it all up…`);
      });
      fin.dataset.cursor = 'Done'; box.appendChild(fin);
      setTimeout(() => { const n = wrap.querySelector('input'); n && innerWidth > 760 && n.focus({ preventScroll: true }); }, 50);
    }
  }

  function finish(i) {
    const r = calc(), care = r.ch.find(x => x.g.id === 'upkeep').c;
    $('#cgBack').disabled = false;
    cg.prog.innerHTML = `<span>Done</span><div class="cg__track"><i><b style="width:100%"></b></i><u class="cg__dots">${cgDots(STEPS, STEPS)}</u></div>`;
    react('spin');
    bot(i, `Here's your quote: <b>${money(r.once)}</b> one-time${r.monthly ? ` and <b>${money(r.yearlyCare ? r.yearlyCare / 12 : r.monthly)}/mo</b> for ${care.monthly ? care.name : 'hosting'}` : ''}. ${r.weeks ? `We'd launch in <b>about ${r.weeks} weeks</b>. ` : ''}${r.pages && r.free > r.once ? `A typical freelancer would charge about ${money(r.free)}, so you save around <b>${Math.round((1 - r.once / r.free) * 100)}%</b>.` : ''}`, () => {
      const card = document.createElement('div'); card.className = 'cg-end';
      card.innerHTML = `<div class="cg-end__row"><span>${esc(r.pkgName)}</span><b>${money(r.once)}</b></div>
        <div class="cg-end__row"><span>${r.pages} pages · ${r.items.filter(x => x.price).length} items${st.sites > 1 ? ' · ' + st.sites + ' websites' : ''}</span><b>${r.monthly ? money(r.yearlyCare ? r.yearlyCare / 12 : r.monthly) + ' / mo' : '$0 / mo'}</b></div>`;
      const acts = document.createElement('div'); acts.className = 'cg-end__acts';
      acts.appendChild(btn('btn btn--small', 'Download PDF quote', () => makePdf()));
      acts.appendChild(btn('btn btn--small btn--line', SITE.provider.email ? 'Email it to me' : 'Copy summary', () => $('#mailBtn').click()));
      acts.appendChild(btn('cg-link', 'Fine-tune every item ↓', () => gsap.to(window, { scrollTo: { y: '.cfg__intro', offsetY: 90 }, duration: 1.2, ease: 'power3.inOut' })));
      card.appendChild(acts); cg.ans.appendChild(card);
      gsap.from(card, { y: 16, opacity: 0, duration: 0.5, ease: 'power3.out' });
    });
  }

  function back() {
    if (cg.busy || cg.step <= 0) return;
    cg.timers.forEach(clearTimeout); cg.timers = [];
    let p = cg.step - 1; while (p > 0 && FLOW[p].skip && FLOW[p].skip()) p--;
    if (FLOW[p].skip && FLOW[p].skip()) p = 0;
    cg.log.querySelectorAll('.cg-grp').forEach(g => { if (+g.dataset.step >= p) g.remove(); });
    restore(cg.hist[p]); react('nod'); go(p);
  }
  function restart() {
    cg.timers.forEach(clearTimeout); cg.timers = []; cg.busy = false;
    cg.log.innerHTML = ''; if (cg.hist[0]) restore(cg.hist[0]); react('wave'); go(0);
  }
  $('#cgBack').addEventListener('click', back);
  $('#cgRestart').addEventListener('click', restart);
  // start when the concierge first comes into view
  const cgInit = () => (ScrollTrigger.create({ trigger: '#build', start: 'top 60%', end: 'bottom 40%', toggleClass: { targets: document.body, className: 'in-build' } }), (new IntersectionObserver(es => es.forEach(e => document.body.classList.toggle('cg-view', e.isIntersecting)), { rootMargin: '-20% 0px -30% 0px' })).observe($('#cg')), ScrollTrigger.create({ trigger: '#cg', start: 'top 70%', once: true, onEnter: () => { react('wave'); go(0); } }));
  if (window.SCENE && SCENE.anchor) SCENE.anchor($('#cgStage'));
  gsap.ticker.add(() => { if (window.SCENE && SCENE.anchored) document.body.classList.toggle('cg-on', SCENE.anchored() > 0.5); });

  /* =========================================================
     5. PDF QUOTE (jsPDF)
     ========================================================= */
  const clean = s => String(s).replace(/→/g, 'to').replace(/[✦●]/g, '').replace(/ × /g, ' x ').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  function quoteNo() { const d = today; return 'Q' + d.getFullYear().toString().slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '-' + Math.floor(1000 + Math.random() * 9000); }
  function makePdf() {
    if (!window.jspdf) { alert('PDF tool is still loading, try again in a second.'); return; }
    const r = calc(); const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const Wp = 612, Hp = 792, L = 50, R = Wp - 50;
    const INK = [11, 14, 19], ACC = [37, 99, 235], MUT = [108, 116, 130], LINE = [226, 230, 236], PAPER = [255, 255, 255], SKY = [140, 194, 255];
    const name = $('#cName').value.trim(), comp = $('#cCompany').value.trim(), mail = $('#cEmail').value.trim();
    const no = quoteNo(), valid = new Date(today.getTime() + SITE.validDays * 864e5);
    const fmt = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    let y = 0;
    const pageBg = () => { doc.setFillColor(...PAPER); doc.rect(0, 0, Wp, Hp, 'F'); };
    const footer = () => { doc.setDrawColor(...LINE); doc.line(L, Hp - 40, R, Hp - 40); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...MUT);
      doc.text(clean('WEBSITE DESIGN & DEVELOPMENT  ·  ' + SITE.provider.name.toUpperCase()), L, Hp - 26); doc.text('QUOTE ' + no + '  ·  PAGE ' + doc.getNumberOfPages(), R, Hp - 26, { align: 'right' }); };
    const need = h => { if (y + h > Hp - 60) { footer(); doc.addPage(); pageBg(); y = 60; } };
    pageBg();
    // header band
    doc.setFillColor(...INK); doc.rect(0, 0, Wp, 190, 'F'); doc.setFillColor(77, 159, 255); doc.rect(0, 190, Wp, 2.5, 'F');
    doc.setTextColor(140, 148, 160); doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
    doc.text('PROPOSAL  ·  QUOTE', L, 46); doc.text(fmt(today).toUpperCase(), R, 46, { align: 'right' });
    doc.setTextColor(...PAPER); doc.setFont('helvetica', 'bold'); doc.setFontSize(50); doc.text('Website', L, 108);
    doc.setTextColor(...SKY); doc.text('quote.', L + doc.getTextWidth('Website ') , 108);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(190, 197, 208);
    doc.text(clean('A professional business website, built on the platform you choose.'), L, 136);
    doc.setFontSize(8); doc.setTextColor(140, 148, 160);
    const cols = [['PREPARED FOR', name || '-'], ['COMPANY', comp || '-'], ['QUOTE NO.', no], ['VALID UNTIL', fmt(valid)]];
    cols.forEach((c, i) => { const x = L + i * 128; doc.text(c[0], x, 162); doc.setTextColor(...PAPER); doc.setFontSize(10); doc.text(clean(c[1]).slice(0, 24), x, 176); doc.setTextColor(140, 148, 160); doc.setFontSize(8); });
    y = 226;
    // package line
    doc.setTextColor(...ACC); doc.setFontSize(8); doc.text('YOUR SELECTION', L, y);
    doc.setTextColor(...INK); doc.setFont('helvetica', 'bold'); doc.setFontSize(19);
    doc.text(clean(r.pkgName), L, y + 22);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...MUT);
    doc.text(clean(`${r.pages} pages  ·  ${r.items.filter(i => i.price).length} items  ·  ${st.sites} website${st.sites > 1 ? 's' : ''}${r.weeks ? '  ·  about ' + r.weeks + ' weeks' : ''}`), R, y + 22, { align: 'right' });
    y += 42;
    // client message
    const msg = $('#cMsg').value.trim();
    if (msg) {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5);
      let ml = doc.splitTextToSize(clean(msg), R - L - 36); if (ml.length > 24) { ml = ml.slice(0, 24); ml[23] += ' ...'; }
      const bh = ml.length * 14 + 40;
      doc.setFillColor(241, 245, 251); doc.roundedRect(L, y, R - L, bh, 8, 8, 'F');
      doc.setFillColor(...ACC); doc.rect(L, y + 10, 2.5, bh - 20, 'F');
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...ACC);
      doc.text(clean('MESSAGE FROM ' + (name || 'THE CLIENT').toUpperCase()), L + 18, y + 18);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor(...INK);
      doc.text(ml, L + 18, y + 34);
      y += bh + 18;
    }
    // table
    const head = () => { doc.setFont('helvetica', 'normal'); doc.setDrawColor(...INK); doc.setLineWidth(0.8); doc.line(L, y, R, y); y += 14; doc.setFontSize(7.5); doc.setTextColor(...MUT);
      doc.text('ITEM', L, y); doc.text('QTY', R - 120, y, { align: 'right' }); doc.text('PRICE', R, y, { align: 'right' }); y += 8; doc.setLineWidth(0.4); };
    head();
    let lastCat = '';
    r.items.forEach(it => {
      need(22);
      if (it.cat !== lastCat) { y += 8; doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(...ACC); doc.text(clean(it.cat), L, y + 6); y += 12; lastCat = it.cat; }
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...INK);
      y += 14; doc.text(clean(it.name), L, y); doc.text(String(it.q), R - 120, y, { align: 'right' });
      doc.text(it.price ? money(it.total) : 'Free', R, y, { align: 'right' });
      y += 6; doc.setDrawColor(...LINE); doc.line(L, y, R, y);
    });
    if (!r.items.filter(i => i.price).length) { y += 16; doc.setTextColor(...MUT); doc.text('No items selected yet.', L, y); y += 6; }
    // options
    need(110); y += 22; doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(...ACC); doc.text('Platform, domain & upkeep', L, y); y += 4;
    r.ch.forEach(({ g, c }) => {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...MUT); y += 16; doc.text(clean(g.label), L, y);
      doc.setTextColor(...INK); doc.text(clean(c.name), L + 170, y);
      const pr = (c.once ? '+' + money(c.once) + ' one-time' : '') + (c.monthly ? ((c.freeWithCare && r.care) ? 'Free with Care' : money(c.monthly) + ' / month') : '') || (c.id === 'request' ? '$35 / hour' : '$0');
      doc.text(pr, R, y, { align: 'right' }); y += 6; doc.setDrawColor(...LINE); doc.line(L, y, R, y);
    });
    // totals
    need(150); y += 26;
    doc.setFillColor(...INK); doc.roundedRect(L, y, R - L, 112, 10, 10, 'F');
    const ty = y; doc.setTextColor(140, 148, 160); doc.setFontSize(8);
    doc.text('ONE-TIME TOTAL', L + 20, ty + 26); doc.text('MONTHLY', L + 300, ty + 26);
    doc.setTextColor(...SKY); doc.setFont('helvetica', 'bold'); doc.setFontSize(36); doc.text(money(r.once), L + 20, ty + 66);
    doc.setTextColor(...PAPER); doc.setFontSize(22); doc.text(r.monthly ? money(r.yearlyCare ? r.yearlyCare / 12 : r.monthly) + ' / mo' : '$0', L + 300, ty + 62);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(190, 197, 208);
    const notes = [];
    if (r.pkg) notes.push(`Package price${r.extras ? ' + extras' : ''}: you save ${money(r.itemsSum - r.base)} vs item by item (${money(r.itemsSum)}).`);
    if (r.pct) notes.push(`${r.pct}% multi-site discount applied (${st.sites} websites, before discount ${money(r.gross)}).`);
    if (r.belowMin) notes.push(`Minimum project ${money(SITE.minProject)} applied.`);
    if (r.yearlyCare) notes.push(`Care billed yearly: ${money(r.yearlyCare)} (2 months free).`);
    notes.push('50% to start, 50% before launch. Subscriptions (platform, domain, email) are billed to you directly. Automations (chatbots, email/SMS, booking setup, SEO or ad tracking) are not included; the site is built ready to connect them.');
    notes.push('Any feature not listed in this quote is costed separately and starts only after you approve the price.');
    doc.text(doc.splitTextToSize(clean(notes.join('  ')), R - L - 40), L + 20, ty + 86);
    y += 132;
    // market comparison
    if (r.pages) {
      need(70); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(...ACC); doc.text('Compared with the market', L, y); y += 16;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...INK);
      doc.text(clean(`Typical freelancer for ${r.pages} pages: about ${money(r.free)}   ·   typical agency: about ${money(r.agency)}`), L, y); y += 14;
      doc.setTextColor(...ACC); doc.text(clean(`This quote: ${money(r.once)} — about ${Math.max(0, Math.round((1 - r.once / r.free) * 100))}% less than a freelancer and ${Math.max(0, Math.round((1 - r.once / r.agency) * 100))}% less than an agency.`), L, y);
      y += 12; doc.setFontSize(7.5); doc.setTextColor(...MUT); doc.text('Market figures are approximate typical US prices; scope differs between providers.', L, y); y += 10;
    }
    // included + terms
    need(150); y += 18; doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor(...ACC); doc.text('Always included', L, y); y += 14;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(...INK);
    ['Mobile-first design', '60 days of free edits after launch', '2 design + 2 page revision rounds', 'Handover video: how to edit', 'You own your domain, content and accounts', 'Every page, form and link checked at launch']
      .forEach((t, i) => { doc.text('-  ' + t, L + (i % 2) * 260, y + Math.floor(i / 2) * 14); });
    y += 52;
    // signatures
    need(80); y += 20; doc.setDrawColor(...INK); doc.line(L, y + 30, L + 220, y + 30); doc.line(R - 220, y + 30, R, y + 30);
    doc.setFontSize(7.5); doc.setTextColor(...MUT); doc.text('CLIENT SIGNATURE / DATE', L, y + 42); doc.text(clean(SITE.provider.name.toUpperCase() + ' / DATE'), R - 220, y + 42);
    footer();
    const fname = 'Website-Quote-' + (comp || name || 'Custom').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '') + '-' + no + '.pdf';
    if (DL) DL.save({ filename: fname, data: doc.output('blob') }).catch(e => { if (e && e.code === 'declined') say('No problem, the quote is still here whenever you want it.'); });
    else doc.save(fname);
    SCENE && SCENE.react('spin'); say('Your quote is <b>downloading</b>. Send it back when you\'re ready!');
  }
  $('#pdfBtn').addEventListener('click', makePdf);
  $('#clientForm') && $('#clientForm').addEventListener('submit', e => { e.preventDefault(); makePdf(); });
  $('#pdfBtn2').addEventListener('click', makePdf);

  /* print full proposal */
  $('#printBtn').addEventListener('click', () => {
    const r = calc();
    const rows = r.items.map(i => `<tr><td>${i.name}</td><td class="r">${i.q}</td><td class="r">${i.price ? money(i.total) : 'Free'}</td></tr>`).join('');
    const opts = r.ch.map(({ g, c }) => `<tr><td>${g.label}</td><td>${c.name}</td><td class="r">${c.once ? '+' + money(c.once) : ''}${c.monthly ? ((c.freeWithCare && r.care) ? 'Free with Care' : money(c.monthly) + '/mo') : ''}</td></tr>`).join('');
    $('#print').innerHTML = `<section><p class="muted">PROPOSAL · ${today.toLocaleDateString()}</p><h1>Website <em>proposal.</em></h1>
      <p>Prepared for: <b>${$('#cName').value || '__________'}</b> · ${$('#cCompany').value || '__________'} — by ${SITE.provider.name}</p>${$('#cMsg').value.trim() ? `<p class="msg"><b>Message from the client:</b><br>${esc($('#cMsg').value.trim()).replace(/\n/g, '<br>')}</p>` : ''}</section>
      <section><h2>01 · What you get</h2><table>${FEATS.map(f => `<tr><td><b>${f[0]}</b><br><span class="muted">${f[2]}</span></td></tr>`).join('')}</table></section>
      <section><h2>02 · Process</h2><table>${$$('.step:not(.step--need)').map(s => `<tr><td><b>${s.querySelector('h3').textContent}</b> — ${s.querySelector('p').textContent}</td><td class="r muted">${s.querySelector('small').textContent}</td></tr>`).join('')}</table></section>
      <section><h2>03 · Packages</h2><table><tr><th>Package</th><th>Pages</th><th class="r">Price</th></tr>${PACKAGES.map(p => `<tr><td>${p.name}</td><td>${p.pages} · ${p.time}</td><td class="r">${money(p.price)}</td></tr>`).join('')}</table></section>
      <section><h2>04 · Your selection — ${r.pkgName}</h2><table><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th></tr>${rows}</table>
      <table>${opts}</table><table><tr class="tot"><td>One-time total${r.pct ? ' (' + r.pct + '% multi-site discount)' : ''}</td><td class="r">${money(r.once)}</td></tr><tr class="tot"><td>Monthly</td><td class="r">${money(r.yearlyCare ? r.yearlyCare / 12 : r.monthly)}</td></tr></table>
      <p class="muted">${r.weeks ? 'Estimated timeline: about ' + r.weeks + ' weeks. ' : ''}Prices exclude platform, domain and email subscriptions.</p></section>
      <section><h2>05 · Terms</h2><table>${$$('#acc details').map(d => `<tr><td><b>${d.querySelector('summary').textContent}</b> — ${d.querySelector('p').textContent}</td></tr>`).join('')}</table>
      <div class="sig"><div>Client signature / date</div><div>${SITE.provider.name} / date</div></div></section>`;
    window.print();
  });

  // mail / copy
  const mailBtn = $('#mailBtn');
  if (!SITE.provider.email) mailBtn.textContent = 'Copy quote summary';
  mailBtn.addEventListener('click', e => {
    e.preventDefault(); const r = calc();
    const txt = `Website quote — ${r.pkgName}\n${r.items.filter(i => i.price).map(i => `- ${i.name}${i.q > 1 ? ' x' + i.q : ''}: ${money(i.total)}`).join('\n')}\n${r.ch.map(({ g, c }) => `${g.label}: ${c.name}`).join('\n')}\nOne-time: ${money(r.once)}  Monthly: ${money(r.monthly)}\nName: ${$('#cName').value}  Company: ${$('#cCompany').value}${$('#cMsg').value.trim() ? '\n\nMessage:\n' + $('#cMsg').value.trim() : ''}`;
    if (SITE.provider.email) location.href = `mailto:${SITE.provider.email}?subject=${encodeURIComponent('Website quote')}&body=${encodeURIComponent(txt)}`;
    else navigator.clipboard && navigator.clipboard.writeText(txt).then(() => { mailBtn.textContent = 'Copied ✓'; setTimeout(() => mailBtn.textContent = 'Copy quote summary', 2000); });
    SCENE && SCENE.react('wave');
  });

  /* =========================================================
     6. TIMELINE (gantt)
     ========================================================= */
  const TL = {
    starter: { days: 10, rows: [
      ['Discovery', 'Kick-off call, goals, content list', [[0, 1, 'me', 'Call + brief'], [0.5, 2.5, 'you', 'Send logo, text, photos']]],
      ['Sitemap', 'Page list + platform agreed', [[1, 2, 'me', 'Sitemap'], [2, 2.5, 'you slim', '']]],
      ['Design', 'Home page design, 2 rounds', [[2.5, 4.5, 'me', 'Design'], [4.5, 5.5, 'you', 'Feedback']]],
      ['Build', 'All pages and forms, SEO-friendly', [[5, 8, 'me', 'Build']]],
      ['Review', 'You click through everything', [[8, 9, 'you', 'Your review'], [8.5, 9.5, 'me', 'Fixes']]],
      ['Launch', 'Go live + test every form', [[9.5, 10, 'me', '']]]
    ], ms: [[0, 'Kick-off'], [5.5, 'Design approved'], [10, 'Live']] },
    business: { days: 20, rows: [
      ['Discovery', 'Kick-off call, goals, content list', [[0, 2, 'me', 'Call + brief'], [1, 5, 'you', 'Send logo, text, photos']]],
      ['Sitemap', 'Page list + platform agreed', [[2, 3.5, 'me', 'Sitemap'], [3.5, 4.5, 'you slim', '']]],
      ['Design', 'Home page design, 2 rounds', [[4.5, 8.5, 'me', 'Design'], [8.5, 10, 'you', 'Feedback']]],
      ['Build', 'Pages, forms, tool spots', [[9.5, 16, 'me', 'Build']]],
      ['Review', 'You click through everything', [[16, 18, 'you', 'Your review'], [17, 19, 'me', 'Fixes']]],
      ['Launch', 'Go live + test every form', [[19, 20, 'me', '']]]
    ], ms: [[0, 'Kick-off'], [10, 'Design approved'], [20, 'Live']] },
    growth: { days: 30, rows: [
      ['Discovery', 'Kick-off call, goals, content list', [[0, 2, 'me', 'Call + brief'], [1, 6, 'you', 'Send logo, text, photos']]],
      ['Sitemap', 'Page list, redirects plan', [[2, 4.5, 'me', 'Sitemap + migration plan'], [4.5, 5.5, 'you slim', '']]],
      ['Design', 'Home page design, 2 rounds', [[5.5, 10.5, 'me', 'Design'], [10.5, 12.5, 'you', 'Feedback']]],
      ['Build', 'Pages, blog, landing pages, migration', [[11.5, 24, 'me', 'Build + migration']]],
      ['Review', 'You click through everything', [[24, 27, 'you', 'Your review'], [25, 28.5, 'me', 'Fixes + speed pass']]],
      ['Launch', 'Redirects live + test every form', [[28.5, 30, 'me', 'Launch']]]
    ], ms: [[0, 'Kick-off'], [12.5, 'Design approved'], [30, 'Live']] }
  };
  let tlKey = 'business', tlAnim;
  function renderGantt(key, play = true) {
    tlKey = key; const d = TL[key], weeks = d.days / 5;
    const g = $('#gantt'); const cols = `repeat(${weeks},1fr)`;
    g.innerHTML = `<div class="g-head"><span style="padding:10px 0">Phase</span><div class="g-weeks" style="grid-template-columns:${cols}">${Array.from({ length: weeks }, (_, i) => `<span>Week ${i + 1}</span>`).join('')}</div></div>` +
      d.rows.map(r => `<div class="g-row"><div class="g-lab"><b>${r[0]}</b><small>${r[1]}</small></div><div class="g-track"><div class="g-grid" style="grid-template-columns:${cols}">${'<i></i>'.repeat(weeks)}</div>
      ${r[2].map(b => `<div class="g-bar ${b[2]}" style="left:${b[0] / d.days * 100}%;width:${(b[1] - b[0]) / d.days * 100}%">${b[3]}</div>`).join('')}</div></div>`).join('') +
      `<div class="g-row g-row--ms"><div class="g-lab"><b>Milestones</b></div><div class="g-track">${d.ms.map(m => `<i class="g-ms" data-l="${m[1]}" style="left:${Math.min(98, m[0] / d.days * 100)}%"></i>`).join('')}</div></div><i class="g-now"></i>`;
    if (play) playGantt();
  }
  function playGantt() {
    tlAnim && tlAnim.kill();
    const g = $('#gantt'), bars = $$('.g-bar', g), ms = $$('.g-ms', g), now = $('.g-now', g), lab = $('.g-lab', g);
    const off = lab ? lab.getBoundingClientRect().width : 220;
    tlAnim = gsap.timeline()
      .fromTo($$('.g-row', g), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.06, ease: 'power3.out' })
      .fromTo(bars, { scaleX: 0 }, { scaleX: 1, duration: 0.8, stagger: 0.07, ease: 'power3.inOut' }, '-=0.3')
      .fromTo(ms, { scale: 0, rotate: 45 }, { scale: 1, rotate: 45, duration: 0.5, stagger: 0.15, ease: 'back.out(2)' }, '-=0.4')
      .set(now, { opacity: 1, left: off })
      .to(now, { left: () => Math.max(g.clientWidth, $('.g-row', g).offsetWidth) - 1, duration: () => g.scrollWidth > g.clientWidth + 4 ? 5 : 3.2, ease: 'none',
        onUpdate() {
          const x = parseFloat(now.style.left), scrolls = g.scrollWidth > g.clientWidth + 4;
          if (scrolls) g.scrollLeft = Math.max(0, x - g.clientWidth * 0.6);          // phones: the chart follows the playhead
          const gx = g.getBoundingClientRect().left - g.scrollLeft;
          $$('.g-bar', g).forEach(b => { const r = b.getBoundingClientRect(); b.style.filter = (x >= r.left - gx && x <= r.right - gx) ? 'brightness(1.25)' : ''; });
        } })
      .to(now, { opacity: 0, duration: 0.3 })
      .set(now, { left: off })
      .add(() => { if (g.scrollWidth > g.clientWidth + 4) gsap.to(g, { scrollLeft: 0, duration: 1, ease: 'power2.inOut', delay: 0.4 }); });
  }
  $$('[data-tl]').forEach(b => b.addEventListener('click', () => { $$('[data-tl]').forEach(x => x.classList.toggle('on', x === b)); renderGantt(b.dataset.tl); SCENE && SCENE.react('nod'); }));
  renderGantt('business', false);

  /* =========================================================
     7. SPEECH BUBBLE (follows the character's head)
     ========================================================= */
  const bubble = $('#bubble'); let bubbleTimer, bubbleOn = false;
  function say(html, ms = 3800) {
    if (innerWidth <= 1080 || (window.SCENE && SCENE.anchored && SCENE.anchored() > 0.2)) return;
    bubble.innerHTML = html; bubble.classList.add('show'); bubbleOn = true;
    clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => { bubble.classList.remove('show'); bubbleOn = false; }, ms);
  }
  gsap.ticker.add(() => {
    if (!bubbleOn || !window.SCENE || !SCENE.headScreen) return;
    const p = SCENE.headScreen(); const w = bubble.offsetWidth, h = bubble.offsetHeight;
    const leftSide = p.x > innerWidth * 0.55;
    const x = leftSide ? p.x - w - 60 : p.x + 60, y = p.y - h - 30;
    bubble.style.left = Math.max(12, Math.min(innerWidth - w - 12, x)) + 'px'; bubble.style.top = Math.max(80, y) + 'px';
    bubble.style.right = 'auto'; bubble.style.bottom = 'auto';
    bubble.style.borderRadius = leftSide ? '14px 14px 4px 14px' : '14px 14px 14px 4px';
  });
  const TIPS = {
    hero: 'Hi! I build websites. <b>Scroll</b> and watch me put one together.',
    what: 'Everything below is <b>included.</b>',
    process: 'Every step has a date. <b>No surprises.</b>',
    timeline: 'Switch packages to see <b>your weeks.</b>',
    build: 'Tick what you need — your <b>total updates live.</b>',
    terms: 'Plain words. <b>No fine print.</b>',
    cta: 'Here it is, <b>your finished website.</b> Download the quote and we make it real.'
  };

  /* =========================================================
     8. SCROLL CHOREOGRAPHY (3D scene + chapters)
     ========================================================= */
  // kit (website pieces) follows the scroll; Pip is moved by chapter (see moveRobot)
  const STATES = {
    hero:     { kx: 6.5, ky: 3.2, kz: -6, krx: 0.15, kry: -0.4, ks: 0,    A: 0.3,  kSpin: 0 },
    what:     { kx: 6.5, ky: 3.2, kz: -6, krx: 0.1,  kry: -0.6, ks: 0,    A: 1,    kSpin: 0 },
    process:  { kx: 6.5, ky: 3.2, kz: -6, krx: 0.1,  kry: -0.6, ks: 0,    A: 1,    kSpin: 0 },
    timeline: { kx: 6.5, ky: 3.2, kz: -6, krx: 0.1,  kry: -0.6, ks: 0,    A: 1,    kSpin: 0 },
    packages: { kx: 6.5, ky: 3.2, kz: -6, krx: 0.1,  kry: -0.6, ks: 0,    A: 1,    kSpin: 0 },
    build:    { kx: 6.5, ky: 3.2, kz: -6, krx: 0.1,  kry: -0.6, ks: 0,    A: 1,    kSpin: 0 },
    terms:    { kx: 4.6, ky: 2.2, kz: -3, krx: 0.1,  kry: -0.4, ks: 0,    A: 0.2,  kSpin: 0 },
    cta:      { kx: 4.6, ky: 2.2, kz: -3, krx: 0.1,  kry: -0.4, ks: 0.48, A: 1,    kSpin: 6.28 }
  };
  // Pip: "stage" poses (world units, scaled to the screen) and companion spots along the bottom edge
  const POSE = { hero: { cx: 3.7, cy: -1.15, cs: 1.05, cry: -0.4 }, cta: { cx: 4.25, cy: -1.2, cs: 1.3, cry: -0.5 } };
  const SPOT = { what: 0.88, process: -0.88, timeline: 0.88, packages: -0.88, build: 0.88, terms: 0.88 };
  let robotAt = null;
  function moveRobot(n) {
    if (!window.SCENE || n === robotAt) return; robotAt = n;
    const mob = SCENE.isMobile(), f = mob ? 1 : SCENE.halfW() / 6.73;
    const stage = n === 'hero' || (!mob && POSE[n]);
    gsap.killTweensOf(S, 'front,px,cx,cy,cs,cry');
    if (stage) {
      const p = POSE[n] || POSE.cta, sit = n === 'hero' ? 1 : 0;
      gsap.to(S, { cx: p.cx * f, cy: p.cy, cs: p.cs, cry: p.cry, front: 0, sit, duration: S.front > 0.5 ? 1.1 : 0.8, ease: 'power2.inOut', onComplete: () => SCENE.react('nod') });
      if (S.front > 0.5) SCENE.react('hop');
      return;
    }
    const px = mob ? 0.8 : (SPOT[n] !== undefined ? SPOT[n] : S.px);
    if (S.front < 0.5) {             // stand up from the desk, then jump down to the bottom edge
      S.px = px; SCENE.react('hop');
      gsap.to(S, { front: 1, duration: 1.1, ease: 'power2.inOut' });
      gsap.to(S, { sit: 0, duration: 0.5, ease: 'power2.out' });
      return;
    }
    const dist = Math.abs(px - S.px) * (SCENE.halfW() - SCENE.edge());
    if (dist < 0.05) return;
    // walk at a steady pace; legs are synced to the distance in scene.js
    gsap.to(S, { px, duration: Math.max(0.7, dist / 3.4), ease: 'sine.inOut', onComplete: () => SCENE.react('hop') });
  }
  const chapters = $$('[data-chapter]');
  // starting pose
  if (window.SCENE) { Object.assign(S, { cx: POSE.cta.cx * SCENE.halfW() / 6.73, cy: POSE.cta.cy, cs: POSE.hero.cs, cry: POSE.cta.cry, front: 0, sit: 1 }); robotAt = 'hero'; }
  let sceneTL, prog = 0;
  function buildSceneTL() {
    sceneTL && sceneTL.kill();
    const max = ScrollTrigger.maxScroll(window) || 1;
    const f = window.SCENE && !SCENE.isMobile() ? SCENE.halfW() / 6.73 : 1;
    const pts = chapters.map(el => ({ n: el.dataset.chapter, t: Math.min(1, Math.max(0, (el.getBoundingClientRect().top + scrollY - innerHeight * 0.55) / max)) }));
    pts[0].t = 0;
    const scaled = n => { const s = Object.assign({}, STATES[n]); s.kx *= f; return s; };
    Object.assign(S, scaled(pts[0].n));
    sceneTL = gsap.timeline({ paused: true });
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1].t, b = Math.max(pts[i].t, a + 0.001);
      sceneTL.to(S, Object.assign(scaled(pts[i].n), { duration: b - a, ease: 'power1.inOut' }), a);
    }
    sceneTL.to({}, { duration: Math.max(0.001, 1 - sceneTL.duration()) });
    prog = scrollY / max; sceneTL.progress(prog);
  }
  gsap.ticker.add(() => {
    if (!sceneTL) return;
    const max = ScrollTrigger.maxScroll(window) || 1;
    prog += (scrollY / max - prog) * (reduce ? 1 : 0.075);
    sceneTL.progress(Math.min(1, Math.max(0, prog)));
  });

  /* =========================================================
     9. MOTION — reveals, splits, counters, process, nav
     ========================================================= */
  // terminal-style typing line in the hero
  function typeLoop() {
    const el = $('#typed'); if (!el || reduce) return;
    const words = ['mobile-first design', 'ready for the tools you use', 'clean, SEO-friendly pages', 'launch in 2–6 weeks', 'you own everything'];
    let w = 0, i = words[0].length, del = true;
    const tick = () => {
      const word = words[w];
      if (del) { i--; if (i <= 0) { del = false; w = (w + 1) % words.length; } }
      else { i++; if (i >= words[w].length) { del = true; el.textContent = words[w]; return setTimeout(tick, 1800); } }
      el.textContent = words[w].slice(0, Math.max(0, i));
      setTimeout(tick, del ? 28 : 55);
    };
    setTimeout(tick, 1600);
  }

  function initMotion() {
    cgInit();
    // hero title chars
    const heroLines = $$('.hero__title .line');
    const heroSplit = SplitText.create('.hero__title', { type: 'chars', charsClass: 'ch' });
    const intro = gsap.timeline({ delay: 0.1 });
    intro.from(heroSplit.chars, { yPercent: 110, duration: 1, stagger: 0.03, ease: 'expo.out' })
      .from('.hero__type', { opacity: 0, duration: 0.5 }, 0.1)
      .from('.hero__meta span', { y: 14, opacity: 0, stagger: 0.08, duration: 0.6 }, 0.2)
      .from('.hero__stats>div', { y: 26, opacity: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out' }, 0.6)
      .from('.hero__cta .btn, .hpk', { y: 20, opacity: 0, stagger: 0.08, duration: 0.7, ease: 'power3.out' }, 0.8)
      .from('.nav', { yPercent: -100, duration: 0.8, ease: 'power3.out' }, 0.3)
      .add(() => { SCENE && SCENE.react('wave'); say(TIPS.hero, 4500); }, 0.9)
      .add(typeLoop, 0.6);

    // split paragraphs & headings
    $$('.split').forEach(el => {
      const sp = SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'ln' });
      gsap.from(sp.lines, { yPercent: 105, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    $$('.split-h').forEach(el => {
      const sp = SplitText.create(el, { type: 'words', mask: 'words' });
      gsap.from(sp.words, { yPercent: 110, duration: 1.1, stagger: 0.06, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } });
    });
    $$('.sec__head .kick, .process__head .kick').forEach(el => gsap.from(el, { x: -12, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
    $$('.sec__head').forEach(el => gsap.fromTo(el, { '--w': 0 }, { '--w': 1, scrollTrigger: { trigger: el, start: 'top 85%' } }));
    $$('.feat__ic path, .feat__ic rect, .feat__ic circle').forEach(el => { try { const L = el.getTotalLength(); el.style.strokeDasharray = L; el.style.strokeDashoffset = L; } catch (e) {} });
    gsap.timeline({ scrollTrigger: { trigger: '#feats', start: 'top 85%', once: true } })
      .to('.feat__ic path, .feat__ic rect, .feat__ic circle', { strokeDashoffset: 0, duration: 1.1, stagger: 0.02, ease: 'power2.out' }, 0.25)
      .from('.feat__n', { opacity: 0, x: 8, stagger: 0.08, duration: 0.5 }, 0.3);
    ScrollTrigger.create({ trigger: '#pk', start: 'top 75%', once: true, onEnter: () => { deckOpen = true; layoutDeck(true); } });
    // closing headline: the outline "depth" of every letter leans towards the pointer
    { const big = $('.cta__big'), sec = $('.cta'); if (big && sec && !reduce) sec.addEventListener('pointermove', e => { const r = big.getBoundingClientRect(); big.style.setProperty('--px', Math.max(-0.3, Math.min(1.3, (e.clientX - r.left) / r.width)).toFixed(3)); }, { passive: true }); }
    gsap.from('.cta__big .line', { yPercent: 100, opacity: 0, stagger: 0.12, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.cta', start: 'top 70%' } });

    // counters
    // numbers count up every time they scroll into view (and reset when they leave)
    const countIO = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target._run() : e.target._reset()), { threshold: 0 });
    $$('.count').forEach(el => {
      const to = +el.dataset.to, o = { v: 0 }, fmt = v => el.dataset.sep ? Math.round(v).toLocaleString('en-US') : String(Math.round(v));
      let tw = null;
      const run = () => { tw && tw.kill(); o.v = 0; el.textContent = fmt(0); tw = gsap.to(o, { v: to, duration: reduce ? 0 : 1.6, ease: 'power3.out', onUpdate: () => el.textContent = fmt(o.v) }); };
      const reset = () => { tw && tw.kill(); o.v = 0; el.textContent = fmt(0); };
      countIO.observe(el); el._run = run; el._reset = reset;
    });
    // market bars
    $$('.bar__t i').forEach(i => { i.style.left = i.dataset.l + '%'; i.style.width = i.dataset.w + '%'; const u = i.nextElementSibling;
      u.style.left = (i.parentElement.parentElement.classList.contains('bar--dark') ? +i.dataset.l + 1.5 : +i.dataset.l + +i.dataset.w + 1.5) + '%'; });
    gsap.timeline({ scrollTrigger: { trigger: '.cmp', start: 'top 80%' } })
      .to('.bar__t i', { scaleX: 1, duration: 1.2, stagger: 0.15, ease: 'expo.out' })
      .to('.bar__t u', { opacity: 1, duration: 0.4, stagger: 0.15 }, 0.5);

    // marquee (speeds up with scroll velocity, direction follows)
    const mq = $('.marquee__track'); const loopW = () => mq.scrollWidth / 2;
    let mqx = 0, dir = 1;
    ScrollTrigger.create({ onUpdate: s => { dir = s.direction; } });
    gsap.ticker.add(() => { mqx -= (0.6 + Math.min(Math.abs(vel), 40) * 0.12) * dir; const w = loopW(); if (mqx < -w) mqx += w; if (mqx > 0) mqx -= w; gsap.set(mq, { x: mqx }); });

    // process — horizontal pinned track with rail
    const mm = gsap.matchMedia();
    mm.add('(min-width: 761px)', () => {
      const track = $('#track'), nodes = $$('.rail__nodes span'), steps = $$('.step:not(.step--need)');
      const pinEl = $('.process__pin'); const dist = () => Math.max(0, track.scrollWidth - innerWidth + (parseFloat(getComputedStyle(pinEl).paddingLeft) || 60) * 2);
      gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: {
        trigger: '.process', pin: '.process__pin', scrub: 0.8, start: 'top top', end: () => '+=' + dist(), invalidateOnRefresh: true,
        onUpdate: self => {
          gsap.set('#railFill', { scaleX: self.progress });
          const k = Math.min(5, Math.floor(self.progress * 6.2));
          nodes.forEach((n, i) => n.classList.toggle('on', i <= k));
          steps.forEach((s, i) => s.classList.toggle('is-on', i === k));
        } } });
    });
    mm.add('(max-width: 760px)', () => {
    });

    // gantt plays when visible
    // the timeline replays every time it scrolls into view
    let ganttSeen = false;
    new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !ganttSeen) { ganttSeen = true; playGantt(); } else if (!e.isIntersecting) ganttSeen = false; }), { threshold: 0.35 }).observe($('#gantt'));

    // chapters: background, nav state, tips
    const navLinks = $$('.nav__links a');
    chapters.forEach(el => {
      const n = el.dataset.chapter;
      ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%',
        onToggle: self => {
          if (!self.isActive) return;
          setChapterBg(n); moveRobot(n); window.__setRail && window.__setRail(n);
          navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + n || (n === 'timeline' && a.getAttribute('href') === '#process')));
          if (TIPS[n] && n !== 'hero') say(TIPS[n]);
          // closing section: Pip takes the assembled website in both hands and hands it over
          if (window.SCENE) { gsap.killTweensOf(S, 'give,fs'); gsap.to(S, { fs: n === 'cta' ? 0.58 : 0.42, duration: 0.7, ease: 'power2.inOut' });
            if (n === 'cta') gsap.to(S, { give: 1, duration: 0.9, delay: 0.8, ease: 'power2.inOut', onComplete: () => SCENE.react('give') });
            else if (S.give) gsap.to(S, { give: 0, duration: 0.45, ease: 'power2.out' }); }
          if (n === 'packages') SCENE && SCENE.react('hop');
        } });
    });

    // nav: progress, hide/show, solid
    const nav = $('.nav');
    ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => {
      gsap.set('#progress', { scaleX: s.progress });
      nav.classList.toggle('is-solid', scrollY > 40);
      nav.classList.toggle('is-hidden', s.direction === 1 && scrollY > innerHeight * 0.8);
    } });

    // anchor links smooth scroll
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href'); if (id.length < 2 && id !== '#') return;
      e.preventDefault(); gsap.to(window, { scrollTo: { y: id === '#top' ? 0 : id, offsetY: 60 }, duration: 1.3, ease: 'power3.inOut' });
    }));

    $$('.mag').forEach(magnet);
    ScrollTrigger.addEventListener('refresh', buildSceneTL);
    ScrollTrigger.sort();   // triggers below the pinned process section must account for its pin space
    ScrollTrigger.refresh();
  }

  /* =========================================================
     10. LOADER → START
     ========================================================= */
  const num = $('#loadNum'), o = { v: 0 };
  const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1500))]);
  gsap.to('.loader__line i', { width: '100%', duration: 0.9, ease: 'power2.inOut' });
  gsap.to(o, { v: 100, duration: 0.9, ease: 'power2.inOut', onUpdate: () => num.textContent = Math.round(o.v),
    onComplete: () => fontsReady.then(() => {
      scrollTo(0, 0);
      gsap.timeline()
        .to('.loader__term, .loader__line', { y: -16, opacity: 0, duration: 0.35, ease: 'power2.in' })
        .to('.loader', { opacity: 0, duration: 0.5, ease: 'power2.out' }, '-=0.05')
        .add(() => { document.body.classList.remove('is-loading'); $('.loader').remove(); }, '-=0.3');
      initMotion();
    }) });

  addSpot();

  // --- cards pan in when they scroll into view and pan out when they leave. Time-based ease-in-out:
  //     the scroll only starts the motion, the speed of scrolling never changes it ---
  const PAN = [
    ['.feat', i => (i % 4 < 2 ? -1 : 1)], ['.step', () => 1], ['.pc', i => (i === 0 ? -1 : i === 2 ? 1 : 0)],
    ['.cmp__bars', () => -1], ['.cmp__big', () => 1], ['.gantt', () => 0], ['.cat', () => -1], ['.og', () => -1],
    ['.extras', () => -1], ['.client', () => -1], ['.acc details', i => (i % 2 ? 1 : -1)], ['.scope-note', () => 0], ['.cg', () => 0]
  ];
  if (!reduce) {
    const panIO = new IntersectionObserver(es => {
      let k = 0;
      es.forEach(e => {
        const el = e.target;
        if (e.isIntersecting) { el.style.setProperty('--pd', (Math.min(k++, 5) * 0.07) + 's'); el.classList.add('in'); }
        else { el.style.setProperty('--pd', '0s'); el.classList.remove('in'); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    PAN.forEach(([sel, dir]) => $$(sel).forEach((el, i) => {
      const d = dir(i), dist = innerWidth < 760 ? 36 : 70;
      el.classList.add('pan'); el.style.setProperty('--px', (d * dist) + 'px'); el.style.setProperty('--py', (d === 0 ? 40 : 0) + 'px');
      panIO.observe(el);
    }));
  }

  // --- info tips: a tiny "?" after elements that need a little more explanation ---
  const tipBox = document.createElement('div'); tipBox.className = 'tipbox'; tipBox.setAttribute('role', 'tooltip'); tipBox.id = 'tipbox'; document.body.appendChild(tipBox);
  let tipFor = null;
  function showTip(b) {
    tipFor = b; tipBox.textContent = b.dataset.tipText; tipBox.classList.add('show');
    const r = b.getBoundingClientRect(), w = tipBox.offsetWidth, h = tipBox.offsetHeight;
    const below = r.top < h + 16;
    const x = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 - w / 2));
    tipBox.style.left = x + 'px'; tipBox.style.top = (below ? r.bottom + 10 : r.top - h - 10) + 'px';
    tipBox.style.setProperty('--ax', (r.left + r.width / 2 - x) + 'px'); tipBox.classList.toggle('below', below);
    b.setAttribute('aria-describedby', 'tipbox');
  }
  function hideTip() { if (tipFor) tipFor.removeAttribute('aria-describedby'); tipFor = null; tipBox.classList.remove('show'); }
  function addTips() {
    $$('[data-tip]:not([data-tipped])').forEach(el => {
      el.dataset.tipped = 1; if (!el.dataset.tip) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'tip'; b.setAttribute('aria-label', 'More info'); b.textContent = '?'; b.dataset.tipText = el.dataset.tip; b.dataset.cursor = 'Info';
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') showTip(b); });
      b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') hideTip(); });
      b.addEventListener('focus', () => showTip(b)); b.addEventListener('blur', hideTip);
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); tipFor === b ? hideTip() : showTip(b); });
      ['pointerdown', 'mousedown'].forEach(t => b.addEventListener(t, e => e.stopPropagation()));
      el.appendChild(b);
    });
  }
  addTips();
  document.addEventListener('click', e => { if (tipFor && !e.target.closest('.tip')) hideTip(); });
  addEventListener('scroll', hideTip, { passive: true });

  // --- left section rail: jump to any section; the current one is highlighted ---
  const railLinks = $$('.srail a');
  railLinks.forEach(a => a.addEventListener('click', e => { e.preventDefault(); const id = a.getAttribute('href'); gsap.to(window, { scrollTo: { y: id === '#top' ? 0 : id, offsetY: 60 }, duration: 1.2, ease: 'power3.inOut' }); }));
  window.__setRail = n => railLinks.forEach(a => a.classList.toggle('on', a.dataset.sec === n));
  window.__setRail('hero');

  // animated border glow on cards + icon redraw on hover
  $$('.feat,.step,.pc,.oc,.cmp__bars,.cmp__big,.hpk').forEach(e => e.classList.add('glowb'));
  const redraw = svg => {
    if (!svg || reduce) return;
    const parts = svg.querySelectorAll('path,rect,circle');
    parts.forEach(el => { try { const L = el.getTotalLength(); el.style.strokeDasharray = L; gsap.fromTo(el, { strokeDashoffset: L }, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.out', overwrite: true }); } catch (e) {} });
    gsap.fromTo(svg, { rotate: -10, scale: 0.85 }, { rotate: 0, scale: 1, duration: 0.9, ease: 'elastic.out(1,0.45)', overwrite: 'auto', transformOrigin: '50% 50%' });
  };
  $$('.feat').forEach(c => c.addEventListener('pointerenter', () => redraw(c.querySelector('.feat__ic svg'))));
  $$('.step').forEach(c => c.addEventListener('pointerenter', () => redraw(c.querySelector('.step__ic'))));
  // process: the active step gets the glowing border and its icon redraws
  const stepObs = new MutationObserver(ms => ms.forEach(m => { const el = m.target; if (el.classList.contains('is-on') && !el.dataset.drawn) { el.dataset.drawn = 1; redraw(el.querySelector('.step__ic')); } if (!el.classList.contains('is-on')) delete el.dataset.drawn; }));
  $$('.step').forEach(el => stepObs.observe(el, { attributes: true, attributeFilter: ['class'] }));
  update(false);
})();
