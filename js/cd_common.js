/* CINDY 潛水 共通互動（照 A 版原型）
   往下捲＝往下潛：水色變深、光線變暗、深度計一直往下數、海雪往上飄
   另外：header 往下捲收起、手機選單、手機報名列、回到水面、換頁簾幕、潛旅篩選 */
(function () {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
    var body = document.body;
    var hasSurface = !!$('.cdi_a');          /* 首頁第一屏是「水面」，從水面以下才開始算深度 */

    var sea = $('.cd_sea'), sun = $('.cd_sun'), rays = $('.cd_rays'), vig = $('.cd_vig');
    var gauge = $('.cd_gauge'), mark = $('.cd_gauge_mark'), read = $('.cd_gauge_read');
    var dm = $('[data-gauge="m"]'), dp = $('[data-gauge="p"]'), ds = $('[data-gauge="s"]');
    var secs = $$('[data-name]').filter(function (s) { return !s.closest('[hidden]'); });
    var pars = $$('[data-par]');
    var courses = $$('.cdg_course, .cdi_course');
    var depth = 0;

    /* 沒有固定海底：顏色越來越接近深海，但不會「到底」 */
    var stops = [[0, [238, 243, 244]], [.14, [169, 198, 209]], [.28, [110, 159, 176]], [.46, [47, 99, 120]], [.63, [23, 62, 80]], [.8, [10, 30, 41]], [1, [5, 11, 15]]];
    function col(d) {
        for (var i = 1; i < stops.length; i++) {
            var a = stops[i - 1][0], ca = stops[i - 1][1], b = stops[i][0], cb = stops[i][1];
            if (d <= b) { var t = (d - a) / (b - a); return ca.map(function (v, k) { return Math.round(v + (cb[k] - v) * t); }); }
        }
        return stops[stops.length - 1][1];
    }

    function update() {
        var y = scrollY, vh = innerHeight;
        var start = hasSurface ? vh * .45 : 0;
        depth = Math.max(0, (y - start) / Math.max(170, vh * .24));
        var c = col(1 - Math.exp(-depth / 16));
        if (sea) sea.style.background = 'rgb(' + c + ')';
        document.documentElement.style.setProperty('--sea', c.join(' '));
        document.documentElement.classList.toggle('cd-scrolled', y > 40);
        if (sun) sun.style.opacity = Math.max(0, 1 - depth / 6);
        if (rays) rays.style.opacity = Math.max(0, 1 - depth / 14) * .9;
        if (vig) vig.style.opacity = Math.min(1, depth / 28);
        var lum = (.2126 * c[0] + .7152 * c[1] + .0722 * c[2]) / 255;
        document.documentElement.style.setProperty('--fg', lum < .5 ? '#fafaf7' : '#0e171c');
        var p = 1 - Math.exp(-depth / 22);
        if (gauge) gauge.style.setProperty('--tape', (-depth * 14) + 'px');
        if (mark) mark.style.top = (p * 100) + '%';
        if (read) read.style.top = (p * 100) + '%';
        /* 顯示的深度：30 m 以前照實際，之後越來越慢地接近 40 m，不會超過；快到頁底就改成「↓ 繼續往下」 */
        var shown = depth <= 30 ? depth : 30 + 10 * (1 - Math.exp(-(depth - 30) / 10));
        var nearEnd = y + vh >= document.documentElement.scrollHeight - vh * .35;
        if (gauge) gauge.classList.toggle('is-end', nearEnd);
        if (dm) dm.textContent = nearEnd ? '↓ 繼續往下' : shown.toFixed(1) + ' m';
        if (dp) dp.textContent = (1 + shown / 10).toFixed(1) + ' atm・光 ' + Math.round(Math.exp(-shown / 12) * 100) + '%';
        var cur = secs[0];
        secs.forEach(function (s) { if (s.getBoundingClientRect().top < vh * .5) cur = s; });
        if (cur && ds) ds.textContent = cur.getAttribute('data-name');
        courses.forEach(function (el) { el.classList.toggle('is-on', el.getBoundingClientRect().top < vh * .62); });
        if (!reduce) pars.forEach(function (el) {
            var r = el.parentElement.getBoundingClientRect();
            if (r.bottom < 0 || r.top > vh) return;
            el.style.transform = 'translateY(' + ((r.top + r.height / 2 - vh / 2) * parseFloat(el.getAttribute('data-par'))) + 'px)';
        });
    }

    /* ---------- header 收起、手機報名列 ---------- */
    var header = $('.cd_header'), dock = $('.cd_dock'), footer = $('.cd_footer'), lastY = scrollY;
    function chrome() {
        var y = scrollY;
        if (header && !body.classList.contains('menu-open')) header.classList.toggle('is-hidden', y > lastY && y > 320);
        if (dock && footer) dock.classList.toggle('is-on', y > innerHeight * .8 && footer.getBoundingClientRect().top > innerHeight * .6);
        if (footer) document.documentElement.classList.toggle('cd-foot', footer.getBoundingClientRect().top < innerHeight * .6);   /* 到頁尾：手機版收起右下角回頂端（頁尾有「回到水面」） */
        lastY = y;
    }

    var ticking = false;
    addEventListener('scroll', function () {
        if (ticking) return; ticking = true;
        requestAnimationFrame(function () { update(); chrome(); ticking = false; });
    }, { passive: true });
    addEventListener('resize', update);
    update(); chrome();

    /* ---------- 手機選單 ---------- */
    var burger = $('.cd_burger'), menu = $('.cd_menu');
    /* 手機選單：海水帶浪頭漲上來、冒一陣泡泡；關閉時退潮 */
    var menuTimer = 0, bubTimer = 0;
    if (menu) {
        var crest = document.createElement('div');
        crest.className = 'cd_menu_crest';
        crest.setAttribute('aria-hidden', 'true');
        crest.innerHTML = '<i></i><i></i>';
        menu.insertBefore(crest, menu.firstChild);
    }
    function clearBubbles() { $$('.cd_menu_bub', menu).forEach(function (x) { menu.removeChild(x); }); }
    function menuBubbles() {
        clearBubbles(); clearTimeout(bubTimer);
        for (var i = 0; i < 22; i++) {
            var b = document.createElement('i'), s = 4 + Math.random() * 12;
            b.className = 'cd_menu_bub';
            b.setAttribute('aria-hidden', 'true');
            b.style.cssText = 'left:' + (Math.random() * 96) + '%;width:' + s + 'px;height:' + s + 'px;--d:' + (Math.random() * .5).toFixed(2) + 's;--t:' + (1.1 + Math.random() * .9).toFixed(2) + 's;--dx:' + (Math.random() * 40 - 20).toFixed(0) + 'px';
            menu.appendChild(b);
        }
        bubTimer = setTimeout(clearBubbles, 2600);
    }
    function setMenu(open) {
        if (!burger || !menu) return;
        if (open === menu.classList.contains('is-open')) return;
        clearTimeout(menuTimer);
        body.classList.toggle('menu-open', open);
        burger.setAttribute('aria-expanded', String(open));
        burger.textContent = open ? '關閉 ✕' : '選單 ☰';
        if (open) {
            menu.hidden = false;
            menu.offsetWidth;
            menu.classList.add('is-open');
            if (!reduce) menuBubbles();
        } else {
            menu.classList.remove('is-open');
            menuTimer = setTimeout(function () { menu.hidden = true; }, reduce ? 0 : 950);
        }
    }
    if (burger) burger.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    if (menu) menu.addEventListener('click', function (e) { if (e.target.closest('a') && !e.target.closest('a[target]')) setMenu(false); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

    /* ---------- 回到水面：慢慢浮上去 ---------- */
    var rise = $('.cd_rise');
    if (rise) rise.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });

    /* ---------- 換頁簾幕（站內連結） ---------- */
    var veil = $('.cd_veil');
    var html = document.documentElement;
    /* 支援跨頁 View Transitions 的瀏覽器交給 CSS（@view-transition），不攔截點擊、不延遲換頁 */
    var nativeVT = 'onpagereveal' in window && !!(window.CSS && CSS.supports && CSS.supports('view-transition-name: a'));
    if (veil && !reduce && !nativeVT) {
        $$('a[href$=".html"]').forEach(function (a) {
            a.addEventListener('click', function (e) {
                if (e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
                e.preventDefault(); veil.classList.add('is-on');
                try { sessionStorage.setItem('cd_nav', '1'); } catch (err) {}
                setTimeout(function () { location.href = a.href; }, 320);
            });
        });
        addEventListener('pageshow', function () { veil.classList.remove('is-on'); });
    }
    /* 新頁一開始蓋著簾幕（html.cd-enter），畫好第一格就往上收 */
    if (html.classList.contains('cd-enter')) {
        requestAnimationFrame(function () { requestAnimationFrame(function () { html.classList.add('cd-entered'); }); });
    }

    /* ---------- 首頁前導動畫 ---------- */
    var intro = $('.cd_intro');
    if (intro && html.classList.contains('cd-intro')) {
        var depthEl = $('.cd_intro_depth b', intro), t0 = performance.now(), DUR = 4200, done = false;
        (function count(now) {
            var t = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - t, 3);
            depthEl.textContent = (40 * (1 - e)).toFixed(1);
            if (t < 1 && !done) requestAnimationFrame(count);
        })(t0);
        function endIntro() {
            if (done) return; done = true;
            depthEl.textContent = '0.0';
            intro.classList.add('is-out');
            /* 0.6 秒後首頁標題開始浮上來（海水還在往下退），2.1 秒後拿掉前導 */
            setTimeout(function () {
                html.classList.add('cd-intro-out');
                html.classList.remove('cd-intro');
                scrollTo(0, 0);
                if (window.sfCheck) window.sfCheck();
            }, 600);
            setTimeout(function () {
                html.classList.remove('cd-intro-out');
                intro.remove();
            }, 2100);
        }
        var timer = setTimeout(endIntro, DUR + 500);
        $('.cd_intro_skip', intro).addEventListener('click', function () { clearTimeout(timer); endIntro(); });
        intro.addEventListener('click', function (e) { if (e.target === intro) { clearTimeout(timer); endIntro(); } });
        addEventListener('keydown', function (e) { if (e.key === 'Escape') { clearTimeout(timer); endIntro(); } });
        $('.cd_intro_skip', intro).focus({ preventScroll: true });
    } else if (intro) {
        intro.remove();
    }

    /* ---------- 潛旅篩選（國內外潛旅頁） ---------- */
    $$('.cdt_chip').forEach(function (b) {
        b.addEventListener('click', function () {
            var f = b.getAttribute('data-f');
            $$('.cdt_chip').forEach(function (x) { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
            var cards = $$('.cdt_card'), show = function (c) { return f === 'all' || (' ' + c.getAttribute('data-k') + ' ').indexOf(' ' + f + ' ') > -1; };
            if (reduce) { cards.forEach(function (c) { c.hidden = !show(c); }); if (window.sfCheck) window.sfCheck(); return; }
            // 沉下去：要藏的卡往下沉、淡出；之後要出現的卡從下面浮上來（依序）
            cards.forEach(function (c) { if (!c.hidden && !show(c)) c.classList.add('is-sink'); });
            clearTimeout(window.__cdtT);
            window.__cdtT = setTimeout(function () {
                var n = 0;
                cards.forEach(function (c) {
                    c.classList.remove('is-sink');
                    var was = c.hidden; c.hidden = !show(c);
                    if (!c.hidden) {
                        c.classList.remove('is-rise');
                        c.offsetWidth;
                        c.style.setProperty('--rd', (n++ * .06) + 's');
                        c.classList.add('is-rise');
                    }
                });
                if (window.sfCheck) window.sfCheck();
            }, 380);
        });
    });

    /* ---------- 海雪：越深越明顯，往下潛時往上飄 ---------- */
    var cv = $('.cd_snow');
    if (cv && !reduce) {
        var cx = cv.getContext('2d'), pts = [], lastSY = scrollY, dpr = devicePixelRatio || 1;
        function size() {
            cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
            pts = Array.from({ length: Math.round(innerWidth / 14) }, function () {
                return { x: Math.random() * cv.width, y: Math.random() * cv.height, r: (Math.random() * 1.4 + .4) * dpr, z: Math.random() * .8 + .2, v: Math.random() * .15 + .05 };
            });
        }
        function draw() {
            var dy = (scrollY - lastSY) * dpr; lastSY = scrollY;
            cx.clearRect(0, 0, cv.width, cv.height);
            var a = Math.min(.55, depth / 14);
            if (a > .02) {
                cx.fillStyle = 'rgba(225,240,238,' + a + ')';
                pts.forEach(function (p) {
                    p.y -= dy * p.z * .6 + p.v * dpr; p.x += Math.sin((p.y + p.x) / 300) * .15;
                    if (p.y < -5) p.y += cv.height + 10; if (p.y > cv.height + 5) p.y -= cv.height + 10;
                    cx.beginPath(); cx.arc(p.x, p.y, p.r * p.z, 0, 7); cx.fill();
                });
            }
            requestAnimationFrame(draw);
        }
        size(); addEventListener('resize', size); requestAnimationFrame(draw);
    }
})();

/* text-fill 段落會拆成單字，orphan-fix 管不到：把最後 4 個字（含標點）包成不換行，避免最後一行只剩一兩個字 */
(function () {
    function glue() {
        document.querySelectorAll('.fxtf_text').forEach(function (el) {
            if (el.querySelector('.cd_nw_tail')) return;
            var chs = el.querySelectorAll('.fxtf_ch');
            if (chs.length < 8) return;
            var k = chs.length, units = 0;
            while (k > 0 && units < 4) { k--; if (!/[，。、！？：；」）\s]/.test(chs[k].textContent)) units++; }
            var wrap = document.createElement('span');
            wrap.className = 'cd_nw cd_nw_tail';
            wrap.style.whiteSpace = 'nowrap';
            chs[k].parentNode.insertBefore(wrap, chs[k]);
            for (var i = k; i < chs.length; i++) wrap.appendChild(chs[i]);
        });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', glue); else glue();
})();

/* 燈箱（組合包 dialog-lightbox）換成網站風格：說明拆成「相簿・日期」＋「說明」兩行、計數改成 02 / 05、底部加進度條 */
(function () {
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    function dress(d) {
        if (d.__cd) return;
        d.__cd = true;
        d.classList.add('cd_lb');
        var cap = d.querySelector('.fxlb_cap'), num = d.querySelector('.fxlb_num'), bar = document.createElement('div');
        bar.className = 'cd_lb_bar'; bar.setAttribute('aria-hidden', 'true');
        d.querySelector('.fxlb_fig').appendChild(bar);
        function doCap() {
            var t = cap.textContent;
            if (cap.querySelector('.cd_lb_t') || !t) return;
            var p = t.split('｜');
            cap.innerHTML = '';
            if (p[1]) { var sm = document.createElement('small'); sm.textContent = p[0]; cap.appendChild(sm); }
            var tx = document.createElement('span'); tx.className = 'cd_lb_t'; tx.textContent = p[1] || p[0]; cap.appendChild(tx);
        }
        function doNum() {
            var m = num.textContent.match(/^(\d+) \/ (\d+)$/);
            if (!m) return;
            var i = +m[1], n = +m[2];
            num.innerHTML = '<b>' + pad(i) + '</b><i>/</i>' + pad(n);
            if (bar.children.length !== n) { bar.innerHTML = ''; for (var k = 0; k < n; k++) bar.appendChild(document.createElement('i')); }
            Array.prototype.forEach.call(bar.children, function (x, k) { x.classList.toggle('on', k === i - 1); x.classList.toggle('past', k < i - 1); });
        }
        var opt = { childList: true, characterData: true, subtree: true };
        new MutationObserver(doCap).observe(cap, opt);
        new MutationObserver(doNum).observe(num, opt);
        doCap(); doNum();
    }
    new MutationObserver(function () { var d = document.querySelector('.fxlb_dlg'); if (d) dress(d); }).observe(document.body, { childList: true });
})();

/* 小虎鯨游標：跟在滑鼠後面追；只在有滑鼠的裝置、沒開減少動態時出現 */
(function () {
    if (!matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var NS = 'http://www.w3.org/2000/svg';
    var el = document.createElement('div');
    el.className = 'cd_orca';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 64 32">' +
        '<g class="cd_orca_tail"><path d="M10 16C6 12 3 9 0 7.5c2 3.6 2.6 6.4 3.6 8.5C2.6 18.1 2 20.9 0 24.5c3-1.5 6-4.5 10-8.5Z"/></g>' +
        '<path d="M30 8.5C31 4 33 1 35.5 0c-.6 3.2.6 6 3.5 8.6Z"/>' +
        '<path d="M6 16C14 9 30 6.5 44 8c10 1.2 17 5 18 8.5-1 3.5-7 6-16 6.6-12 .9-28-1.1-40-6.6Z"/>' +
        '<path d="M42 21.5c-2 3.5-4 6-7.5 7.5 1.8-3 2.8-5.6 3-7.6Z"/>' +
        '<path class="w" d="M41 20.6c6.5 1.3 14 .6 19.6-2.2-3.4 3-10 4.6-17.6 4.2Z"/>' +
        '<path class="w" d="M23 19.4c4-2.4 9-1.8 10.6 1.6-4 .7-7.6.3-10.6-1.6Z"/>' +
        '<ellipse class="w" cx="50.5" cy="12.6" rx="3.7" ry="1.5" transform="rotate(-12 50.5 12.6)"/>' +
        '<path class="g" d="M27 9.2c4-1 9-1 12.6.2-3.6 1.7-9 1.6-12.6-.2Z"/>' +
        '</svg>';
    document.body.appendChild(el);
    var tail = el.querySelector('.cd_orca_tail');

    var mx = -100, my = -100, x = -100, y = -100, ang = 0, phase = 0, seen = false, restAt = 0, lastBub = 0, t0 = performance.now();
    addEventListener('mousemove', function (e) {
        mx = e.clientX; my = e.clientY;
        if (!seen) { seen = true; x = mx - 60; y = my + 20; el.classList.add('on'); }
    }, { passive: true });
    document.addEventListener('mouseleave', function () { el.classList.remove('on'); });
    // 滑到文字段落、常見問題、表格上：變小變淡，不擋字
    document.addEventListener('mouseover', function (e) {
        el.classList.toggle('is-text', !!(e.target.closest && e.target.closest('p, li, dd, dt, details, table, blockquote, h1, h2, h3, h5')));
    }, { passive: true });
    document.addEventListener('mouseenter', function () { if (seen) el.classList.add('on'); });

    function bubble(bx, by) {
        var b = document.createElement('i');
        b.className = 'cd_orca_bub';
        var s = 3 + Math.random() * 4;
        b.style.cssText = 'left:' + bx + 'px;top:' + by + 'px;width:' + s + 'px;height:' + s + 'px;--dx:' + (Math.random() * 16 - 8) + 'px';
        document.body.appendChild(b);
        setTimeout(function () { b.remove(); }, 1600);
    }

    function tick(now) {
        var dt = Math.min(now - t0, 50) / 16.7; t0 = now;
        var dx = mx - x, dy = my - y, dist = Math.hypot(dx, dy) || 1;
        // 停在游標後方約 34px，不會蓋住游標
        var gap = 52, k = 1 - Math.pow(1 - .075, dt);
        var tx = mx - dx / dist * gap, ty = my - dy / dist * gap;
        var px = x, py = y;
        if (dist > gap) { x += (tx - x) * k; y += (ty - y) * k; }
        var vx = x - px, vy = y - py, speed = Math.hypot(vx, vy) / dt;
        // 停下來就變淡，不擋住字
        if (speed > .6) restAt = now; el.classList.toggle('is-rest', now - restAt > 500);

        // 轉向：移動時朝移動方向，停下來時轉頭看游標、身體放平
        var want = speed > .35 ? Math.atan2(vy, vx) : (mx < x ? Math.PI : 0) + Math.sin(now / 900) * .08;
        var diff = Math.atan2(Math.sin(want - ang), Math.cos(want - ang));
        ang += diff * (1 - Math.pow(1 - .12, dt));
        var left = Math.cos(ang) < 0;
        var bob = speed < .35 ? Math.sin(now / 600) * 3 : 0;

        // 尾巴：越快擺越快
        phase += (0.12 + Math.min(speed, 12) * .045) * dt;
        tail.setAttribute('transform', 'rotate(' + (Math.sin(phase) * (10 + Math.min(speed, 10))) + ' 10 16)');

        el.style.transform = 'translate(' + x + 'px,' + (y + bob) + 'px) rotate(' + ang + 'rad) scaleY(' + (left ? -1 : 1) + ')';

        // 噴氣孔冒泡：游快時多、停著時偶爾一顆
        if (seen && now - lastBub > (speed > 3 ? 140 : 1400)) {
            lastBub = now;
            var hx = Math.cos(ang) * 14 - Math.sin(ang) * (left ? 9 : -9);
            var hy = Math.sin(ang) * 14 + Math.cos(ang) * (left ? 9 : -9);
            bubble(x + hx, y + bob + hy);
        }
        requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
})();
