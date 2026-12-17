/* ==========================================================================
   TALLER LG — "Del plano al acero"
   JavaScript puro, sin librerías. Cada módulo está aislado: si uno falla,
   el resto sigue funcionando y la página se ve completa.
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- Constantes y utilidades ---------- */
  // Número de WhatsApp (10 dígitos, sin lada país). Único lugar donde vive.
  const WHATSAPP = "8711082510";

  const root = document.documentElement;
  root.classList.add('js-ready');
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const isDesk = () => innerWidth >= 900;
  const waUrl = msg => `https://wa.me/52${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  const safe = fn => { try { fn(); } catch (e) { /* un módulo roto no afecta a los demás */ } };

  let vw = innerWidth, vh = innerHeight;
  let sy = pageYOffset, lastY = sy, vel = 0;

  /* ---------- Engranes: gearPath ---------- */
  function gearPath(teeth, rOut, rIn, rHole, cx = 0, cy = 0, spokes = 0) {
    const a = 2 * Math.PI / teeth, f = n => n.toFixed(2);
    const pt = (r, t) => [cx + r * Math.cos(t), cy + r * Math.sin(t)];
    let d = '';
    for (let i = 0; i < teeth; i++) {
      const th = i * a;
      const p1 = pt(rIn, th - .23 * a), p2 = pt(rOut, th - .13 * a), p3 = pt(rOut, th + .13 * a), p4 = pt(rIn, th + .23 * a);
      const nx = pt(rIn, (i + 1) * a - .23 * a);
      if (i === 0) d += `M${f(p1[0])} ${f(p1[1])}`;
      d += `L${f(p2[0])} ${f(p2[1])}L${f(p3[0])} ${f(p3[1])}L${f(p4[0])} ${f(p4[1])}A${rIn} ${rIn} 0 0 1 ${f(nx[0])} ${f(nx[1])}`;
    }
    d += 'Z';
    const hole = (x, y, r) => `M${f(x + r)} ${f(y)}A${r} ${r} 0 1 0 ${f(x - r)} ${f(y)}A${r} ${r} 0 1 0 ${f(x + r)} ${f(y)}Z`;
    if (rHole > 0) d += hole(cx, cy, rHole);
    if (spokes > 0 && rHole > 0) {
      const rm = (rHole + rIn) / 2, rr = (rIn - rHole) * .27;
      for (let i = 0; i < spokes; i++) {
        const t = i * 2 * Math.PI / spokes + Math.PI / spokes;
        d += hole(cx + rm * Math.cos(t), cy + rm * Math.sin(t), rr);
      }
    }
    return d;
  }
  function fillGears() {
    $$('[data-gear]').forEach(el => {
      const d = gearPath(+el.dataset.teeth, +el.dataset.rout, +el.dataset.rin, +(el.dataset.rhole || 0), +(el.dataset.cx || 0), +(el.dataset.cy || 0), +(el.dataset.spokes || 0));
      if (el.tagName.toLowerCase() === 'svg') {
        let p = $('.gear__p', el);
        if (!p) { p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('class', 'gear__p'); el.appendChild(p); }
        p.setAttribute('d', d);
      } else {
        el.setAttribute('d', d);
        $$('[data-fallback]', el.parentNode).forEach(n => n.remove());
      }
    });
  }

  /* ---------- Cargador ---------- */
  const loader = $('#loader');
  function runLoader() {
    if (!loader) return;
    const num = $('#loadNum'), bar = $('#loadBar');
    const dur = reduce ? 200 : 1300, t0 = performance.now();
    const kill = () => loader && loader.parentNode && loader.remove();
    setTimeout(kill, 2400); // respaldo duro
    (function step(now) {
      const p = clamp((now - t0) / dur), e = 1 - Math.pow(1 - p, 2);
      if (num) num.textContent = String(Math.round(e * 100)).padStart(3, '0');
      if (bar) bar.style.transform = `scaleX(${e})`;
      if (p < 1) requestAnimationFrame(step);
      else setTimeout(() => { loader.classList.add('is-open'); setTimeout(kill, reduce ? 450 : 760); }, reduce ? 0 : 200);
    })(t0);
  }

  /* ---------- WhatsApp: enlaces, flotante y formulario ---------- */
  function setupWhatsApp() {
    const float = $('#waFloat'), form = $('#form'), off = $('#formOff');
    if (!WHATSAPP) {
      if (float) float.hidden = true;
      $$('[data-wa]').forEach(a => { a.hidden = true; });
      if (form) form.hidden = true;
      if (off) off.hidden = false;
      return;
    }
    $$('[data-wa]').forEach(a => {
      a.href = waUrl(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });
    // Globo del botón flotante
    const bubble = $('#waBubble'), close = $('#waClose');
    if (bubble) {
      setTimeout(() => { bubble.classList.add('is-on'); setTimeout(() => bubble.classList.remove('is-on'), 5000); }, 6000);
      if (close) close.addEventListener('click', () => bubble.classList.remove('is-on'));
    }
    if (!form) return;
    const nombre = $('#f-nombre'), tipo = $('#f-tipo'), det = $('#f-det'), err = $('#e-nombre');
    $$('.fld input,.fld textarea', form).forEach(el => {
      const upd = () => el.parentNode.classList.toggle('filled', el.value.trim() !== '');
      el.addEventListener('input', upd); el.addEventListener('blur', upd); upd();
    });
    nombre.addEventListener('input', () => { err.textContent = ''; nombre.parentNode.classList.remove('has-err'); nombre.removeAttribute('aria-invalid'); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const n = nombre.value.trim();
      if (!n) {
        err.textContent = 'Dinos tu nombre para saber con quién hablamos.';
        nombre.parentNode.classList.add('has-err'); nombre.setAttribute('aria-invalid', 'true'); nombre.focus();
        return;
      }
      const msg = `Hola Taller LG, soy ${n}. Necesito: ${tipo.value}. ${det.value.trim()}`.trim();
      const w = window.open(waUrl(msg), '_blank', 'noopener');
      if (!w) location.href = waUrl(msg);
    });
  }

  /* ---------- Header, menú y progreso ---------- */
  const hdr = $('#hdr'), progress = $('#progress');
  function setupMenu() {
    const burger = $('#burger'), menu = $('#menu');
    if (!burger || !menu) return;
    const set = open => {
      root.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', String(!open));
    };
    burger.addEventListener('click', () => set(!root.classList.contains('menu-open')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    addEventListener('resize', () => { if (isDesk()) set(false); });
  }
  function updHeader() {
    const max = document.documentElement.scrollHeight - vh;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? clamp(sy / max) : 0})`;
    if (!hdr) return;
    if (sy < 80) hdr.classList.remove('is-hidden');
    else if (sy > lastY + 4 && !root.classList.contains('menu-open')) hdr.classList.add('is-hidden');
    else if (sy < lastY - 4) hdr.classList.remove('is-hidden');
  }

  /* ---------- Revelados (IO + respaldo por geometría) ---------- */
  const revealEls = $$('[data-reveal]');
  let io = null;
  function setupReveal() {
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      }), { threshold: .12, rootMargin: '0px 0px -8% 0px' });
      revealEls.forEach(el => io.observe(el));
    }
    revealVisible();
    addEventListener('load', () => setTimeout(revealVisible, 2000));
    setTimeout(revealVisible, 2000);
  }
  function revealVisible() {
    revealEls.forEach(el => {
      if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < innerHeight * .95) el.classList.add('is-in');
    });
  }
  let rvRaf = 0;
  const revealRaf = () => { if (rvRaf) return; rvRaf = requestAnimationFrame(() => { rvRaf = 0; revealVisible(); }); };

  /* ---------- Hero: chispas (canvas), soplete, placa 3D, engranes ---------- */
  const hero = $('#inicio'), cv = $('#sparks'), content = $('#heroContent');
  let ctx = null, cw = 0, ch = 0, maxP = 70, sparks = [], heroVis = true;
  const gearsAnchor = $('.hero__gears');
  const gBig = $('.hero__gear--big'), gSmall = $('.hero__gear--small');
  let gearAcc = 0;
  const weldPath = $('#weldPath'), weldSvg = $('#weldSvg'), torch = $('#torch');
  let weldLen = 0;
  const tilt = { rx: 0, ry: 0, trx: 0, try: 0 };
  const chips = $$('.fchip');
  let lastEmitT = 0, lastPhase = '', ambT = 0;
  let pmx = null, pmy = null;

  function sizeCanvas() {
    if (!cv || !hero) return;
    const r = hero.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cw = r.width; ch = r.height;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    maxP = isDesk() ? 160 : 70;
  }
  function emit(x, y, n, spread = 1, power = 1) {
    for (let i = 0; i < n; i++) {
      if (sparks.length >= maxP) sparks.shift();
      const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.15 * spread;
      const sp = (120 + Math.random() * 380) * power;
      sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: .7 + Math.random() * .9, size: 1 + Math.random() * 1.6, b: 0 });
    }
  }
  const heroPoint = el => {
    const r = el.getBoundingClientRect(), h = hero.getBoundingClientRect();
    return [r.left + r.width / 2 - h.left, r.top + r.height / 2 - h.top];
  };
  function stepSparks(dt) {
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.px = p.x; p.py = p.y;
      p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.y > ch && !p.b) { p.y = ch; p.vy *= -.35; p.vx *= .7; p.b = 1; }
      p.life += dt;
      const t = p.life / p.max;
      if (t >= 1) { sparks.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(255,${Math.round(210 - t * 120)},${Math.round(122 - t * 100)},${(1 - t).toFixed(2)})`;
      ctx.lineWidth = p.size * (1 - t * .4);
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
  }
  function setupHero() {
    if (!hero) return;
    if (weldPath) weldLen = weldPath.getTotalLength();
    if (reduce) { if (cv) cv.hidden = true; return; }
    sizeCanvas();
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { heroVis = es[0].isIntersecting; }).observe(hero);
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
      if (e.pointerType === 'mouse') {
        tilt.try = nx * 14; tilt.trx = -ny * 14;
        chips.forEach(c => { const k = +c.dataset.p || 10; c.style.translate = `${nx * k * 2}px ${ny * k * 2}px`; });
        if (pmx !== null) {
          const dx = e.clientX - pmx, dy = e.clientY - pmy;
          if (Math.hypot(dx, dy) > 14 && isDesk()) emit(e.clientX - r.left, e.clientY - r.top, 3, .9, .8);
        }
        pmx = e.clientX; pmy = e.clientY;
      }
    });
    hero.addEventListener('pointerleave', () => { tilt.trx = 0; tilt.try = 0; pmx = null; });
    hero.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') { const r = hero.getBoundingClientRect(); emit(e.clientX - r.left, e.clientY - r.top, 14, 1.1, .9); }
    });
  }
  function updHero(dt, now) {
    if (!hero) return;
    const r = hero.getBoundingClientRect();
    const vis = r.bottom > 0 && r.top < vh;
    // Parallax del contenido + engranes que aceleran con el scroll
    if (sy < vh * 1.3) {
      content.style.transform = `translate3d(0,${(-sy * .3).toFixed(1)}px,0)`;
      content.style.opacity = String(1 - clamp(sy / (vh * .95)) * .55);
    }
    gearAcc += (sy - lastY) * .08;
    if (gBig) gBig.style.setProperty('--sr', (sy * .03 + gearAcc).toFixed(2));
    if (gSmall) gSmall.style.setProperty('--sr', (-(sy * .03 + gearAcc) * 2).toFixed(2));
    if (reduce || !vis) return;
    // Tilt de la placa
    tilt.rx = lerp(tilt.rx, tilt.trx, .08); tilt.ry = lerp(tilt.ry, tilt.try, .08);
    const pt = $('#plateTilt');
    if (pt) { pt.style.setProperty('--rx', tilt.rx.toFixed(2) + 'deg'); pt.style.setProperty('--ry', tilt.ry.toFixed(2) + 'deg'); }
    // Soplete sobre la línea de soldadura
    if (weldPath && torch && now > 3500 && weldLen) {
      const cyc = 2600 + 1000 + 2600 + 1000, tt = (now - 3500) % cyc;
      let pos, phase;
      if (tt < 2600) { pos = ease(tt / 2600); phase = 'go'; }
      else if (tt < 3600) { pos = 1; phase = 'pauseA'; }
      else if (tt < 6200) { pos = 1 - ease((tt - 3600) / 2600); phase = 'back'; }
      else { pos = 0; phase = 'pauseB'; }
      const p = weldPath.getPointAtLength(pos * weldLen);
      const sx = weldSvg.clientWidth / 600, sY = weldSvg.clientHeight / 24;
      torch.style.opacity = '1';
      torch.style.transform = `translate(${(p.x * sx).toFixed(1)}px,${(p.y * sY).toFixed(1)}px)`;
      const [ex, ey] = heroPoint(torch);
      if (phase !== lastPhase) {
        if (phase === 'pauseA') emit(ex, ey, 18 + Math.floor(Math.random() * 9), 1, 1.1);
        if (phase === 'pauseB') emit(ex, ey, 12, 1, .9);
        lastPhase = phase;
      }
      if ((phase === 'go' || phase === 'back') && now - lastEmitT > 90) { emit(ex, ey, 2, .55, .8); lastEmitT = now; }
    }
    // Emisión ambiental en el punto de contacto de los engranes
    if (gearsAnchor && now - ambT > 380) {
      ambT = now;
      const a = gearsAnchor.getBoundingClientRect();
      const k = a.width === 0 ? (isDesk() ? 1 : .58) : 1;
      const h = r;
      emit(a.left - h.left - 198 * k, a.top - h.top - 139 * k, 2, .5, .7);
    }
    if (heroVis) stepSparks(dt);
  }

  /* ---------- Marquesina ---------- */
  const mqRows = $$('.mq__row');
  const mq = { x: [0, 0], skew: 0 };
  function setupMarquee() {
    $$('.mq__track').forEach(tr => {
      const gs = $$('.mq__g', tr), last = gs[gs.length - 1];
      for (let i = 0; i < 4; i++) { const c = last.cloneNode(true); c.setAttribute('aria-hidden', 'true'); tr.appendChild(c); }
    });
  }
  function updMarquee() {
    if (reduce || !mqRows.length) return;
    const r = mqRows[0].parentNode.getBoundingClientRect();
    if (r.bottom < -50 || r.top > vh + 50) return;
    mq.skew = lerp(mq.skew, clamp(vel * .35, -6, 6), .12);
    mqRows.forEach((row, i) => {
      const gw = $('.mq__g', row).offsetWidth || 1;
      let x = mq.x[i] + vel * .6 * (+row.dataset.dir || 1);
      while (x > 0) x -= gw;
      while (x <= -gw) x += gw;
      mq.x[i] = x;
      row.style.setProperty('--mqx', x.toFixed(1) + 'px');
      row.style.setProperty('--mqs', mq.skew.toFixed(2) + 'deg');
    });
  }

  /* ---------- Manifiesto (scrub por palabras) ---------- */
  const man = $('#manifiesto'), manTxt = $('#manTxt');
  let manWords = [], manOn = -1;
  function setupManifesto() {
    if (!manTxt) return;
    (function split(node) {
      Array.from(node.childNodes).forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(tk => {
            if (!tk) return;
            if (/^\s+$/.test(tk)) frag.appendChild(document.createTextNode(tk));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = tk; frag.appendChild(s); }
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1) split(ch);
      });
    })(manTxt);
    manWords = $$('.w', manTxt);
  }
  function updManifesto() {
    if (!manWords.length) return;
    const r = man.getBoundingClientRect();
    const p = clamp((vh * .85 - r.top) / (vh * .6 + r.height));
    const n = Math.round(p * manWords.length * 1.05);
    if (n === manOn) return;
    manOn = n;
    manWords.forEach((w, i) => w.classList.toggle('on', i < n));
    // parallax de los engranes del fondo
    const g1 = $('.man__g--1'), g2 = $('.man__g--2');
    if (g1 && !reduce) { g1.style.transform = `translateY(${((p - .5) * -120).toFixed(1)}px) rotate(${(p * 40).toFixed(1)}deg)`; }
    if (g2 && !reduce) { g2.style.transform = `translateY(${((p - .5) * 120).toFixed(1)}px) rotate(${(p * -50).toFixed(1)}deg)`; }
  }

  /* ---------- Anatomía: la imagen se abre y la cámara viaja ---------- */
  const ana = $('#anatomia');
  const aSticky = ana && $('.ana__sticky', ana), aFrame = $('#anaFrame'), aZoom = $('#anaZoom'), aCanvas = $('#anaCanvas');
  const aCards = $$('#anaCards .acard'), aDots = $$('#anaRail li'), aBar = $('#anaBar'), aIntro = ana && $('.ana__intro', ana);
  const hotspots = $$('.hs', ana || document);
  const stops = [[.5, .45, 1], [.50, .52, 1.7], [.44, .345, 2.3], [.82, .38, 2.5], [.30, .76, 1.7]];
  let aPinned = false, aW = 0, aH = 0, aSh = 0, aStep = -2;
  function anaSize() {
    aSh = aSticky.clientHeight || vh;
    aW = Math.max(vw, aSh * 1219 / 1600); aH = aW * 1600 / 1219;
    aCanvas.style.width = aW + 'px'; aCanvas.style.height = aH + 'px';
  }
  function anaCam(i) {
    i = Math.max(-1, Math.min(3, i));
    const st = stops[i + 1], x = st[0], y = st[1];
    const s = i < 0 ? 1 : st[2] * (vw < 600 ? .85 : 1);
    const cx = vw * (vw < 900 ? .5 : .58), cy = aSh * (vw < 900 ? .36 : .48);
    let tx = cx - s * x * aW, ty = cy - s * y * aH;
    tx = clamp(tx, vw - s * aW, 0); ty = clamp(ty, aSh - s * aH, 0);
    aCanvas.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${s})`;
    hotspots.forEach(h => h.style.setProperty('--inv', (1 / s).toFixed(3)));
  }
  function setupAna() {
    if (!ana) return;
    hotspots.forEach(h => { h.style.left = (parseFloat(h.dataset.x) * 100) + '%'; h.style.top = (parseFloat(h.dataset.y) * 100) + '%'; });
    if (reduce) return; // queda la versión estática
    ana.classList.remove('ana--static');
    aPinned = true;
    anaSize(); anaCam(-1);
    aCards.forEach(c => c.classList.remove('is-active'));
  }
  function updAna() {
    if (!aPinned) return;
    const r = ana.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) return;
    const total = r.height - aSh;
    const p = clamp(-r.top / total);
    const a = clamp(p / .2), e = ease(a);
    const mob = vw < 600;
    const iv = mob ? 16 : 22, ih = mob ? 10 : 24, rad = mob ? 22 : 28;
    const cp = e >= 1 ? 'inset(0 round 0)' : `inset(${(iv * (1 - e)).toFixed(2)}% ${(ih * (1 - e)).toFixed(2)}% round ${(rad * (1 - e)).toFixed(1)}px)`;
    aFrame.style.clipPath = cp; aFrame.style.webkitClipPath = cp;
    aZoom.style.transform = `scale(${(1.25 - .25 * e).toFixed(3)})`;
    aIntro.style.opacity = String(clamp(1 - e * 1.6));
    aIntro.style.transform = `translateY(${(-e * 60).toFixed(1)}px)`;
    aBar.style.transform = `scaleX(${p.toFixed(3)})`;
    const step = p < .2 ? -1 : Math.min(3, Math.floor(((p - .2) / .8) * 4));
    if (step !== aStep) {
      aStep = step;
      anaCam(step);
      hotspots.forEach((h, i) => h.classList.toggle('is-active', i === step));
      aCards.forEach((c, i) => c.classList.toggle('is-active', i === step));
      aDots.forEach((d, i) => d.classList.toggle('is-active', i === step));
    }
  }

  /* ---------- Servicios: filas que se abren ---------- */
  const srvList = $('#srvList'), srvs = $$('.srv');
  let srvLock = 0, srvCur = 0, srvSwitchT = 0;
  function srvOpen(i) {
    srvCur = i;
    srvs.forEach((s, j) => {
      const o = i === j;
      s.classList.toggle('is-open', o);
      $('button', s).setAttribute('aria-expanded', String(o));
    });
  }
  function setupServicios() {
    srvs.forEach((s, i) => {
      $('button', s).addEventListener('click', () => { srvLock = performance.now() + 4000; srvOpen(s.classList.contains('is-open') ? -1 : i); });
      s.addEventListener('mouseenter', () => { if (fine && isDesk()) { srvLock = performance.now() + 3000; if (srvCur !== i) srvOpen(i); } });
    });
  }
  function updServicios(now) {
    if (!srvList || now < srvLock || now - srvSwitchT < 700) return;
    const lr = srvList.getBoundingClientRect();
    if (lr.top > vh * .6 || lr.bottom < vh * .4) return;
    let best = -1, bd = 1e9;
    srvs.forEach((s, i) => {
      const hb = $('.srv__h', s).getBoundingClientRect();
      const d = Math.abs(hb.top + hb.height / 2 - vh * .55);
      if (d < bd) { bd = d; best = i; }
    });
    if (best !== srvCur && best >= 0) { srvSwitchT = now; srvOpen(best); }
  }

  /* ---------- Catálogo: riel horizontal anclado ---------- */
  const rail = $('#piezas'), rTrack = $('#railTrack'), rView = $('#railView'), rBar = $('#railBar'), rHint = $('#railHint');
  const pzImgs = $$('.pz');
  let rPinned = false, rTravel = 0, rCur = 0;
  function railSetup() {
    if (!rail) return;
    const want = isDesk() && !reduce;
    if (want) {
      rail.classList.add('is-pinned'); rView.scrollLeft = 0;
      rTravel = Math.max(0, rTrack.scrollWidth - rView.clientWidth);
      rail.style.height = (rTravel + innerHeight) + 'px';
    } else {
      rail.classList.remove('is-pinned'); rail.style.height = ''; rTrack.style.transform = '';
    }
    rPinned = want;
  }
  function updRail() {
    if (!rail) return;
    const r = rail.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) return;
    if (rPinned) {
      const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
      rCur = lerp(rCur, -p * rTravel, .12);
      rTrack.style.transform = `translate3d(${rCur.toFixed(1)}px,0,0)`;
      if (rBar) rBar.style.transform = `scaleX(${p.toFixed(3)})`;
    }
    pzImgs.forEach(pz => {
      const b = pz.getBoundingClientRect(), img = $('img', pz);
      if (!img) return;
      const off = clamp(((b.left + b.width / 2) - vw / 2) / vw, -1, 1);
      img.style.setProperty('--px', (off * -8).toFixed(2) + '%');
    });
  }

  /* ---------- Proceso: la línea que se suelda ---------- */
  const procList = $('#procList');
  let procSvg = null, procProg = null, procHead = null, procHalo = null, procSp = null, procLen = 0, procYs = [], procLastP = 0, procSpT = 0;
  const NS = 'http://www.w3.org/2000/svg';
  function procBuild() {
    if (!procList) return;
    if (procSvg) procSvg.remove();
    const H = procList.offsetHeight;
    if (H < 100) return;
    procSvg = document.createElementNS(NS, 'svg');
    procSvg.setAttribute('class', 'proc__svg'); procSvg.setAttribute('viewBox', `0 0 60 ${H}`);
    procSvg.setAttribute('width', 60); procSvg.setAttribute('height', H); procSvg.setAttribute('aria-hidden', 'true');
    let d = 'M30 0', k = 0;
    for (let y = 0; y < H; y += 100, k++) d += `Q${30 + (k % 2 ? -10 : 10)} ${y + 50} 30 ${Math.min(y + 100, H)}`;
    const mk = (tag, attrs) => { const el = document.createElementNS(NS, tag); Object.keys(attrs).forEach(a => el.setAttribute(a, attrs[a])); procSvg.appendChild(el); return el; };
    mk('path', { class: 'base', d });
    procProg = mk('path', { class: 'prog', d });
    procSp = mk('g', {});
    procHalo = mk('circle', { class: 'head-halo', r: 16, cx: 30, cy: 0 });
    procHead = mk('circle', { class: 'head', r: 7, cx: 30, cy: 0 });
    procLen = procProg.getTotalLength();
    procProg.style.strokeDasharray = procLen; procProg.style.strokeDashoffset = procLen;
    procList.insertBefore(procSvg, procList.firstChild);
    procList.classList.remove('is-static');
    procYs = $$('.step', procList).map(s => s.offsetTop + 33);
  }
  function updProceso(now) {
    if (!procList || !procProg) return;
    const r = procList.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) return;
    const p = clamp((vh * .62 - r.top) / r.height);
    const pt = procProg.getPointAtLength(p * procLen);
    procProg.style.strokeDashoffset = procLen * (1 - p);
    procHead.setAttribute('cx', pt.x); procHead.setAttribute('cy', pt.y);
    procHalo.setAttribute('cx', pt.x); procHalo.setAttribute('cy', pt.y);
    $$('.step', procList).forEach((s, i) => s.classList.toggle('is-lit', pt.y >= procYs[i] - 4 && p > 0));
    if (!reduce && Math.abs(p - procLastP) > .0006 && now - procSpT > 90 && p > 0 && p < 1) {
      procSpT = now;
      for (let i = 0; i < 2; i++) {
        const c = document.createElementNS(NS, 'circle');
        c.setAttribute('class', 'pspark'); c.setAttribute('r', 2.2); c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y);
        c.style.setProperty('--dx', ((Math.random() - .5) * 36).toFixed(0) + 'px');
        c.style.setProperty('--dy', (-8 - Math.random() * 22).toFixed(0) + 'px');
        procSp.appendChild(c);
        setTimeout(() => c.remove(), 720);
      }
    }
    procLastP = p;
  }

  /* ---------- Videos: carga y reproducción al entrar ---------- */
  const vids = $$('.vid video');
  const mov = $('#mov');
  function setupVideos() {
    if (!vids.length) return;
    if (reduce) { vids.forEach(v => { v.src = v.dataset.src; v.setAttribute('controls', ''); v.removeAttribute('loop'); }); return; }
    if (!('IntersectionObserver' in window)) return;
    const vio = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) {
        if (!v.getAttribute('src')) v.src = v.dataset.src;
        const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
      } else v.pause();
    }), { threshold: .25 });
    vids.forEach(v => vio.observe(v));
  }
  function updVideos() {
    if (!mov || reduce) return;
    const r = mov.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) return;
    const p = clamp((vh - r.top) / (vh + r.height));
    const v = $$('.vid', mov);
    if (v[0]) v[0].style.translate = `0 ${lerp(40, -40, p).toFixed(1)}px`;
    if (v[1]) v[1].style.translate = `0 ${lerp(-40, 40, p).toFixed(1)}px`;
  }

  /* ---------- Bento ---------- */
  function setupBento() {
    $$('.bn').forEach(b => b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      b.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
    const tp = $('#tickPath');
    if (tp) {
      let d = '';
      for (let x = 0; x <= 1700; x += 20) d += `M${x} 40v${x % 80 === 0 ? -18 : -9}`;
      tp.setAttribute('d', d);
    }
  }

  /* ---------- Contacto: engrane 3D extruido ---------- */
  const con = $('#contacto'), g3Stack = $('#g3Stack'), g3Tilt = $('#g3Tilt');
  const g3 = { tx: 0, ty: 0, cx: 0, cy: 0 };
  function setupGear3d() {
    const spin = $('#g3Spin');
    if (!spin) return;
    const n = isDesk() ? 16 : 8;
    const d = gearPath(28, 300, 258, 70);
    const c1 = [26, 32, 39], c2 = [12, 15, 18];
    let html = '';
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const col = c1.map((v, k) => Math.round(lerp(v, c2[k], t)));
      html += `<svg class="g3l${i === n - 1 ? ' top' : ''}" style="--i:${i};--lz:${isDesk() ? 4 : 8}px" viewBox="-306 -306 612 612"><path d="${d}" fill="rgb(${col.join(',')})"/></svg>`;
    }
    spin.innerHTML = html;
    if (fine && !reduce && con) con.addEventListener('pointermove', e => {
      const r = con.getBoundingClientRect();
      g3.tx = -((e.clientY - r.top) / r.height - .5) * 16; g3.ty = ((e.clientX - r.left) / r.width - .5) * 16;
    });
  }
  function updGear3d() {
    if (!con || !g3Stack) return;
    const r = con.getBoundingClientRect();
    if (r.bottom < -50 || r.top > vh + 50) return;
    g3Stack.style.setProperty('--rz', (sy * .04).toFixed(2));
    g3.cx = lerp(g3.cx, g3.tx, .08); g3.cy = lerp(g3.cy, g3.ty, .08);
    g3Tilt.style.setProperty('--tx', g3.cx.toFixed(2) + 'deg');
    g3Tilt.style.setProperty('--ty', g3.cy.toFixed(2) + 'deg');
  }

  /* ---------- Pie: texto que se llena ---------- */
  const ftrBig = $('#ftrBig');
  function updFooter() {
    if (!ftrBig) return;
    const r = ftrBig.getBoundingClientRect();
    if (r.top > vh + 50) return;
    ftrBig.style.setProperty('--fill', clamp((vh - r.top) / (vh * .75)).toFixed(3));
  }

  /* ---------- Botones: chispas y efecto magnético ---------- */
  function setupButtons() {
    $$('.btn').forEach(b => {
      let t = 0;
      const burst = () => {
        const now = performance.now();
        if (now - t < 500 || reduce) return;
        t = now;
        const sp = document.createElement('span'); sp.className = 'sp'; sp.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < 10; i++) {
          const el = document.createElement('i'), a = Math.random() * Math.PI * 2, dist = 26 + Math.random() * 34;
          el.style.setProperty('--dx', (Math.cos(a) * dist).toFixed(0) + 'px');
          el.style.setProperty('--dy', (Math.sin(a) * dist - 10).toFixed(0) + 'px');
          sp.appendChild(el);
        }
        b.appendChild(sp);
        setTimeout(() => sp.remove(), 800);
      };
      b.addEventListener('pointerenter', burst);
      b.addEventListener('focus', burst);
      if (fine && !reduce) {
        b.addEventListener('pointermove', e => {
          const r = b.getBoundingClientRect();
          const dx = ((e.clientX - r.left) / r.width - .5) * 16, dy = ((e.clientY - r.top) / r.height - .5) * 16;
          b.style.translate = `${clamp(dx, -8, 8).toFixed(1)}px ${clamp(dy, -8, 8).toFixed(1)}px`;
        });
        b.addEventListener('pointerleave', () => { b.style.translate = ''; });
      }
    });
  }

  /* ---------- Bucle principal ---------- */
  let tPrev = performance.now();
  function frame(now) {
    const dt = Math.min(.05, (now - tPrev) / 1000); tPrev = now;
    sy = pageYOffset;
    vel = lerp(vel, sy - lastY, .35);
    safe(updHeader);
    safe(() => updHero(dt, now));
    safe(updMarquee);
    safe(updManifesto);
    safe(updAna);
    safe(() => updServicios(now));
    safe(updRail);
    safe(() => updProceso(now));
    safe(updVideos);
    safe(updGear3d);
    safe(updFooter);
    if (sy !== lastY) revealVisible();
    lastY = sy;
    requestAnimationFrame(frame);
  }

  /* ---------- Resize ---------- */
  let rzT = 0;
  function onResize() {
    vw = innerWidth; vh = innerHeight;
    safe(sizeCanvas);
    if (aPinned) { safe(() => { anaSize(); anaCam(aStep); }); }
    safe(railSetup);
    revealRaf();
    clearTimeout(rzT);
    rzT = setTimeout(() => { safe(procBuild); safe(railSetup); }, 200);
  }

  /* ---------- Arranque ---------- */
  function init() {
    safe(setupMarquee);
    safe(fillGears);
    safe(runLoader);
    safe(setupWhatsApp);
    safe(setupMenu);
    safe(setupReveal);
    safe(setupHero);
    safe(setupManifesto);
    safe(setupAna);
    safe(setupServicios);
    safe(railSetup);
    safe(setupVideos);
    safe(setupBento);
    safe(setupGear3d);
    safe(setupButtons);
    if (rView && rHint) rView.addEventListener('scroll', () => rHint.classList.add('is-gone'), { passive: true, once: true });
    addEventListener('scroll', revealRaf, { passive: true });
    addEventListener('resize', onResize);
    addEventListener('load', () => { safe(procBuild); safe(railSetup); safe(sizeCanvas); if (aPinned) { anaSize(); anaCam(aStep); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { safe(procBuild); safe(railSetup); safe(sizeCanvas); });
    safe(procBuild);
    requestAnimationFrame(frame);
  }
  init();
})();
