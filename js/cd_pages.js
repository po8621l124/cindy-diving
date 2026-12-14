/* 內頁互動（國內外潛旅／關於／綠島課程／相簿；cd_common.js 之後載入）
   每一段都先找元素，頁面上沒有就跳過。
   1. 頁首：點一下起漣漪＋冒泡（各頁第一區塊）
   2. 照片視差：大照片在框裡跟著捲動慢慢移動
   3. 照片傾斜：頁首照片、潛旅卡片跟著滑鼠微微 3D 傾斜＋反光
   4. 卡片打光：清單、潛旅卡、相簿封面跟著滑鼠打光
   5. 綠島課程：泡泡跟著你往下潛，深度越深越小（波以耳定律）
   6. 綠島課程：飛馬號沉船區的潛水手電筒、數字從 0 數上來
   7. 關於：「潛過的海」滑過每一列會冒泡泡 */
(function () {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
    if (reduce) return;
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    function onScroll(fn) {
        var t = false;
        addEventListener('scroll', function () { if (!t) { t = true; requestAnimationFrame(function () { t = false; fn(); }); } }, { passive: true });
        addEventListener('resize', fn);
        fn();
    }
    function pop(host, x, y, n, spread) {
        for (var j = 0; j < n; j++) {
            var b = document.createElement('i'), s = 4 + Math.random() * 9;
            b.className = 'cd_pop';
            b.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + s + 'px;height:' + s + 'px;--dx:' + (Math.random() * spread * 2 - spread) + 'px;--dy:' + (-50 - Math.random() * 120) + 'px;animation-duration:' + (1 + Math.random() * .8) + 's';
            host.appendChild(b);
            setTimeout(host.removeChild.bind(host, b), 1900);
        }
    }

    /* ---------- 1. 頁首漣漪 ---------- */
    var head = $('.cd_phead');
    if (head) {
        head.classList.add('cd_splash');
        head.addEventListener('pointerdown', function (e) {
            if (e.target.closest('a,button')) return;
            var r = head.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
            for (var i = 0; i < 3; i++) {
                var ring = document.createElement('i');
                ring.className = 'cd_ripple';
                ring.style.cssText = 'left:' + x + 'px;top:' + y + 'px;animation-delay:' + (i * .18) + 's';
                head.appendChild(ring);
                setTimeout(head.removeChild.bind(head, ring), 1900);
            }
            pop(head, x, y, 8, 50);
        });
    }

    /* ---------- 2. 照片視差 ---------- */
    var par = $$('.cdt_c01_l, .cda_b01, .cdg_d03, .cda_e .cd_ph:not(:has(img[src*="c_dan"])), .cdg_a01_r');
    if (par.length) {
        par.forEach(function (f) { f.classList.add('cd_par'); });
        onScroll(function () {
            var vh = innerHeight;
            par.forEach(function (f) {
                var r = f.getBoundingClientRect();
                if (r.bottom < -100 || r.top > vh + 100) return;
                var p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
                var img = f.querySelector('img');
                if (img) img.style.translate = '0 ' + (p * -6).toFixed(2) + '%';
            });
        });
    }

    /* ---------- 3. 照片／卡片傾斜 ---------- */
    if (fine) {
        $$('.cda_a01_r, .cdg_a01_r, .cdt_card > a').forEach(function (el) {
            var tx = 0, ty = 0, cx = 0, cy = 0, run = false;
            el.classList.add('cd_tilt');
            el.addEventListener('pointermove', function (e) {
                var r = el.getBoundingClientRect();
                tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5;
                if (!run) { run = true; requestAnimationFrame(loop); }
            });
            el.addEventListener('pointerleave', function () { tx = ty = 0; if (!run) { run = true; requestAnimationFrame(loop); } });
            function loop() {
                cx += (tx - cx) * .1; cy += (ty - cy) * .1;
                el.style.setProperty('--rx', (-cy * 7).toFixed(2) + 'deg');
                el.style.setProperty('--ry', (cx * 9).toFixed(2) + 'deg');
                el.style.setProperty('--gx', (50 + cx * 100).toFixed(1) + '%');
                el.style.setProperty('--gy', (50 + cy * 100).toFixed(1) + '%');
                if (Math.abs(tx - cx) + Math.abs(ty - cy) > .001) requestAnimationFrame(loop); else run = false;
            }
        });

        /* ---------- 4. 卡片打光 ---------- */
        $$('.cd_lead > li, .cdp_card, .cdg_d02 > li').forEach(function (c) {
            c.classList.add('cd_glow');
            c.addEventListener('pointermove', function (e) {
                var r = c.getBoundingClientRect();
                c.style.setProperty('--lx', (e.clientX - r.left) + 'px');
                c.style.setProperty('--ly', (e.clientY - r.top) + 'px');
            });
        });
    }

    /* ---------- 5. 波以耳定律泡泡（綠島課程） ---------- */
    var list = $('.cdg_courses');
    if (list) {
        var rows = $$('.cdg_course', list);
        var depths = rows.map(function (r) { var s = r.querySelector('.ser'); return s ? parseFloat(s.textContent) || 0 : 0; });
        var bub = document.createElement('div');
        bub.className = 'cdg_boyle';
        bub.setAttribute('aria-hidden', 'true');
        bub.innerHTML = '<i></i><span><b>0 m</b><small>1.0 atm・泡泡 100%</small></span>';
        list.appendChild(bub);
        var ball = bub.querySelector('i'), lab = bub.querySelector('b'), sub = bub.querySelector('small');
        onScroll(function () {
            var lr = list.getBoundingClientRect();
            var y = Math.max(0, Math.min(lr.height, innerHeight * .55 - lr.top));
            // 每一堂課的深度數字所在高度 → 深度；中間線性內插
            var pts = [[0, 0]];
            rows.forEach(function (r, i) { var s = r.querySelector('.ser') || r; var sr = s.getBoundingClientRect(); pts.push([sr.top + sr.height / 2 - lr.top, depths[i]]); });
            var d = pts[pts.length - 1][1];
            for (var k = 1; k < pts.length; k++) {
                if (y <= pts[k][0]) { var a = pts[k - 1], b = pts[k], t = (y - a[0]) / ((b[0] - a[0]) || 1); d = a[1] + (b[1] - a[1]) * t; break; }
            }
            var atm = 1 + d / 10, vol = 1 / atm;
            bub.style.transform = 'translateY(' + y.toFixed(1) + 'px)';
            ball.style.transform = 'scale(' + Math.cbrt(vol).toFixed(3) + ')';
            lab.textContent = d.toFixed(d < 10 ? 1 : 0) + ' m';
            sub.textContent = atm.toFixed(1) + ' atm・泡泡 ' + Math.round(vol * 100) + '%';
        });
    }

    /* ---------- 6. 沉船：手電筒＋數字 ---------- */
    var wreck = $('.cdg_d');
    if (wreck) {
        wreck.classList.add('cd_torch');
        var lit = function (e) {
            var r = wreck.getBoundingClientRect();
            wreck.style.setProperty('--tx', (e.clientX - r.left) + 'px');
            wreck.style.setProperty('--ty', (e.clientY - r.top) + 'px');
            wreck.classList.add('is-lit');
        };
        wreck.addEventListener('pointermove', lit);
        wreck.addEventListener('pointerdown', lit);
        wreck.addEventListener('pointerleave', function () { wreck.classList.remove('is-lit'); });

        $$('.cdg_d02 b').forEach(function (b) {
            var m = b.textContent.match(/^(\d+)(.*)$/);
            if (!m) return;
            var to = +m[1], tail = m[2], from = to > 1000 ? to - 120 : 0, done = false;
            new IntersectionObserver(function (es, io) {
                if (done || !es[0].isIntersecting) return;
                done = true; io.disconnect();
                var t0 = performance.now(), dur = 1600;
                b.textContent = from + tail;
                (function step(now) {
                    var t = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - t, 4);
                    b.textContent = Math.round(from + (to - from) * e) + tail;
                    if (t < 1) requestAnimationFrame(step);
                })(t0);
            }, { threshold: .6 }).observe(b);
        });
    }

    /* ---------- 7. 關於：潛過的海列表冒泡 ---------- */
    $$('.cda_f01 > li > a').forEach(function (a) {
        var last = 0;
        a.style.position = 'relative';
        a.addEventListener('pointermove', function (e) {
            var now = performance.now();
            if (now - last < 120) return;
            last = now;
            var r = a.getBoundingClientRect();
            pop(a, e.clientX - r.left, e.clientY - r.top, 1, 14);
        });
        a.addEventListener('pointerenter', function (e) {
            var r = a.getBoundingClientRect();
            pop(a, e.clientX - r.left, e.clientY - r.top, 4, 30);
        });
    });
})();
