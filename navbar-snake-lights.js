/* ============================================================
   Navbar Snake Lights
   Gulchambar navbarni ilon o'raganidek spiral bo'lib o'rab chiqadi.
   Kichik lampochkalar faqat old tomondagi (ko'rinadigan) o'ramlarda turadi;
   orqa o'ramlar navbar ortida yashirinadi va faqat chetidan "uchib o'tishi" ko'rinadi.

   API (eski string-lights.js bilan bir xil):
     SiteStringLights.start(opts?)  SiteStringLights.stop()
     SiteStringLights.update(opts)  SiteStringLights.running

   Sozlash (ixtiyoriy):
     window.STRING_LIGHTS_OPTIONS = { bulbSize: 4.4, pitch: 118, spacing: 46, colors: ['#ffd43b'] }
   ============================================================ */
(function () {
  'use strict';

  var DEFAULTS = {
    colors: ['#ff3b3b', '#2ee06a', '#ffd43b', '#3b9cff'],   // yangi yil: qizil, yashil, sariq, ko'k (ketma-ket aylanadi)
    bulbSize: 4.4,         // lampochka kattaligi (uzunligi ~ bulbSize*3.7 px)
    pitch: 118,            // bitta to'liq o'ram uzunligi (px)
    pitchMobile: 84,
    spacing: 46,           // lampochkalar orasidagi masofa (wire bo'ylab, px)
    wireWidth: 2,
    wireColor: null,       // null = temaga qarab avtomatik
    glow: 0.9,
    brightness: 1,
    twinkle: true,
    mode: 'twinkle',       // yonish usuli: twinkle | chase | blink | alternate | wave (admin paneldan keladi)
    intro: true,           // ilon "o'rmalab" kirib keladi
    introSeconds: 2.4,
    pad: 30,               // canvas navbardan necha px kengroq
    target: null,          // element | selektor | funksiya (har kadrda qayta chaqiriladi). null = navbar
    radius: null,          // null = target'ning border-radius'i
    clip: null,            // element | funksiya: lampalar shu element ichidan tashqariga chiqmaydi
    zIndex: 61,
    layout: 'spiral',      // 'spiral' = navbarni o'raydi | 'swag' = nishon tepasida osilgan (egilgan) sim
    swagWidth: 120,        // swag: bitta egilish kengligi (px)
    swagWidthMobile: 90,
    swagSag: 10,           // swag: egilish chuqurligi (px)
    swagGap: 30            // swag: simning nishon tepa chetidan balandligi (px)
  };

  var states = {};   // nom -> nusxa: 'nav' (navbar) va 'news' (talaba kabineti yangiliklar kartochkasi)

  function findTarget() {
    var t = window.STRING_LIGHTS_TARGET;
    if (typeof t === 'string') { var q = document.querySelector(t); if (q) return q; }
    else if (t && t.nodeType === 1) return t;
    var el = document.querySelector('[data-string-lights-target]');
    if (el) return el;
    var home = document.querySelector('[data-site-nav-home]');
    // Telefonda havolalar ochiladigan menyu ichida (navbar ostida absolyut joylashgan) — shuning uchun avval aynan navbarning o'zini olamiz
    var hd = home && home.closest('header, .home-topbar');
    if (hd) return hd;
    var cur = home, fallback = null;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      var r = cur.getBoundingClientRect();
      if (r.height > 200) break;
      if (r.width >= Math.min(480, window.innerWidth * 0.7)) {
        if ((parseFloat(getComputedStyle(cur).borderTopLeftRadius) || 0) >= 14) return cur;
        if (!fallback) fallback = cur;
      }
      cur = cur.parentElement;
    }
    return fallback;
  }

  function isLightTheme() {
    var th = document.documentElement.getAttribute('data-theme');
    if (th) return th !== 'dark';
    var m = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);
    if (!m) return false;
    return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255 > 0.5;
  }

  function hexToRgb(h) {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function mix(c, t, k) { return [c[0] + (t[0] - c[0]) * k, c[1] + (t[1] - c[1]) * k, c[2] + (t[2] - c[2]) * k].map(Math.round); }
  function rand(i) { var s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function smooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Yonish usuli: lampochka (b.i - sim bo'ylab tartib raqami) uchun yorug'lik koeffitsiyenti (0.1..1)
  function modeLevel(mode, i, t) {
    switch (mode) {
      case 'chase': {            // yorug'lik ilon bo'ylab yugurib o'tadi (dumi so'nib boradi)
        var N = 9, pos = (((t * 3 - i) % N) + N) % N;
        var v = pos < 3 ? 1 - pos / 3 : 0;
        return 0.14 + 0.86 * v * v;
      }
      case 'blink':              // hammasi bir vaqtda yonadi va o'chadi
        return 0.1 + 0.9 * smooth(-0.15, 0.15, Math.sin(t * 2.6));
      case 'alternate':          // juft va toq lampalar galma-gal
        return 0.1 + 0.9 * smooth(-0.15, 0.15, Math.sin(t * 2.6 + (i % 2) * Math.PI));
      case 'wave':               // yumshoq to'lqin
        return 0.15 + 0.85 * (0.5 + 0.5 * Math.sin(t * 2.4 - i * 0.75));
      default: {                 // twinkle: har biri o'z holicha miltillaydi
        var ph = rand(i + 11) * 6.283, sp = 1.5 + rand(i + 29) * 2;
        return 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * sp + ph));
      }
    }
  }

  function resolveEl(t) {
    if (typeof t === 'function') t = t();
    if (typeof t === 'string') return document.querySelector(t);
    return t && t.nodeType === 1 ? t : null;
  }

  function create(opts) {
    var o = Object.assign({}, DEFAULTS, window.STRING_LIGHTS_OPTIONS || {}, opts || {});
    var custom = !!o.target;
    var target = custom ? resolveEl(o.target) : findTarget();
    if (!target && !custom) return null;
    var reduced = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

    var wrap = document.createElement('div');
    wrap.className = 'site-string-lights site-snake-lights';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = 'position:fixed;left:0;top:0;z-index:' + o.zIndex + ';pointer-events:none;will-change:transform;contain:layout paint style;';
    var cv = document.createElement('canvas');
    cv.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none;';
    wrap.appendChild(cv);
    document.body.appendChild(wrap);
    var ctx = cv.getContext('2d');

    var raf = 0, t0 = performance.now(), cw = 0, ch = 0, dpr = 1;
    var lastKey = '', path = null, light = isLightTheme();
    var stopped = false;

    /* ---------- geometriya: spiral yo'lni hisoblash ---------- */
    function buildPath(W, H, pad) {
      var mobile = window.innerWidth < 700;
      var pitch = mobile ? o.pitchMobile : o.pitch;
      var x0 = pad + 8, x1 = pad + W - 8;
      var len = x1 - x0;
      var turns = Math.max(1.5, Math.round(len / pitch * 2) / 2);  // yarim o'ramgacha yaxlitlanadi
      var cy = pad + H / 2;
      var R = H / 2 + 4.2;           // sim navbar yuzasidan sal tashqarida yuradi
      var steps = Math.ceil(len / 2.5);
      var pts = [], arc = 0;
      for (var i = 0; i <= steps; i++) {
        var t = i / steps;
        var phi = -Math.PI / 2 + turns * Math.PI * 2 * t;
        var x = x0 + len * t;
        // ilonga o'xshash biroz to'lqinsimon harakat
        var wob = Math.sin(t * Math.PI * 2 * 2.3) * 1.2;
        var p = { t: t, phi: phi, x: x, y: cy + R * Math.sin(phi) + wob * 0.4, z: Math.cos(phi), s: Math.sin(phi) };
        if (i) arc += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
        p.a = arc;
        pts.push(p);
      }
      // lampochkalar: faqat old (z>0.3) o'ramlarda, wire bo'ylab teng masofada
      var bulbs = [], next = o.spacing * 0.6, bi = 0;
      for (var k = 1; k < pts.length; k++) {
        if (pts[k].a >= next) {
          if (pts[k].z > 0.3) { bulbs.push({ p: pts[k], i: bi++ }); next += o.spacing; }
          else next = pts[k].a + 1;
        }
      }
      return { pts: pts, bulbs: bulbs, total: arc };
    }

    /* ---------- swag: nishon tepasida osilgan sim, lampalar pastga osilib turadi ---------- */
    function buildSwag(W, H, pad) {
      var mobile = window.innerWidth < 700;
      var sw = mobile ? o.swagWidthMobile : o.swagWidth;
      var x0 = pad, x1 = pad + W, len = x1 - x0;
      var n = Math.max(2, Math.round(len / sw));
      var seg = len / n, baseY = pad - o.swagGap;
      var per = 20, pts = [], arc = 0;
      for (var k = 0; k < n; k++) {
        for (var j = (k ? 1 : 0); j <= per; j++) {
          var u = j / per;
          var p = { x: x0 + k * seg + u * seg, y: baseY + o.swagSag * Math.sin(Math.PI * u), z: 1, s: 0, phi: 0, k: k, u: u };
          if (pts.length) arc += Math.hypot(p.x - pts[pts.length - 1].x, p.y - pts[pts.length - 1].y);
          p.a = arc; pts.push(p);
        }
      }
      for (var i = 0; i < pts.length; i++) pts[i].t = i / (pts.length - 1);
      var bulbs = [], bi = 0, us = [0.2, 0.5, 0.8];
      for (var k2 = 0; k2 < n; k2++) us.forEach(function (uu) {
        bulbs.push({ p: pts[k2 * per + Math.round(uu * per)], i: bi++ });
      });
      return { pts: pts, bulbs: bulbs, total: arc };
    }

    /* ---------- chizish ---------- */
    function strokeRun(run, width, style, blur, shadow) {
      if (run.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(run[0].x, run[0].y);
      for (var i = 1; i < run.length; i++) ctx.lineTo(run[i].x, run[i].y);
      ctx.lineWidth = width;
      ctx.strokeStyle = style;
      ctx.shadowBlur = blur || 0;
      ctx.shadowColor = shadow || 'transparent';
      ctx.shadowOffsetY = blur ? 1.5 : 0;
      ctx.stroke();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    }

    function runs(limitT, front) {
      var res = [], cur = [], pts = path.pts;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        if (p.t > limitT) break;
        var isFront = p.z >= 0;
        if (isFront === front) cur.push(p);
        else { if (cur.length) { res.push(cur); cur = []; } }
      }
      if (cur.length) res.push(cur);
      return res;
    }

    function drawBulb(b, time, revealT) {
      var p = b.p;
      var appear = 1;
      if (revealT < 1) {
        var d = revealT - p.t;
        appear = d < 0 ? 0 : smooth(0, 0.07, d);
        if (d >= 0 && d < 0.04) appear *= 0.7 + 0.3 * Math.sin(d * 900 + b.i);
      }
      if (appear <= 0.01) return;

      var col = hexToRgb(o.colors[b.i % o.colors.length]);
      var level = appear;
      if (!reduced) level *= modeLevel(o.mode, b.i, time);
      level *= o.brightness;

      // klassik C9 "tomchi" lampochka: sim ostida pastga osilib turadi
      var L = o.bulbSize * 3.7, bw = o.bulbSize * 2.1, sw = bw * 0.27, sh = L * 0.22;
      var sway = (o.twinkle && !reduced) ? Math.sin(time * 0.9 + b.i * 1.7) * 0.05 : 0;
      var ox = p.x, oy = p.y + 0.5;
      var gl = o.glow * (light ? 0.5 : 1);

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(sway);

      // yorug'lik (glow)
      var cx = 0, cyb = sh + L * 0.55, gr = L * 2.1;
      var g = ctx.createRadialGradient(cx, cyb, 0, cx, cyb, gr);
      g.addColorStop(0, rgba(col, 0.6 * level * gl));
      g.addColorStop(0.4, rgba(col, 0.2 * level * gl));
      g.addColorStop(1, rgba(col, 0));
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g; ctx.fillRect(cx - gr, cyb - gr, gr * 2, gr * 2);
      ctx.globalCompositeOperation = 'source-over';

      // rozetka (jez/qora qalpoqcha, ikkita chiziqli)
      var sg = ctx.createLinearGradient(-sw, 0, sw, 0);
      sg.addColorStop(0, light ? '#4a463a' : '#2b2a24');
      sg.addColorStop(0.5, light ? '#8d826a' : '#6f6650');
      sg.addColorStop(1, light ? '#3a372e' : '#1e1d19');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.rect(-sw, 0, sw * 2, sh); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(-sw, sh * 0.36); ctx.lineTo(sw, sh * 0.36);
      ctx.moveTo(-sw, sh * 0.7); ctx.lineTo(sw, sh * 0.7);
      ctx.stroke();

      // shisha (tomchi shakli)
      ctx.translate(0, sh);
      var gp = new Path2D();
      gp.moveTo(-sw, 0);
      gp.bezierCurveTo(-sw * 1.1, L * 0.25, -bw / 2, L * 0.38, -bw / 2, L * 0.64);
      gp.bezierCurveTo(-bw / 2, L * 0.9, -bw * 0.2, L, 0, L);
      gp.bezierCurveTo(bw * 0.2, L, bw / 2, L * 0.9, bw / 2, L * 0.64);
      gp.bezierCurveTo(bw / 2, L * 0.38, sw * 1.1, L * 0.25, sw, 0);
      gp.closePath();

      var hot = mix(col, [255, 255, 255], 0.8);
      var gb = ctx.createRadialGradient(0, L * 0.55, 0, 0, L * 0.55, L * 0.62);
      gb.addColorStop(0, rgba(hot, Math.min(1, 0.3 + level)));
      gb.addColorStop(0.5, rgba(col, Math.min(1, 0.22 + level * 0.8)));
      gb.addColorStop(1, rgba(mix(col, [0, 0, 0], 0.45), Math.min(1, 0.28 + level * 0.6)));
      ctx.fillStyle = gb; ctx.fill(gp);
      ctx.lineWidth = 0.6; ctx.strokeStyle = 'rgba(255,255,255,' + (0.18 * Math.min(1, level)) + ')';
      ctx.stroke(gp);

      // ichidagi cho'g' (filament)
      ctx.save(); ctx.clip(gp);
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.85 * Math.min(1, level)) + ')';
      ctx.lineWidth = Math.max(0.8, bw * 0.1); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, L * 0.12); ctx.lineTo(0, L * 0.58); ctx.stroke();
      ctx.restore();
      // yaltiroq (blik)
      ctx.fillStyle = 'rgba(255,255,255,' + (0.3 * Math.min(1, level)) + ')';
      ctx.beginPath(); ctx.ellipse(-bw * 0.22, L * 0.55, bw * 0.07, L * 0.15, 0.05, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    function frame(now) {
      raf = 0;
      if (stopped) return;
      var time = (now - t0) / 1000;
      if (custom) {
        // nishon qayta chizilishi mumkin (masalan yangilik kartochkalari qayta quriladi) — har kadrda qayta topamiz
        var nt = resolveEl(o.target);
        if (nt !== target) { target = nt; if (ro) { ro.disconnect(); if (target) ro.observe(target); } lastKey = ''; }
      }
      if (!target || !target.isConnected) {
        wrap.style.visibility = 'hidden';
        if (!document.hidden) raf = requestAnimationFrame(frame);
        return;
      }
      var rect = target.getBoundingClientRect();
      var pad = o.pad;

      var hidden = rect.width < 100 || rect.bottom < -pad || rect.top > window.innerHeight + pad;
      wrap.style.visibility = hidden ? 'hidden' : 'visible';

      var W = Math.round(rect.width), H = Math.round(rect.height);
      var w = W + pad * 2, h = H + pad * 2;
      wrap.style.width = w + 'px'; wrap.style.height = h + 'px';
      var wl = Math.round(rect.left - pad), wt = Math.round(rect.top - pad);
      wrap.style.transform = 'translate(' + wl + 'px,' + wt + 'px)';
      if (o.clip) {
        var ce = resolveEl(o.clip);
        if (ce) {
          var cr = ce.getBoundingClientRect();
          wrap.style.clipPath = 'inset(' + Math.max(0, cr.top - wt) + 'px ' + Math.max(0, wl + w - cr.right) + 'px ' +
            Math.max(0, wt + h - cr.bottom) + 'px ' + Math.max(0, cr.left - wl) + 'px)';
        }
      }

      var key = w + 'x' + h + '@' + (window.innerWidth < 700 ? 'm' : 'd') + '|' + (window.devicePixelRatio || 1);
      if (key !== lastKey) {
        lastKey = key;
        dpr = Math.min(2, window.devicePixelRatio || 1);
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        cw = w; ch = h;
        path = o.layout === 'swag' ? buildSwag(W, H, pad) : buildPath(W, H, pad);
      }

      if (!hidden) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cw, ch);

        var revealT = 1;
        if (o.intro && !reduced) revealT = Math.max(0, Math.min(1, time / o.introSeconds));
        if (revealT < 1) revealT = 1 - Math.pow(1 - revealT, 2.2);  // yumshoq tormozlanish

        var wc = o.wireColor || (light ? '#1d2a20' : '#3c5846');
        var wcRgb = hexToRgb(wc);
        var hi = rgba(mix(wcRgb, [255, 255, 255], light ? 0.25 : 0.35), 0.55);
        var radius = o.radius != null ? o.radius : (parseFloat(getComputedStyle(target).borderTopLeftRadius) || 20);

        // 1) orqa o'ramlar — faqat navbar tashqarisida ko'rinadi
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, cw, ch);
        roundRectPath(ctx, pad, pad, W, H, radius);
        ctx.clip('evenodd');
        runs(revealT, false).forEach(function (r) { strokeRun(r, o.wireWidth, rgba(mix(wcRgb, [0, 0, 0], 0.35), 0.9)); });
        ctx.restore();

        // 2) old o'ramlar — to'liq
        runs(revealT, true).forEach(function (r) {
          strokeRun(r, o.wireWidth + 0.4, wc, 3, 'rgba(0,0,0,0.45)');
          strokeRun(r, Math.max(0.5, o.wireWidth * 0.35), hi);
        });

        // 3) lampochkalar
        path.bulbs.forEach(function (b) { drawBulb(b, time, revealT); });

        // 4) ilon "boshi" — o'rmalab kirib kelayotganda uchida yonib turadi
        if (revealT < 1 && path.pts.length) {
          var hp = path.pts[Math.min(path.pts.length - 1, Math.round(revealT * (path.pts.length - 1)))];
          var hc = hexToRgb(o.colors[0]);
          var hg = ctx.createRadialGradient(hp.x, hp.y, 0, hp.x, hp.y, 14);
          hg.addColorStop(0, rgba(hc, 0.85)); hg.addColorStop(1, rgba(hc, 0));
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = hg; ctx.fillRect(hp.x - 14, hp.y - 14, 28, 28);
          ctx.globalCompositeOperation = 'source-over';
        }
      }

      // twinkle / intro bo'lmasa ham, navbar sticky bo'lgani uchun doim rAF — arzon (2D canvas)
      if (!document.hidden && !(reduced && lastDrawnStatic(rect))) raf = requestAnimationFrame(frame);
    }

    // reduced-motion: faqat joylashuv o'zgarganda qayta chizamiz
    var lastRectKey = '';
    function lastDrawnStatic(rect) {
      var k = [rect.left, rect.top, rect.width, rect.height, light].join(',');
      var same = k === lastRectKey;
      lastRectKey = k;
      return same;
    }

    function kick() { if (!raf && !stopped) raf = requestAnimationFrame(frame); }

    var onVis = function () { if (!document.hidden) kick(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });
    var ro = new ResizeObserver(kick); if (target) ro.observe(target);
    var mo = new MutationObserver(function () {
      setTimeout(function () { var l = isLightTheme(); if (l !== light) { light = l; kick(); } }, 60);
    });
    var mopts = { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] };
    mo.observe(document.documentElement, mopts); mo.observe(document.body, mopts);

    // Animatsiya o'chiq (reduced-motion) rejimda sahifa joylashuvi o'zgarishini (yuklanish, banner va h.k.) ushlash uchun
    var poll = setInterval(kick, 250);
    window.addEventListener('load', kick);

    kick();

    return {
      update: function (n) { Object.assign(o, n || {}); lastKey = ''; kick(); },
      destroy: function () {
        stopped = true; cancelAnimationFrame(raf);
        document.removeEventListener('visibilitychange', onVis);
        window.removeEventListener('scroll', kick);
        window.removeEventListener('resize', kick);
        clearInterval(poll); window.removeEventListener('load', kick);
        ro.disconnect(); mo.disconnect(); wrap.remove();
      }
    };
  }

  // start(opts)            — navbar ('nav')
  // start(opts, 'news')     — boshqa nishon (opts.target bilan), mustaqil nusxa
  // stop() hammasini, stop('news') faqat shuni o'chiradi
  window.SiteStringLights = {
    start: function (opts, name) { name = name || 'nav'; if (!states[name]) { var s = create(opts); if (s) states[name] = s; } },
    stop: function (name) {
      Object.keys(states).forEach(function (k) {
        if (!name || name === k) { states[k].destroy(); delete states[k]; }
      });
    },
    update: function (o, name) { Object.keys(states).forEach(function (k) { if (!name || name === k) states[k].update(o); }); },
    isRunning: function (name) { return !!states[name || 'nav']; },
    get running() { return Object.keys(states).length > 0; }
  };
})();
