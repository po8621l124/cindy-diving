/*!
 * fx-effects.js — 動畫效果合集（易蘋 ex.html 模組用）
 * ------------------------------------------------------------
 * 用法：
 *   1. 上傳到網站 ../js/fx-effects.js，CSS 上傳到 ../css/fx-effects.css
 *   2. 模組 head 區加：
 *        <link rel="stylesheet" href="../css/fx-effects.css">
 *   3. 模組最後（hs_box 之後）加：
 *        <script src="../js/fx-effects.js"></script>
 *   4. 把 html/效果總覽.html 裡想用的效果區塊（<section class="fxXX_a">…）複製到 hs_box 內
 *      → 頁面上有這個區塊，對應的效果就會自動啟動；沒有就不執行。
 *
 * 需要的外部函式庫（網站本來就有的不用重複載入）：
 *   jQuery：不需要（全部改成原生 JS）
 *   Swiper 11（網站 ../js/swiper-bundle.min.js）：輪播類
 *
 * 動態新增的內容（例如 AJAX 載入後）要啟動效果：FX.init(容器元素)
 * ============================================================ */
(function (window, document) {
  'use strict';

  var FX = window.FX = window.FX || {};
  var registry = [];
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  FX.reduceMotion = reduce;

  /** 註冊效果：name 名稱、selector 區塊選擇器、fn(元素) 啟動函式 */
  FX.reg = function (name, selector, fn) { registry.push({ name: name, selector: selector, fn: fn }); };

  /** 啟動範圍內所有效果（同一元素不會重複啟動） */
  FX.init = function (scope) {
    scope = scope || document;
    registry.forEach(function (r) {
      var list = scope.querySelectorAll(r.selector);
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        el.__fx = el.__fx || {};
        if (el.__fx[r.name]) continue;
        el.__fx[r.name] = true;
        try { r.fn(el); } catch (e) { if (window.console) console.warn('[fx-effects] ' + r.name, e); }
      }
    });
  };

  /* 小工具 */
  function $$(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function onVisible(el, cb, opt) {            // 進入畫面時執行一次
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.disconnect(); cb(); } });
    }, opt || { threshold: 0.3 });
    io.observe(el);
  }
  function whileVisible(el, start, stop) {     // 看得到才跑，省效能
    new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }).observe(el);
  }
  FX.onVisible = onVisible;

  /* ════════════════════════════════════════════════════════
     文字
     ════════════════════════════════════════════════════════ */

  /* 打字機：<span class="fxtw_text" data-words="句子一|句子二"> */
  FX.reg('typewriter', '.fxtw_text', function (el) {
    var words = (el.getAttribute('data-words') || el.textContent).split('|');
    var w = 0, i = 0, deleting = false;
    if (reduce) { el.textContent = words[0]; return; }
    (function tick() {
      var word = words[w];
      i += deleting ? -1 : 1;
      el.textContent = word.slice(0, i);
      var delay = deleting ? 50 : 120;
      if (!deleting && i === word.length) { deleting = true; delay = 1500; }
      else if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; delay = 400; }
      setTimeout(tick, delay);
    })();
  });

  /* 逐字浮現：<h4 data-split data-detect-viewport>（拆字，進場由 scrollfade 加 in-view） */
  FX.reg('split', '[data-split]', function (el) {
    var text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    Array.from(text).forEach(function (ch, i) {
      var s = document.createElement('span');
      s.className = 'fxsp_ch';
      s.setAttribute('aria-hidden', 'true');
      s.style.setProperty('--i', i);
      s.textContent = ch;
      el.appendChild(s);
    });
    if (!window.jQuery || !jQuery.fn.isOnScreen) onVisible(el, function () { el.classList.add('in-view'); });
  });

  /* 螢光筆底線：.fxhl_a .fxhl_mark（捲到才畫；同一段有好幾個會依序接著畫；外層加 data-repeat 則每次捲回來都重畫） */
  FX.reg('highlight', '.fxhl_a .fxhl_mark', function (el) {
    if (reduce) return;
    function dur(m) { return Math.min(0.8 + m.textContent.trim().length * 0.08, 3); }   // 字越多畫越久（秒）
    var sibs = $$(el.parentElement, '.fxhl_mark'), delay = 0;
    for (var k = 0; k < sibs.indexOf(el); k++) delay += dur(sibs[k]);
    el.style.setProperty('--fxhl-dur', dur(el) + 's');
    el.style.setProperty('--fxhl-delay', delay + 's');
    el.classList.add('fxhl_wait');
    void el.offsetWidth;   // 先讓「藏起來」生效，之後加 .in 才會有畫過去的動畫
    // 看的是整個標題／段落（父元素）：同一段的標記一起觸發，依序接力才不會亂
    var box = el.parentElement, opt = { threshold: 0, rootMargin: '0px 0px -40% 0px' };   // 捲到畫面約中間才畫，眼睛才會看到
    if (!el.closest('[data-repeat]')) return onVisible(box, function () { el.classList.add('in'); }, opt);
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) el.classList.add('in');
      else if (es[0].boundingClientRect.top > 0) el.classList.toggle('in', false);   // 只有往上捲、離開畫面下方才收回
    }, opt).observe(box);
  });

  /* 亂碼解碼：<a data-scramble> */
  FX.reg('scramble', '[data-scramble]', function (el) {
    var CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*@';
    var final = el.textContent;
    el.setAttribute('aria-label', final);
    if (reduce) return;
    function run() {
      var frame = 0, total = final.length * 3;
      cancelAnimationFrame(el.__raf);
      (function step() {
        var out = '';
        for (var k = 0; k < final.length; k++) {
          out += (k < frame / 3 || final[k] === ' ') ? final[k] : CHARS[Math.floor(Math.random() * CHARS.length)];
        }
        el.textContent = out;
        if (frame++ < total) el.__raf = requestAnimationFrame(step);
      })();
    }
    el.addEventListener('mouseenter', run);
    el.addEventListener('focus', run);
  });

  /* 數字跳動：<b class="fxcu_num" data-to="1280" data-suffix="%">0</b>
     或任何元素加 data-fx-count（目標值取 data-to，沒有就取原本的文字） */
  FX.reg('countup', '.fxcu_num, [data-fx-count]', function (el) {
    var raw = el.getAttribute('data-to') || el.textContent;
    var to = parseFloat(String(raw).replace(/,/g, '')) || 0;
    var decimals = (String(raw).split('.')[1] || '').length;
    var suffix = el.getAttribute('data-suffix') || '';
    var duration = parseInt(el.getAttribute('data-duration'), 10) || 1600;
    function fmt(v) { return (decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString()) + suffix; }
    if (reduce) { el.textContent = fmt(to); return; }
    onVisible(el, function () {
      var start = performance.now();
      el.textContent = fmt(0);
      (function frame(now) {
        var t = Math.max(0, Math.min((now - start) / duration, 1));
        el.textContent = fmt(to * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(frame);
      })(start);
    }, { threshold: 0.6 });
  });

  /* 跑馬燈暫停鈕 */
  FX.reg('marquee', '.fxmq_a', function (root) {
    var box = root.querySelector('.fxmq_a01'), btn = root.querySelector('.fxmq_btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var paused = box.classList.toggle('paused');
      btn.textContent = paused ? '播放' : '暫停';
    });
  });

  /* ════════════════════════════════════════════════════════
     按鈕
     ════════════════════════════════════════════════════════ */

  /* 磁吸按鈕：.fxmg_zone > .fxmg_btn > span */
  FX.reg('magnetic', '.fxmg_zone', function (zone) {
    if (reduce) return;
    var btn = zone.querySelector('.fxmg_btn'), label = btn.querySelector('span'), K = 0.35;
    zone.addEventListener('pointermove', function (e) {
      var r = btn.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      btn.style.translate = dx * K + 'px ' + dy * K + 'px';
      if (label) label.style.translate = dx * K * 0.4 + 'px ' + dy * K * 0.4 + 'px';
    });
    zone.addEventListener('pointerleave', function () { btn.style.translate = ''; if (label) label.style.translate = ''; });
  });

  /* 點擊漣漪：.fxrp_btn */
  FX.reg('ripple', '.fxrp_btn', function (btn) {
    btn.addEventListener('pointerdown', function (e) {
      var r = btn.getBoundingClientRect(), size = Math.max(r.width, r.height);
      var dot = document.createElement('span');
      dot.className = 'fxrp_dot';
      dot.style.width = dot.style.height = size + 'px';
      dot.style.left = e.clientX - r.left - size / 2 + 'px';
      dot.style.top = e.clientY - r.top - size / 2 + 'px';
      btn.appendChild(dot);
      setTimeout(function () { dot.remove(); }, 650);
    });
  });

  /* ════════════════════════════════════════════════════════
     卡片
     ════════════════════════════════════════════════════════ */

  /* 3D 傾斜：.fxtl_card（含 .fxtl_glare 反光） */
  FX.reg('tilt', '.fxtl_card', function (card) {
    var MAX = 14;
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--x', px * 100 + '%');
      card.style.setProperty('--y', py * 100 + '%');
      if (!reduce) card.style.transform = 'rotateX(' + (0.5 - py) * MAX * 2 + 'deg) rotateY(' + (px - 0.5) * MAX * 2 + 'deg)';
    });
    card.addEventListener('pointerleave', function () { card.style.transform = ''; });
  });

  /* 聚光燈卡片群：.fxsl_a01 > li */
  FX.reg('spotlight', '.fxsl_a01', function (list) {
    list.addEventListener('pointermove', function (e) {
      $$(list, ':scope > li').forEach(function (li) {
        var r = li.getBoundingClientRect();
        li.style.setProperty('--x', e.clientX - r.left + 'px');
        li.style.setProperty('--y', e.clientY - r.top + 'px');
      });
    });
  });

  /* ════════════════════════════════════════════════════════
     捲動版面
     ════════════════════════════════════════════════════════ */

  /* 閱讀進度條：.fxpg_bar（搬到 body，因為 .hs_box 的 contain:paint 會讓 fixed 失效） */
  FX.reg('progress', '.fxpg_bar', function (bar) {
    document.body.appendChild(bar);
    if (window.CSS && CSS.supports('animation-timeline: scroll()')) return;
    function update() {
      var max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? scrollY / max : 0) + ')';
    }
    addEventListener('scroll', update, { passive: true });
    update();
  });

  /* 視差（CSS 版的後備）：.fxpx_a > .fxpx_layer[style="--offset:Npx"] */
  FX.reg('parallax', '.fxpx_a', function (wrap) {
    if (window.CSS && CSS.supports('(animation-timeline: view()) and (animation-range: entry)')) return;
    if (reduce) return;
    var layers = $$(wrap, '.fxpx_layer');
    function onScroll() {
      var r = wrap.getBoundingClientRect(), p = (innerHeight - r.top) / (innerHeight + r.height);
      if (p < 0 || p > 1) return;
      layers.forEach(function (l) {
        var off = parseFloat(l.style.getPropertyValue('--offset')) || 0;
        l.style.transform = 'translateY(' + off * (1 - 2 * p) + 'px)';
      });
    }
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  });

  /* 黏貼橫向捲動：.fxhz_a > .fxhz_sticky > .fxhz_track（原生 JS，用 sticky，不需要 GSAP） */
  FX.reg('sticky-horizontal', '.fxhz_a', function (sec) {
    var sticky = sec.querySelector('.fxhz_sticky'), track = sec.querySelector('.fxhz_track');
    if (reduce) { sticky.classList.add('fxhz_free'); return; }   // 減少動態：改成可以手動橫向捲
    var x = 0, tx = 0, raf = 0;
    function dist() { return Math.max(track.scrollWidth - sticky.clientWidth, 0); }
    function frame() {                                   // 帶一點緩動，效果接近 scrub
      x += (tx - x) * 0.14;
      if (Math.abs(tx - x) < 0.5) x = tx;
      track.style.transform = 'translate3d(' + (-x) + 'px,0,0)';
      raf = x !== tx ? requestAnimationFrame(frame) : 0;
    }
    function update() {
      var total = sec.offsetHeight - innerHeight;
      tx = total > 0 ? FX.clamp(-sec.getBoundingClientRect().top / total) * dist() : 0;
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function setHeight() { sec.style.height = dist() + innerHeight + 'px'; update(); }
    setHeight();
    addEventListener('resize', setHeight);
    addEventListener('load', setHeight);                 // 圖片載完寬度才準
    onScrollVisible(sec, update);
  });

  /* 依序進場：.fxtl2_a（b → h4 → p → a 一個接一個進場；順序與間隔寫在 CSS） */
  FX.reg('sequence-in', '.fxtl2_a', function (sec) {
    if (reduce) return;
    sec.classList.add('fx_ready');
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) sec.classList.add('in');
        else if (e.boundingClientRect.top > 0) sec.classList.remove('in');   // 捲回上方離開才重置，可重複觀看
      });
    }, { threshold: 0.3 }).observe(sec);
  });

  /* 網格擴散：.fxgs_grid（data-count 格數，預設 96；點任一格，動畫從那格向外擴散） */
  FX.reg('grid-ripple', '.fxgs_grid', function (grid) {
    var n = parseInt(grid.getAttribute('data-count'), 10) || 96;
    for (var i = 0; i < n; i++) grid.appendChild(document.createElement('i'));
    var dots = $$(grid, 'i');
    function cols() { return getComputedStyle(grid).gridTemplateColumns.split(' ').length; }
    function play(from) {
      if (reduce) return;
      var c = cols(), fx = from % c, fy = Math.floor(from / c);
      dots.forEach(function (d, k) {
        var dist = Math.hypot(k % c - fx, Math.floor(k / c) - fy);
        d.style.setProperty('--d', (dist * 0.045).toFixed(3) + 's');
      });
      grid.classList.remove('go'); void grid.offsetWidth; grid.classList.add('go');
    }
    grid.addEventListener('click', function (e) { var idx = dots.indexOf(e.target); if (idx > -1) play(idx); });
    onVisible(grid, function () { var c = cols(); play(Math.floor(n / c / 2) * c + Math.floor(c / 2)); });
  });

  /* ════════════════════════════════════════════════════════
     背景（Canvas）
     ════════════════════════════════════════════════════════ */

  /* 粒子連線：.fxpn_a > canvas */
  FX.reg('particles', '.fxpn_a', function (sec) {
    var canvas = sec.querySelector('canvas'), ctx = canvas.getContext('2d');
    var LINK = 120, MOUSE = 160, DENSITY = 9000, mouse = { x: -9999, y: -9999 }, w, h, pts = [], running = false;
    function resize() {
      var dpr = Math.min(devicePixelRatio || 1, 2);
      w = sec.clientWidth; h = sec.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = [];
      for (var i = 0, n = Math.round(w * h / DENSITY); i < n; i++) pts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6 });
      draw();
    }
    function line(a, b, alpha, rgb) { ctx.strokeStyle = 'rgba(' + rgb + ',' + alpha + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i];
        if (running) { a.x += a.vx; a.y += a.vy; if (a.x < 0 || a.x > w) a.vx *= -1; if (a.y < 0 || a.y > h) a.vy *= -1; }
        for (var j = i + 1; j < pts.length; j++) { var d = Math.hypot(a.x - pts[j].x, a.y - pts[j].y); if (d < LINK) line(a, pts[j], (1 - d / LINK) * 0.5, '124,160,255'); }
        var md = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (md < MOUSE) line(a, mouse, 1 - md / MOUSE, '77,212,255');
        ctx.fillStyle = '#9fb4ff'; ctx.beginPath(); ctx.arc(a.x, a.y, 2, 0, Math.PI * 2); ctx.fill();
      }
      if (running) requestAnimationFrame(draw);
    }
    whileVisible(sec, function () { if (!running && !reduce) { running = true; requestAnimationFrame(draw); } }, function () { running = false; });
    sec.addEventListener('pointermove', function (e) { var r = sec.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    sec.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
    addEventListener('resize', resize);
    resize();
  });

  /* 星空穿越：.fxsf_a > canvas（按住加速） */
  FX.reg('starfield', '.fxsf_a', function (sec) {
    var c = sec.querySelector('canvas'), ctx = c.getContext('2d');
    var w, h, speed = 0.004, target = 0.004, running = false, stars = [];
    function star(rz) { return { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: rz ? Math.random() : 1, pz: 0 }; }
    for (var i = 0; i < 500; i++) stars.push(star(true));
    function still() { ctx.fillStyle = '#05060c'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#fff'; stars.forEach(function (s) { ctx.fillRect((s.x + 1) / 2 * w, (s.y + 1) / 2 * h, 1.5, 1.5); }); }
    function resize() { w = c.width = sec.clientWidth; h = c.height = sec.clientHeight; still(); }
    function frame() {
      if (!running) return;
      ctx.fillStyle = 'rgba(5,6,12,.35)'; ctx.fillRect(0, 0, w, h);
      speed += (target - speed) * 0.05;
      var k = Math.max(w, h) / 2;
      stars.forEach(function (s) {
        s.pz = s.z; s.z -= speed;
        if (s.z <= 0.02) { Object.assign(s, star(false)); return; }
        var sx = s.x / s.z * k + w / 2, sy = s.y / s.z * k + h / 2, px = s.x / s.pz * k + w / 2, py = s.y / s.pz * k + h / 2;
        if (sx < 0 || sx > w || sy < 0 || sy > h) { Object.assign(s, star(false)); return; }
        ctx.strokeStyle = 'rgba(255,255,255,' + (1 - s.z) + ')'; ctx.lineWidth = (1 - s.z) * 2.5;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx, sy); ctx.stroke();
      });
      requestAnimationFrame(frame);
    }
    whileVisible(sec, function () { if (!running && !reduce) { running = true; requestAnimationFrame(frame); } }, function () { running = false; });
    sec.addEventListener('pointerdown', function () { target = 0.03; });
    addEventListener('pointerup', function () { target = 0.004; });
    addEventListener('resize', resize);
    resize();
  });

  /* ════════════════════════════════════════════════════════
     游標
     ════════════════════════════════════════════════════════ */

  /* 自訂游標：.fxcs_a 內含 .fxcs_dot / .fxcs_ring（會被搬到 body） */
  FX.reg('cursor', '.fxcs_a', function (sec) {
    var dot = sec.querySelector('.fxcs_dot'), ring = sec.querySelector('.fxcs_ring');
    document.body.appendChild(dot); document.body.appendChild(ring);
    var EASE = reduce ? 1 : 0.15, mx = 0, my = 0, rx = 0, ry = 0, raf = 0;
    function loop() { rx += (mx - rx) * EASE; ry += (my - ry) * EASE; ring.style.translate = rx + 'px ' + ry + 'px'; raf = requestAnimationFrame(loop); }
    sec.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      rx = mx = e.clientX; ry = my = e.clientY;
      document.body.classList.add('fxcs_on'); cancelAnimationFrame(raf); loop();
    });
    sec.addEventListener('pointermove', function (e) { mx = e.clientX; my = e.clientY; dot.style.translate = mx + 'px ' + my + 'px'; });
    sec.addEventListener('pointerleave', function () { document.body.classList.remove('fxcs_on'); cancelAnimationFrame(raf); });
    $$(sec, 'a, button').forEach(function (a) {
      a.addEventListener('pointerenter', function () { ring.classList.add('big'); });
      a.addEventListener('pointerleave', function () { ring.classList.remove('big'); });
    });
  });

  /* 點擊煙火：.fxcb_a > canvas */
  FX.reg('click-burst', '.fxcb_a', function (sec) {
    var c = sec.querySelector('canvas'), ctx = c.getContext('2d'), parts = [], running = false, w, h;
    function resize() { var dpr = Math.min(devicePixelRatio || 1, 2); w = sec.clientWidth; h = sec.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    addEventListener('resize', resize); resize();
    sec.addEventListener('pointerdown', function (e) {
      var r = sec.getBoundingClientRect();
      for (var i = 0; i < 36; i++) {
        var a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 5;
        parts.push({ x: e.clientX - r.left, y: e.clientY - r.top, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, hue: Math.floor(Math.random() * 360), size: 2 + Math.random() * 3 });
      }
      if (!running) { running = true; requestAnimationFrame(loop); }
    });
    function loop() {
      ctx.clearRect(0, 0, w, h);
      parts.forEach(function (p) {
        p.vy += 0.12; p.vx *= 0.98; p.vy *= 0.98; p.x += p.vx; p.y += p.vy; p.life -= 0.018;
        ctx.globalAlpha = Math.max(p.life, 0); ctx.fillStyle = 'hsl(' + p.hue + ' 90% 60%)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      parts = parts.filter(function (p) { return p.life > 0; });
      if (parts.length) requestAnimationFrame(loop); else { running = false; ctx.clearRect(0, 0, w, h); }
    }
  });

  /* ════════════════════════════════════════════════════════
     選單導覽
     ════════════════════════════════════════════════════════ */

  /* 漢堡按鈕：.fxbg_btn[aria-controls=選單id] */
  FX.reg('burger', '.fxbg_btn', function (btn) {
    var menu = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? '關閉選單' : '開啟選單');
      if (menu) menu.classList.toggle('open', open);
    });
  });

  /* QA 手風琴：.fxqa_a .QA_funtion > dl > dt > button + dd > div（高度用 CSS grid 過渡，不需要 jQuery）
     data-open="all" 全開、"first" 只開第一個（預設）、"none" 全關；data-single 一次只開一個 */
  FX.reg('qa', '.fxqa_a .QA_funtion', function (box) {
    var dls = $$(box, ':scope > dl'), mode = box.getAttribute('data-open') || 'first', single = box.hasAttribute('data-single');
    function set(dl, open) {
      dl.classList.toggle('active', open);
      var b = dl.querySelector('dt button'); if (b) b.setAttribute('aria-expanded', open);
    }
    dls.forEach(function (dl, i) {
      set(dl, mode === 'all' || (mode === 'first' && i === 0));
      var t = dl.querySelector('dt button') || dl.querySelector('dt');
      t.addEventListener('click', function () {
        var open = !dl.classList.contains('active');
        if (single && open) dls.forEach(function (o) { if (o !== dl) set(o, false); });
        set(dl, open);
      });
    });
  });

  /* 橫向 QA：.fxhq_list > .fxhq_item > button.fxhq_q + .fxhq_ans
     data-open="1" 預設展開第幾題；左右方向鍵切換；768px 以下由 CSS 改成直式 */
  FX.reg('qa-horizontal', '.fxhq_list', function (list) {
    var items = $$(list, '.fxhq_item'), btns = items.map(function (it) { return it.querySelector('.fxhq_q'); });
    function open(i) {
      items.forEach(function (it, k) { it.classList.toggle('is-open', k === i); btns[k].setAttribute('aria-expanded', k === i); });
    }
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { open(i); });
      b.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        var n = (i + d + btns.length) % btns.length; btns[n].focus(); open(n);
      });
    });
    open(Math.max(0, (parseInt(list.getAttribute('data-open'), 10) || 1) - 1));
  });

  /* Tab 展開＋錨點：.fxta_a .tab_btn[name="#內容id"] / .tab_con#內容id
     別頁連過來：網址加 ?imlink=內容id 會自動開該 tab 並捲過去。data-offset 捲動時預留的高度（預設 100，網站 header） */
  FX.reg('tab-anchor', '.fxta_a', function (root) {
    var btns = $$(root, '.tab_btn'), cons = $$(root, '.tab_con');
    var offset = parseInt(root.getAttribute('data-offset'), 10) || 100;
    function show(id, scroll) {
      btns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('name') === '#' + id); });
      cons.forEach(function (c) { c.style.display = c.id === id ? '' : 'none'; });
      var t = document.getElementById(id);
      if (scroll && t) window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - offset, behavior: 'smooth' });
    }
    btns.forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); show(b.getAttribute('name').slice(1), true); }); });
    var want = new URLSearchParams(location.search).get('imlink');
    if (want && document.getElementById(want) && root.contains(document.getElementById(want))) {
      show(want, false);
      addEventListener('load', function () { show(want, true); });
    } else if (btns.length) show(btns[0].getAttribute('name').slice(1), false);
  });

  /* 台灣地圖據點：.fxmh_a 內 svg 的 .map_block[name=縣市] ↔ .fxmh_card[data-area=縣市]
     沒有資料的縣市顯示 data-area="" 的預設卡；滑過、聚焦、點擊都會切換 */
  FX.reg('map-hover', '.fxmh_a', function (root) {
    var blocks = $$(root, '.map_block'), cards = $$(root, '.fxmh_card');
    function cardFor(name) { return cards.filter(function (c) { return c.getAttribute('data-area') === name; })[0]; }
    blocks.forEach(function (b) { if (cardFor(b.getAttribute('name'))) b.classList.add('has-info'); });
    function show(b) {
      var c = (b && cardFor(b.getAttribute('name'))) || cardFor('');
      blocks.forEach(function (x) { x.classList.toggle('is-on', x === b); });
      cards.forEach(function (x) { x.classList.toggle('is-on', x === c); });
    }
    blocks.forEach(function (b) {
      b.addEventListener('pointerenter', function () { show(b); });
      b.addEventListener('focus', function () { show(b); });
      b.addEventListener('click', function () { show(b); });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(b); } });
    });
  });

  /* ════════════════════════════════════════════════════════
     圖片 / 輪播（Swiper 用網站的 ../js/swiper-bundle.min.js）
     ════════════════════════════════════════════════════════ */

  /* 縱向縮圖連動輪播：.fxvt_a .mySwiper（縮圖）+ .mySwiper2（大圖） */
  FX.reg('vertical-thumbs', '.fxvt_a', function (root) {
    if (!window.Swiper) return;
    // 手機（768 以下）縮圖改成大圖下方的橫向一排；769 以上才是左側縱向
    var thumbs = new Swiper(root.querySelector('.mySwiper'), {
      spaceBetween: 10, slidesPerView: 'auto', freeMode: true, watchSlidesProgress: true, direction: 'horizontal',
      breakpoints: { 769: { direction: 'vertical' } }
    });
    new Swiper(root.querySelector('.mySwiper2'), {
      spaceBetween: 10,
      navigation: { nextEl: root.querySelector('.swiper-button-next'), prevEl: root.querySelector('.swiper-button-prev') },
      thumbs: { swiper: thumbs }
    });
  });

  /* Swiper 連動錨點：.fxsa_a .swiper-tabs（sticky tab 列）+ .tab-content 區塊 */
  FX.reg('swiper-anchor', '.fxsa_a', function (root) {
    if (!window.Swiper) return;
    var tabs = new Swiper(root.querySelector('.swiper-tabs'), {
      slidesPerView: 5, spaceBetween: 8, freeMode: true, centeredSlides: true, centeredSlidesBounds: true,
      navigation: { nextEl: root.querySelector('.swiper-button-next'), prevEl: root.querySelector('.swiper-button-prev') },
      breakpoints: { 320: { slidesPerView: 1 }, 380: { slidesPerView: 2 }, 768: { slidesPerView: 3 }, 1024: { slidesPerView: 4 }, 1366: { slidesPerView: 5 } }
    });
    var btns = $$(root, '.tab-btn'), contents = $$(root, '.tab-content'), nav = root.querySelector('.tab-buttons');
    addEventListener('scroll', function () {
      var local = -nav.parentElement.getBoundingClientRect().top;      // 相對這個區塊的捲動量
      if (local > 150) nav.classList.add('is-scrolled'); else if (local < 20) nav.classList.remove('is-scrolled');
      var line = 150;
      contents.forEach(function (c, i) {
        var r = c.getBoundingClientRect();
        if (r.top <= line && r.bottom > line) {
          btns.forEach(function (b) { b.classList.remove('active'); });
          if (btns[i]) btns[i].classList.add('active');
          if (tabs.activeIndex !== i) tabs.slideTo(i);
        }
      });
    }, { passive: true });
    btns.forEach(function (b) {
      b.addEventListener('click', function () { var i = parseInt(b.getAttribute('data-index'), 10); if (contents[i]) contents[i].scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    });
  });

  /* 商品輪播（原 Owl Carousel 改用 Swiper）：.fxpc_a .swiper */
  FX.reg('product-carousel', '.fxpc_a', function (root) {
    if (!window.Swiper) return;
    new Swiper(root.querySelector('.swiper'), {
      slidesPerView: 1, spaceBetween: 10,
      navigation: { nextEl: root.querySelector('.swiper-button-next'), prevEl: root.querySelector('.swiper-button-prev') },
      breakpoints: { 400: { slidesPerView: 2 }, 568: { slidesPerView: 5 }, 768: { slidesPerView: 6 } }
    });
  });

  /* 燈箱：<a href="大圖.jpg" data-fx-lightbox="群組名"><img></a>（取代 lightbox2） */
  var lb;
  FX.reg('lightbox', '[data-fx-lightbox]', function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      if (!lb) {
        lb = document.createElement('dialog');
        lb.className = 'fx_lightbox';
        lb.innerHTML = '<img alt=""><button type="button" class="fx_lb_prev" aria-label="上一張">‹</button><button type="button" class="fx_lb_next" aria-label="下一張">›</button><button type="button" class="fx_lb_close" aria-label="關閉">✕</button>';
        document.body.appendChild(lb);
        lb.addEventListener('click', function (ev) { if (ev.target === lb) lb.close(); });
        lb.querySelector('.fx_lb_close').onclick = function () { lb.close(); };
        lb.querySelector('.fx_lb_prev').onclick = function () { lb.go(-1); };
        lb.querySelector('.fx_lb_next').onclick = function () { lb.go(1); };
        lb.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowLeft') lb.go(-1); if (ev.key === 'ArrowRight') lb.go(1); });
        lb.go = function (d) { lb.i = (lb.i + d + lb.list.length) % lb.list.length; lb.querySelector('img').src = lb.list[lb.i].href; };
      }
      var group = a.getAttribute('data-fx-lightbox');
      lb.list = $$(document, '[data-fx-lightbox="' + group + '"]');
      lb.i = lb.list.indexOf(a);
      lb.querySelector('img').src = a.href;
      lb.classList.toggle('single', lb.list.length < 2);
      lb.showModal();
    });
  });

  /* SVG 線條描繪：<img class="injectable" src="xxx.svg">（取代 SVGInject，把 SVG 讀進來變成行內，算路徑長度）
     注意：要在 http(s) 下才讀得到 SVG；本機雙擊開檔會保留原本的 <img> */
  FX.reg('svg-draw', 'img.injectable', function (img) {
    if (!window.fetch) return;
    fetch(img.src).then(function (r) { if (!r.ok) throw r; return r.text(); }).then(function (txt) {
      var svg = new DOMParser().parseFromString(txt, 'image/svg+xml').querySelector('svg');
      if (!svg) return;
      svg.classList.add('injectable');
      if (!svg.getAttribute('viewBox') && svg.getAttribute('width') && svg.getAttribute('height')) {
        svg.setAttribute('viewBox', '0 0 ' + parseFloat(svg.getAttribute('width')) + ' ' + parseFloat(svg.getAttribute('height')));
        svg.removeAttribute('width'); svg.removeAttribute('height');
      }
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svg.setAttribute('aria-hidden', 'true');
      img.replaceWith(svg);
      $$(svg, 'path, circle, rect, polygon, polyline, ellipse').forEach(function (el) {
        if (typeof el.getTotalLength !== 'function') return;
        el.style.setProperty('--l', el.getTotalLength());
        var st = getComputedStyle(el);
        if ((st.stroke === 'none' || st.stroke === 'transparent' || st.stroke === 'rgba(0, 0, 0, 0)') && st.fill !== 'none' && st.fill !== 'rgba(0, 0, 0, 0)') {
          el.style.stroke = st.fill;
          if (!parseFloat(st.strokeWidth)) el.style.strokeWidth = '1.5px';
        }
      });
    }).catch(function () { });
  });

  /* 行內 SVG 線條描繪：.fxsd_a 內的 svg（直接寫在 HTML，本機也能用）→ 每條路徑寫入 --l */
  FX.reg('svg-draw-inline', '.fxsd_a svg', function (svg) {
    $$(svg, 'path, circle, rect, polygon, polyline, ellipse, line').forEach(function (el) {
      if (typeof el.getTotalLength === 'function') el.style.setProperty('--l', Math.ceil(el.getTotalLength()));
    });
  });

  /* 滑鼠視差：.parallax 內的 .parallax__bg[data-speed]（數字越小移動越多，預設 20） */
  FX.reg('mouse-parallax', '.parallax', function (box) {
    if (reduce) return;
    var layers = $$(box, '.parallax__bg');
    box.addEventListener('mousemove', function (e) {
      var r = box.getBoundingClientRect(), mx = e.clientX - r.left - r.width / 2, my = e.clientY - r.top - r.height / 2;
      layers.forEach(function (l) { var sp = parseFloat(l.getAttribute('data-speed')) || 20; l.style.transform = 'translate(' + -mx / sp + 'px, ' + -my / sp + 'px)'; });
    });
  });

  /* 評論「查看更多」：.fxrm_a .review-card > .review-text + .expand-btn */
  FX.reg('read-more', '.fxrm_a .review-card', function (card) {
    var text = card.querySelector('.review-text'), btn = card.querySelector('.expand-btn');
    if (!text || !btn) return;
    requestAnimationFrame(function () { if (text.scrollHeight > text.clientHeight + 2) btn.style.display = 'inline-flex'; });
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      text.classList.toggle('expanded', open);
      btn.setAttribute('aria-expanded', open);
      btn.classList.toggle('open', open);
      btn.childNodes[0].textContent = open ? '收起 ' : '查看更多 ';
    });
  });

  /* Lerp 捲動數值：.fxlp_a .target（把捲動進度換算成 -20~20 寫入 --abyss） */
  FX.lerp = function (x, y, a) { return x * (1 - a) + y * a; };
  FX.clamp = function (a, min, max) { return Math.min(max === undefined ? 1 : max, Math.max(min || 0, a)); };
  FX.invlerp = function (x, y, a) { return FX.clamp((a - x) / (y - x)); };
  FX.range = function (x1, y1, x2, y2, a) { return FX.lerp(x2, y2, FX.invlerp(x1, y1, a)); };
  FX.reg('lerp', '.fxlp_a', function (root) {
    var target = root.querySelector('.target'), out = root.querySelector('.target output'), cache = null;
    if (!target) return;
    function render() {
      var r = target.getBoundingClientRect();
      var v = FX.range(-innerHeight, r.height, -20, 20, -r.top);   // 元素從畫面底進來 → 離開頂部
      if (v !== cache) { cache = v; root.style.setProperty('--abyss', v); if (out) out.textContent = Math.floor(v); }
    }
    whileVisible(root, function () { addEventListener('scroll', render, { passive: true }); render(); }, function () { removeEventListener('scroll', render); });
  });

  /* 堆疊覆蓋捲動：.fxso_a .stk_wrap（sticky 版，每層從下方滑上蓋住上一層） */
  FX.reg('stacked', '.fxso_a .stk_wrap', function (wrap) {
    var LERP = 0.08, GAP = 60;
    var areas = $$(wrap, '.scroll_area'), fake = wrap.querySelector('.fake-scroll'), view = wrap.querySelector('.stk_viewport');
    var progress = wrap.querySelector('.stk_progress'), dots = wrap.querySelector('.stk_dots'), hint = wrap.querySelector('.stk_hint');
    var vh = innerHeight, targetY = 0, currentY = 0, raf = null, triggers = [], totalH = 0;
    function localY() { return Math.max(0, -wrap.getBoundingClientRect().top); }
    function build() {
      vh = innerHeight; triggers = []; var acc = 0;
      areas.forEach(function (el, i) {
        el.style.height = vh + 'px'; el.style.zIndex = i + 1;
        var innerH = el.querySelector('.scroll_area-inner').offsetHeight, len = Math.max(innerH, vh);
        triggers.push({ start: acc, innerH: innerH }); acc += len; if (i < areas.length - 1) acc += GAP;
      });
      totalH = acc + vh; fake.style.height = totalH + 'px';
    }
    function tf(i) {
      var t = triggers[i];
      if (i === 0) return { y: 0, inner: -Math.min(Math.max(currentY - t.start, 0), Math.max(t.innerH - vh, 0)) };
      var y = Math.min(vh, Math.max(0, t.start + vh - currentY)), inner = 0;
      if (y === 0) inner = -Math.min(Math.max(currentY - (t.start + vh), 0), Math.max(t.innerH - vh, 0));
      return { y: y, inner: inner };
    }
    function render() {
      areas.forEach(function (el, i) {
        var t = tf(i);
        el.style.transform = 'translate3d(0,' + t.y + 'px,0)';
        el.querySelector('.scroll_area-inner').style.transform = 'translate3d(0,' + t.inner + 'px,0)';
        el.style.setProperty('--pMove', (el.getBoundingClientRect().top / vh).toFixed(4));   // 子元素繼承
      });
      if (progress) progress.style.width = Math.min(1, currentY / (totalH - vh)) * 100 + '%';
      if (hint) hint.style.opacity = currentY > vh * 0.2 ? '0' : '1';
      var active = 0;
      for (var i = areas.length - 1; i >= 1; i--) if (currentY >= triggers[i].start + vh * 0.5) { active = i; break; }
      if (dots) $$(dots, '.dot').forEach(function (d, k) { d.classList.toggle('active', k === active); });
    }
    function tick() {
      var diff = targetY - currentY;
      if (reduce || Math.abs(diff) < 0.05) { currentY = targetY; render(); raf = null; return; }
      currentY += diff * LERP; render(); raf = requestAnimationFrame(tick);
    }
    if (dots) {
      dots.innerHTML = '';
      areas.forEach(function (_, i) {
        var d = document.createElement('button');
        d.type = 'button'; d.className = 'dot'; d.setAttribute('aria-label', '第 ' + (i + 1) + ' 層');
        d.addEventListener('click', function () {
          var top = wrap.getBoundingClientRect().top + scrollY;
          window.scrollTo({ top: top + (i === 0 ? 0 : triggers[i].start + vh * 0.5), behavior: 'smooth' });
        });
        dots.appendChild(d);
      });
    }
    function init() { build(); targetY = currentY = localY(); render(); }
    addEventListener('scroll', function () { targetY = localY(); if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(init, 120); });
    addEventListener('load', init);
    init();
  });

  /* ════════════════════════════════════════════════════════
     特殊效果（2026-12 新增）
     ════════════════════════════════════════════════════════ */

  /* 區塊內捲動進度 0~1：元素頂端到達畫面 start 比例時為 0，底端到達 end 比例時為 1 */
  function progressOf(el, start, end) {
    var r = el.getBoundingClientRect(), a = innerHeight * start, b = innerHeight * end;
    return FX.clamp((a - r.top) / (r.height + a - b));
  }
  /* 看得到時才掛捲動監聽 */
  function onScrollVisible(el, fn) {
    var raf = 0;
    function tick() { raf = 0; fn(); }
    function on() { if (!raf) raf = requestAnimationFrame(tick); }
    whileVisible(el, function () { addEventListener('scroll', on, { passive: true }); addEventListener('resize', on); on(); },
      function () { removeEventListener('scroll', on); removeEventListener('resize', on); });
  }

  /* 捲動文字上色：.fxtf_text（純文字，拆成單字後依捲動進度變色） */
  FX.reg('text-fill', '.fxtf_text', function (el) {
    var text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    /* 中文按詞分組：同一個詞的字包在 .fxtf_w（不換行）裡，標點黏前一個詞，手機才不會斷成「大／海」或「，」在行首（Cindy 站修改） */
    var segs = (window.Intl && Intl.Segmenter) ? Array.from(new Intl.Segmenter('zh-Hant', { granularity: 'word' }).segment(text), function (x) { return x.segment; }) : Array.from(text);
    var groups = [];
    segs.forEach(function (g) {
      var lastG = groups[groups.length - 1];
      if (lastG !== undefined && (/^[，。、；：！？」』）・]/.test(g) || /[「『（]$/.test(lastG))) groups[groups.length - 1] = lastG + g; else groups.push(g);
    });
    var chars = [];
    groups.forEach(function (g) {
      var box = el;
      if (Array.from(g).length > 1 && !/\s/.test(g)) { box = document.createElement('span'); box.className = 'fxtf_w'; el.appendChild(box); }
      Array.from(g).forEach(function (ch) {
        var s = document.createElement('span'); s.className = 'fxtf_ch'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch; box.appendChild(s); chars.push(s);
      });
    });
    if (reduce) { chars.forEach(function (s) { s.classList.add('on'); }); return; }
    var last = -1;
    onScrollVisible(el, function () {
      var n = Math.round(progressOf(el, 0.85, 0.4) * chars.length);
      if (n === last) return;
      chars.forEach(function (s, i) { s.classList.toggle('on', i < n); });
      last = n;
    });
  });

  /* 拖曳前後對比：.fxcp_box > input[type=range]（寫入 --pos） */
  FX.reg('compare-slider', '.fxcp_box', function (box) {
    var input = box.querySelector('input');
    function set() { box.style.setProperty('--pos', input.value + '%'); }
    input.addEventListener('input', set); set();
  });

  /* 圓形遮罩前後對比：.fxcr_box（桌機滑過就揭露；觸控或鍵盤點一下切換，再點一下收回） */
  FX.reg('clip-reveal', '.fxcr_box', function (box) {
    box.setAttribute('role', 'button'); box.setAttribute('aria-pressed', 'false');
    function toggle() { box.setAttribute('aria-pressed', box.classList.toggle('on')); }
    box.addEventListener('click', function () { if (!matchMedia('(hover:hover)').matches) toggle(); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  });

  /* 滑過列表跟隨圖片：.fxhp_a 內 .fxhp_list li[data-img] + .fxhp_float（觸控裝置不啟用） */
  FX.reg('hover-preview', '.fxhp_a', function (root) {
    var fig = root.querySelector('.fxhp_float'), img = fig && fig.querySelector('img');
    if (!fig || !matchMedia('(hover:hover)').matches) return;
    var EASE = reduce ? 1 : 0.12, tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    function loop() {
      x += (tx - x) * EASE; y += (ty - y) * EASE;
      fig.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + FX.clamp((tx - x) / 30, -1, 1) * 6 + 'deg)';
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0;
    }
    function move(e) {
      var r = root.getBoundingClientRect();
      tx = e.clientX - r.left - fig.offsetWidth / 2; ty = e.clientY - r.top - fig.offsetHeight / 2;
      if (!raf) raf = requestAnimationFrame(loop);
    }
    $$(root, '.fxhp_list li[data-img]').forEach(function (li) {
      li.addEventListener('pointerenter', function (e) {
        img.src = li.getAttribute('data-img');
        if (!fig.classList.contains('on')) { move(e); x = tx; y = ty; }
        fig.classList.add('on');
      });
    });
    root.querySelector('.fxhp_list').addEventListener('pointerleave', function () { fig.classList.remove('on'); });
    root.addEventListener('pointermove', move);
  });

  /* 拖曳慣性橫滑：.fxds_track（滑鼠拖曳＋慣性；觸控用原生）＋ .fxds_bar 進度 */
  FX.reg('drag-scroll', '.fxds_a', function (root) {
    var track = root.querySelector('.fxds_track'), bar = root.querySelector('.fxds_bar');
    var FRICTION = 0.94, down = false, moved = 0, sx = 0, sl = 0, v = 0, lastX = 0, raf = 0;
    function updateBar() {
      if (!bar) return;
      var max = track.scrollWidth - track.clientWidth, w = track.clientWidth / track.scrollWidth;
      bar.style.setProperty('--w', w * 100 + '%');
      bar.style.setProperty('--x', (max > 0 ? track.scrollLeft / max : 0) * (1 / w - 1) * 100 + '%');
    }
    function glide() {
      v *= FRICTION; track.scrollLeft -= v;
      raf = Math.abs(v) > 0.3 && !reduce ? requestAnimationFrame(glide) : 0;
    }
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse') return;
      down = true; moved = 0; sx = lastX = e.clientX; sl = track.scrollLeft; v = 0; cancelAnimationFrame(raf);
      track.setPointerCapture(e.pointerId);
    });
    track.addEventListener('pointermove', function (e) {
      if (!down) return;
      moved = Math.max(moved, Math.abs(e.clientX - sx));
      if (moved > 4) track.classList.add('dragging');
      v = e.clientX - lastX; lastX = e.clientX;
      track.scrollLeft = sl - (e.clientX - sx);
    });
    function up() { if (!down) return; down = false; track.classList.remove('dragging'); raf = requestAnimationFrame(glide); }
    track.addEventListener('pointerup', up);
    track.addEventListener('pointercancel', up);
    track.addEventListener('click', function (e) { if (moved > 4) { e.preventDefault(); e.stopPropagation(); } }, true);
    track.addEventListener('scroll', updateBar, { passive: true });
    addEventListener('resize', updateBar);
    updateBar();
  });

  /* 環形旋轉文字：.fxct_badge[data-text]（產生 SVG textPath，捲動時加速） */
  FX.reg('circle-text', '.fxct_badge[data-text]', function (el) {
    var NS = 'http://www.w3.org/2000/svg', id = 'fxct' + Math.random().toString(36).slice(2, 8);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('class', 'fxct_ring'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<defs><path id="' + id + '" d="M50,50 m-40,0 a40,40 0 1,1 80,0 a40,40 0 1,1 -80,0"/></defs><text><textPath href="#' + id + '" textLength="250">' +
      el.getAttribute('data-text').replace(/[<&]/g, '') + '</textPath></text>';
    el.insertBefore(svg, el.firstChild);
    if (reduce) return;
    var speed = parseFloat(el.getAttribute('data-speed')) || 1, angle = 0, lastY = scrollY, boost = 0, running = false;
    function frame() {
      if (!running) return;
      boost = boost * 0.92 + Math.abs(scrollY - lastY) * 0.08 * speed; lastY = scrollY;
      angle = (angle + 0.25 + boost * 0.4) % 360;
      svg.style.transform = 'rotate(' + angle + 'deg)';
      requestAnimationFrame(frame);
    }
    whileVisible(el, function () { if (!running) { running = true; lastY = scrollY; requestAnimationFrame(frame); } }, function () { running = false; });
  });

  /* 倒數計時：.fxcd_box[data-to="2027-03-01T00:00:00+08:00"] 內 b[data-unit=d|h|m|s] */
  FX.reg('countdown', '.fxcd_box[data-to]', function (box) {
    var to = new Date(box.getAttribute('data-to')).getTime(), cells = {}, timer;
    if (isNaN(to)) return;
    $$(box, '[data-unit]').forEach(function (b) { cells[b.getAttribute('data-unit')] = b; });
    function pad(n) { return n < 10 ? '0' + n : String(n); }
    function put(k, v) {
      var b = cells[k]; if (!b || b.textContent === v) return;
      b.textContent = v;
      if (!reduce) { b.classList.remove('flip'); void b.offsetWidth; b.classList.add('flip'); }
    }
    function tick() {
      var s = Math.floor((to - Date.now()) / 1000);
      if (s <= 0) {
        clearInterval(timer);
        box.classList.add('ended');
        box.textContent = box.getAttribute('data-end') || '時間到';
        return;
      }
      put('d', pad(Math.floor(s / 86400))); put('h', pad(Math.floor(s % 86400 / 3600)));
      put('m', pad(Math.floor(s % 3600 / 60))); put('s', pad(s % 60));
    }
    tick(); timer = setInterval(tick, 1000);
  });

  /* 捲動速度傾斜：.fxvs_a 內 .fxvs_item（依捲動速度寫入 --skew） */
  FX.reg('velocity-skew', '.fxvs_a', function (root) {
    if (reduce) return;
    var items = $$(root, '.fxvs_item'), MAX = 8, last = scrollY, cur = 0, running = false;
    function frame() {
      if (!running) return;
      var target = FX.clamp((scrollY - last) * 0.25, -MAX, MAX);
      last = scrollY; cur += (target - cur) * 0.15;
      if (Math.abs(cur) < 0.01) cur = 0;
      items.forEach(function (it) { it.style.setProperty('--skew', cur.toFixed(2) + 'deg'); });
      requestAnimationFrame(frame);
    }
    whileVisible(root, function () { if (!running) { running = true; last = scrollY; requestAnimationFrame(frame); } }, function () { running = false; });
  });

  /* 歷程時間軸：.fxtm_list（.fxtm_line 依進度填滿，經過的 li 加 .on） */
  FX.reg('timeline-line', '.fxtm_list', function (list) {
    var lis = $$(list, ':scope > li'), line = list.querySelector('.fxtm_line');
    onScrollVisible(list, function () {
      var mark = innerHeight * 0.6, r = list.getBoundingClientRect();
      if (line) line.style.setProperty('--p', FX.clamp((mark - r.top) / r.height).toFixed(4));
      lis.forEach(function (li) { li.classList.toggle('on', li.getBoundingClientRect().top + li.offsetHeight / 2 < mark); });
    });
  });

  /* 游標光暈：.fxcg_a > .fxcg_glow（跟隨游標；沒有游標時緩慢漂移） */
  FX.reg('cursor-glow', '.fxcg_a', function (sec) {
    var glow = sec.querySelector('.fxcg_glow'); if (!glow) return;
    var EASE = 0.06, x = 0, y = 0, tx = 0, ty = 0, hover = false, running = false, t0 = performance.now();
    function center() { tx = sec.clientWidth / 2; ty = sec.clientHeight / 2; }
    center(); x = tx; y = ty;
    function frame(now) {
      if (!running) return;
      if (!hover) { var t = (now - t0) / 1000; tx = sec.clientWidth * (0.5 + Math.sin(t * 0.4) * 0.28); ty = sec.clientHeight * (0.5 + Math.cos(t * 0.3) * 0.22); }
      x += (tx - x) * EASE; y += (ty - y) * EASE;
      glow.style.setProperty('--x', x + 'px'); glow.style.setProperty('--y', y + 'px');
      requestAnimationFrame(frame);
    }
    sec.addEventListener('pointermove', function (e) { var r = sec.getBoundingClientRect(); hover = true; tx = e.clientX - r.left; ty = e.clientY - r.top; });
    sec.addEventListener('pointerleave', function () { hover = false; });
    if (reduce) { glow.style.setProperty('--x', x + 'px'); glow.style.setProperty('--y', y + 'px'); return; }
    whileVisible(sec, function () { if (!running) { running = true; requestAnimationFrame(frame); } }, function () { running = false; });
  });

  /* 游標圖片拖尾：.fxit_a[data-imgs="a.jpg|b.jpg"]（data-gap 間距，觸控不啟用） */
  FX.reg('image-trail', '.fxit_a[data-imgs]', function (sec) {
    if (reduce || !matchMedia('(hover:hover)').matches) return;
    var imgs = sec.getAttribute('data-imgs').split('|'), GAP = parseInt(sec.getAttribute('data-gap'), 10) || 90, i = 0, lx = null, ly = null;
    imgs.forEach(function (src) { new Image().src = src; });
    sec.addEventListener('pointermove', function (e) {
      var r = sec.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (lx !== null && Math.hypot(x - lx, y - ly) < GAP) return;
      lx = x; ly = y;
      var im = document.createElement('img');
      im.className = 'fxit_img'; im.alt = ''; im.src = imgs[i++ % imgs.length];
      sec.appendChild(im);
      im.style.translate = (x - im.offsetWidth / 2) + 'px ' + (y - im.offsetHeight / 2) + 'px';
      im.style.rotate = (Math.random() * 16 - 8) + 'deg';
      im.addEventListener('animationend', function () { im.remove(); });
    });
    sec.addEventListener('pointerleave', function () { lx = ly = null; });
  });

  /* 捲動放大主圖：.fxse_a（區塊捲動進度 0~1 寫入 --p，CSS 用它算裁切與縮放） */
  FX.reg('scroll-expand', '.fxse_a', function (sec) {
    if (reduce) { sec.style.setProperty('--p', 1); return; }
    onScrollVisible(sec, function () {
      var r = sec.getBoundingClientRect(), total = r.height - innerHeight;
      sec.style.setProperty('--p', FX.clamp(-r.top / (total * 0.7)).toFixed(4));
    });
  });

  /* ════════════════════════════════════════════════════════
     特殊效果 第二批
     ════════════════════════════════════════════════════════ */

  /* 卡片疊牌：.fxdk_a .fxdk_stack > .fxdk_card（點「下一張」或把最上面那張拖出去） */
  FX.reg('deck', '.fxdk_a', function (root) {
    var stack = root.querySelector('.fxdk_stack'), cards = $$(stack, '.fxdk_card'), busy = false;
    function layout() { cards.forEach(function (c, i) { c.style.setProperty('--i', i); c.setAttribute('aria-hidden', i ? 'true' : 'false'); }); }
    function next(dir) {
      if (busy) return; busy = true;
      var top = cards[0];
      top.style.setProperty('--dx', (dir || 1) * 130 + '%');
      top.classList.add('fly');
      setTimeout(function () {
        top.classList.remove('fly'); top.style.removeProperty('--dx'); top.style.translate = '';
        cards.push(cards.shift()); layout(); busy = false;
      }, reduce ? 0 : 450);
    }
    layout();
    $$(root, '.fxdk_next').forEach(function (b) { b.addEventListener('click', function () { next(1); }); });
    var sx = null;
    stack.addEventListener('pointerdown', function (e) { if (busy) return; sx = e.clientX; cards[0].setPointerCapture && cards[0].setPointerCapture(e.pointerId); cards[0].classList.add('drag'); });
    stack.addEventListener('pointermove', function (e) { if (sx === null) return; var dx = e.clientX - sx; cards[0].style.translate = dx + 'px 0'; cards[0].style.rotate = dx / 20 + 'deg'; });
    function end(e) {
      if (sx === null) return;
      var dx = e.clientX - sx, top = cards[0]; sx = null; top.classList.remove('drag'); top.style.rotate = '';
      if (Math.abs(dx) > 90) next(dx > 0 ? 1 : -1); else top.style.translate = '';
    }
    stack.addEventListener('pointerup', end); stack.addEventListener('pointercancel', end);
  });

  /* 3D 旋轉木馬：.fxc3_a .fxc3_ring > .fxc3_item（自動慢轉，拖曳旋轉，按鈕切換） */
  FX.reg('carousel3d', '.fxc3_a', function (root) {
    var ring = root.querySelector('.fxc3_ring'), items = $$(ring, '.fxc3_item'), n = items.length, step = 360 / n;
    var rot = 0, vel = 0, drag = null, running = false, auto = !reduce;
    items.forEach(function (it, i) { it.style.setProperty('--a', i * step + 'deg'); });
    function apply() { ring.style.setProperty('--rot', rot + 'deg'); }
    function frame() {
      if (!running) return;
      if (drag === null) { if (Math.abs(vel) > 0.01) { rot += vel; vel *= 0.95; } else if (auto) rot -= 0.08; }
      apply(); requestAnimationFrame(frame);
    }
    function snap(d) { vel = 0; auto = false; var target = Math.round(rot / step) * step + d * step, from = rot, t0 = performance.now();
      (function go(now) { var t = Math.min((now - t0) / 600, 1); rot = from + (target - from) * (1 - Math.pow(1 - t, 3)); if (t < 1) requestAnimationFrame(go); })(t0);
      clearTimeout(root.__fxc3); root.__fxc3 = setTimeout(function () { auto = !reduce; }, 4000);
    }
    $$(root, '[data-dir]').forEach(function (b) { b.addEventListener('click', function () { snap(-parseInt(b.getAttribute('data-dir'), 10)); }); });
    var stage = root.querySelector('.fxc3_stage'), lastX = 0;
    stage.addEventListener('pointerdown', function (e) { drag = e.clientX; lastX = e.clientX; vel = 0; auto = false; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener('pointermove', function (e) { if (drag === null) return; var d = (e.clientX - lastX) * 0.3; rot += d; vel = d; lastX = e.clientX; });
    function up() { if (drag === null) return; drag = null; clearTimeout(root.__fxc3); root.__fxc3 = setTimeout(function () { auto = !reduce; }, 4000); }
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    apply();
    whileVisible(root, function () { if (!running) { running = true; requestAnimationFrame(frame); } }, function () { running = false; });
  });

  /* 數字滾輪：.fxod_num（文字就是目標數字，例如 1,280；進畫面時每一位像拉霸一樣滾到定位） */
  FX.reg('odometer', '.fxod_num', function (el) {
    var text = el.textContent.trim();
    el.setAttribute('aria-label', text);
    el.textContent = '';
    var cols = [];
    Array.from(text).forEach(function (ch) {
      if (!/\d/.test(ch)) { var s = document.createElement('span'); s.className = 'fxod_sep'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch; el.appendChild(s); return; }
      var col = document.createElement('span'); col.className = 'fxod_col'; col.setAttribute('aria-hidden', 'true');
      var strip = document.createElement('span'); strip.className = 'fxod_strip';
      for (var k = 0; k < 20; k++) { var d = document.createElement('span'); d.textContent = k % 10; strip.appendChild(d); }
      col.appendChild(strip); el.appendChild(col);
      cols.push({ strip: strip, to: 10 + parseInt(ch, 10) });
    });
    function run() { cols.forEach(function (c, i) { c.strip.style.transitionDelay = i * 0.08 + 's'; c.strip.style.transform = 'translateY(' + (-c.to * 5) + '%)'; }); }
    if (reduce) { cols.forEach(function (c) { c.strip.style.transition = 'none'; }); run(); return; }
    new IntersectionObserver(function (es) {        // 進畫面滾動，離開歸零（可重複觀看）
      es.forEach(function (e) {
        if (e.isIntersecting) run();
        else cols.forEach(function (c) { c.strip.style.transitionDelay = '0s'; c.strip.style.transform = 'translateY(0)'; });
      });
    }, { threshold: 0.6 }).observe(el);
  });

  /* 捲動方向跑馬燈：.fxsm_a .fxsm_row（data-dir="1" 或 "-1"；平常緩慢移動，捲動時加速並跟著方向） */
  FX.reg('scroll-marquee', '.fxsm_a', function (root) {
    var rows = $$(root, '.fxsm_row').map(function (r) { return { el: r, track: r.querySelector('.fxsm_track'), dir: parseFloat(r.getAttribute('data-dir')) || 1, x: 0 }; });
    if (reduce) return;
    var last = scrollY, boost = 0, sign = 1, running = false;
    function frame() {
      if (!running) return;
      var d = scrollY - last; last = scrollY;
      if (d) sign = d > 0 ? 1 : -1;
      boost = boost * 0.9 + Math.abs(d) * 0.1;
      rows.forEach(function (r) {
        var half = r.track.scrollWidth / 2;
        r.x -= (0.6 + boost * 0.8) * r.dir * sign;
        if (r.x <= -half) r.x += half; if (r.x > 0) r.x -= half;
        r.track.style.transform = 'translateX(' + r.x + 'px)';
      });
      requestAnimationFrame(frame);
    }
    whileVisible(root, function () { if (!running) { running = true; last = scrollY; requestAnimationFrame(frame); } }, function () { running = false; });
  });

  /* 方向感知填色：.fxdh_item（游標從哪一邊進來，色塊就從哪一邊滑入，從哪一邊離開就往哪滑出） */
  FX.reg('direction-hover', '.fxdh_item', function (el) {
    var NAMES = ['top', 'right', 'bottom', 'left'];
    function side(e) {
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) * (r.width > r.height ? r.height / r.width : 1),
        y = (e.clientY - r.top - r.height / 2) * (r.height > r.width ? r.width / r.height : 1);
      return NAMES[Math.round((Math.atan2(y, x) * 180 / Math.PI + 180) / 90 + 3) % 4];
    }
    el.addEventListener('pointerenter', function (e) {
      el.classList.add('fxdh_nt'); el.classList.remove('in'); el.setAttribute('data-from', side(e)); void el.offsetWidth; el.classList.remove('fxdh_nt'); el.classList.add('in');
    });
    el.addEventListener('pointerleave', function (e) { el.setAttribute('data-from', side(e)); el.classList.remove('in'); });
  });

  /* 手電筒探照：.fxfl_a（暗色遮罩挖一個圓洞跟著游標；沒有游標時圓洞自己晃動） */
  FX.reg('flashlight', '.fxfl_a', function (sec) {
    var x = 0.5, y = 0.5, tx = 0.5, ty = 0.5, hover = false, running = false, t0 = performance.now();
    function frame(now) {
      if (!running) return;
      if (!hover) { var t = (now - t0) / 1000; tx = 0.5 + Math.sin(t * 0.7) * 0.3; ty = 0.5 + Math.sin(t * 1.1) * 0.25; }
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      sec.style.setProperty('--x', x * 100 + '%'); sec.style.setProperty('--y', y * 100 + '%');
      requestAnimationFrame(frame);
    }
    sec.addEventListener('pointermove', function (e) { var r = sec.getBoundingClientRect(); hover = true; tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; });
    sec.addEventListener('pointerleave', function () { hover = false; });
    if (reduce) { sec.classList.add('fxfl_static'); return; }
    whileVisible(sec, function () { if (!running) { running = true; requestAnimationFrame(frame); } }, function () { running = false; });
  });

  /* 粒子文字：.fxpt_a > canvas[data-text]（文字由粒子組成，游標靠近會被推開，離開後歸位） */
  FX.reg('particle-text', '.fxpt_a canvas[data-text]', function (c) {
    var sec = c.parentElement, ctx = c.getContext('2d'), pts = [], w, h, dpr, mouse = { x: -9999, y: -9999 }, running = false;
    var color = getComputedStyle(c).color || '#fff';
    function build() {
      dpr = Math.min(devicePixelRatio || 1, 2); w = c.clientWidth; h = c.clientHeight;
      c.width = w * dpr; c.height = h * dpr; ctx.setTransform(1, 0, 0, 1, 0, 0);
      var off = document.createElement('canvas'), o = off.getContext('2d'); off.width = w; off.height = h;
      var lines = c.getAttribute('data-text').split('|'), size = Math.min(w / (Math.max.apply(null, lines.map(function (l) { return l.length; })) * 0.62), h / lines.length * 0.7);
      o.font = '900 ' + size + 'px ' + (getComputedStyle(c).fontFamily || 'sans-serif'); o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#000';
      lines.forEach(function (l, i) { o.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.05); });
      var data = o.getImageData(0, 0, w, h).data, gap = Math.max(4, Math.round(size / 22)), old = pts; pts = [];
      for (var yy = 0; yy < h; yy += gap) for (var xx = 0; xx < w; xx += gap) {
        if (data[(yy * w + xx) * 4 + 3] > 128) { var p = old[pts.length] || { x: Math.random() * w, y: Math.random() * h, vx: 0, vy: 0 }; p.tx = xx; p.ty = yy; pts.push(p); }
      }
      if (reduce) pts.forEach(function (p) { p.x = p.tx; p.y = p.ty; });
      if (!running) draw();
    }
    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); ctx.fillStyle = color;
      pts.forEach(function (p) {
        var dx = p.x - mouse.x, dy = p.y - mouse.y, d = Math.hypot(dx, dy);
        if (d < 80 && d > 0) { var f = (80 - d) / 80 * 6; p.vx += dx / d * f; p.vy += dy / d * f; }
        p.vx += (p.tx - p.x) * 0.06; p.vy += (p.ty - p.y) * 0.06; p.vx *= 0.82; p.vy *= 0.82;
        p.x += p.vx; p.y += p.vy;
        ctx.fillRect(p.x, p.y, 2.2, 2.2);
      });
      if (running && !reduce) requestAnimationFrame(draw);
    }
    sec.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    sec.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
    var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 150); });
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(build);
    whileVisible(sec, function () { if (!running) { running = true; requestAnimationFrame(draw); } }, function () { running = false; });
  });

  /* 液態扭曲圖片：.fxlq_item（滑過時圖片像水波一樣扭曲再恢復，用 SVG 濾鏡） */
  FX.reg('liquid-hover', '.fxlq_item', function (el) {
    if (reduce) return;
    var NS = 'http://www.w3.org/2000/svg', id = 'fxlq' + Math.random().toString(36).slice(2, 8);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
    svg.innerHTML = '<filter id="' + id + '"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.02" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>';
    el.appendChild(svg);
    var map = svg.querySelector('feDisplacementMap'), turb = svg.querySelector('feTurbulence'), img = el.querySelector('img'), raf = 0, t0 = 0;
    img.style.filter = 'url(#' + id + ')';
    function frame(now) {
      var t = (now - t0) / 900; if (t > 1) t = 1;
      map.setAttribute('scale', Math.sin(t * Math.PI) * 45);
      turb.setAttribute('baseFrequency', (0.012 + t * 0.01) + ' ' + (0.02 + t * 0.012));
      raf = t < 1 ? requestAnimationFrame(frame) : 0;
    }
    el.addEventListener('pointerenter', function () { cancelAnimationFrame(raf); t0 = performance.now(); raf = requestAnimationFrame(frame); });
  });

  /* 黏性堆疊卡片：.fxss_list > .fxss_card（卡片 sticky 疊起來，被蓋住的那張縮小變暗） */
  FX.reg('sticky-cards', '.fxss_list', function (list) {
    var cards = $$(list, '.fxss_card');
    onScrollVisible(list, function () {
      cards.forEach(function (c, i) {
        var nx = cards[i + 1];
        if (!nx) return;
        var a = c.getBoundingClientRect(), b = nx.getBoundingClientRect();
        var p = FX.clamp((a.bottom - b.top) / a.height);          // 下一張蓋住這張的比例
        c.style.setProperty('--p', p.toFixed(3));
      });
    });
  });

  /* 長條圖進場：.fxbc_a .fxbc_list li[style="--v:82"]（進畫面加 .in，長條與百分比數字由 CSS 動畫跑；離開收回） */
  FX.reg('bar-chart', '.fxbc_a', function (root) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { root.classList.toggle('in', e.isIntersecting); }); }, { threshold: 0.35 });
    io.observe(root.querySelector('.fxbc_list') || root);
  });

  /* ════════════════════════════════════════════════════════
     特殊效果 第三批
     ════════════════════════════════════════════════════════ */

  /* 手風琴展開圖：.fxag_list > li（滑過展開；觸控、鍵盤用點擊 / 聚焦展開） */
  FX.reg('accordion-gallery', '.fxag_list', function (list) {
    var items = $$(list, 'li');
    function on(li) { items.forEach(function (x) { x.classList.toggle('on', x === li); x.querySelector('a') && x.querySelector('a').setAttribute('aria-current', x === li ? 'true' : 'false'); }); }
    items.forEach(function (li) {
      li.addEventListener('focusin', function () { on(li); });
      li.addEventListener('click', function (e) { if (!li.classList.contains('on')) { e.preventDefault(); on(li); } });
    });
  });

  /* 黏性圖文切換：.fxsw_a（左邊 .fxsw_media 黏住，右邊 .fxsw_step 捲到畫面中間時換對應圖片） */
  FX.reg('sticky-swap', '.fxsw_a', function (sec) {
    var steps = $$(sec, '.fxsw_step'), pics = $$(sec, '.fxsw_media > *');
    function set(i) {
      steps.forEach(function (s, k) { s.classList.toggle('on', k === i); });
      pics.forEach(function (p, k) { p.classList.toggle('on', k === i); });
    }
    set(0);
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) set(steps.indexOf(e.target)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach(function (s) { io.observe(s); });
  });

  /* 輪替關鍵字：<span class="fxwr_words" data-words="品牌|網站|包裝">（一個字詞往上滑走，下一個從下面進來，寬度跟著變） */
  FX.reg('word-rotate', '.fxwr_words', function (el) {
    var words = el.getAttribute('data-words').split('|'), i = 0;
    el.setAttribute('aria-label', words.join('、'));
    el.textContent = '';
    var spans = words.map(function (w) { var s = document.createElement('span'); s.textContent = w; s.setAttribute('aria-hidden', 'true'); el.appendChild(s); return s; });
    function fit() { el.style.width = spans[i].offsetWidth + 'px'; }
    spans[0].classList.add('in'); fit();
    addEventListener('resize', fit);
    if (document.fonts) document.fonts.ready.then(fit);
    if (reduce) return;
    var timer;
    whileVisible(el, function () {
      clearInterval(timer);
      timer = setInterval(function () {
        spans[i].classList.remove('in'); spans[i].classList.add('out');
        var old = spans[i]; setTimeout(function () { old.classList.remove('out'); }, 600);
        i = (i + 1) % spans.length;
        spans[i].classList.add('in'); fit();
      }, 2200);
    }, function () { clearInterval(timer); });
  });

  /* 果凍彈跳字：.fxjl_text（每個字滑過時會彈一下；進畫面時整排像波浪彈一次） */
  FX.reg('jelly-text', '.fxjl_text', function (el) {
    var text = el.textContent.trim();
    el.setAttribute('aria-label', text); el.textContent = '';
    // 英文單字包成一個不換行的 .fxjl_w，整個字一起換行；中文逐字可換行
    var chars = [], k = 0;
    text.split(/(\s+)/).forEach(function (tok) {
      if (!tok) return;
      if (/^\s+$/.test(tok)) { el.appendChild(document.createTextNode(' ')); return; }
      var cjk = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(tok);
      var box = el;
      if (!cjk) { box = document.createElement('span'); box.className = 'fxjl_w'; el.appendChild(box); }
      Array.from(tok).forEach(function (c) {
        var s = document.createElement('span'); s.className = 'fxjl_ch c' + (k % 3); s.setAttribute('aria-hidden', 'true');
        s.textContent = c; s.style.setProperty('--k', k++); box.appendChild(s); chars.push(s);
      });
    });
    if (reduce) return;
    function boing(s, delay) {
      if (s.classList.contains('boing')) return;
      s.style.animationDelay = (delay || 0) + 's';
      s.classList.add('boing');
    }
    chars.forEach(function (s) {
      s.addEventListener('pointerenter', function () { boing(s, 0); });
      s.addEventListener('animationend', function () { s.classList.remove('boing'); s.style.animationDelay = ''; });
    });
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) chars.forEach(function (s, k) { boing(s, k * 0.06); });
    }, { threshold: 0.6 }).observe(el);
  });

  /* 扇形展開卡片：.fxfc_stack（滑過時整疊卡片像撲克牌扇形攤開；觸控點一下展開 / 收合） */
  FX.reg('fan-cards', '.fxfc_stack', function (st) {
    var cards = $$(st, '.fxfc_card'), mid = (cards.length - 1) / 2;
    cards.forEach(function (c, k) { c.style.setProperty('--o', k - mid); });
    st.addEventListener('click', function (e) { if (e.pointerType !== 'mouse') st.classList.toggle('open'); });
  });

  /* 對話泡泡：.fxch_a .fxch_list > li（進畫面後一則一則出現，對方訊息前會先顯示「輸入中…」） */
  FX.reg('chat-bubbles', '.fxch_a', function (sec) {
    var list = sec.querySelector('.fxch_list'), msgs = $$(list, 'li'), timers = [];
    if (reduce) { msgs.forEach(function (m) { m.classList.add('show'); }); return; }
    function reset() { timers.forEach(clearTimeout); timers = []; msgs.forEach(function (m) { m.classList.remove('show', 'typing'); }); }
    function play() {
      reset();
      var t = 300;
      msgs.forEach(function (m) {
        var them = !m.classList.contains('me');
        if (them) { timers.push(setTimeout(function () { m.classList.add('typing'); }, t)); t += 900; }
        timers.push(setTimeout(function () { m.classList.remove('typing'); m.classList.add('show'); }, t));
        t += them ? 700 : 900;
      });
    }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) play(); else if (e.boundingClientRect.top > 0) reset(); });
    }, { threshold: 0.35 }).observe(list);
  });

  /* 黏液展開選單：.fxgm_menu（按鈕展開時，選項像水滴一樣從按鈕分出去；靠 SVG 濾鏡 #fxgm_goo） */
  FX.reg('gooey-menu', '.fxgm_menu', function (menu) {
    var btn = menu.querySelector('.fxgm_toggle'), items = $$(menu, '.fxgm_items > a'), blobs = menu.querySelector('.fxgm_blobs');
    items.forEach(function (a, k) {                       // 每個選項在濾鏡層複製一顆圓，圖示層保持清楚
      a.style.setProperty('--k', k + 1);
      var b = document.createElement('i'); b.style.setProperty('--k', k + 1); blobs.appendChild(b);
    });
    function set(open) {
      menu.classList.toggle('open', open); btn.setAttribute('aria-expanded', open);
      items.forEach(function (a) { a.tabIndex = open ? 0 : -1; });
    }
    set(false);
    btn.addEventListener('click', function () { set(!menu.classList.contains('open')); });
    menu.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); btn.focus(); } });
  });

  /* 磁磚翻開：.fxtr_pic（圖片上蓋一層小方塊，進畫面時隨機一塊塊翻掉露出圖片；離開會蓋回去） */
  FX.reg('tile-reveal', '.fxtr_pic', function (pic) {
    var cols = parseInt(pic.getAttribute('data-cols'), 10) || 8, rows = parseInt(pic.getAttribute('data-rows'), 10) || 6;
    var box = document.createElement('div'); box.className = 'fxtr_tiles'; box.setAttribute('aria-hidden', 'true');
    box.style.gridTemplateColumns = 'repeat(' + cols + ',1fr)';
    for (var k = 0; k < cols * rows; k++) {
      var t = document.createElement('i');
      t.style.setProperty('--d', (Math.random() * 0.5 + (k % cols) / cols * 0.5).toFixed(2) + 's');
      box.appendChild(t);
    }
    pic.appendChild(box);
    if (reduce) { pic.classList.add('in'); return; }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) pic.classList.add('in'); else if (e.boundingClientRect.top > 0) pic.classList.remove('in'); });
    }, { threshold: 0.4 }).observe(pic);
  });

  /* 價格切換：.fxpr_a（.fxpr_switch 切月繳 / 年繳，.fxpr_num 的 data-m / data-y 數字會滾動過去） */
  FX.reg('price-toggle', '.fxpr_a', function (sec) {
    var sw = sec.querySelector('.fxpr_switch'), nums = $$(sec, '.fxpr_num');
    function tween(el, to) {
      var from = parseFloat(el.textContent.replace(/,/g, '')) || 0, t0 = performance.now(), dur = reduce ? 0 : 600;
      (function step(now) {
        var t = dur ? Math.min((now - t0) / dur, 1) : 1, e = 1 - Math.pow(1 - t, 3);
        el.textContent = Math.round(from + (to - from) * e).toLocaleString('en-US');
        if (t < 1) requestAnimationFrame(step);
      })(t0);
    }
    function set(yearly) {
      sw.setAttribute('aria-checked', yearly); sec.classList.toggle('yearly', yearly);
      nums.forEach(function (n) { tween(n, parseFloat(n.getAttribute(yearly ? 'data-y' : 'data-m').replace(/,/g, ''))); });
    }
    sw.addEventListener('click', function () { set(sw.getAttribute('aria-checked') !== 'true'); });
    nums.forEach(function (n) { n.textContent = parseFloat(n.getAttribute('data-m').replace(/,/g, '')).toLocaleString('en-US'); });
  });

  /* ════════════════════════════════════════════════════════
     新增效果（逐行浮現、評論跑馬燈、步驟連線、logo 牆、回到頂部、目錄跟隨、模糊漸顯）
     ════════════════════════════════════════════════════════ */

  /* 逐行遮罩浮現：[data-line-reveal]（依目前寬度切成實際的行；寬度變了就重切） */
  FX.reg('line-reveal', '[data-line-reveal]', function (el) {
    if (reduce) return;
    var text = el.textContent.replace(/\s+/g, ' ').trim(), lastW = 0;
    el.setAttribute('aria-label', text);
    // 中文逐字、英文整個單字（連同後面的空白）當一個單位
    var tokens = text.match(/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]|[^\s\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]+\s?|\s/g) || [];
    function build() {
      var w = el.clientWidth;
      if (!w || w === lastW) return;
      lastW = w;
      el.textContent = '';
      var spans = tokens.map(function (t) { var s = document.createElement('span'); s.textContent = t; el.appendChild(s); return s; });
      var lines = [], top = null;
      spans.forEach(function (s) {
        if (s.offsetTop !== top) { lines.push(''); top = s.offsetTop; }
        lines[lines.length - 1] += s.textContent;
      });
      el.textContent = '';
      lines.forEach(function (l, i) {
        var line = document.createElement('span'), inner = document.createElement('span');
        line.className = 'fxlr_line'; line.setAttribute('aria-hidden', 'true');
        inner.textContent = l.replace(/\s+$/, ''); inner.style.setProperty('--i', i);
        line.appendChild(inner); el.appendChild(line);
      });
    }
    build();
    if (document.fonts) document.fonts.ready.then(function () { lastW = 0; build(); });
    var t;
    new ResizeObserver(function () { clearTimeout(t); t = setTimeout(build, 150); }).observe(el);
    onVisible(el, function () { el.classList.add('in'); }, { threshold: 0, rootMargin: '0px 0px -20% 0px' });
  });

  /* 評論雙向跑馬燈：.fxrv_a .fxrv_row > .fxrv_track（自動複製一份接在後面；速度依寬度算） */
  FX.reg('review-marquee', '.fxrv_a', function (root) {
    if (reduce) return;
    var rows = $$(root, '.fxrv_row');
    rows.forEach(function (row) {
      var track = row.querySelector('.fxrv_track');
      $$(track, ':scope > *').forEach(function (c) { var k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); track.appendChild(k); });
    });
    function speed() {
      rows.forEach(function (row) {
        var track = row.querySelector('.fxrv_track'), px = parseFloat(row.getAttribute('data-speed')) || 40;
        track.style.setProperty('--dur', (track.scrollWidth / 2 / px) + 's');
      });
    }
    speed();
    new ResizeObserver(speed).observe(root);
    whileVisible(root, function () { root.classList.add('on'); }, function () {});
  });

  /* 流程步驟連線：.fxsn_list > li（線跟著捲動畫，經過的步驟加 .on；直排時線長算到最後一個圓點） */
  FX.reg('step-line', '.fxsn_list', function (list) {
    var items = $$(list, ':scope > li'), n = items.length;
    list.style.setProperty('--n', n);
    function lastGap() {   // 直排時：最後一個圓點中心到清單底部的距離
      var last = items[n - 1], dot = last.querySelector('.fxsn_dot');
      list.style.setProperty('--last', (list.getBoundingClientRect().bottom - dot.getBoundingClientRect().top - dot.offsetHeight / 2) + 'px');
    }
    function set(p) {
      list.style.setProperty('--p', p);
      items.forEach(function (li, k) { li.classList.toggle('on', n < 2 || p >= k / (n - 1) - 0.001); });
    }
    lastGap();
    new ResizeObserver(lastGap).observe(list);
    if (reduce) return set(1);
    var raf = 0;
    function update() {
      raf = 0;
      var r = list.getBoundingClientRect(), line = innerHeight * 0.65;
      set(Math.max(0, Math.min(1, (line - r.top) / Math.max(r.height, innerHeight * 0.35))));
    }
    function onScroll() { if (!raf) raf = requestAnimationFrame(update); }
    whileVisible(list, function () { addEventListener('scroll', onScroll, { passive: true }); update(); }, function () { removeEventListener('scroll', onScroll); update(); });
  });

  /* logo 輪換牆：.fxlw_grid（顯示的格子）+ .fxlw_pool（其餘 logo）；隨機一格淡出換下一個 */
  FX.reg('logo-wall', '.fxlw_grid', function (grid) {
    var poolEl = grid.parentElement.querySelector('.fxlw_pool');
    if (reduce || !poolEl) return;
    var pool = $$(poolEl, ':scope > li').map(function (li) { return li.innerHTML; });
    var gap = parseInt(grid.getAttribute('data-interval'), 10) || 2200, timer, last = -1, hover = false;
    grid.addEventListener('mouseenter', function () { hover = true; });
    grid.addEventListener('mouseleave', function () { hover = false; });
    function swap() {
      if (hover || !pool.length) return;
      var cells = $$(grid, ':scope > li').filter(function (li) { return li.offsetParent !== null; });   // 只換看得到的格子
      if (!cells.length) return;
      var k; do { k = Math.floor(Math.random() * cells.length); } while (cells.length > 1 && k === last);
      last = k;
      var li = cells[k];
      li.classList.remove('in'); li.classList.add('out');
      setTimeout(function () {
        pool.push(li.innerHTML);
        li.innerHTML = pool.shift();
        li.classList.remove('out'); li.classList.add('in');
      }, 450);
    }
    whileVisible(grid, function () { clearInterval(timer); timer = setInterval(swap, gap); }, function () { clearInterval(timer); });
  });

  /* 回到頂部＋進度環：.fxbt_btn（搬到 body；data-show 捲多少才出現） */
  FX.reg('back-top', '.fxbt_btn', function (btn) {
    if (btn.closest('.hs_box')) document.body.appendChild(btn);
    var show = parseFloat(btn.getAttribute('data-show')) || 400, raf = 0;
    function update() {
      raf = 0;
      var max = document.documentElement.scrollHeight - innerHeight;
      btn.style.setProperty('--p', max > 0 ? Math.min(1, scrollY / max) : 0);
      btn.classList.toggle('show', scrollY > show);
    }
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update);
    update();
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* 文章目錄跟隨：.fxtc_nav a[href="#id"] 對應段落；讀到哪段亮哪項，手機版把亮起的標籤滑進可視範圍 */
  FX.reg('toc-spy', '.fxtc_nav', function (nav) {
    var links = $$(nav, 'a[href^="#"]'), list = nav.querySelector('ol') || nav;
    var secs = links.map(function (a) { return document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))); });
    function activate(k) {
      links.forEach(function (a, i) { a.classList.toggle('on', i === k); if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      var a = links[k];
      if (a && list.scrollWidth > list.clientWidth) {   // 橫向標籤列：只捲目錄本身，不動整頁
        list.scrollTo({ left: a.parentElement.offsetLeft - (list.clientWidth - a.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
      }
    }
    var cur = -1;
    function update() {
      var line = innerHeight * 0.35, k = 0;
      secs.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) k = i; });
      if (k !== cur) { cur = k; activate(k); }
    }
    var raf = 0;
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; update(); }); }, { passive: true });
    update();
    links.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        if (!secs[i]) return;
        e.preventDefault();
        secs[i].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });   // 預留高度靠 CSS 的 scroll-margin-top
      });
    });
  });

  /* 圖片模糊漸顯：img[data-fx-blur]（src 放模糊小圖，data-src 放大圖；捲到前 200px 開始載） */
  FX.reg('blur-load', 'img[data-fx-blur]', function (img) {
    // 兩個條件都成立才變清楚：大圖載好了（ready）、而且真的進到畫面（seen）
    var big = img.getAttribute('data-src'), ready = !big, seen = false;
    function check() { if (ready && seen) requestAnimationFrame(function () { requestAnimationFrame(function () { img.classList.add('loaded'); }); }); }
    if (big) onVisible(img, function () {   // 大圖提早 200px 開始下載
      var pre = new Image();
      pre.onload = function () { img.src = big; ready = true; check(); };
      pre.onerror = function () { ready = true; check(); };
      pre.src = big;
    }, { threshold: 0, rootMargin: '200px 0px' });
    onVisible(img, function () { seen = true; check(); }, { threshold: 0, rootMargin: '0px 0px -15% 0px' });
  });

  /* ════════════════════════════════════════════════════════
     新增效果第二批（原創：印章、卷軸、手繪圈選、收據、貼紙、像素、圖釘、摺紙、水位、放大穿越）
     ════════════════════════════════════════════════════════ */

  /* 進場共用：有 [data-repeat] 祖先時，離開畫面（往下捲回去）會重置，下次再播 */
  function fxReveal(el, on, off, opt) {
    opt = opt || { threshold: 0, rootMargin: '0px 0px -20% 0px' };
    if (!el.closest('[data-repeat]') || !window.IntersectionObserver) return onVisible(el, on, opt);
    new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) on();
      else if (es[0].boundingClientRect.top > 0 && off) off();
    }, opt).observe(el);
  }

  /* 印章蓋印：.fxik_a01（每個 li 的 .fxik_seal 依序蓋下） */
  FX.reg('ink-stamp', '.fxik_a01', function (list) {
    if (reduce) return;
    $$(list, ':scope > li').forEach(function (li, k) { li.style.setProperty('--d', k * 0.28 + 's'); });
    list.classList.add('fxik_wait');
    fxReveal(list, function () { list.classList.add('in'); }, function () { list.classList.remove('in'); });
  });

  /* 卷軸展開：.fxur_scroll（木軸從中間往兩邊滾開） */
  FX.reg('scroll-unroll', '.fxur_scroll', function (el) {
    if (reduce) return;
    el.classList.add('fxur_wait');
    fxReveal(el, function () { el.classList.add('in'); }, function () { el.classList.remove('in'); }, { threshold: 0, rootMargin: '0px 0px -25% 0px' });
  });

  /* 手繪圈選：.fxmk_text 裡的 .fxmk_word[data-mark]（SVG 疊在整段文字上；斷行時圈／框改成每行底線） */
  FX.reg('marker-circle', '.fxmk_text', function (box) {
    var words = $$(box, '.fxmk_word');
    if (!words.length) return;
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'fxmk_svg'); svg.setAttribute('aria-hidden', 'true');
    box.appendChild(svg);
    function rand(seed) { return function () { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 * 2 - 1; }; }   // 固定亂數：重畫時形狀不變
    function smooth(p) {   // 點連成平滑曲線
      var d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1);
      for (var i = 1; i < p.length - 1; i++) {
        var mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
        d += ' Q' + p[i][0].toFixed(1) + ' ' + p[i][1].toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1);
      }
      var l = p[p.length - 1];
      return d + ' L' + l[0].toFixed(1) + ' ' + l[1].toFixed(1);
    }
    function shapes(type, r, rnd) {
      var out = [], x = r.x, y = r.y, w = r.w, h = r.h;
      if (type === 'circle') {
        var cx = x + w / 2, cy = y + h / 2, rx = w / 2 + h * 0.16, ry = h / 2 + h * 0.1, pts = [];
        for (var a = -110; a <= 300; a += 14) {
          var t = a * Math.PI / 180, k = 1 + rnd() * 0.04 + (a > 240 ? (a - 240) / 900 : 0);
          pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
        }
        out.push(smooth(pts));
      } else if (type === 'box') {
        var p = h * 0.12, q = h * 0.06, o = function () { return rnd() * 2; };   // 中文字之間沒有空白，左右只留一點點（q），上下多留一些（p）
        out.push('M' + (x - q - 4) + ' ' + (y - p + o()) + ' L' + (x + w + q + o()) + ' ' + (y - p + o()) + ' L' + (x + w + q - o()) + ' ' + (y + h + p) + ' L' + (x - q + o()) + ' ' + (y + h + p + o()) + ' L' + (x - q + o()) + ' ' + (y - p - 6));
      } else if (type === 'strike') {
        var sy = y + h * 0.55;
        out.push(smooth([[x - 4, sy + rnd() * 2], [x + w * 0.5, sy - 3 + rnd() * 2], [x + w + 5, sy + rnd() * 2]]));
      } else {   // underline：一條主線＋一條較短的第二筆
        var uy = y + h * 0.95;
        out.push(smooth([[x - 3, uy + rnd() * 2], [x + w * 0.5, uy + 4 + rnd() * 2], [x + w + 6, uy - 1 + rnd() * 2]]));
        out.push(smooth([[x + w * 0.12, uy + 7 + rnd() * 2], [x + w * 0.6, uy + 9 + rnd() * 2], [x + w * 0.92, uy + 6 + rnd() * 2]]));
      }
      return out;
    }
    function draw() {
      var br = box.getBoundingClientRect();
      var ls = parseFloat(getComputedStyle(box).letterSpacing) || 0;   // 字距會讓每個字右邊多一段空白，量的時候扣掉
      svg.setAttribute('width', br.width); svg.setAttribute('height', br.height);
      svg.setAttribute('viewBox', '0 0 ' + br.width + ' ' + br.height);
      svg.textContent = '';
      var delay = 0;
      words.forEach(function (w, i) {
        var type = w.getAttribute('data-mark') || 'underline', rnd = rand(i * 977 + 13);
        var rects = Array.prototype.map.call(w.getClientRects(), function (r) { return { x: r.left - br.left, y: r.top - br.top, w: Math.max(4, r.width - ls), h: r.height }; });
        if (rects.length > 1 && (type === 'circle' || type === 'box')) type = 'underline';   // 斷行了：圈不起來，改成每行畫底線
        rects.forEach(function (r) {
          shapes(type, r, rnd).forEach(function (d) {
            var p = document.createElementNS(NS, 'path');
            p.setAttribute('d', d); svg.appendChild(p);
            var len = Math.ceil(p.getTotalLength()) + 2, dur = Math.min(0.35 + len / 900, 1.2);
            p.style.setProperty('--len', len); p.style.setProperty('--dur', dur + 's'); p.style.setProperty('--delay', delay + 's');
            delay += dur * 0.85;
          });
        });
      });
    }
    draw();
    if (document.fonts) document.fonts.ready.then(draw);
    var t, lastW = box.clientWidth;
    new ResizeObserver(function () { if (box.clientWidth === lastW) return; lastW = box.clientWidth; clearTimeout(t); t = setTimeout(draw, 120); }).observe(box);
    fxReveal(box, function () { box.classList.add('in'); }, function () { box.classList.remove('in'); }, { threshold: 0, rootMargin: '0px 0px -30% 0px' });
  });

  /* 收據列印：.fxrc_printer（從出紙口一格一格印出；.fxrc_again 再印一次） */
  FX.reg('receipt-print', '.fxrc_printer', function (pr) {
    var paper = pr.querySelector('.fxrc_paper'), again = pr.closest('section') && pr.closest('section').querySelector('.fxrc_again');
    if (reduce || !paper) { if (again) again.hidden = true; return; }
    function size() {
      var steps = Math.max(6, Math.round(paper.offsetHeight / 24));
      pr.style.setProperty('--steps', steps); pr.style.setProperty('--dur', (steps * 0.1).toFixed(2) + 's');
    }
    size();
    new ResizeObserver(size).observe(paper);
    pr.classList.add('fxrc_wait');
    fxReveal(pr, function () { pr.classList.add('in'); }, function () { pr.classList.remove('in'); }, { threshold: 0, rootMargin: '0px 0px -20% 0px' });
    if (again) again.addEventListener('click', function () {
      pr.classList.remove('in'); void pr.offsetWidth; pr.classList.add('in');
    });
  });

  /* 撕貼紙看優惠：.fxpl_box（點擊／Enter 撕開；撕開後再點一下複製 code） */
  FX.reg('peel-sticker', '.fxpl_box', function (box) {
    var code = box.querySelector('code'), hint = box.querySelector('.fxpl_under em');
    box.setAttribute('aria-pressed', 'false');
    function act() {
      if (!box.classList.contains('open')) { box.classList.add('open'); box.setAttribute('aria-pressed', 'true'); box.setAttribute('aria-label', '優惠碼 ' + (code ? code.textContent : '') + '，按一下複製'); return; }
      if (!code) return;
      var txt = code.textContent.trim(), ok = function () { if (hint) { hint.textContent = '已複製 ✓'; setTimeout(function () { hint.textContent = '點一下複製'; }, 1600); } };
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, function () {});
    }
    box.addEventListener('click', act);
    box.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
  });

  /* 像素顯影：.fxpz_pic > img（canvas 由粗到細重畫，最後淡出露出原圖） */
  FX.reg('pixel-reveal', '.fxpz_pic', function (fig) {
    var img = fig.querySelector('img');
    if (reduce || !img) return;
    var STEPS = [48, 32, 20, 12, 7, 4, 2], cv = document.createElement('canvas'), ctx = cv.getContext('2d'), timer, cur = STEPS[0];
    cv.setAttribute('aria-hidden', 'true'); fig.appendChild(cv);
    function draw(block) {
      cur = block;
      var w = fig.clientWidth, h = fig.clientHeight;
      if (!w || !h || !img.complete) return;
      var sw = Math.max(1, Math.ceil(w / block)), sh = Math.max(1, Math.ceil(h / block));
      cv.width = sw; cv.height = sh;
      var nw = img.naturalWidth, nh = img.naturalHeight;
      ctx.imageSmoothingEnabled = true;
      if (nw && nh) {   // 跟 object-fit:cover 一樣的裁切
        var s = Math.max(w / nw, h / nh), cw = w / s, ch = h / s;
        ctx.drawImage(img, (nw - cw) / 2, (nh - ch) / 2, cw, ch, 0, 0, sw, sh);
      } else ctx.drawImage(img, 0, 0, sw, sh);
    }
    function reset() { clearTimeout(timer); fig.classList.remove('done'); draw(STEPS[0]); }
    function play() {
      var k = 0;
      (function next() {
        draw(STEPS[k]);
        if (++k < STEPS.length) timer = setTimeout(next, 110);
        else timer = setTimeout(function () { fig.classList.add('done'); }, 140);
      })();
    }
    if (img.complete) draw(STEPS[0]); else img.addEventListener('load', function () { draw(cur); });
    new ResizeObserver(function () { if (!fig.classList.contains('done')) draw(cur); }).observe(fig);
    fxReveal(fig, play, reset, { threshold: 0, rootMargin: '0px 0px -20% 0px' });
  });

  /* 圖釘掉落：.fxpd_a（.fxpd_pin[data-k] 與 .fxpd_list li[data-k] 互相連動） */
  FX.reg('pin-drop', '.fxpd_a', function (root) {
    var stage = root.querySelector('.fxpd_stage'), pins = $$(root, '.fxpd_pin'), items = $$(root, '.fxpd_list li');
    if (!stage) return;
    pins.forEach(function (p, k) {
      p.style.setProperty('--d', k * 0.18 + 's');
      var x = parseFloat(p.style.getPropertyValue('--x'));
      if (x < 22) p.setAttribute('data-align', 'left'); else if (x > 78) p.setAttribute('data-align', 'right');
    });
    function act(key) {
      pins.forEach(function (p) { var on = p.getAttribute('data-k') === key; p.classList.toggle('on', on); p.setAttribute('aria-pressed', on); });
      items.forEach(function (li) { li.classList.toggle('on', li.getAttribute('data-k') === key); });
    }
    pins.forEach(function (p) {
      p.addEventListener('mouseenter', function () { act(p.getAttribute('data-k')); });
      p.addEventListener('click', function () { act(p.getAttribute('data-k')); });
      p.addEventListener('focus', function () { act(p.getAttribute('data-k')); });
    });
    items.forEach(function (li) { li.addEventListener('click', function () { act(li.getAttribute('data-k')); }); });
    stage.addEventListener('mouseleave', function () { act(null); });
    if (reduce) return;
    stage.classList.add('fxpd_wait');
    fxReveal(stage, function () { stage.classList.add('in'); }, null, { threshold: 0, rootMargin: '0px 0px -25% 0px' });
  });

  /* 摺紙展開：.fxfd_pic[data-folds] > img（切成幾條一條條翻開，翻完換回原圖） */
  FX.reg('fold-reveal', '.fxfd_pic', function (fig) {
    var img = fig.querySelector('img');
    if (reduce || !img) return;
    var n = Math.max(2, parseInt(fig.getAttribute('data-folds'), 10) || 4), wrap = document.createElement('div'), timer;
    wrap.className = 'fxfd_folds'; wrap.setAttribute('aria-hidden', 'true');
    for (var k = 0; k < n; k++) {   // 每條放一份同樣的圖，往上位移 k 條，裁切就和原圖一模一樣
      var s = document.createElement('div'), c = document.createElement('img');
      s.className = 'fxfd_strip';
      s.style.top = (k * 100 / n) + '%'; s.style.height = (100 / n + 0.2) + '%'; s.style.setProperty('--d', (k * 0.16) + 's');
      c.src = img.currentSrc || img.src; c.alt = '';
      c.style.top = (-k * 100) + '%'; c.style.height = (n * 100) + '%';
      s.appendChild(c); wrap.appendChild(s);
    }
    fig.appendChild(wrap);
    fig.classList.add('fxfd_wait');
    fxReveal(fig, function () {
      fig.classList.add('in');
      clearTimeout(timer); timer = setTimeout(function () { fig.classList.add('done'); }, (n - 1) * 160 + 900);
    }, function () { clearTimeout(timer); fig.classList.remove('in', 'done'); });
  });

  /* 水位百分比：.fxlg_gauge[data-value]（產生 SVG；水位與數字捲到時一起漲，水面持續晃動） */
  FX.reg('liquid-gauge', '.fxlg_gauge', function (el) {
    var NS = 'http://www.w3.org/2000/svg', id = 'fxlg' + Math.random().toString(36).slice(2, 8);
    var target = Math.max(0, Math.min(100, parseFloat(el.getAttribute('data-value')) || 0)), suffix = el.getAttribute('data-suffix') || '';
    var WAVE = 'M0 0 Q50 -9 100 0 T200 0 T300 0 T400 0 V230 H0 Z';
    el.innerHTML = '<svg viewBox="0 0 200 200" role="img" aria-label="' + target + suffix + '"><defs>' +
      '<clipPath id="' + id + 'c"><circle cx="100" cy="100" r="88"/></clipPath>' +
      '<clipPath id="' + id + 'w"><path d="' + WAVE + '"/></clipPath></defs>' +
      '<circle class="fxlg_ring" cx="100" cy="100" r="96"/>' +
      '<g clip-path="url(#' + id + 'c)"><rect class="fxlg_bg" width="200" height="200"/><path class="fxlg_w2" d="' + WAVE + '"/><path class="fxlg_w1" d="' + WAVE + '"/></g>' +
      '<text class="fxlg_num fxlg_dark" x="100" y="100">0<tspan>' + suffix + '</tspan></text>' +
      '<g clip-path="url(#' + id + 'c)"><text class="fxlg_num fxlg_light" x="100" y="100" clip-path="url(#' + id + 'w)">0<tspan>' + suffix + '</tspan></text></g></svg>';
    var w1 = el.querySelector('.fxlg_w1'), w2 = el.querySelector('.fxlg_w2'), wc = el.querySelector('#' + id + 'w path');
    var nums = $$(el, '.fxlg_num'), level = 0, phase = 0, running = false, start = 0, from = 0;
    function y(v) { return 188 - v * 1.76; }   // 0% = 圓底、100% = 圓頂
    function paint() {
      var yy = y(level).toFixed(1);
      w1.setAttribute('transform', 'translate(' + (-phase).toFixed(1) + ' ' + yy + ')');
      wc.setAttribute('transform', 'translate(' + (-phase).toFixed(1) + ' ' + yy + ')');
      w2.setAttribute('transform', 'translate(' + (-(phase * 0.6 + 70) % 200).toFixed(1) + ' ' + (+yy + 3).toFixed(1) + ')');
      nums.forEach(function (t) { t.firstChild.nodeValue = Math.round(level); });
    }
    function frame(now) {
      if (!running) return;
      if (start) { var t = Math.min(1, (now - start) / 1800); level = from + (target - from) * (1 - Math.pow(1 - t, 3)); if (t === 1) start = 0; }
      phase = (phase + 1.1) % 200;
      paint();
      requestAnimationFrame(frame);
    }
    paint();
    if (reduce) { level = target; paint(); return; }
    whileVisible(el, function () { if (!running) { running = true; requestAnimationFrame(frame); } }, function () { running = false; });
    fxReveal(el, function () { from = level; start = performance.now(); }, null, { threshold: 0, rootMargin: '0px 0px -15% 0px' });
  });

  /* 文字放大穿越：.fxzt_a（sticky；捲動進度 → 字放大、背景鋪滿、下一段淡入；字級自動塞滿寬度） */
  FX.reg('zoom-through', '.fxzt_a', function (sec) {
    var word = sec.querySelector('.fxzt_word'), sticky = sec.querySelector('.fxzt_sticky');
    if (!word || !sticky) return;
    function fit() {   // 先用 100px 量寬度，再換算成剛好佔畫面寬 86% 的字級（上限 220px）
      word.style.setProperty('--fs', '100px');
      var w = word.scrollWidth || 1;
      word.style.setProperty('--fs', Math.min(220, 100 * sticky.clientWidth * 0.86 / w) + 'px');
    }
    fit();
    if (document.fonts) document.fonts.ready.then(fit);
    new ResizeObserver(fit).observe(sticky);
    if (reduce) return;
    function ramp(p, a, b) { return Math.max(0, Math.min(1, (p - a) / (b - a))); }
    var raf = 0;
    function update() {
      raf = 0;
      var r = sec.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight)));
      word.style.setProperty('--s', (1 + Math.pow(p, 3) * 30).toFixed(3));
      word.style.setProperty('--o', (1 - ramp(p, 0.72, 0.9)).toFixed(3));
      sec.style.setProperty('--bg', ramp(p, 0.45, 0.85).toFixed(3));
      sec.style.setProperty('--n', ramp(p, 0.82, 0.97).toFixed(3));
    }
    function onScroll() { if (!raf) raf = requestAnimationFrame(update); }
    whileVisible(sec, function () { addEventListener('scroll', onScroll, { passive: true }); update(); }, function () { removeEventListener('scroll', onScroll); update(); });
  });

  /* ════════════════════════════════════════════════════════
     新增效果第三批（原創：翻牌看板、墨水暈染、紙飛機、刮刮樂、撕日曆、放大鏡、眼睛跟隨、拉繩開燈、撥弦分隔線、標籤掉落）
     ════════════════════════════════════════════════════════ */

  /* 翻牌看板：.fxfb_board 裡的每個 .fxfb_row（拆成翻牌格，捲到時每格翻過幾個隨機字再停在正確的字） */
  FX.reg('split-flap', '.fxfb_board', function (board) {
    var CJK = /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF\u3000-\u303F]/;
    var POOL_L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', POOL_C = '品牌設計網站行銷上線出發抵達準時登機北中南東西新光影山海風雲春夏秋冬';
    var cells = [], run = 0;
    if (reduce) return;
    function set(o, ch) { for (var j = 0; j < 4; j++) o.i[j].textContent = ch; o.cur = ch; }
    function flip(o, next) {   // 上半：新字在後、舊字翻下去；下半：舊字在後、新字翻上來
      o.i[0].textContent = next; o.i[1].textContent = o.cur; o.i[2].textContent = o.cur; o.i[3].textContent = next;
      o.el.classList.remove('go'); void o.el.offsetWidth; o.el.classList.add('go');
      o.cur = next;
    }
    $$(board, '.fxfb_row').forEach(function (row, r) {
      var text = row.textContent.replace(/\s+/g, ' ').trim(), col = 0;
      row.setAttribute('aria-label', text);
      row.textContent = '';
      text.split(' ').forEach(function (word, wi) {
        if (wi) { var sp = document.createElement('span'); sp.className = 'fxfb_sp'; sp.setAttribute('aria-hidden', 'true'); row.appendChild(sp); }
        var group = document.createElement('span');   // 一個詞一組：放得下就不拆行，太長才在組內換行
        group.className = 'fxfb_w';
        row.appendChild(group);
        Array.from(word).forEach(function (ch) {
          var cjk = CJK.test(ch), c = document.createElement('span');
          c.className = 'fxfb_c' + (cjk ? '' : ' fxfb_l');
          c.setAttribute('aria-hidden', 'true');
          c.innerHTML = '<i class="fxfb_u"></i><i class="fxfb_d"></i><i class="fxfb_fu"></i><i class="fxfb_fd"></i>';
          var o = { el: c, ch: ch, pool: cjk ? POOL_C : POOL_L, row: r, col: col++, i: c.children };
          set(o, ch);
          cells.push(o);
          group.appendChild(c);
        });
      });
    });
    function play() {
      var my = ++run;
      cells.forEach(function (o) {
        var n = 3 + (o.col % 4) + Math.floor(Math.random() * 6);
        function step() {
          if (my !== run) return;
          if (n-- > 0) { flip(o, o.pool.charAt(Math.floor(Math.random() * o.pool.length))); setTimeout(step, 90); }
          else { flip(o, o.ch); setTimeout(function () { if (my === run) { o.el.classList.remove('go'); set(o, o.ch); } }, 220); }
        }
        setTimeout(step, o.row * 280 + o.col * 45);
      });
    }
    function blank() { run++; cells.forEach(function (o) { o.el.classList.remove('go'); set(o, ' '); }); }
    blank();
    fxReveal(board, play, blank);
  });

  /* 墨水暈染字：.fxib_text（自動拆字，捲到時每個字像墨滴在宣紙上暈開） */
  FX.reg('ink-bleed', '.fxib_text', function (el) {
    if (el.classList.contains('fxib_rough') && !document.getElementById('fxib_rough')) {   // 毛邊濾鏡只放一次
      var d = document.createElement('div');
      d.innerHTML = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="fxib_rough"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></svg>';
      document.body.appendChild(d.firstChild);
    }
    if (reduce) return;
    var step = parseFloat(el.getAttribute('data-step')) || 70, base = parseFloat(el.getAttribute('data-delay')) || 0, k = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 1) return walk(n);
        if (n.nodeType !== 3 || !n.nodeValue.trim()) return;
        var frag = document.createDocumentFragment();
        Array.from(n.nodeValue).forEach(function (ch) {
          if (/\s/.test(ch)) return frag.appendChild(document.createTextNode(ch));
          var s = document.createElement('span');
          s.className = 'fxib_ch';
          s.textContent = ch;
          s.style.setProperty('--d', ((base + k++ * step + Math.random() * step * 1.5) / 1000).toFixed(3) + 's');
          frag.appendChild(s);
        });
        n.parentNode.replaceChild(frag, n);
      });
    })(el);
    el.classList.add('fxib_wait');
    fxReveal(el, function () { el.classList.add('in'); }, function () { el.classList.remove('in'); });
  });

  /* 紙飛機送出：.fxpp_form（送出時按鈕的紙飛機飛走、顯示「已送出」；觸發 fx:send 事件） */
  FX.reg('paper-plane', '.fxpp_form', function (form) {
    var btn = form.querySelector('.fxpp_btn'), busy = false;
    if (!btn) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      if (!form.checkValidity()) {
        btn.classList.remove('fxpp_no'); void btn.offsetWidth; btn.classList.add('fxpp_no');
        form.reportValidity();
        return;
      }
      busy = true;
      form.dispatchEvent(new CustomEvent('fx:send', { bubbles: true, detail: { data: new FormData(form) } }));
      var t = reduce ? 200 : 1250;
      btn.classList.add('fxpp_fly');
      setTimeout(function () {
        btn.classList.add('fxpp_done');
        if (form.hasAttribute('data-submit')) HTMLFormElement.prototype.submit.call(form);
      }, t);
      setTimeout(function () { btn.classList.remove('fxpp_fly', 'fxpp_done'); busy = false; }, t + 2600);
    });
  });

  /* 刮刮樂：.fxsx_card（蓋一層銀漆 canvas；滑鼠移過去就刮、手機用手指刮；刮開約 55% 自動揭曉） */
  FX.reg('scratch-card', '.fxsx_card', function (card) {
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
    var label = card.getAttribute('data-label') || '刮開這裡', again = card.querySelector('.fxsx_again');
    var done = false, touched = false, last = null, W = 0, checkT = 0;
    cv.className = 'fxsx_foil';
    cv.setAttribute('aria-hidden', 'true');
    card.appendChild(cv);
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', '刮刮樂，按 Enter 直接揭曉');
    function paint() {
      var r = card.getBoundingClientRect(), w = r.width, h = r.height, dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!w || !h) return;
      W = w;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      var g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#b4b8c3'); g.addColorStop(.45, '#eceef3'); g.addColorStop(.55, '#cfd3db'); g.addColorStop(1, '#a5aab6');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.lineWidth = 10;
      for (var x = -h; x < w; x += 34) { ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x + h, 0); ctx.stroke(); }
      for (var i = 0; i < w * h / 70; i++) {
        ctx.fillStyle = (Math.random() < .5 ? 'rgba(255,255,255,' : 'rgba(80,85,100,') + (Math.random() * .28).toFixed(2) + ')';
        ctx.fillRect(Math.random() * w, Math.random() * h, 1.6, 1.6);
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5a5e6c';
      ctx.font = '700 ' + Math.round(Math.max(18, Math.min(30, w / 12))) + 'px "Noto Sans TC", sans-serif';
      ctx.fillText(label, w / 2, h / 2 - 6);
      ctx.font = '500 14px "Noto Sans TC", sans-serif'; ctx.fillStyle = '#767a88';
      ctx.fillText('✦ ✦ ✦', w / 2, h / 2 + 26);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(30, Math.min(50, w / 9));
    }
    function scratch(e) {
      var r = cv.getBoundingClientRect(), p = [e.clientX - r.left, e.clientY - r.top];
      ctx.beginPath();
      ctx.moveTo(last ? last[0] : p[0], last ? last[1] : p[1]);
      ctx.lineTo(p[0] + (last ? 0 : .1), p[1]);
      ctx.stroke();
      last = p; touched = true;
      if (!checkT) checkT = setTimeout(check, 250);
    }
    function check() {   // 每隔幾個像素抽樣，看透明的比例
      checkT = 0;
      if (done || !cv.width) return;
      var d = ctx.getImageData(0, 0, cv.width, cv.height).data, n = 0, c = 0;
      for (var i = 3; i < d.length; i += 4 * 23) { c++; if (d[i] < 128) n++; }
      if (n / c > 0.55) reveal();
    }
    function reveal() { done = true; card.classList.add('fxsx_done'); }
    function reset() { done = touched = false; last = null; card.classList.remove('fxsx_done'); paint(); }
    cv.addEventListener('pointermove', function (e) { if (!done && (e.pointerType === 'mouse' || e.buttons)) scratch(e); });
    cv.addEventListener('pointerdown', function (e) { if (!done) { last = null; scratch(e); } });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (t) { cv.addEventListener(t, function () { last = null; }); });
    card.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target === card && !done) { e.preventDefault(); reveal(); } });
    if (again) again.addEventListener('click', reset);
    paint();
    if (document.fonts) document.fonts.ready.then(function () { if (!touched && !done) paint(); });
    if (window.ResizeObserver) new ResizeObserver(function () {
      if (!done && Math.abs(card.getBoundingClientRect().width - W) > 1) { touched = false; paint(); }
    }).observe(card);
  });

  /* 撕日曆：.fxcl_pad（點一下撕掉最上面那頁；撕完回到第一張，可以連點） */
  FX.reg('tear-calendar', '.fxcl_pad', function (pad) {
    var list = pad.querySelector('.fxcl_pages'), btn = pad.querySelector('.fxcl_tear');
    if (!list || !btn) return;
    function stack() {   // 第一個 li 在最上面
      var ps = $$(list, '.fxcl_page:not(.fxcl_fly)'), n = ps.length;
      ps.forEach(function (p, i) { p.style.zIndex = n - i; p.setAttribute('aria-hidden', i ? 'true' : 'false'); });
    }
    stack();
    btn.addEventListener('click', function () {
      var top = list.querySelector('.fxcl_page:not(.fxcl_fly)');
      if (!top) return;
      var fly = top.cloneNode(true);   // 複製一張來播撕掉的動畫，原本那張直接移到最底
      fly.classList.add('fxcl_fly');
      fly.setAttribute('aria-hidden', 'true');
      fly.style.zIndex = list.children.length + 1;
      list.appendChild(fly);
      fly.addEventListener('animationend', function () { fly.remove(); });
      setTimeout(function () { if (fly.parentNode) fly.remove(); }, 1500);
      list.insertBefore(top, fly);
      stack();
      pad.classList.add('fxcl_used');
    });
  });

  /* 放大鏡：.fxlu_pic（滑鼠移過去出現圓形放大鏡；手機按住拖；同區塊 .fxlu_spots 的按鈕把鏡頭帶到指定位置） */
  FX.reg('loupe', '.fxlu_pic', function (pic) {
    var img = pic.querySelector('img');
    if (!img) return;
    var zoom = parseFloat(pic.getAttribute('data-zoom')) || 2.5, hideT = 0;
    var lens = document.createElement('span'), big = img.cloneNode(false), tag = document.createElement('b');
    lens.className = 'fxlu_lens'; lens.setAttribute('aria-hidden', 'true');
    big.className = 'fxlu_big'; big.alt = ''; big.removeAttribute('loading');
    tag.textContent = '×' + zoom;
    lens.appendChild(big); lens.appendChild(tag); pic.appendChild(lens);
    function at(x, y) {   // x、y：圖片內的座標（px）
      var W = img.clientWidth, H = img.clientHeight, L = lens.offsetWidth / 2;
      x = Math.max(0, Math.min(W, x)); y = Math.max(0, Math.min(H, y));
      lens.style.translate = (img.offsetLeft + x - L) + 'px ' + (img.offsetTop + y - L) + 'px';
      big.style.width = W * zoom + 'px'; big.style.height = H * zoom + 'px';
      big.style.translate = (L - x * zoom) + 'px ' + (L - y * zoom) + 'px';
      pic.classList.add('fxlu_on');
    }
    function hide() { pic.classList.remove('fxlu_on', 'fxlu_glide'); mark(null); }
    function local(e) { var r = img.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    function follow(e) { clearTimeout(hideT); pic.classList.remove('fxlu_glide'); mark(null); var p = local(e); at(p[0], p[1]); }
    pic.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || e.buttons) follow(e); });
    pic.addEventListener('pointerdown', follow);
    pic.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') hide(); });
    pic.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') hideT = setTimeout(hide, 1200); });
    pic.addEventListener('pointercancel', hide);
    // 細節按鈕＋圖上的小圓點
    var root = pic.closest('.fxlu_a') || pic.parentNode, btns = $$(root, '.fxlu_spots [data-x]'), dots = [];
    btns.forEach(function (b) {
      var d = document.createElement('i');
      d.className = 'fxlu_dot'; d.setAttribute('aria-hidden', 'true');
      d.style.left = 'calc(' + img.offsetLeft + 'px + ' + b.getAttribute('data-x') + '%)';
      d.style.top = b.getAttribute('data-y') + '%';
      pic.appendChild(d); dots.push(d);
      b.addEventListener('click', function () {
        clearTimeout(hideT);
        if (!pic.classList.contains('fxlu_on')) at(img.clientWidth / 2, img.clientHeight / 2);
        void lens.offsetWidth;
        pic.classList.add('fxlu_glide');
        at(img.clientWidth * b.getAttribute('data-x') / 100, img.clientHeight * b.getAttribute('data-y') / 100);
        mark(b);
      });
    });
    function mark(b) { btns.forEach(function (x, i) { x.classList.toggle('on', x === b); dots[i].classList.toggle('on', x === b); }); }
  });

  /* 眼睛跟著你：.fxey_team（瞳孔跟著游標／手指；隨機眨眼；游標停在角色上瞇眼笑；沒動作時東張西望） */
  FX.reg('eye-follow', '.fxey_team', function (team) {
    var eyes = $$(team, '.fxey_eye'), buddies = $$(team, '.fxey_buddy'), px = 0, py = 0, raf = 0, idleT = 0, live = false;
    function aim() {
      raf = 0;
      eyes.forEach(function (eye) {
        var r = eye.getBoundingClientRect(), dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
        var d = Math.hypot(dx, dy) || 1, m = r.width * 0.24 * Math.min(1, d / 140);
        eye.style.setProperty('--x', (dx / d * m).toFixed(1) + 'px');
        eye.style.setProperty('--y', (dy / d * m).toFixed(1) + 'px');
      });
    }
    function look(x, y, auto) {
      px = x; py = y;
      if (!raf) raf = requestAnimationFrame(aim);
      clearTimeout(idleT);
      if (live && !reduce) idleT = setTimeout(roam, auto ? 1200 + Math.random() * 1600 : 3000);
    }
    function roam() {   // 沒人動的時候自己東張西望
      if (!live) return;
      var r = team.getBoundingClientRect();
      look(r.left + Math.random() * r.width, r.top + (Math.random() - 0.4) * r.height * 1.8, true);
    }
    function onMove(e) { look(e.clientX, e.clientY); }
    function blink(b) {
      if (!live) return;
      b.classList.add('fxey_blink');
      setTimeout(function () { b.classList.remove('fxey_blink'); }, 140);
      b.__t = setTimeout(function () { blink(b); }, 2200 + Math.random() * 4200);
    }
    buddies.forEach(function (b) {
      b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') b.classList.add('fxey_happy'); });
      b.addEventListener('pointerleave', function () { b.classList.remove('fxey_happy'); });
      b.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') return;
        b.classList.add('fxey_happy');
        clearTimeout(b.__h); b.__h = setTimeout(function () { b.classList.remove('fxey_happy'); }, 1200);
      });
    });
    whileVisible(team, function () {
      if (live) return;
      live = true;
      addEventListener('pointermove', onMove, { passive: true });
      addEventListener('pointerdown', onMove, { passive: true });
      if (!reduce) buddies.forEach(function (b) { b.__t = setTimeout(function () { blink(b); }, 800 + Math.random() * 3000); });
      roam();
    }, function () {
      live = false;
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerdown', onMove);
      clearTimeout(idleT);
      buddies.forEach(function (b) { clearTimeout(b.__t); });
    });
  });

  /* 拉繩開燈：.fxls_a（往下拉燈繩或點一下開關燈；拉的時候燈繩會變長，放開彈回去） */
  FX.reg('light-switch', '.fxls_a', function (sec) {
    var knob = sec.querySelector('.fxls_knob');
    if (!knob) return;
    var y0 = 0, pull = 0, drag = false, moved = false, skip = false;
    function toggle() {
      var on = !sec.classList.contains('fxls_on');
      sec.classList.toggle('fxls_on', on);
      knob.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    function tug() { sec.classList.remove('fxls_tug'); void sec.offsetWidth; sec.classList.add('fxls_tug'); }
    knob.addEventListener('pointerdown', function (e) {
      drag = true; moved = false; y0 = e.clientY; pull = 0;
      sec.classList.add('fxls_drag');
      try { knob.setPointerCapture(e.pointerId); } catch (err) {}
    });
    knob.addEventListener('pointermove', function (e) {
      if (!drag) return;
      pull = Math.max(0, Math.min(90, e.clientY - y0));
      if (pull > 5) moved = true;
      sec.style.setProperty('--pull', pull + 'px');
    });
    function end() {
      if (!drag) return;
      drag = false;
      sec.classList.remove('fxls_drag');
      sec.style.setProperty('--pull', '0px');
      if (moved) { skip = true; if (pull > 26) toggle(); }
    }
    knob.addEventListener('pointerup', end);
    knob.addEventListener('pointercancel', end);
    knob.addEventListener('click', function () {   // 點一下（或鍵盤 Enter）
      if (skip) { skip = false; return; }
      tug(); toggle();
    });
  });

  /* 撥弦分隔線：.fxel_list（每個 li 底下一條弦；游標劃過勾住拉彎、拉遠彈開震盪；手機點一下或捲動經過中間也會彈） */
  FX.reg('elastic-line', '.fxel_list', function (list) {
    var NS = 'http://www.w3.org/2000/svg', M = 45, MAX = 36, raf = 0, prevY = null, lastS = window.scrollY;
    var lines = $$(list, ':scope > li').map(function (li) {
      var svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
      svg.setAttribute('class', 'fxel_svg'); svg.setAttribute('aria-hidden', 'true');
      svg.appendChild(path); li.appendChild(svg);
      return { li: li, svg: svg, path: path, x: 0.5, off: 0, v: 0, grab: false, w: 0 };
    });
    function draw(L) { L.path.setAttribute('d', 'M0 ' + M + ' Q' + (L.x * L.w).toFixed(1) + ' ' + (M + L.off * 2).toFixed(1) + ' ' + L.w + ' ' + M); }
    function size() { lines.forEach(function (L) { L.w = L.svg.clientWidth || L.li.clientWidth; L.svg.setAttribute('viewBox', '0 0 ' + L.w + ' ' + M * 2); draw(L); }); }
    size();
    if (window.ResizeObserver) new ResizeObserver(size).observe(list);
    if (reduce) return;
    function tick() {   // 彈簧：拉回中間的力＋阻尼
      raf = 0;
      var busy = false;
      lines.forEach(function (L) {
        if (L.grab) { busy = true; return; }
        if (Math.abs(L.off) < 0.08 && Math.abs(L.v) < 0.08) {
          if (L.off || L.v) { L.off = L.v = 0; draw(L); L.li.classList.remove('fxel_hot'); }
          return;
        }
        L.v = (L.v - L.off * 0.2) * 0.93;
        L.off += L.v;
        busy = true;
        draw(L);
      });
      if (busy) raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(tick); }
    function pluck(L, v, x) { L.x = x; L.v += v; L.li.classList.add('fxel_hot'); kick(); }
    function release(L) { L.grab = false; L.v = 0; kick(); }
    list.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' && !e.buttons) return;
      lines.forEach(function (L) {
        var r = L.svg.getBoundingClientRect(), ly = r.top + M, rel = e.clientY - ly, x = (e.clientX - r.left) / r.width;
        if (L.grab) {
          if (x < 0 || x > 1 || Math.abs(rel) > MAX) return release(L);
          L.x = x; L.off = rel; draw(L);
        } else if (prevY !== null && x > 0.03 && x < 0.97 && (prevY - ly) * rel <= 0 && prevY !== e.clientY) {
          L.grab = true; L.x = x; L.off = rel; L.v = 0;   // 從線上劃過 → 勾住
          L.li.classList.add('fxel_hot');
          draw(L); kick();
        }
      });
      prevY = e.clientY;
    });
    list.addEventListener('pointerleave', function () { prevY = null; lines.forEach(function (L) { if (L.grab) release(L); }); });
    list.addEventListener('pointerdown', function (e) {   // 手機：點線附近撥一下
      if (e.pointerType === 'mouse') return;
      lines.forEach(function (L) {
        var r = L.svg.getBoundingClientRect(), rel = e.clientY - (r.top + M);
        if (Math.abs(rel) < 30) pluck(L, rel < 0 ? -9 : 9, Math.max(0.1, Math.min(0.9, (e.clientX - r.left) / r.width)));
      });
    });
    function onScroll() {   // 捲動時線經過畫面中間 → 依捲動速度輕輕彈
      var dy = window.scrollY - lastS, mid = innerHeight / 2;
      lastS = window.scrollY;
      if (!dy) return;
      lines.forEach(function (L) {
        if (L.grab) return;
        var now = L.svg.getBoundingClientRect().top + M, before = now + dy;
        if ((before - mid) * (now - mid) < 0) pluck(L, Math.max(-12, Math.min(12, -dy * 0.4)), 0.3 + Math.random() * 0.4);
      });
    }
    whileVisible(list, function () { lastS = window.scrollY; addEventListener('scroll', onScroll, { passive: true }); }, function () { removeEventListener('scroll', onScroll); });
  });

  /* 標籤掉落堆疊：.fxgv_box（捲到時標籤掉下來堆在底部；滑鼠可拖、放開彈回；手機點一下跳一下） */
  FX.reg('gravity-tags', '.fxgv_box', function (box) {
    var tags = $$(box, '.fxgv_tags > li'), again = box.querySelector('.fxgv_again');
    tags.forEach(function (t) { t.__r = Math.round(Math.random() * 12 - 6); t.style.setProperty('--r', t.__r + 'deg'); });
    if (reduce || !Element.prototype.animate) { if (again) again.hidden = true; return; }
    function stop(t) { t.getAnimations().forEach(function (a) { if (window.CSSTransition && a instanceof CSSTransition) return; a.cancel(); }); }
    function drop() {
      box.classList.add('in');
      var order = tags.slice().sort(function (a, b) { return (b.offsetTop - a.offsetTop) || (a.offsetLeft - b.offsetLeft); });
      order.forEach(function (t, k) {   // 最底排先掉；越高的標籤越晚掉
        var r = t.__r, spin = Math.round(Math.random() * 70 - 35), fall = t.offsetTop + t.offsetHeight + 30 + Math.random() * 160, hop = 10 + Math.random() * 14;
        stop(t);
        t.animate([
          { translate: '0 ' + (-fall) + 'px', rotate: (r + spin) + 'deg', easing: 'cubic-bezier(.55,0,1,.45)' },
          { translate: '0 0', rotate: r + 'deg', offset: 0.6, easing: 'cubic-bezier(0,.55,.45,1)' },
          { translate: '0 ' + (-hop) + 'px', rotate: (r - spin * 0.12) + 'deg', offset: 0.78, easing: 'cubic-bezier(.55,0,1,.45)' },
          { translate: '0 0', rotate: r + 'deg' }
        ], { duration: 950 + Math.random() * 250, delay: k * 70, fill: 'backwards' });
      });
    }
    function lift() { box.classList.remove('in'); tags.forEach(stop); }
    tags.forEach(function (t) {
      var sx = 0, sy = 0, dx = 0, dy = 0, lx = 0, drag = false;
      t.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse') return;
        drag = true; sx = lx = e.clientX; sy = e.clientY; dx = dy = 0;
        try { t.setPointerCapture(e.pointerId); } catch (err) {}
        stop(t);
        t.classList.add('fxgv_drag');
        e.preventDefault();
      });
      t.addEventListener('pointermove', function (e) {
        if (!drag) return;
        dx = e.clientX - sx; dy = e.clientY - sy;
        var tilt = Math.max(-28, Math.min(28, (e.clientX - lx) * 1.6));
        lx = e.clientX;
        t.style.translate = dx + 'px ' + dy + 'px';
        t.style.rotate = (t.__r + tilt) + 'deg';
      });
      function up() {
        if (!drag) return;
        drag = false;
        var rot = t.style.rotate;
        t.classList.remove('fxgv_drag');
        t.style.translate = ''; t.style.rotate = '';
        t.animate([{ translate: dx + 'px ' + dy + 'px', rotate: rot }, { translate: '0 0', rotate: t.__r + 'deg' }], { duration: 750, easing: 'cubic-bezier(.3,1.55,.5,1)' });
      }
      t.addEventListener('pointerup', up);
      t.addEventListener('pointercancel', up);
      t.addEventListener('click', function (e) {   // 手機點一下跳一下
        if (e.pointerType === 'mouse' || Math.abs(dx) + Math.abs(dy) > 3) return;
        t.animate([{ translate: '0 0' }, { translate: '0 -30px', rotate: (t.__r + 10) + 'deg', offset: 0.4 }, { translate: '0 0' }], { duration: 520, easing: 'cubic-bezier(.3,0,.3,1)' });
      });
    });
    if (again) again.addEventListener('click', function () { lift(); void box.offsetWidth; drop(); });
    box.classList.add('fxgv_wait');
    fxReveal(box, drop, lift, { threshold: 0, rootMargin: '0px 0px -25% 0px' });
  });

  /* ════════════════════════════════════════════════════════
     新增效果第四批（原創：太陽長影子、聚焦閱讀、長按確認、氣泡紙、縫線描邊、拼圖拼合、布幕揭幕、翻頁作品集、轉盤選單、毛線球游標）
     ════════════════════════════════════════════════════════ */

  /* 太陽長影子：.fxsu_a（游標＝太陽，.fxsu_text 的長影子倒向反方向；手機跟著捲動讓太陽劃過天空） */
  FX.reg('sun-shadow', '.fxsu_a', function (sec) {
    var text = sec.querySelector('.fxsu_text');
    if (!text) return;
    var sx = 0.2, sy = 0.3, raf = 0, mouse = false;   // 太陽在區塊裡的位置（0～1）
    function paint() {
      raf = 0;
      var r = sec.getBoundingClientRect(), t = text.getBoundingClientRect();
      var dx = t.left + t.width / 2 - (r.left + sx * r.width), dy = t.top + t.height / 2 - (r.top + sy * r.height), d = Math.hypot(dx, dy) || 1;
      var ux = dx / d, uy = dy / d, n = Math.round(10 + Math.max(0, Math.min(1, sy)) * 34), sh = [];
      for (var i = 1; i <= n; i++) sh.push((ux * i).toFixed(1) + 'px ' + (uy * i).toFixed(1) + 'px 0 rgb(var(--shade) / ' + (0.5 * (1 - i / (n + 1))).toFixed(3) + ')');
      text.style.textShadow = sh.join(',');
      sec.style.setProperty('--sx', (sx * 100).toFixed(2) + '%');
      sec.style.setProperty('--sy', (sy * 100).toFixed(2) + '%');
      sec.style.setProperty('--dusk', (Math.max(0, Math.min(1, (sy - 0.15) * 1.4)) * 100).toFixed(1) + '%');
    }
    function queue() { if (!raf) raf = requestAnimationFrame(paint); }
    function byScroll() {   // 沒有游標時：區塊捲過畫面的進度 → 太陽從左下升起、右下落下
      if (mouse) return;
      var r = sec.getBoundingClientRect(), p = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight + r.height)));
      sx = 0.08 + p * 0.84; sy = 0.78 - Math.sin(p * Math.PI) * 0.66;
      queue();
    }
    if (reduce) { sx = 0.15; sy = 0.2; paint(); return; }
    sec.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = sec.getBoundingClientRect();
      mouse = true;
      sx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      sy = Math.max(0.04, Math.min(1, (e.clientY - r.top) / r.height));
      queue();
    });
    sec.addEventListener('pointerleave', function () { mouse = false; byScroll(); });
    whileVisible(sec, function () { addEventListener('scroll', byScroll, { passive: true }); addEventListener('resize', queue); byScroll(); },
      function () { removeEventListener('scroll', byScroll); removeEventListener('resize', queue); });
    byScroll();
  });

  /* 聚焦閱讀：.fxfr_text（最靠近畫面中間的段落清楚，其他淡化模糊；左邊書籤線跟著跑） */
  FX.reg('focus-read', '.fxfr_text', function (box) {
    var ps = $$(box, ':scope > *'), raf = 0, bar = document.createElement('i');
    bar.className = 'fxfr_bar'; bar.setAttribute('aria-hidden', 'true');
    box.appendChild(bar);
    if (reduce || !ps.length) return;
    function update() {
      raf = 0;
      var mid = innerHeight * 0.45, best = null, bd = Infinity;
      ps.forEach(function (p) {
        var r = p.getBoundingClientRect(), d = r.top > mid ? r.top - mid : (r.bottom < mid ? mid - r.bottom : 0);
        if (d < bd) { bd = d; best = p; }
      });
      ps.forEach(function (p) { p.classList.toggle('on', p === best); });
      bar.style.translate = '0 ' + best.offsetTop + 'px';
      bar.style.height = best.offsetHeight + 'px';
    }
    function queue() { if (!raf) raf = requestAnimationFrame(update); }
    box.classList.add('fxfr_on');
    whileVisible(box, function () { addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); queue(); },
      function () { removeEventListener('scroll', queue); removeEventListener('resize', queue); });
    queue();
  });

  /* 長按確認：.fxhd_btn（按住 data-hold 毫秒才算數，放手退回；完成觸發 fx:confirm） */
  FX.reg('hold-confirm', '.fxhd_btn', function (btn) {
    var dur = parseFloat(btn.getAttribute('data-hold')) || 1200, p = 0, raf = 0, last = 0, holding = false, done = false;
    function frame(now) {
      raf = 0;
      var dt = last ? Math.min(64, now - last) : 0;
      last = now;
      p = holding ? Math.min(1, p + dt / dur) : Math.max(0, p - dt / 450);
      btn.style.setProperty('--p', p.toFixed(4));
      if (holding && p >= 1) return finish();
      if (holding || p > 0) raf = requestAnimationFrame(frame); else last = 0;
    }
    function run() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    function start() { if (done || holding) return; holding = true; btn.classList.add('fxhd_hold'); run(); }
    function stop() { if (!holding) return; holding = false; btn.classList.remove('fxhd_hold'); run(); }
    function finish() {
      holding = false; done = true;
      btn.classList.remove('fxhd_hold');
      btn.classList.add('fxhd_done');
      if (navigator.vibrate) { try { navigator.vibrate(30); } catch (err) {} }
      btn.dispatchEvent(new CustomEvent('fx:confirm', { bubbles: true }));
      setTimeout(function () { done = false; p = 0; btn.style.setProperty('--p', 0); btn.classList.remove('fxhd_done'); }, 2600);
    }
    btn.addEventListener('pointerdown', function (e) { if (!e.button) start(); });
    ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(function (t) { btn.addEventListener(t, stop); });
    btn.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) start(); } });
    btn.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') stop(); });
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });

  /* 氣泡紙：.fxbw_sheet（JS 依寬度排出氣泡；點一下或按住滑鼠拖過去捏破；全部捏破自動換一張） */
  FX.reg('bubble-wrap', '.fxbw_sheet', function (sheet) {
    var rows = parseInt(sheet.getAttribute('data-rows'), 10) || 6, root = sheet.closest('.fxbw_a') || sheet.parentNode;
    var out = root.querySelector('.fxbw_count strong'), reset = root.querySelector('.fxbw_reset');
    var cols = 0, total = 0, popped = 0, refill = 0;
    sheet.setAttribute('role', 'img');
    sheet.setAttribute('aria-label', '氣泡紙小遊戲');
    function build() {
      var c = Math.max(4, Math.min(12, Math.floor(sheet.clientWidth / 58)));
      if (c !== cols) {
        cols = c; total = 0; sheet.textContent = '';
        for (var r = 0; r < rows; r++) for (var k = 0; k < cols - (r % 2); k++) {   // 蜂巢排列：奇數排少一顆、往右錯半顆
          var b = document.createElement('i');
          b.className = 'fxbw_b'; b.__r = r; b.__k = k;
          b.style.setProperty('--w', Math.round(Math.random() * 360) + 'deg');
          sheet.appendChild(b); total++;
        }
      }
      var s = sheet.clientWidth / cols;
      sheet.style.height = (s * 0.87 * (rows - 1) + s).toFixed(1) + 'px';
      $$(sheet, '.fxbw_b').forEach(function (b) {
        b.style.width = b.style.height = (s * 0.86).toFixed(1) + 'px';
        b.style.left = (b.__k * s + (b.__r % 2) * s / 2 + s * 0.07).toFixed(1) + 'px';
        b.style.top = (b.__r * s * 0.87 + s * 0.07).toFixed(1) + 'px';
      });
    }
    function show() { if (out) out.textContent = popped; }
    function pop(b) {
      if (!b || !b.classList.contains('fxbw_b') || b.classList.contains('pop')) return;
      b.classList.add('pop'); popped++; show();
      if (!sheet.querySelector('.fxbw_b:not(.pop)')) { root.classList.add('fxbw_all'); clearTimeout(refill); refill = setTimeout(fresh, 2600); }
    }
    function fresh() { clearTimeout(refill); root.classList.remove('fxbw_all'); cols = 0; build(); }
    sheet.addEventListener('pointerdown', function (e) { pop(e.target); });
    sheet.addEventListener('pointerover', function (e) { if (e.buttons) pop(e.target); });
    if (reset) reset.addEventListener('click', fresh);
    build(); show();
    if (window.ResizeObserver) new ResizeObserver(function () { build(); }).observe(sheet);
  });

  /* 縫線描邊：.fxst_card（捲到時小針沿著卡片內圈縫一圈虛線；.fxst_list 裡的卡片依序縫） */
  FX.reg('stitch-line', '.fxst_card', function (card) {
    var NS = 'http://www.w3.org/2000/svg', id = 'fxst' + Math.random().toString(36).slice(2, 8), L = 1, p = 0, raf = 0, wait = 0;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'fxst_svg'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<defs><mask id="' + id + '" maskUnits="userSpaceOnUse"><path class="fxst_m" fill="none" stroke="#fff" stroke-width="10"/></mask></defs>' +
      '<path class="fxst_thread" mask="url(#' + id + ')"/>' +
      '<g class="fxst_needle"><path d="M-15 0H11" stroke="#8f96a3" stroke-width="2.6" stroke-linecap="round"/><path d="M11 0l5 0" stroke="#c5cad3" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="-11" cy="0" rx="2.6" ry=".9" fill="#fbf7ef"/></g>';
    card.appendChild(svg);
    var mask = svg.querySelector('.fxst_m'), thread = svg.querySelector('.fxst_thread'), needle = svg.querySelector('.fxst_needle');
    var list = card.closest('.fxst_list'), order = list ? $$(list, '.fxst_card').indexOf(card) : 0;
    function shape() {   // 圓角矩形，往內縮 12px
      var w = card.offsetWidth, h = card.offsetHeight, g = 12, r = Math.max(4, Math.min((parseFloat(getComputedStyle(card).borderTopLeftRadius) || 18) - g / 2, w / 2 - g, h / 2 - g));
      var d = 'M' + (g + r) + ' ' + g + 'H' + (w - g - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (w - g) + ' ' + (g + r) + 'V' + (h - g - r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (w - g - r) + ' ' + (h - g) +
        'H' + (g + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + g + ' ' + (h - g - r) + 'V' + (g + r) + 'A' + r + ' ' + r + ' 0 0 1 ' + (g + r) + ' ' + g + 'Z';
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      mask.setAttribute('d', d); thread.setAttribute('d', d);
      L = mask.getTotalLength() || 1;
      set(p);
    }
    function set(v) {
      p = v;
      mask.style.strokeDasharray = L + ' ' + (L + 20);
      mask.style.strokeDashoffset = (L * (1 - v)).toFixed(1);
      var a = mask.getPointAtLength(L * v), b = mask.getPointAtLength(Math.min(L, L * v + 2)), ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
      needle.setAttribute('transform', 'translate(' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ') rotate(' + (v >= 1 ? 0 : ang).toFixed(1) + ')');
    }
    shape();
    if (window.ResizeObserver) new ResizeObserver(shape).observe(card);
    if (reduce) { set(1); return; }
    set(0);
    function sew() {
      var dur = Math.min(3400, 1600 + L * 0.9), t0 = 0;
      card.classList.add('fxst_sewing');
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function tick(now) {
        if (!t0) t0 = now;
        var t = Math.min(1, (now - t0) / dur);
        set(t < 0.5 ? 2 * t * t * 0.5 + t * 0.5 : t);   // 起針慢一點
        if (t < 1) raf = requestAnimationFrame(tick); else card.classList.remove('fxst_sewing');
      });
    }
    fxReveal(card, function () { clearTimeout(wait); wait = setTimeout(sew, order * 350); },
      function () { clearTimeout(wait); cancelAnimationFrame(raf); card.classList.remove('fxst_sewing'); set(0); });
  });

  /* 拼圖拼合：.fxjg_pic（把圖切成拼圖片，捲到時碎片飛回原位拼好，拼完換回原圖） */
  FX.reg('jigsaw-reveal', '.fxjg_pic', function (pic) {
    var img = pic.querySelector('img');
    if (!img || reduce || !(window.CSS && CSS.supports('clip-path', 'path("M0 0H1V1Z")'))) return;
    var wide = matchMedia('(min-width: 700px)'), box = document.createElement('div'), builtW = 0, doneT = 0, playing = false;
    box.className = 'fxjg_pieces'; box.setAttribute('aria-hidden', 'true');
    pic.appendChild(box);
    function edge(x0, y0, x1, y1, s, u) {   // 一條邊；s = 凸耳往哪邊（+1／-1），0 是平邊
      if (!s) return 'L' + x1.toFixed(1) + ' ' + y1.toFixed(1);
      var dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), nx = -dy / len * s * u, ny = dx / len * s * u;
      function P(t, k) { return (x0 + dx * t + nx * k).toFixed(1) + ' ' + (y0 + dy * t + ny * k).toFixed(1); }
      return 'L' + P(0.38, 0) + 'C' + P(0.26, 1) + ' ' + P(0.74, 1) + ' ' + P(0.62, 0) + 'L' + P(1, 0);
    }
    function build() {
      var W = pic.clientWidth, H = img.clientHeight, C = wide.matches ? 5 : 4, R = Math.max(2, Math.round(C * H / W)), cw = W / C, ch = H / R, u = Math.min(cw, ch) * 0.24;
      var Hs = [], Vs = [], r, c, src = img.currentSrc || img.src;
      if (!W || !H) return;
      for (r = 0; r <= R; r++) { Hs[r] = []; Vs[r] = []; for (c = 0; c <= C; c++) { Hs[r][c] = Math.random() < 0.5 ? 1 : -1; Vs[r][c] = Math.random() < 0.5 ? 1 : -1; } }
      box.textContent = '';
      for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
        var x0 = c * cw, y0 = r * ch, x1 = x0 + cw, y1 = y0 + ch;
        // 相鄰兩片共用同一條邊：上下邊 Hs（+1 往下凸）、左右邊 Vs（+1 往右凸）
        var d = 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + edge(x0, y0, x1, y0, r ? Hs[r][c] : 0, u) + edge(x1, y0, x1, y1, c < C - 1 ? -Vs[r][c + 1] : 0, u) +
          edge(x1, y1, x0, y1, r < R - 1 ? -Hs[r + 1][c] : 0, u) + edge(x0, y1, x0, y0, c ? Vs[r][c] : 0, u) + 'Z';
        var w = document.createElement('i'), im = document.createElement('img');
        w.className = 'fxjg_pc';
        im.src = src; im.alt = ''; im.style.clipPath = 'path("' + d + '")';
        w.appendChild(im);
        w.style.transformOrigin = (x0 + cw / 2).toFixed(0) + 'px ' + (y0 + ch / 2).toFixed(0) + 'px';
        w.style.setProperty('--tx', ((Math.random() - 0.5) * W * 0.9).toFixed(0) + 'px');
        w.style.setProperty('--ty', ((Math.random() - 0.5) * H * 0.9).toFixed(0) + 'px');
        w.style.setProperty('--rz', ((Math.random() - 0.5) * 120).toFixed(0) + 'deg');
        box.appendChild(w);
      }
      builtW = W;
    }
    function play() {
      playing = true;
      if (builtW !== pic.clientWidth) build();
      pic.classList.remove('fxjg_done');
      var list = $$(box, '.fxjg_pc').sort(function () { return Math.random() - 0.5; });
      list.forEach(function (w, k) { w.style.transitionDelay = k * 70 + 'ms'; });
      requestAnimationFrame(function () { requestAnimationFrame(function () { list.forEach(function (w) { w.classList.add('in'); }); }); });
      clearTimeout(doneT);
      doneT = setTimeout(function () { pic.classList.add('fxjg_done'); }, list.length * 70 + 1050);
    }
    function reset() {
      playing = false;
      clearTimeout(doneT);
      pic.classList.remove('fxjg_done');
      $$(box, '.fxjg_pc').forEach(function (w) { w.style.transitionDelay = '0ms'; w.classList.remove('in'); });
    }
    pic.classList.add('fxjg_wait');
    if (img.complete) build(); else img.addEventListener('load', build);
    if (window.ResizeObserver) new ResizeObserver(function () {
      if (builtW === pic.clientWidth || pic.classList.contains('fxjg_done')) return;
      build();
      if (playing) $$(box, '.fxjg_pc').forEach(function (w) { w.style.transitionDelay = '0ms'; w.classList.add('in'); });
    }).observe(pic);
    fxReveal(pic, play, reset);
  });

  /* 舞台布幕揭幕：.fxvl_a（產生兩片有皺摺的布幕和帷幔，捲到時從中間往兩邊拉開） */
  FX.reg('velvet-curtain', '.fxvl_a', function (sec) {
    var n = 7, wait = 0;
    ['l', 'r'].forEach(function (s) {
      var c = document.createElement('div');
      c.className = 'fxvl_cur fxvl_' + s; c.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < n; i++) { var f = document.createElement('i'); f.style.setProperty('--i', s === 'l' ? i : n - 1 - i); c.appendChild(f); }   // --i：0 在最外側
      sec.appendChild(c);
    });
    var top = document.createElement('div');
    top.className = 'fxvl_top'; top.setAttribute('aria-hidden', 'true');
    sec.appendChild(top);
    sec.classList.add('fxvl_ready');
    if (reduce) { sec.classList.add('fxvl_open'); return; }
    fxReveal(sec, function () { clearTimeout(wait); wait = setTimeout(function () { sec.classList.add('fxvl_open'); }, 450); },
      function () { clearTimeout(wait); sec.classList.remove('fxvl_open'); }, { threshold: 0, rootMargin: '0px 0px -35% 0px' });
  });

  /* 翻頁作品集：.fxbk_a（.fxbk_page 排成一本書；寬螢幕跨頁、窄螢幕單頁；點右半邊或滑動翻頁） */
  FX.reg('flip-book', '.fxbk_a', function (root) {
    var book = root.querySelector('.fxbk_book'), pages = $$(root, '.fxbk_page');
    var prev = root.querySelector('.fxbk_prev'), next = root.querySelector('.fxbk_next'), num = root.querySelector('.fxbk_num'), nt = root.querySelector('.fxbk_nt');
    if (!book || pages.length < 2) return;
    var mq = matchMedia('(min-width: 801px)'), leaves = [], at = 0, rewinding = false;
    function el(cls, child) { var d = document.createElement('div'); d.className = cls; if (child) d.appendChild(child); return d; }
    function build() {
      var dbl = mq.matches, list = pages.slice(), pairs = [];
      at = 0; book.textContent = '';
      book.classList.toggle('fxbk_dbl', dbl);
      if (dbl) {   // 跨頁：第一頁固定在左、最後一頁固定在右，中間每兩頁是一張紙的正反面
        if (list.length % 2) list.splice(list.length - 1, 0, el('fxbk_page fxbk_blank'));
        book.appendChild(el('fxbk_static fxbk_left', list[0]));
        book.appendChild(el('fxbk_static fxbk_right', list[list.length - 1]));
        for (var i = 1; i < list.length - 1; i += 2) pairs.push([list[i], list[i + 1]]);
      } else {     // 單頁：每頁一張紙，最後一頁固定在底下
        book.appendChild(el('fxbk_static fxbk_right', list[list.length - 1]));
        for (var j = 0; j < list.length - 1; j++) pairs.push([list[j], el('fxbk_page fxbk_blank')]);
      }
      leaves = pairs.map(function (pr) {
        var lf = el('fxbk_leaf');
        lf.appendChild(el('fxbk_face fxbk_front', pr[0]));
        lf.appendChild(el('fxbk_face fxbk_back', pr[1]));
        book.appendChild(lf);
        return lf;
      });
      paint();
    }
    function paint(moving) {
      var n = leaves.length;
      leaves.forEach(function (lf, i) {
        lf.classList.toggle('flip', i < at);
        lf.style.zIndex = lf === moving ? 400 : (i < at ? i + 1 : n * 2 - i);
        lf.setAttribute('aria-hidden', i === at || i === at - 1 ? 'false' : 'true');
      });
      if (moving) setTimeout(function () { if (moving.style.zIndex === '400') paint(); }, 860);
      if (num) num.textContent = (at + 1) + ' / ' + (n + 1);
      if (prev) prev.disabled = at === 0;
      if (nt) nt.textContent = at === n ? '從頭看' : '下一頁';
    }
    function go(d) {
      if (rewinding) return;
      if (d > 0 && at === leaves.length) return rewind();
      if (d < 0 && at === 0) return;
      var lf = leaves[d > 0 ? at : at - 1];
      at += d;
      paint(lf);
    }
    function rewind() {   // 最後一頁 → 一張張翻回第一頁
      rewinding = true;
      (function back() {
        if (!at) { rewinding = false; return; }
        at--; paint(leaves[at]);
        setTimeout(back, 140);
      })();
    }
    if (next) next.addEventListener('click', function () { go(1); });
    if (prev) prev.addEventListener('click', function () { go(-1); });
    var sx = null;
    book.addEventListener('pointerdown', function (e) { sx = e.clientX; });
    book.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, r = book.getBoundingClientRect();
      sx = null;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);                     // 滑動
      else go(e.clientX - r.left > r.width * (mq.matches ? 0.5 : 0.4) ? 1 : -1);   // 點右邊往後、左邊往前
    });
    if (mq.addEventListener) mq.addEventListener('change', build); else mq.addListener(build);
    build();
  });

  /* 轉盤選單：.fxrd_a（拖著轉、放開對齊最近的選項；點選項或方向鍵轉過去；頂端的選項對應的面板顯示） */
  FX.reg('rotary-dial', '.fxrd_a', function (root) {
    var dial = root.querySelector('.fxrd_dial'), ring = root.querySelector('.fxrd_ring');
    if (!dial || !ring) return;
    var items = $$(ring, '.fxrd_item'), panels = $$(root, '.fxrd_panel'), cnum = root.querySelector('.fxrd_cur');
    var n = items.length, step = 360 / n, rot = 0, cur = -1, drag = false, moved = false, last = 0, acc = 0, r0 = 0;
    if (!n) return;
    function select(k) {
      cur = k;
      items.forEach(function (b, i) { b.classList.toggle('on', i === k); b.setAttribute('aria-selected', i === k ? 'true' : 'false'); b.tabIndex = i === k ? 0 : -1; });
      panels.forEach(function (p, i) { p.classList.toggle('on', i === k); p.setAttribute('aria-hidden', i === k ? 'false' : 'true'); });
      if (cnum) cnum.textContent = (k < 9 ? '0' : '') + (k + 1);
    }
    function set(r, snap) {
      rot = r;
      dial.classList.toggle('fxrd_snap', !!snap && !reduce);
      dial.style.setProperty('--rot', r.toFixed(2) + 'deg');
      var k = ((Math.round(-r / step) % n) + n) % n;
      if (k !== cur) select(k);
    }
    function go(i) { var d = ((-i * step - rot) % 360 + 540) % 360 - 180; set(rot + d, true); }
    items.forEach(function (b, i) {
      b.style.setProperty('--a', i * step + 'deg');
      b.addEventListener('click', function () { if (!moved) go(i); });
    });
    ring.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      var k = (cur + d + n) % n;
      go(k); items[k].focus();
    });
    function ang(e) { var r = dial.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; }
    dial.addEventListener('pointerdown', function (e) { drag = true; moved = false; last = ang(e); acc = 0; r0 = rot; });
    dial.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var a = ang(e), d = ((a - last) % 360 + 540) % 360 - 180;   // 每次只加一小段，轉超過一圈也不會跳
      last = a; acc += d;
      if (!moved && Math.abs(acc) > 4) {
        moved = true;
        dial.classList.add('fxrd_drag');
        try { dial.setPointerCapture(e.pointerId); } catch (err) {}
      }
      if (moved) set(r0 + acc, false);
    });
    function end() {
      if (!drag) return;
      drag = false;
      dial.classList.remove('fxrd_drag');
      if (moved) { set(Math.round(rot / step) * step, true); setTimeout(function () { moved = false; }, 0); }
    }
    dial.addEventListener('pointerup', end);
    dial.addEventListener('pointercancel', end);
    set(0, false);
  });

  /* 毛線球游標：.fxyn_a（canvas 繩子物理：一端黏在游標、尾端掛毛線球，會甩、會撞地滾動） */
  FX.reg('yarn-cursor', '.fxyn_a', function (sec) {
    if (reduce) return;
    var cv = document.createElement('canvas'), ctx = cv.getContext('2d'), N = 20, seg = 12, BR = 17, pts = [];
    var W = 0, H = 0, ax = 0, ay = 0, user = false, t = 0, spin = 0, raf = 0, live = false, upT = 0;
    var color = getComputedStyle(sec).getPropertyValue('--yarn').trim() || '#e2574c';
    cv.className = 'fxyn_cv'; cv.setAttribute('aria-hidden', 'true');
    sec.appendChild(cv);
    function size() {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      W = sec.clientWidth; H = sec.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seg = Math.max(8, Math.min(15, H / 38));
      if (!pts.length) { ax = W / 2; ay = H * 0.12; for (var i = 0; i < N; i++) pts.push({ x: ax, y: ay + i * seg, ox: ax, oy: ay + i * seg }); }
    }
    function physics() {
      if (!user) { t += 0.016; ax = W * (0.5 + Math.sin(t * 0.6) * 0.28); ay = H * (0.13 + Math.sin(t * 1.4) * 0.04); }   // 沒人操作：線頭自己晃
      var i, k, p, end = pts[N - 1];
      for (i = 1; i < N; i++) {
        p = pts[i];
        var vx = (p.x - p.ox) * 0.985, vy = (p.y - p.oy) * 0.985;
        p.ox = p.x; p.oy = p.y;
        p.x += vx; p.y += vy + 0.42;
      }
      for (k = 0; k < 7; k++) {
        pts[0].x = ax; pts[0].y = ay;
        for (i = 1; i < N; i++) {   // 每一節維持固定長度
          var a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - seg) / d;
          if (i === 1) { b.x -= dx * f; b.y -= dy * f; }
          else { a.x += dx * f * 0.5; a.y += dy * f * 0.5; b.x -= dx * f * 0.5; b.y -= dy * f * 0.5; }
        }
        for (i = 1; i < N; i++) {   // 牆和地板
          p = pts[i];
          var R = i === N - 1 ? BR : 2;
          if (p.y > H - R) { p.y = H - R; p.ox += (p.x - p.ox) * 0.08; }
          if (p.x < R) p.x = R;
          if (p.x > W - R) p.x = W - R;
        }
      }
      spin += (end.x - end.ox) / BR;
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (var i = 1; i < N - 1; i++) ctx.quadraticCurveTo(pts[i].x, pts[i].y, (pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2);
      ctx.lineTo(pts[N - 1].x, pts[N - 1].y);
      ctx.strokeStyle = color; ctx.lineWidth = 3.4; ctx.setLineDash([]); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 4]); ctx.stroke();   // 毛線的紋路
      ctx.setLineDash([]);
      var e = pts[N - 1];   // 毛線球
      ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(spin);
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, BR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 1.6;
      for (var k = -2; k <= 2; k++) { ctx.beginPath(); ctx.ellipse(0, 0, BR * 0.9, Math.abs(k) * BR * 0.22 + 2, k * 0.5, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.beginPath(); ctx.arc(-BR * 0.35, -BR * 0.35, BR * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#3a3340'; ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, 4, 0, Math.PI * 2); ctx.fill();   // 線頭
    }
    function loop() { raf = 0; if (!live) return; physics(); draw(); raf = requestAnimationFrame(loop); }
    function local(e) { var r = sec.getBoundingClientRect(); ax = e.clientX - r.left; ay = e.clientY - r.top; }
    sec.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || e.buttons) { user = true; clearTimeout(upT); local(e); } });
    sec.addEventListener('pointerdown', function (e) { user = true; clearTimeout(upT); local(e); });
    sec.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') user = false; });
    sec.addEventListener('pointerup', function (e) { if (e.pointerType !== 'mouse') upT = setTimeout(function () { user = false; }, 1500); });
    size();
    if (window.ResizeObserver) new ResizeObserver(size).observe(sec);
    whileVisible(sec, function () { if (!live) { live = true; raf = requestAnimationFrame(loop); } }, function () { live = false; });
  });

  /* ════════════════════════════════════════════════════════
     新增效果第五批（原創・實用不綁設計：標題防孤字、營業中狀態、點擊複製、浮動行動列、分享按鈕、簡易燈箱、原生滑動列、原生摺疊平滑展開、留言框自動長高、捲動收起標頭）
     ════════════════════════════════════════════════════════ */

  /* 複製文字共用（點擊複製、分享按鈕都會用到）：先用 Clipboard API，不行就退回隱藏 textarea */
  function fxCopy(s) {
    function old() {
      var ta = document.createElement('textarea'), ok = false;
      ta.value = s; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove();
      return ok;
    }
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(s).then(function () { return true; }, old);
    return Promise.resolve(old());
  }

  /* 標題防孤字：.fxor_text、.fxor_all 裡的標題段落（每一行結尾的最後兩個字黏在一起，不會只剩一個字換行） */
  FX.reg('orphan-fix', '.fxor_text, .fxor_all :is(h1,h2,h3,h4,h5,h6,p,figcaption)', function (el) {
    var keep = parseInt(el.getAttribute('data-keep'), 10) || 2;
    var CJK = /[\u2E80-\u9FFF\uF900-\uFAFF]/, WORD = /[A-Za-z0-9\u00C0-\u024F'’\-]/, SPACE = /\s/;
    var PUNC = /[\u3000-\u303F\uFF01-\uFF0F\uFF1A-\uFF20\uFF3B-\uFF40\uFF5B-\uFF65!-\/:-@\[-`{-~]/;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node, i) {   // 行尾＝後面到 <br> 或結尾之前都沒有別的文字
      if (node.nodeType !== 3 || !node.nodeValue.trim() || (node.parentNode.classList && node.parentNode.classList.contains('fxor_keep'))) return;
      for (var j = i + 1; j < nodes.length; j++) {
        if (nodes[j].nodeName === 'BR') break;
        if (nodes[j].nodeType === 3 && nodes[j].nodeValue.trim()) return;
      }
      wrap(node);
    });
    function wrap(node) {
      var s = node.nodeValue, end = s.replace(/\s+$/, '').length, k = end, units = 0;
      while (k > 0 && units < keep) {
        var c = s.charAt(k - 1);
        if (SPACE.test(c)) break;
        if (PUNC.test(c)) { k--; continue; }                     // 標點跟著前一個字
        if (WORD.test(c)) { while (k > 0 && WORD.test(s.charAt(k - 1))) k--; units++; continue; }   // 英文單字算一個
        k--; units++;                                            // 中文字或其他符號
      }
      if (k <= 0 || k >= end) return;
      var tail = node.splitText(k);
      tail.splitText(end - k);
      var span = document.createElement('span');
      span.className = 'fxor_keep';
      tail.parentNode.replaceChild(span, tail);
      span.appendChild(tail);
    }
  });

  /* 營業中狀態：.fxop_status[data-hours]（依台灣時間顯示營業中／即將打烊／休息中與下次開門時間） */
  FX.reg('open-status', '.fxop_status', function (el) {
    var tz = el.getAttribute('data-tz') || 'Asia/Taipei', WEEK = '日一二三四五六', days = [[], [], [], [], [], [], []], timer = 0;
    (el.getAttribute('data-hours') || '').split(';').forEach(function (part) {   // "1-5 09:00-18:00; 6 10:00-16:00"
      var m = part.trim().match(/^([\d,\-]+)\s+(.+)$/), ds = [];
      if (!m) return;
      m[1].split(',').forEach(function (r) {
        var a = r.split('-').map(Number);
        if (a.length === 2) { for (var d = a[0]; d <= a[1]; d++) ds.push(d % 7); } else ds.push(a[0] % 7);
      });
      m[2].split(',').forEach(function (r) {
        var t = r.trim().match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
        if (!t) return;
        var a = +t[1] * 60 + +t[2], b = +t[3] * 60 + +t[4];
        if (b <= a) b += 1440;   // 跨夜
        ds.forEach(function (d) { days[d].push([a, b]); });
      });
    });
    days.forEach(function (d) { d.sort(function (x, y) { return x[0] - y[0]; }); });
    function now() {
      var fixed = (el.getAttribute('data-now') || '').match(/^(\d)\s+(\d{1,2}):(\d{2})$/), p = {};
      if (fixed) return { d: +fixed[1] % 7, m: +fixed[2] * 60 + +fixed[3] };
      new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m: (+p.hour % 24) * 60 + +p.minute };
    }
    function hm(m) { m = ((m % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
    function render() {
      var n = now(), close = null, allDay = false, text = '', state = 'closed';
      days[n.d].forEach(function (r) { if (n.m >= r[0] && n.m < r[1]) { close = r[1]; allDay = r[0] === 0 && r[1] >= 1440; } });
      days[(n.d + 6) % 7].forEach(function (r) { if (r[1] > 1440 && n.m + 1440 < r[1]) close = r[1] - 1440; });   // 昨天開到今天凌晨
      if (allDay) { text = '24 小時營業'; state = 'open'; }
      else if (close !== null) {
        state = close - n.m <= 30 ? 'soon' : 'open';
        text = (state === 'soon' ? '即將打烊' : '營業中') + '・' + hm(close) + ' 打烊';
      } else {
        for (var k = 0; k < 8 && !text; k++) {
          var d = (n.d + k) % 7, next = days[d].filter(function (r) { return k || r[0] > n.m; })[0];
          if (next) text = (k === 0 ? '' : k === 1 ? '明天 ' : '週' + WEEK.charAt(d) + ' ') + hm(next[0]) + ' 開門';
        }
        text = (days[n.d].length ? '休息中' : '今日公休') + (text ? '・' + text : '');
      }
      el.textContent = text;
      el.setAttribute('data-state', state);
    }
    render();
    whileVisible(el, function () { clearInterval(timer); render(); timer = setInterval(render, 30000); }, function () { clearInterval(timer); });
  });

  /* 點擊複製：.fxcy_btn（複製 data-copy 的文字，或 data-copy-from 指到的元素文字；成功加 .fxcy_done） */
  FX.reg('copy-text', '.fxcy_btn', function (btn) {
    var tip = btn.getAttribute('data-done') || '已複製', t = 0, live = document.createElement('span');
    live.className = 'fxcy_sr'; live.setAttribute('aria-live', 'polite');
    btn.insertAdjacentElement('afterend', live);
    function text() {
      var v = btn.getAttribute('data-copy'), from = btn.getAttribute('data-copy-from'), src = from && document.querySelector(from);
      if (v !== null) return v;
      if (src) return ('value' in src && src.tagName !== 'BUTTON' ? src.value : src.textContent).trim();
      return btn.textContent.trim();
    }
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      fxCopy(text()).then(function (ok) {
        btn.setAttribute('data-tip', ok ? tip : '請手動複製');
        btn.classList.toggle('fxcy_done', ok);
        btn.classList.toggle('fxcy_fail', !ok);
        live.textContent = ok ? tip : '複製失敗，請手動複製';
        clearTimeout(t);
        t = setTimeout(function () { btn.classList.remove('fxcy_done', 'fxcy_fail'); live.textContent = ''; }, 1800);
      });
    });
  });

  /* 浮動行動列：.fxsb_bar（data-after 的按鈕捲出畫面上方後出現；捲到 data-hide-at 的區塊時收起） */
  FX.reg('sticky-cta', '.fxsb_bar', function (bar) {
    var after = bar.getAttribute('data-after') && document.querySelector(bar.getAttribute('data-after'));
    var stop = bar.getAttribute('data-hide-at') && document.querySelector(bar.getAttribute('data-hide-at'));
    var past = !after, blocked = false;
    if (bar.closest('.hs_box')) document.body.appendChild(bar);   // 區塊有 contain:paint，固定定位要放在 body
    function paint() { var on = past && !blocked; bar.classList.toggle('show', on); bar.inert = !on; }
    if (after) new IntersectionObserver(function (es) { past = !es[0].isIntersecting && es[0].boundingClientRect.top < 0; paint(); }).observe(after);
    if (stop) new IntersectionObserver(function (es) { blocked = es[0].isIntersecting; paint(); }).observe(stop);
    paint();
  });

  /* 分享按鈕：.fxsr_btn（手機叫出系統分享；其他情況展開 .fxsr_menu，LINE／FB／X／Email／複製連結自動帶網址） */
  FX.reg('share-btn', '.fxsr_btn', function (btn) {
    var wrap = btn.closest('.fxsr') || btn.parentNode, menu = wrap.querySelector('.fxsr_menu');
    function data() { return { title: btn.getAttribute('data-title') || document.title, text: btn.getAttribute('data-text') || '', url: btn.getAttribute('data-url') || location.href.split('#')[0] }; }
    function toggle(open) { wrap.classList.toggle('fxsr_open', open); btn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
    if (menu) {
      var d = data(), u = encodeURIComponent(d.url), t = encodeURIComponent(d.text || d.title);
      var to = { line: 'https://social-plugins.line.me/lineit/share?url=' + u, facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + u, x: 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t, mail: 'mailto:?subject=' + encodeURIComponent(d.title) + '&body=' + t + '%0A' + u };
      $$(menu, '[data-to]').forEach(function (a) {
        var k = a.getAttribute('data-to');
        if (to[k]) { a.href = to[k]; if (k !== 'mail') { a.target = '_blank'; a.rel = 'noopener'; } }
        if (k === 'copy') a.addEventListener('click', function (e) {
          e.preventDefault();
          var label = a.getAttribute('data-label') || a.textContent;
          a.setAttribute('data-label', label);
          fxCopy(data().url).then(function (ok) { a.textContent = ok ? '已複製連結 ✓' : '請手動複製網址'; setTimeout(function () { a.textContent = label; toggle(false); }, 1300); });
        });
      });
      btn.setAttribute('aria-haspopup', 'true');
      btn.setAttribute('aria-expanded', 'false');
    }
    btn.addEventListener('click', function () {
      var d = data();
      if (navigator.share && matchMedia('(pointer: coarse)').matches && (!navigator.canShare || navigator.canShare(d))) { navigator.share(d).catch(function () {}); return; }
      if (menu) toggle(!wrap.classList.contains('fxsr_open'));
    });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) toggle(false); });
    wrap.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wrap.classList.contains('fxsr_open')) { toggle(false); btn.focus(); } });
  });

  /* 簡易燈箱：a.fxlb（點了用原生 <dialog> 看大圖；同一個 .fxlb_gallery 或 data-group 成一組可切換） */
  var fxlbBox = null;
  function fxlbOpen(list, i) {
    if (!fxlbBox) {
      var d = document.createElement('dialog');
      d.className = 'fxlb_dlg';
      d.setAttribute('aria-label', '圖片檢視');
      d.innerHTML = '<figure class="fxlb_fig"><img class="fxlb_img" alt=""><figcaption class="fxlb_cap"></figcaption></figure>' +
        '<span class="fxlb_num" aria-live="polite"></span><button type="button" class="fxlb_p" aria-label="上一張">‹</button>' +
        '<button type="button" class="fxlb_n" aria-label="下一張">›</button><button type="button" class="fxlb_x" aria-label="關閉">×</button>';
      document.body.appendChild(d);
      fxlbBox = { d: d, img: d.querySelector('.fxlb_img'), cap: d.querySelector('.fxlb_cap'), num: d.querySelector('.fxlb_num'), list: [], i: 0, from: null };
      var sx = null;
      d.querySelector('.fxlb_x').addEventListener('click', function () { d.close(); });
      d.querySelector('.fxlb_p').addEventListener('click', function () { fxlbShow(fxlbBox.i - 1); });
      d.querySelector('.fxlb_n').addEventListener('click', function () { fxlbShow(fxlbBox.i + 1); });
      d.addEventListener('click', function (e) { if (e.target === d || e.target === d.querySelector('.fxlb_fig')) d.close(); });   // 點背景關閉
      d.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') fxlbShow(fxlbBox.i - 1); if (e.key === 'ArrowRight') fxlbShow(fxlbBox.i + 1); });
      d.addEventListener('pointerdown', function (e) { sx = e.clientX; });
      d.addEventListener('pointerup', function (e) { if (sx !== null && Math.abs(e.clientX - sx) > 50 && fxlbBox.list.length > 1) fxlbShow(fxlbBox.i + (e.clientX < sx ? 1 : -1)); sx = null; });
      d.addEventListener('close', function () { document.documentElement.classList.remove('fxlb_lock'); if (fxlbBox.from) fxlbBox.from.focus(); });
    }
    fxlbBox.list = list; fxlbBox.from = list[i];
    fxlbBox.d.classList.toggle('fxlb_one', list.length < 2);
    fxlbShow(i);
    if (!fxlbBox.d.open) fxlbBox.d.showModal();
    document.documentElement.classList.add('fxlb_lock');
  }
  function fxlbShow(i) {
    var b = fxlbBox, n = b.list.length, a, th, img = b.img;
    b.i = (i + n) % n; a = b.list[b.i]; th = a.querySelector('img');
    img.classList.remove('in');
    img.src = a.getAttribute('href');
    img.alt = th ? th.alt : '';
    b.cap.textContent = a.getAttribute('data-caption') || '';
    b.num.textContent = n > 1 ? (b.i + 1) + ' / ' + n : '';
    (img.decode ? img.decode() : Promise.resolve()).then(function () { img.classList.add('in'); }, function () { img.classList.add('in'); });
  }
  FX.reg('dialog-lightbox', 'a.fxlb', function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey || !window.HTMLDialogElement) return;   // 新分頁開、或瀏覽器太舊：照連結走
      e.preventDefault();
      var g = a.getAttribute('data-group'), scope = a.closest('.fxlb_gallery');
      var list = g ? $$(document, 'a.fxlb[data-group="' + g + '"]') : scope ? $$(scope, 'a.fxlb') : [a];
      fxlbOpen(list, list.indexOf(a));
    });
  });

  /* 原生滑動列＋按鈕：.fxns_a（.fxns_track 是原生橫向捲動；JS 補上一頁／下一頁與圓點） */
  FX.reg('snap-slider', '.fxns_a', function (root) {
    var track = root.querySelector('.fxns_track');
    if (!track) return;
    var prev = root.querySelector('.fxns_prev'), next = root.querySelector('.fxns_next'), box = root.querySelector('.fxns_dots'), stops = [], dots = [], raf = 0;
    function measure() {   // 每張卡片的起點，超過最大捲動量的合併成最後一站
      var items = Array.prototype.slice.call(track.children), max = track.scrollWidth - track.clientWidth;
      stops = [];
      items.forEach(function (it) {
        var x = Math.min(max, Math.max(0, it.offsetLeft - items[0].offsetLeft));
        if (!stops.length || x - stops[stops.length - 1] > 2) stops.push(x);
      });
      if (box && box.children.length !== stops.length) {
        box.textContent = '';
        dots = stops.map(function (x, i) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'fxns_dot'; b.setAttribute('aria-label', '第 ' + (i + 1) + ' 頁');
          b.addEventListener('click', function () { go(i); });
          box.appendChild(b);
          return b;
        });
      }
      root.classList.toggle('fxns_static', stops.length < 2);
      update();
    }
    function cur() { var x = track.scrollLeft, k = 0; stops.forEach(function (s, i) { if (Math.abs(s - x) < Math.abs(stops[k] - x)) k = i; }); return k; }
    function go(i) { track.scrollTo({ left: stops[Math.max(0, Math.min(stops.length - 1, i))], behavior: reduce ? 'auto' : 'smooth' }); }
    function update() {
      raf = 0;
      var k = cur(), max = track.scrollWidth - track.clientWidth;
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= max - 2;
      dots.forEach(function (d, i) { d.classList.toggle('on', i === k); d.setAttribute('aria-current', i === k ? 'true' : 'false'); });
    }
    if (prev) prev.addEventListener('click', function () { go(cur() - 1); });
    if (next) next.addEventListener('click', function () { go(cur() + 1); });
    track.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    if (!track.hasAttribute('tabindex')) track.tabIndex = 0;   // 鍵盤也能用方向鍵捲
    measure();
    if (window.ResizeObserver) new ResizeObserver(measure).observe(track);
  });

  /* 原生摺疊平滑展開：details.fxdt（高度動畫；外層 [data-single] 一次只開一個） */
  FX.reg('details-anim', 'details.fxdt', function (d) {
    var sum = d.querySelector(':scope > summary'), body = d.querySelector(':scope > .fxdt_body'), want = d.open, anim = null;
    if (!sum || !body) return;
    d.classList.toggle('fxdt_on', want);
    function run(open) {
      want = open;
      d.classList.toggle('fxdt_on', open);
      var from = d.open ? body.getBoundingClientRect().height : 0;   // 動畫中途反向：從目前高度接著走
      if (anim) { anim.cancel(); anim = null; }
      if (reduce) { d.open = open; return; }
      d.open = true;
      var to = open ? body.scrollHeight : 0;
      body.style.overflow = 'hidden';
      anim = body.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: Math.min(480, 180 + Math.abs(to - from) * 0.7), easing: 'cubic-bezier(.22,.8,.24,1)' });
      anim.onfinish = function () { anim = null; body.style.overflow = ''; d.open = open; };
    }
    d.__fxdtClose = function () { if (want) run(false); };
    sum.addEventListener('click', function (e) {
      e.preventDefault();
      run(!want);
      var g = want && d.closest('[data-single]');
      if (g) $$(g, 'details.fxdt').forEach(function (o) { if (o !== d && o.__fxdtClose) o.__fxdtClose(); });
    });
    d.addEventListener('toggle', function () { if (!anim && d.open !== want) { want = d.open; d.classList.toggle('fxdt_on', want); } });   // 例如 Ctrl+F 自動打開
  });

  /* 留言框自動長高＋字數：textarea.fxtg（跟著內容長高；data-max 顯示字數與快滿提醒） */
  FX.reg('textarea-grow', 'textarea.fxtg', function (ta) {
    var max = parseInt(ta.getAttribute('data-max'), 10) || 0, warn = parseFloat(ta.getAttribute('data-warn')) || 0.9, out = null;
    var native = window.CSS && CSS.supports('field-sizing', 'content');
    if (max) {
      out = document.createElement('span');
      out.className = 'fxtg_count';
      out.id = 'fxtg' + Math.random().toString(36).slice(2, 8);
      ta.insertAdjacentElement('afterend', out);
      ta.setAttribute('aria-describedby', ((ta.getAttribute('aria-describedby') || '') + ' ' + out.id).trim());
    }
    function fit() {
      if (!native) {
        var lh = parseFloat(getComputedStyle(ta).lineHeight) || 24, rows = parseInt(ta.getAttribute('rows'), 10) || 2;
        ta.style.height = 'auto';
        ta.style.height = Math.max(ta.scrollHeight, rows * lh) + ta.offsetHeight - ta.clientHeight + 'px';
      }
      if (out) {
        var n = Array.from(ta.value).length;
        out.textContent = n + ' / ' + max;
        out.setAttribute('data-state', n > max ? 'over' : n >= max * warn ? 'near' : '');
        ta.classList.toggle('fxtg_over', n > max);
      }
    }
    ta.addEventListener('input', fit);
    addEventListener('resize', fit);
    fit();
  });

  /* 捲動自動收起標頭：.fxhh_bar（往下捲收起、往上捲出現；離開頂端加 .fxhh_scrolled） */
  FX.reg('hide-header', '.fxhh_bar', function (bar) {
    var tol = parseFloat(bar.getAttribute('data-tolerance')) || 8, last = window.scrollY, acc = 0, raf = 0;
    function stuck() {   // 標頭有沒有黏在畫面上（還沒黏住就不收）
      var cs = getComputedStyle(bar);
      if (cs.position === 'fixed') return true;
      var top = parseFloat(cs.top) || 0, r = bar.getBoundingClientRect().top + (bar.classList.contains('fxhh_hide') ? bar.offsetHeight : 0);
      return r <= top + 1;
    }
    function update() {
      raf = 0;
      var y = Math.max(0, window.scrollY), d = y - last;
      last = y;
      bar.classList.toggle('fxhh_scrolled', y > 4 && stuck());
      if ((d > 0) !== (acc > 0)) acc = 0;
      acc += d;
      if (y <= bar.offsetHeight || !stuck()) bar.classList.remove('fxhh_hide');
      else if (acc > tol) bar.classList.add('fxhh_hide');
      else if (acc < -tol) bar.classList.remove('fxhh_hide');
    }
    addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    bar.addEventListener('focusin', function () { bar.classList.remove('fxhh_hide'); });
    update();
  });

  /* ════════════════════════════════════════════════════════
     新增效果第七批（原創・低調視覺＋捲動連動：章節換底色、框內縮放、黑白轉彩色、欄位錯速、圖片取色底、首屏淡出、區塊閱讀線、慣性跟隨、停下才浮現）
     ════════════════════════════════════════════════════════ */

  /* 捲動連動共用：元素在畫面內時，捲動／縮放視窗就用 requestAnimationFrame 呼叫 fn(rect, 視窗高)；離開畫面再算一次定住 */
  function fxClamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function fxScrub(el, fn) {
    var raf = 0, on = false;
    function tick() { raf = 0; fn(el.getBoundingClientRect(), window.innerHeight); }
    function req() { if (on && !raf) raf = requestAnimationFrame(tick); }
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    whileVisible(el, function () { on = true; req(); }, function () { on = false; tick(); });
    tick();
  }

  /* 章節換底色：.fxtn_a 裡的 [data-tint]（依捲動位置把相鄰兩段的顏色即時混合成 --fxtn-bg／--fxtn-ink） */
  FX.reg('section-tint', '.fxtn_a', function (root) {
    var secs = $$(root, '[data-tint]');
    if (secs.length < 2) return;
    var probe = document.createElement('span');
    probe.style.display = 'none';
    root.appendChild(probe);
    function rgb(c) { probe.style.color = ''; probe.style.color = c; return (getComputedStyle(probe).color.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); }
    var baseInk = root.getAttribute('data-ink') || getComputedStyle(root).color;
    var bg = secs.map(function (s) { return rgb(s.getAttribute('data-tint')); });
    var ink = secs.map(function (s) { return rgb(s.getAttribute('data-ink') || baseInk); });
    probe.remove();
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function css(c) { return 'rgb(' + c.map(Math.round).join(',') + ')'; }
    fxScrub(root, function (r, vh) {
      var c = bg[0], k = ink[0], band = vh * 0.35;
      for (var i = 1; i < secs.length; i++) {
        var t = fxClamp01((vh * 0.5 - secs[i].getBoundingClientRect().top) / band + 0.5);   // 交界經過畫面中間時過渡
        t = t * t * (3 - 2 * t);
        c = mix(c, bg[i], t);
        k = mix(k, ink[i], t);
      }
      root.style.setProperty('--fxtn-bg', css(c));
      root.style.setProperty('--fxtn-ink', css(k));
    });
  });

  /* 框內縮放：.fxzf（框不動，裡面的圖隨捲動從 data-from 倍縮回 1 倍） */
  FX.reg('frame-zoom', '.fxzf', function (fr) {
    var img = fr.querySelector(':scope > img, :scope > video, :scope > picture, .fxzf_in'), from = parseFloat(fr.getAttribute('data-from')) || 1.15;
    if (!img || reduce) return;
    fxScrub(fr, function (r, vh) {
      var p = fxClamp01((vh - r.top) / (vh + r.height));   // 0＝剛從下方進入，1＝剛從上方離開
      img.style.scale = (from - (from - 1) * p).toFixed(4);
    });
  });

  /* 黑白轉彩色：.fxgc（依離畫面中心的距離算出 --fxgc 灰階值，中央全彩、離開變灰） */
  FX.reg('gray-color', '.fxgc', function (el) {
    var range = parseFloat(el.getAttribute('data-range')), fade = parseFloat(el.getAttribute('data-fade')) || 0.5;
    if (isNaN(range)) range = 0.1;
    fxScrub(el, function (r, vh) {
      var d = Math.abs(r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);   // 0＝正中央，1＝剛好離開畫面
      el.style.setProperty('--fxgc', fxClamp01((d - range) / fade).toFixed(3));
    });
  });

  /* 欄位錯速：.fxcw 裡的 .fxcw_col（各欄依 data-speed 以不同速度位移；手機與減少動態時關閉） */
  FX.reg('column-speed', '.fxcw', function (root) {
    var cols = $$(root, '.fxcw_col'), DEF = [0, 0.14, 0.06, 0.18];
    var max = parseFloat(root.getAttribute('data-max')) || 70, minW = parseFloat(root.getAttribute('data-min-width')) || 641;
    var sp = cols.map(function (c, i) { var v = parseFloat(c.getAttribute('data-speed')); return isNaN(v) ? DEF[i % DEF.length] : v; });
    if (!cols.length || reduce) return;
    fxScrub(root, function (r, vh) {
      var off = innerWidth < minW, d = r.top + r.height / 2 - vh / 2;   // 區塊中心在畫面中心時全部對齊
      cols.forEach(function (c, i) { c.style.translate = off ? '' : '0 ' + Math.max(-max, Math.min(max, d * sp[i])).toFixed(1) + 'px'; });
    });
  });

  /* 圖片取色底：.fxcm（讀取圖片主色，輸出 --fxcm、--fxcm-soft、--fxcm-deep 與 data-tone） */
  FX.reg('image-tint', '.fxcm', function (el) {
    var img = el.tagName === 'IMG' ? el : el.querySelector('img'), soft = parseFloat(el.getAttribute('data-soft'));
    if (!img) return;
    if (isNaN(soft)) soft = 0.84;
    function run() {
      var S = 32, cv = document.createElement('canvas'), ctx, px, box = {}, best = null, all = [0, 0, 0, 0];
      cv.width = cv.height = S;
      try { ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, S, S); px = ctx.getImageData(0, 0, S, S).data; }
      catch (e) { el.classList.add('fxcm_fail'); return; }   // 跨網域圖片沒有授權就讀不到
      for (var i = 0; i < px.length; i += 4) {
        var r = px[i], g = px[i + 1], b = px[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 510;
        if (px[i + 3] < 200) continue;
        all[0] += r; all[1] += g; all[2] += b; all[3]++;
        if (l > 0.93 || l < 0.07) continue;   // 太白、太黑不算主色
        var s = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255)), k = (r >> 5) + ',' + (g >> 5) + ',' + (b >> 5);
        var o = box[k] || (box[k] = { w: 0, n: 0, r: 0, g: 0, b: 0 });
        o.w += 1 + s * 2; o.n++; o.r += r; o.g += g; o.b += b;
      }
      for (var key in box) if (!best || box[key].w > best.w) best = box[key];
      var c = best ? [best.r / best.n, best.g / best.n, best.b / best.n] : all[3] ? [all[0] / all[3], all[1] / all[3], all[2] / all[3]] : null;
      if (!c) return;
      function css(t, to) { return 'rgb(' + c.map(function (v) { return Math.round(v + (to - v) * t); }).join(',') + ')'; }
      el.style.setProperty('--fxcm', css(0, 0));
      el.style.setProperty('--fxcm-soft', css(soft, 255));
      el.style.setProperty('--fxcm-deep', css(0.45, 0));
      el.setAttribute('data-tone', (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255 > 0.6 ? 'light' : 'dark');
      el.classList.add('fxcm_on');
    }
    if (img.complete && (img.naturalWidth || /\.svg|svg\+xml/.test(img.currentSrc || img.src))) run();
    else img.addEventListener('load', run, { once: true });
  });

  /* 首屏淡出：.fxhf（計算首屏被捲過的比例 --fxhf，CSS 用來讓內容淡出、背景慢移） */
  FX.reg('hero-fade', '.fxhf', function (el) {
    fxScrub(el, function (r) { el.style.setProperty('--fxhf', fxClamp01(-r.top / r.height).toFixed(4)); });
  });

  /* 區塊閱讀線：.fxrl（自動加 .fxrl_line；依閱讀進度輸出 --fxrl，預設只前進不後退） */
  FX.reg('read-line', '.fxrl', function (el) {
    var line = el.querySelector(':scope > .fxrl_line'), most = 0, follow = el.hasAttribute('data-follow');
    if (!line) {
      line = document.createElement('span');
      line.className = 'fxrl_line';
      line.setAttribute('aria-hidden', 'true');
      line.appendChild(document.createElement('i'));
      el.insertBefore(line, el.firstChild);
    }
    fxScrub(el, function (r, vh) {
      var p = fxClamp01((vh * 0.65 - r.top) / r.height);   // 畫面 65% 高度當作正在讀的那一行
      if (!follow) p = most = Math.max(most, p);
      el.style.setProperty('--fxrl', p.toFixed(4));
      el.classList.toggle('fxrl_done', p >= 0.999);
    });
  });

  /* 慣性跟隨：.fxin（捲動時依 data-ease 稍微落後、停下來柔和歸位；所有元素共用一個計時迴圈） */
  var fxinItems = [], fxinRaf = 0;
  function fxinLoop() {
    var y = window.scrollY, busy = false;
    fxinRaf = 0;
    fxinItems.forEach(function (it) {
      if (!it.on) { it.v = y; return; }   // 不在畫面裡就直接對齊，不計算
      it.v += (y - it.v) * it.ease;
      var d = y - it.v;
      if (Math.abs(d) < 0.2) { it.v = y; d = 0; } else busy = true;
      it.el.style.translate = d ? '0 ' + (it.max * Math.tanh(d / it.max)).toFixed(2) + 'px' : '';
    });
    if (busy) fxinRaf = requestAnimationFrame(fxinLoop);
  }
  FX.reg('inertia-follow', '.fxin', function (el) {
    if (reduce) return;
    var it = { el: el, v: window.scrollY, on: false, ease: Math.min(0.5, Math.max(0.02, parseFloat(el.getAttribute('data-ease')) || 0.12)), max: parseFloat(el.getAttribute('data-max')) || 36 };
    fxinItems.push(it);
    whileVisible(el, function () { it.on = true; }, function () { it.on = false; el.style.translate = ''; });
    if (fxinItems.length === 1) addEventListener('scroll', function () { if (!fxinRaf) fxinRaf = requestAnimationFrame(fxinLoop); }, { passive: true });
  });

  /* 停下才浮現：.fxsv（捲動中 <html> 加 .fx-scrolling，停下 data-delay 毫秒後移除；整頁共用一個偵測） */
  var fxsvOn = false;
  FX.reg('still-reveal', '.fxsv', function (el) {
    if (fxsvOn) return;
    fxsvOn = true;
    var html = document.documentElement, delay = parseFloat(el.getAttribute('data-delay')) || 300, t = 0;
    addEventListener('scroll', function () {
      html.classList.add('fx-scrolling');
      clearTimeout(t);
      t = setTimeout(function () { html.classList.remove('fx-scrolling'); }, delay);
    }, { passive: true });
  });

  /* ════════════════════════════════════════════════════════
     工具（不會自動執行，要用時呼叫）
     ════════════════════════════════════════════════════════ */

  /** iOS 有 :hover 樣式的連結要點兩次 → 點一次就跳轉。
   *  FX.iosTapFix('.xx_a a')    ← 一定要給範圍，不要整站 $('a') */
  FX.iosTapFix = function (selector) {
    $$(document, selector).forEach(function (a) {
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || a.target === '_blank') return;
      a.addEventListener('touchend', function () { window.location = href; });
    });
  };

  /** 捲到時換 class（原 useGsap.js 的 useScrollTriggerClass，不需要 GSAP）
   *  FX.inViewClass('.xx_a .an-init', 'an-in', 'an-init') */
  FX.inViewClass = function (selector, addClass, removeClass) {
    $$(document, selector).forEach(function (el) {
      onVisible(el, function () { if (removeClass) el.classList.remove(removeClass); el.classList.add(addClass || 'an-in'); }, { threshold: 0, rootMargin: '0px 0px -50% 0px' });
    });
  };

  /* 啟動 */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { FX.init(); });
  else FX.init();
})(window, document);
