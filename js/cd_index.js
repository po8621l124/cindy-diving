/* 首頁專用互動（cd_common.js 之後載入）
   1. 水面：點一下起漣漪＋冒泡；滑鼠是水面光斑
   2. 主視覺照片：跟著滑鼠微微傾斜，大字 Cindy Liao 反方向視差
   3. 跑馬燈：捲越快跑越快，往上捲會倒著跑
   4. 虎鯨區：潛水手電筒（滑鼠／手指照到哪亮到哪）
   5. 卡片：服務清單、相簿封面跟著滑鼠打光
   6. 魚群：捲動經過深水段時，一群小魚橫越畫面
   7. 潛過的海：6 張水下照輪播 */
(function () {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    function inView(el, cb) {
        new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting); }); }, { rootMargin: '100px' }).observe(el);
    }

    /* ---------- 1. 水面：漣漪＋泡泡、光斑 ---------- */
    var surf = $('.cdi_a');
    if (surf && !reduce) {
        surf.addEventListener('pointerdown', function (e) {
            if (e.target.closest('a,button')) return;
            var r = surf.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
            for (var i = 0; i < 3; i++) {
                var ring = document.createElement('i');
                ring.className = 'cdi_ripple';
                ring.style.cssText = 'left:' + x + 'px;top:' + y + 'px;animation-delay:' + (i * .18) + 's';
                surf.appendChild(ring);
                setTimeout(ring.remove.bind(ring), 1800);
            }
            for (var j = 0; j < 9; j++) {
                var b = document.createElement('i'), s = 4 + Math.random() * 10;
                b.className = 'cdi_pop';
                b.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + s + 'px;height:' + s + 'px;--dx:' + (Math.random() * 120 - 60) + 'px;--dy:' + (-60 - Math.random() * 140) + 'px;animation-duration:' + (1 + Math.random() * .9) + 's';
                surf.appendChild(b);
                setTimeout(b.remove.bind(b), 2000);
            }
        });
        if (fine) surf.addEventListener('pointermove', function (e) {
            var r = surf.getBoundingClientRect();
            surf.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
            surf.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
        });
    }

    /* ---------- 2. 主視覺：照片傾斜＋大字視差 ---------- */
    var hero = $('.cdi_b'), fig = $('.cdi_b01_r'), big = $('.cdi_b_name');
    if (hero && fig && fine && !reduce) {
        var tx = 0, ty = 0, cx = 0, cy = 0, run = false;
        hero.addEventListener('pointermove', function (e) {
            var r = hero.getBoundingClientRect();
            tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5;
            if (!run) { run = true; requestAnimationFrame(loop); }
        });
        hero.addEventListener('pointerleave', function () { tx = ty = 0; });
        function loop() {
            cx += (tx - cx) * .08; cy += (ty - cy) * .08;
            fig.style.setProperty('--rx', (-cy * 8).toFixed(2) + 'deg');
            fig.style.setProperty('--ry', (cx * 10).toFixed(2) + 'deg');
            fig.style.setProperty('--gx', (50 + cx * 100).toFixed(1) + '%');
            fig.style.setProperty('--gy', (50 + cy * 100).toFixed(1) + '%');
            if (big) big.style.translate = (-cx * 40).toFixed(1) + 'px ' + (-cy * 16).toFixed(1) + 'px';
            if (Math.abs(tx - cx) + Math.abs(ty - cy) > .001) requestAnimationFrame(loop); else run = false;
        }
        hero.classList.add('is-tilt');
    }

    /* ---------- 3. 跑馬燈跟著捲動速度 ---------- */
    var mq = $('.cd_mq > div');
    if (mq && !reduce) {
        mq.style.animation = 'none';
        var pos = 0, dir = 1, vel = 0, lastY = scrollY, half = 0, on = false;
        function measure() { half = mq.scrollWidth / 2; }
        measure(); addEventListener('resize', measure);
        addEventListener('scroll', function () {
            var d = scrollY - lastY; lastY = scrollY;
            if (d) dir = d > 0 ? 1 : -1;
            vel = Math.max(-40, Math.min(40, vel + d * .25));
        }, { passive: true });
        inView(mq.parentNode, function (v) { if (v && !on) { on = true; requestAnimationFrame(mqLoop); } on = v; });
        function mqLoop() {
            if (!on) return;
            vel *= .92;
            pos -= dir * .6 + vel;
            if (half) { pos %= half; if (pos > 0) pos -= half; }
            mq.style.transform = 'translate3d(' + pos.toFixed(1) + 'px,0,0) skewX(' + (-vel * .35).toFixed(2) + 'deg)';
            requestAnimationFrame(mqLoop);
        }
    }

    /* ---------- 4. 虎鯨區：潛水手電筒 ---------- */
    var orca = $('.cdi_i');
    if (orca && !reduce) {
        orca.classList.add('has-torch');
        function torch(e) {
            var r = orca.getBoundingClientRect();
            orca.style.setProperty('--tx', (e.clientX - r.left) + 'px');
            orca.style.setProperty('--ty', (e.clientY - r.top) + 'px');
            orca.classList.add('is-lit');
        }
        orca.addEventListener('pointermove', torch);
        orca.addEventListener('pointerdown', torch);
        orca.addEventListener('pointerleave', function () { orca.classList.remove('is-lit'); });
    }

    /* ---------- 5. 卡片打光：服務清單、相簿封面 ---------- */
    if (fine && !reduce) {
        $$('.cdi_g .cd_lead > li, .cdi_n .cdp_card').forEach(function (c) {
            c.classList.add('cdi_glow');
            c.addEventListener('pointermove', function (e) {
                var r = c.getBoundingClientRect();
                c.style.setProperty('--lx', (e.clientX - r.left) + 'px');
                c.style.setProperty('--ly', (e.clientY - r.top) + 'px');
            });
        });
    }

    /* ---------- 6. 魚群橫越深水段 ---------- */
    var deep = $('.cdi_k');
    if (deep && !reduce) {
        var school = document.createElement('div');
        school.className = 'cdi_school';
        school.setAttribute('aria-hidden', 'true');
        var fish = '<svg viewBox="0 0 24 10"><path d="M0 5c3-3.6 8-4.6 13-3.6 3 .6 5.6 2 7.4 3.6-1.8 1.6-4.4 3-7.4 3.6C8 9.6 3 8.6 0 5Zm20 0 4-4v8Z"/></svg>';
        var html = '';
        for (var k = 0; k < 14; k++) {
            html += '<i style="left:' + (Math.random() * 90).toFixed(1) + '%;top:' + (Math.random() * 85).toFixed(1) + '%;--s:' + (.6 + Math.random() * .8).toFixed(2) + ';--d:' + (-Math.random() * 2).toFixed(2) + 's">' + fish + '</i>';
        }
        school.innerHTML = html;
        deep.appendChild(school);
        var ticking = false;
        function swim() {
            ticking = false;
            var r = deep.getBoundingClientRect(), p = (innerHeight - r.top) / (innerHeight + r.height);
            p = Math.max(0, Math.min(1, p));
            school.style.transform = 'translate3d(' + (-30 + p * 160).toFixed(1) + 'vw,' + (Math.sin(p * Math.PI * 2) * 30).toFixed(1) + 'px,0)';
        }
        addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(swim); } }, { passive: true });
        swim();
    }
/* ---------- 7. 潛過的海：輪播（自動往右，滑鼠移上去／手指碰到就暫停；左右鈕、可滑動） ---------- */
    var track = $('.cdi_f_track');
    if (track) {
        var timer = 0, seen = false, hold = false;
        var step = function (dir) {
            var li = track.querySelector('li');
            var w = li.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
            var max = track.scrollWidth - track.clientWidth;
            if (dir > 0 && track.scrollLeft >= max - 4) track.scrollTo({ left: 0, behavior: 'smooth' });
            else if (dir < 0 && track.scrollLeft <= 4) track.scrollTo({ left: max, behavior: 'smooth' });
            else track.scrollBy({ left: dir * w, behavior: 'smooth' });
        };
        var stop = function () { clearInterval(timer); timer = 0; };
        var play = function () { stop(); if (!reduce && seen && !hold) timer = setInterval(function () { if (!document.hidden) step(1); }, 3800); };
        $('.cdi_f_prev').addEventListener('click', function () { step(-1); play(); });
        $('.cdi_f_next').addEventListener('click', function () { step(1); play(); });
        ['mouseenter', 'focusin', 'touchstart'].forEach(function (ev) { track.addEventListener(ev, function () { hold = true; stop(); }, { passive: true }); });
        ['mouseleave', 'focusout'].forEach(function (ev) { track.addEventListener(ev, function () { hold = false; play(); }); });
        track.addEventListener('touchend', function () { setTimeout(function () { hold = false; play(); }, 4000); }, { passive: true });
        inView(track, function (v) { seen = v; v ? play() : stop(); });
    }
})();
