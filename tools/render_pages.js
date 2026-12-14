/* =========================================================
   Cindy 潛水：產生 html/*.html（照 chiu_florist 的 render_pages.py 做法）
   頁首、頁尾、深度計、背景海水只寫在這裡，4 頁一起更新。
   用法：在 site 資料夾執行  node tools/render_pages.js
   ========================================================= */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const IMG = path.join(ROOT, 'image', 'cindy');

const LINE = 'https://line.me/R/ti/p/@476lqjiz';      // Cindy 個人 LINE：國內外潛旅、合作洽詢
const LINE_L = 'https://line.me/R/ti/p/@lilobubble';   // 里洛泡泡基地 LINE：只用在綠島（課程、體驗、導潛），200 元優惠券也只放這裡

/* ================= 開團資料（首頁、潛旅頁、開團頁、頁首頁尾共用） =================
   新開一團：在這裡加一筆，再到 css/trip.css 加一行 .trip--<slug>（主色、主視覺），執行 node tools/render_pages.js。
   沒有資料的欄位留 null，頁面會自動寫「請用 LINE 詢問」，不要自己編。 */
const TRIP_LIST = [
    {
        slug: 'maldives', name: '馬爾地夫深南線', en: 'Maldives Deep South', region: 'abroad', date: '2027/03', sort: '2027-03-01', days: null,
        cover: 'c_maldives_sand', album: 'maldives',
        words: null, src: 'Cindy IG 2026/10/05：「✨明年潛旅開招啦✨ 3月馬爾地夫深南線」',
        see: null, sites: null, fit: null,
        wallNote: '深南線還沒有 Cindy 的照片，這裡先放她 2025/11 中馬爾地夫船宿的照片。',
        wall: ['cindy_2025-11-18_o52_1', 'cindy_2025-11-13_o55_1', 'cindy_2025-11-24_o51_1', 'cindy_2025-11-17_o53_1']
    },
    {
        slug: 'mama', name: '菲律賓媽媽島', en: 'Philippines', region: 'abroad', date: '2027/04', sort: '2027-04-01', days: null,
        cover: 'c_jacks', album: 'philippines',
        words: null, src: 'Cindy IG 2026/10/05：「4月菲律賓媽媽島」',
        see: ['傑克魚風暴（Cindy 2026/04 媽媽島團的照片）'], sites: null, fit: null,
        wallNote: 'Cindy 2026/04 菲律賓媽媽島團、薄荷島的照片。',
        wall: ['cindy_2026-04-09_o31_1', 'cindy_2026-04-12_o30_1', 'cindy_2026-05-02_o26_1']
    },
    {
        slug: 'penghu', name: '澎湖南方四島', en: 'Penghu South Islands', region: 'domestic', date: '2027/05', sort: '2027-05-01', days: null,
        cover: 'c_lilo_wreck', album: 'taiwan',
        words: ['這天在澎湖南方四島，我們……一起解鎖了一艘沒人下過的漁船！', '其實是因為南方四島流強、能見度不好，必須按照指示才能精準的命中船體。', '明年也會有南方四島潛旅團，如果喜歡這種高難度冒險的感覺，趕快追蹤我們！'],
        src: '里洛泡泡基地 IG 2026/08/07〈關於里洛泡泡號〉',
        see: null, sites: ['南方四島：流強、能見度不好', '沉船「里洛泡泡號」：第一組下水的漁船沉船，用里洛泡泡基地命名'],
        fit: '貼文寫到南方四島流強、能見度不好，適合喜歡高難度冒險的潛水員。',
        wallNote: '2026/08 澎湖南方四島、沉船「里洛泡泡號」。',
        wall: ['lilo_wreck_ct45', 'c:c_wreck_ct5']
    },
    {
        slug: 'komodo', name: '印尼科摩多', sub: '大潮子彈流', en: 'Komodo', region: 'abroad', date: '2027/10/14–18', sort: '2027-10-14', days: '5 天（10/14–10/18）',
        cover: 'c_komodo_lizard', album: 'komodo',
        words: ['Komodo is all shades of pink 💕', '2027 10/14-18 科摩多🌕大潮子彈流潛旅'], src: 'Cindy IG 2026/12/02',
        see: ['科摩多龍（陸上，Cindy 2026/12 的照片）'], sites: ['大潮子彈流（貼文：「🌕大潮子彈流潛旅」）', '粉紅沙灘（Cindy 2026/12 的照片）'], fit: null,
        wallNote: 'Cindy 2026/12 科摩多的照片。',
        wall: ['komodo_dragon_2026-12', 'cindy_2026-12-02_01_4', 'cindy_2026-12-02_01_1', 'cindy_2026-12-02_01_3']
    },
].sort((a, b) => a.sort.localeCompare(b.sort));
const tripFile = t => 'trip-' + t.slug + '.html';
const tripName = t => t.name + (t.sub ? '・' + t.sub : '');
const tripRegion = t => t.region === 'domestic' ? '國內' : '國外';
const TODAY = new Date().toISOString().slice(0, 10);
const NEXT_TRIP = TRIP_LIST.find(t => t.sort >= TODAY) || TRIP_LIST[TRIP_LIST.length - 1];
const SITE = 'https://po8621l124.github.io/cindy-diving/';
/* 開團卡片：首頁、潛旅頁、開團頁「其他開團」共用 */
const tripCard = (t, sizes) => `
					<li class="cdt_card" data-k="open ${t.region}"><a href="${tripFile(t)}"><figure class="cd_ph">${img(t.cover, sizes)}<span class="cdt_go">看這一團 →</span></figure><span class="cd_st is-hot">開放詢問</span> <span class="cd_st">${tripRegion(t)}</span><h3>${tripName(t)}<i class="ser ita">${t.en}</i></h3><p>${t.date}</p></a></li>`;

const PARTNERS = '<p class="cd_partners"><b>合作夥伴</b>INSTA360（推廣大使）・TRUDIVE・CREST（品牌大使）</p>';
const IG_C = 'https://www.instagram.com/cozycindyyy/';
const IG_L = 'https://www.instagram.com/lilo.bubble.base/';
const ext = 'target="_blank" rel="noopener"';

/* 圖片：src 用原尺寸 webp，srcset 帶 480／960（有才帶） */
function img(name, sizes, cls = '', extra = '') {
    const has960 = fs.existsSync(path.join(IMG, '960', name + '.webp'));
    const meta = SIZES[name];
    const set = [`../image/cindy/480/${name}.webp 480w`];
    if (has960) set.push(`../image/cindy/960/${name}.webp 960w`);
    set.push(`../image/cindy/${name}.webp ${meta[0]}w`);
    return `<img${cls ? ` class="${cls}"` : ''} src="../image/cindy/${name}.webp" srcset="${set.join(', ')}" sizes="${sizes}" alt="" width="${meta[0]}" height="${meta[1]}" loading="lazy"${extra}>`;
}
const SIZES = {
    c_komodo_pink: [1080, 1440], c_komodo_hat: [720, 960], c_komodo_dragon: [720, 960], c_manta: [720, 1280],
    c_dogtooth: [720, 960], c_wreck_ct5: [640, 682], c_boatdive: [1080, 708], c_studio: [1080, 810], c_show: [720, 540],
    c_malapascua: [720, 960], c_bali: [720, 960], c_camera: [720, 960], c_camera2: [720, 960], c_team: [1080, 918], c_dan: [1080, 877],
    c_maldives_shark: [640, 1136], c_maldives_sand: [640, 1136], c_maldives_boat: [720, 960], c_mexico: [1080, 1350], c_dolphin: [1080, 720],
    c_jacks: [720, 1280], c_panglao: [640, 1136], c_gi_wreck: [640, 528], c_maldives_wreck: [640, 700], c_lilo_wreck: [1440, 1801], c_dan_gear: [1440, 1200], c_wreck_freedive: [640, 800], c_komodo_lizard: [1080, 1350]
};

const NAV = [
    ['index.html', '首頁', 'Home'],
    ['trips.html', '國內外潛旅', 'Dive Trips'],
    ['about.html', '關於 Cindy', 'About'],
    ['course.html', '綠島課程', 'Green Island'],
    ['gallery.html', '相簿', 'Gallery'],
];

function head(p) {
    return `<!DOCTYPE html>
<html lang="zh-Hant-TW">
<head>
	<meta charset="UTF-8">
	<meta http-equiv="X-UA-Compatible" content="IE=edge">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>${p.title}</title>
	<meta name="description" content="${p.desc}">
	<meta property="og:type" content="website">
	<meta property="og:locale" content="zh_TW">
	<meta property="og:title" content="${p.title}">
	<meta property="og:description" content="${p.desc}">
	<meta property="og:image" content="${SITE}image/cindy/${p.og || 'c_komodo_pink'}.jpg">
	<meta property="og:url" content="${SITE}html/${p.file}">
	<!-- 換頁：cd-enter＝從站內連結進來（不支援 View Transitions 的瀏覽器用簾幕收起）；cd-intro＝首頁前導動畫（每次開啟網站只播一次） -->
	<script>(function(){var c=document.documentElement.classList,s=window.sessionStorage;try{if(s.getItem('cd_nav')){c.add('cd-enter');s.removeItem('cd_nav');}${p.intro ? `if(!s.getItem('cd_intro')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){c.add('cd-intro');s.setItem('cd_intro','1');}` : ''}}catch(e){}})();</script>
	<!-- 滑過站內連結就先預先載入，換頁幾乎不用等 -->
	<script type="speculationrules">{"prerender":[{"where":{"href_matches":"*.html"},"eagerness":"moderate"}]}</script>
	${p.preload || ''}
	<link rel="preconnect" href="https://fonts.googleapis.com">
	<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
	<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Noto+Sans+TC:wght@400;500;700&family=Noto+Serif+TC:wght@400;600&display=swap">
	<link rel="stylesheet" href="../css/cd_common.css">
	<link rel="stylesheet" href="../css/cd_fx.css">
	<link rel="stylesheet" href="../css/${p.css}">
</head>
<body${p.bodyClass ? ` class="${p.bodyClass}"` : ''}>
`;
}

function header(file) {
    const cur = (f) => (f === file || (f === 'trips.html' && file.startsWith('trip-'))) ? ' aria-current="page"' : '';
    const sub = TRIP_LIST.map(t => `<a href="${tripFile(t)}"${t && tripFile(t) === file ? ' aria-current="page"' : ''}>${t.date.slice(0, 7)}・${tripName(t)}</a>`).join('');
    return `<!--layout:header--><a class="cd_skip" href="#main">跳到主要內容</a>
<div class="cd_sea" aria-hidden="true"></div><div class="cd_sun" aria-hidden="true"></div>
<div class="cd_rays" aria-hidden="true"><i style="left:8vw"></i><i style="left:30vw;width:9vw;animation-duration:18s"></i><i style="left:52vw;width:16vw;animation-duration:12s"></i><i style="left:76vw;width:10vw;animation-duration:16s"></i></div>
<canvas class="cd_snow" aria-hidden="true"></canvas><div class="cd_vig" aria-hidden="true"></div>
<header class="cd_header">
	<a class="cd_logo" href="index.html" aria-label="Cindy Liao 首頁"><b></b>Cindy Liao</a>
	<nav class="cd_nav" aria-label="主選單"><ul>${NAV.slice(1).map(n => n[0] === 'trips.html' ? `<li class="cd_has_sub"><a href="${n[0]}"${cur(n[0])}>${n[1]} ▾</a><div class="cd_sub"><a href="trips.html">全部國內外潛旅</a>${sub}</div></li>` : `<li><a href="${n[0]}"${cur(n[0])}>${n[1]}</a></li>`).join('')}<li><a class="cd_line" href="${LINE}" ${ext}>LINE・潛旅 ↗</a></li><li><a class="cd_line is-lilo" href="${LINE_L}" ${ext}>LINE・綠島 ↗</a></li></ul></nav>
	<a class="cd_next" href="${tripFile(NEXT_TRIP)}"><small>下一班出發</small>${NEXT_TRIP.date} ${tripName(NEXT_TRIP)} →</a>
	<button class="cd_burger" type="button" aria-expanded="false" aria-controls="cd_menu">選單 ☰</button>
</header>
<nav class="cd_menu" id="cd_menu" aria-label="手機選單" hidden>
	${NAV.map((n, i) => `<a href="${n[0]}"${cur(n[0])} style="--i:${i}"><em>${['0 m', '5 m', '12 m', '18 m', '30 m'][i] || ''}</em>${n[1]}<span>${n[2]}</span></a>${n[0] === 'trips.html' ? `<div class="cd_menu_sub" style="--i:${i}">${sub}</div>` : ''}`).join('\n\t')}
	<a class="cd_btn" href="${LINE}" ${ext} style="--i:5">LINE 問 Cindy（潛旅）<i>↗</i></a>
	<a class="cd_btn is-ghost" href="${LINE_L}" ${ext} style="--i:6">LINE 報名綠島課程<i>↗</i></a>
</nav>
<aside class="cd_gauge" aria-label="目前深度">
	<span>水面</span>
	<div class="cd_gauge_track"><span class="cd_gauge_mark"></span>
		<div class="cd_gauge_read"><span class="ser" data-gauge="m">0.0 m</span><small data-gauge="p">1.0 atm・光 100%</small><small data-gauge="s">水面</small></div>
	</div>
	<span class="cd_gauge_end">↓ 繼續往下</span>
</aside>
<div class="cd_veil" aria-hidden="true"></div><!--/layout:header-->
`;
}

function footer(p = {}) {
    return `<!--layout:footer--><footer class="cd_footer" data-name="還在往下">
	<div class="cd_wrap">
		<div class="cd_eyebrow">這一頁到這裡，海還很深</div>
		<h2>下一次，<br>一起下水。</h2>
		<div class="cd_footer_ctas"><a class="cd_footer_cta" href="${LINE}" ${ext}>LINE 問 Cindy（潛旅）↗</a><a class="cd_footer_cta" href="${LINE_L}" ${ext}>LINE 報名綠島課程 ↗</a></div>
		<div class="cd_footer_grid">
			<div><b>開團中</b>${TRIP_LIST.map(t => `<a href="${tripFile(t)}">${t.date}・${tripName(t)}</a>`).join('')}</div>
			<div><b>網站</b>${NAV.map(n => `<a href="${n[0]}">${n[1]}</a>`).join('')}</div>
			<div><b>聯絡</b><a href="${LINE}" ${ext}>LINE @476lqjiz・潛旅</a><a href="${LINE_L}" ${ext}>LINE @lilobubble・綠島課程</a><a href="${LINE}" ${ext}>合作洽詢（LINE @476lqjiz）</a><a href="${IG_C}" ${ext}>IG @cozycindyyy・Cindy</a><a href="${IG_L}" ${ext}>IG @lilo.bubble.base・里洛泡泡基地</a></div>
			<div><b>里洛泡泡基地</b>綠島潛水・國內外潛旅<br>每年 3–10 月在綠島<br>中英文服務</div>
		</div>
		<button class="cd_rise" type="button"><span>↑</span>回到水面</button>
		<div class="cd_footer_base"><span>© 2026 Cindy Liao・LILO BUBBLE BASE</span><span>網站初版（2026-12）・費用請用 LINE 詢問</span></div>
	</div>
</footer>
<nav class="cd_dock" aria-label="報名">${p.lilo ? '<div><small>綠島課程</small>每年 3–10 月</div><a class="cd_btn" href="' + LINE_L + '" ' + ext + '>LINE 報名綠島課程<i>↗</i></a>' : '<div><small>下一團出發・潛旅</small>2027/03 馬爾地夫</div><a class="cd_btn" href="' + LINE + '" ' + ext + '>LINE 問 Cindy<i>↗</i></a>'}</nav>
<a href="#" class="fxbt_btn" data-show="600" aria-label="回到頂部"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="fxbt_track" cx="24" cy="24" r="22"/><circle class="fxbt_ring" cx="24" cy="24" r="22" pathLength="100"/><path class="fxbt_arrow" d="M24 31V17M17.5 23.5 24 17l6.5 6.5"/></svg></a><!--/layout:footer-->
<script src="../js/scrollfade.js"></script>
<script src="../js/fx-effects.js"></script>
<script src="../js/cd_common.js"></script>
${p.js ? `<script src="../js/${p.js}"></script>
` : ""}</body>
</html>
`;
}

/* ---------------- 共用片段 ---------------- */
const COURSES = [
    [5, '體驗潛水', '不用證照，第一次下水。半天、1 支氣瓶，12 歲以上。'],
    [18, 'OW 初級潛水員', '拿到第一張證照，之後可以潛到 18 米。3 天、4 支開放水域。'],
    [30, 'AOW 進階潛水員', '夜潛、深潛、船潛，潛到 30 米。2 天、5 支冒險潛水，需要 OW。'],
];
const coursesHTML = (cls, btn = true) => `<ol class="${cls}s">${COURSES.map(c => `
				<li class="${cls}" data-d="${c[0]}"><span class="ser">${c[0]} m</span><div><h3>${c[1]}</h3><p>${c[2]}</p>${btn ? `<a class="cd_btn" href="${LINE_L}" ${ext}>LINE 報名這堂課<i>↗</i></a>` : ''}</div></li>`).join('')}
			</ol>`;
const faqCourse = `<div class="fxdt_group" data-single>
				<details class="fxdt"><summary>課程費用多少？</summary><div class="fxdt_body"><p>費用請用 <a href="${LINE_L}" ${ext}>LINE 詢問</a>（里洛泡泡基地 @lilobubble），也可以看 <a href="${IG_L}" ${ext}>IG</a> 的「潛水價目表」精選動態。</p></div></details>
				<details class="fxdt"><summary>什麼時候可以來綠島上課？</summary><div class="fxdt_body"><p>每年 3–10 月在綠島。2026 年旺季已結束、不再開放預約，2027 年的時間可以先用 LINE 預約。</p></div></details>
				<details class="fxdt"><summary>怕水、不會游泳可以學嗎？</summary><div class="fxdt_body"><p>里洛泡泡基地相信，不論男女老少、怕不怕水、會不會游泳，只要有心，都有「淺力」潛入大海。教練會用耐心陪你克服恐懼。</p></div></details>
				<details class="fxdt"><summary>住宿、機車、船票可以幫忙訂嗎？</summary><div class="fxdt_body"><p>可以，里洛泡泡基地有代訂服務。費用請用 <a href="${LINE_L}" ${ext}>LINE 詢問</a>。</p></div></details>
				<details class="fxdt"><summary>考完證照可以跟國內外潛旅嗎？</summary><div class="fxdt_body"><p>可以。每一團需要的證照等級不同，請看國內外潛旅頁，或直接問 Cindy。</p></div></details>
			</div>`;

/* ================= 相簿資料（首頁、相簿頁共用） ================= */
/* 資料在 tools/gallery.json；圖片用 tools/make_gallery.js 產生（寬高寫在 gallery.sizes.json） */
const GAL = JSON.parse(fs.readFileSync(path.join(__dirname, 'gallery.json'), 'utf8'));
const GAL_SIZES = JSON.parse(fs.readFileSync(path.join(__dirname, 'gallery.sizes.json'), 'utf8'));
const galCount = GAL.albums.reduce((n, a) => n + a.items.length, 0);
const G = '../image/gallery/';
const galName = it => it.src.replace(/\.jpg$/, '');
const galCap = (it, a) => a.name + '・' + it.date + '｜' + it.cap;
const galRange = a => { const d = a.items.map(i => i.date).sort(); const x = d[0], y = d[d.length - 1]; if (x === y) return x; return x.slice(0, 5) === y.slice(0, 5) && y.length > 4 ? x + '–' + y.slice(5) : x + '–' + y; };
/* 封面卡：前面是第一張，後面疊兩張（滑過會散開）；點封面開燈箱，連播這本相簿（其餘照片是隱藏連結，同一個 data-group） */
const galCard = (a, i, withTrip = false) => {
    const trip = withTrip && TRIP_LIST.find(t => t.album === a.id);
    const pic = (it, cls, lazy) => { const n = galName(it), [w, h] = GAL_SIZES[n]; return `<img class="${cls}" src="${G}480/${n}.webp"${w >= 960 && cls === 'cdp_front' ? ` srcset="${G}480/${n}.webp 480w, ${G}960/${n}.webp 960w" sizes="(max-width: 768px) 46vw, 24vw"` : ''} width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ''} decoding="async" alt="">`; };
    const [first, ...rest] = a.items, lazy = i > 3;
    const backs = rest.slice(0, 2).map((it, k) => pic(it, 'cdp_back cdp_b' + (k + 1), true)).reverse().join('');
    return `<li class="cdp_card" data-animate-in="up" style="--sf_delay:${(i % 4) * 0.08}s"><a class="fxlb cdp_cover" href="${G}${galName(first)}.webp" data-group="${a.id}" data-caption="${galCap(first, a)}" aria-label="打開相簿：${a.name}（${a.items.length} 張）"><span class="cdp_stack" aria-hidden="true">${backs}${pic(first, 'cdp_front', lazy)}<i class="cdp_count">${a.items.length}</i></span><span class="cdp_meta"><span class="cdp_name">${a.name}</span><span class="cdp_en ser ita">${a.en}</span><small>${a.items.length} 張・${galRange(a)}</small><b class="cdp_open">看相簿 →</b></span></a>${rest.map(it => `<a class="fxlb" hidden href="${G}${galName(it)}.webp" data-group="${a.id}" data-caption="${galCap(it, a)}"></a>`).join('')}${trip ? `<a class="cdp_trip" href="${tripFile(trip)}" aria-label="看這趟開團：${tripName(trip)}">看這趟開團 →</a>` : ''}</li>`;
};
/* ================= 首頁 ================= */
/* 前導動畫：從 40 m 浮上水面（只在首頁、每次開啟網站播一次；cd_common.js 控制） */
const INTRO = `
	<div class="cd_intro" role="dialog" aria-label="開場動畫">
		<div class="cd_intro_bub" aria-hidden="true">${(() => { let r = 7; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280; return Array.from({ length: 48 }, (_, i) => {
            const big = i % 9 === 0, x = (rnd() * 100).toFixed(1), sz = big ? 16 + rnd() * 14 : (i % 3 ? 3 + rnd() * 6 : 7 + rnd() * 8), d = rnd() * 3.2, t = (big ? 3.6 : 2.4) + rnd() * 1.8;
            return `<i class="${big ? 'is-big' : ''}" style="left:${x}%;width:${sz.toFixed(0)}px;height:${sz.toFixed(0)}px;animation-delay:${d.toFixed(2)}s;animation-duration:${t.toFixed(2)}s"></i>`;
        }).join(''); })()}</div>
		<div class="cd_intro_in" aria-hidden="true">
			<p class="cd_intro_depth"><b>40.0</b> m</p>
			<p class="cd_intro_name">${[...'Cindy Liao'].map((ch, i) => `<span style="--i:${i}">${ch === ' ' ? '&nbsp;' : ch}</span>`).join('')}</p>
			<p class="cd_intro_sub">一起在海裡，吐第一顆泡泡。</p>
			<p class="cd_intro_tag">PADI 水肺潛水教練・綠島 × 國內外潛旅</p>
		</div>
		<i class="cd_intro_bar" aria-hidden="true"></i>
		<button class="cd_intro_skip" type="button">略過 →</button>
	</div>
`;
const index = {
    file: 'index.html', css: 'cd_index.css', js: 'cd_index.js',
    title: 'Cindy Liao｜綠島潛水教練・國內外潛旅・里洛泡泡基地',
    desc: 'PADI 水肺潛水教練 Cindy Liao，里洛泡泡基地創辦人。綠島證照課程、體驗潛水，以及馬爾地夫、菲律賓、澎湖南方四島、科摩多等國內外潛旅。',
    preload: '<link rel="preload" as="image" href="../image/cindy/c_wreck_freedive.webp" fetchpriority="high">',
    intro: true,
    before: INTRO,
    body: `
	<div class="key_words"><h2>綠島潛水</h2><h3>綠島潛水課程</h3><h3>綠島體驗潛水</h3><h4>PADI 潛水教練</h4><h4>海外潛水旅遊</h4><h5>澎湖南方四島潛水</h5><h5>馬爾地夫潛旅</h5></div>

	<section class="cdi_a" data-name="水面">
		<div class="cdi_a_wl" aria-hidden="true"></div>
		<div class="cdi_a01">
			<p>0 m・水面</p>
			<h1 data-animate-in="up">Cindy Liao</h1>
			<p class="cdi_a_sub" data-animate-in="up">PADI 水肺潛水教練・綠島 × 國內外潛旅</p>
			<a class="cdi_a_down" href="#cdi_b"><i>↓</i>往下捲，就是往下潛</a>
		</div>
	</section>

	<section class="cdi_b" id="cdi_b" data-name="主視覺">
		<div class="cd_wrap cdi_b01">
			<article class="cdi_b01_l">
				<div class="cd_eyebrow" data-animate-in="left">（PADI 水肺教練・里洛泡泡基地創辦人）</div>
				<h2 data-animate-in="left">一起在海裡，<br>吐第一顆泡泡。</h2>
				<a class="cdi_b_pill" href="${tripFile(NEXT_TRIP)}" data-animate-in="up"><b></b>下一團：${NEXT_TRIP.date} ${tripName(NEXT_TRIP)} →</a>
				<div class="cd_acts" data-animate-in="up"><a class="cd_btn" href="${tripFile(NEXT_TRIP)}">報名下一團<i>→</i></a><a class="cd_btn is-ghost" href="#cdi_e">看 2027 開團<i>↓</i></a></div>
			</article>
			<figure class="cdi_b01_r cd_ph" data-animate-in="fadeIn">${img('c_wreck_freedive', '(max-width: 768px) 90vw, 440px', 'anima_blur', ' fetchpriority="high" loading="eager"')}</figure>
			<div class="cdi_b_name" aria-hidden="true">Cindy Liao</div>
		</div>
		<a class="fxct_badge cdi_b_badge" href="#cdi_e" data-text="DIVE WITH CINDY • 往下潛 • DIVE WITH CINDY • 往下潛 • " aria-label="看下一班潛旅"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></a>
	</section>

	<section class="cd_sec cdi_e" id="cdi_e" data-name="2027 開團">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left"><i>(01)</i>開團中</div>
			<h2 class="cd_h2" data-animate-in="left">2027 開團中的國內外潛旅</h2>
			<p class="cd_note">日期來自 Cindy 的 IG 貼文；行程、費用、名額請用 <a href="${LINE}" ${ext}>LINE 詢問</a>。點卡片看每一團。</p>
			<ul class="cdt_b01 cdi_e02">${TRIP_LIST.map(t => tripCard(t, '(max-width: 768px) 92vw, 46vw')).join('')}
			</ul>
			<div class="cd_ctarow"><p>沒看到想去的地方？告訴 Cindy 你想潛哪裡，也可以客製化行程。</p><a class="cd_btn is-ghost" href="${LINE}" ${ext}>LINE 問 Cindy（潛旅）<i>↗</i></a></div>
		</div>
	</section>

	<div class="cd_mq" aria-hidden="true"><div>Green Island / Maldives / Bohol / Malapascua / Komodo / Penghu / Dive with Cindy / Green Island / Maldives / Bohol / Malapascua / Komodo / Penghu / Dive with Cindy / </div></div>

	<section class="cd_sec cdi_c fxtf_a" data-name="自我介紹">
		<div class="cd_wrap">
			<div class="cd_eyebrow"><i>(02)</i>關於 Cindy</div>
			<p class="fxtf_text">本來應該披上白袍成為醫生，但從小熱愛野生動物保育的我，選了一條截然不同的路。2021 年在綠島生根，2022 年成為 PADI 水肺潛水教練。如何安全地把每個學生交給大海，是我念茲在茲的事。</p>
			<a class="cdi_c_more" href="about.html">認識 Cindy →</a><a class="cdi_c_more" href="${IG_C}" ${ext}>IG @cozycindyyy ↗</a>
		</div>
	</section>


	<section class="cd_sec cdi_f fxzc_a" data-name="潛過的海">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left"><i>(03)</i>潛過的海</div>
			<h2 class="cd_h2" data-animate-in="left">去過，也會再帶你去的海</h2>
			<ul class="fxzc_a01 cdi_f_track" aria-label="潛過的海（自動輪播，滑鼠移上去會暫停）">
				<li><a href="trips.html">${img('c_manta', '(max-width: 480px) 80vw, (max-width: 1024px) 42vw, 24vw')}<div class="fxzc_cap"><small>Daughter of the sea・2026/08</small><h5>和魟魚群一起</h5></div></a></li>
				<li><a href="trips.html">${img('c_lilo_wreck', '(max-width: 480px) 80vw, (max-width: 1024px) 42vw, 24vw')}<div class="fxzc_cap"><small>Penghu・2026/08</small><h5>沉船「里洛泡泡號」</h5></div></a></li>
				<li><a href="trips.html">${img('c_panglao', '(max-width: 480px) 80vw, (max-width: 1024px) 42vw, 24vw')}<div class="fxzc_cap"><small>Panglao, Bohol・2026/04</small><h5>薄荷島<wbr>岩壁自由潛</h5></div></a></li>
				<li><a href="trips.html">${img('c_jacks', '(max-width: 480px) 80vw, (max-width: 1024px) 42vw, 24vw')}<div class="fxzc_cap"><small>Philippines・2026/04</small><h5>傑克魚風暴</h5></div></a></li>
				<li><a href="trips.html">${img('c_maldives_sand', '(max-width: 480px) 80vw, (max-width: 1024px) 42vw, 24vw')}<div class="fxzc_cap"><small>Central Maldives・2025/11</small><h5>中馬爾地夫<wbr>護士鯊</h5></div></a></li>
				<li><a href="course.html">${img('c_gi_wreck', '(max-width: 480px) 80vw, (max-width: 1024px) 42vw, 24vw')}<div class="fxzc_cap"><small>Green Island</small><h5>綠島<wbr>飛馬號沉船</h5></div></a></li>
			</ul>
			<div class="cdi_f_nav"><button type="button" class="cdi_f_prev" aria-label="上一張">←</button><button type="button" class="cdi_f_next" aria-label="下一張">→</button></div>
		</div>
	</section>

	<section class="cd_sec cdi_g" data-name="潛旅服務">
		<div class="cd_wrap">
			<div class="cd_panel" data-animate-in="up">
				<div class="cd_eyebrow"><i>(04)</i>潛旅服務</div>
				<h2 class="cd_h2">從報名到回國，她都在</h2>
				<ol class="cd_lead">
					<li><i>01</i><h3>國內外潛旅</h3><p>綠島、澎湖到馬爾地夫、菲律賓、印尼，每年固定開團。</p></li>
					<li><i>02</i><h3>客製化行程</h3><p>想去的海、想看的生物、適合的程度，一起排出你的行程。</p></li>
					<li><i>03</i><h3>中英文服務</h3><p>主持全英文潛水節目的 Cindy，和各地潛店、船家都能直接溝通。</p></li>
					<li><i>04</i><h3>水下攝影</h3><p>在水下幫你記錄，回來就有照片和影片。</p></li>
					<li><i>05</i><h3>代訂交通住宿</h3><p>綠島的住宿、機車、船票可以一起代訂。</p></li>
					<li><i>06</i><h3>LINE 直接問 Cindy</h3><p>潛旅報名與詢問都用 Cindy 的 LINE（@476lqjiz），費用、名額、行程一次問清楚。</p></li>
				</ol>
			</div>
		</div>
	</section>

	<section class="cd_sec cdi_h fxlr_a" data-name="Let's Go Diving">
		<div class="cd_wrap cdi_h01">
			<article class="cdi_h01_l">
				<div class="cd_eyebrow"><i>(05)</i>節目主持</div>
				<h2 class="fxlr_text" data-line-reveal>全英文潛水節目《Let's Go Diving》第一季、第二季女主持人</h2>
				<p class="cdi_h_sub" data-animate-in="up">2024 年主持第一季，2026 年回到錄音室和船上拍第二季。</p>
				${PARTNERS}
				<div class="cd_acts" data-animate-in="up"><a class="cd_btn" href="${LINE}" ${ext}>LINE 合作洽詢<i>↗</i></a><a class="cd_btn is-ghost" href="${IG_C}" ${ext}>IG @cozycindyyy<i>↗</i></a></div>
			</article>
			<div class="cdi_h01_r">
				<figure class="cd_ph cdi_h_img1" data-animate-in="fadeIn">${img('c_studio', '(max-width: 768px) 90vw, 40vw', 'anima_blur')}</figure>
				<figure class="cd_ph cdi_h_img2" data-animate-in="fadeIn">${img('c_show', '(max-width: 768px) 60vw, 22vw', 'anima_blur')}</figure>
			</div>
		</div>
	</section>

	<section class="cd_sec cdi_i cd_deep" data-name="虎鯨" hidden><!-- 虎鯨照片和文字補齊前先藏起來，拿掉 hidden 就會出現 -->
		<div class="cd_wrap cdi_i01">
			<div class="cd_ph is-empty cdi_i01_l" data-animate-in="fadeIn"><span class="cd_tag">虎鯨照片（待補）</span></div>
			<div class="cdi_i01_r">
				<div class="cd_eyebrow" data-animate-in="right"><i>(06)</i>Cindy 最愛的海洋生物</div>
				<h2 class="cd_h2" data-animate-in="right"><span class="cd_s">虎鯨，是她一直在追、</span><span class="cd_s">也一直在研究</span><span class="cd_s">的海洋生物</span></h2>
				<p class="cdi_i_lede" data-animate-in="up">從小熱愛野生動物保育的 Cindy，對虎鯨有特別的熱愛。</p>
				<ol class="cdi_i02">
					<li data-animate-in="up"><i>01</i><div><h3>觀察紀錄</h3><p>她看過、記錄過的虎鯨。</p></div></li>
					<li data-animate-in="up"><i>02</i><div><h3>保育觀念</h3><p>鯨豚擱淺時先打 118 通報海巡，氣孔朝上、不要直接潑水。這些觀念 Cindy 常在 IG 分享。</p></div></li>
					<li data-animate-in="up"><i>03</i><div><h3>研究與分享</h3><p>她寫的文章、講座和研究分享。</p></div></li>
				</ol>
			</div>
		</div>
	</section>

	<section class="cd_sec cdi_j cd_deep fxcu_a" data-name="年資與經歷">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left"><i>(07)</i>年資與經歷</div>
			<h2 class="cd_h2" data-animate-in="left">這些年，她在海裡累積的</h2>
			<ul class="fxcu_a01">
				<li data-animate-in="up"><div class="cdi_j_n"><b class="fxcu_num" data-to="4" data-suffix="+">4+</b><small>年</small></div><h5>PADI 教練</h5><p>2022 年成為 PADI 水肺潛水教練，2021 年起在綠島生根。</p></li>
				<li data-animate-in="up"><div class="cdi_j_n"><b class="fxcu_num" data-to="6" data-suffix="+">6+</b><small>個</small></div><h5>潛水國家</h5><p>菲律賓、馬來西亞（西巴丹）、馬爾地夫、墨西哥、帛琉、印尼…</p></li>
				<li data-animate-in="up"><div class="cdi_j_n"><b class="fxcu_num" data-to="2">2</b><small>季</small></div><h5>節目主持</h5><p>全英文潛水節目《Let's Go Diving》。</p></li>
				<li data-animate-in="up"><div class="cdi_j_n"><b class="fxcu_num" data-to="3">3</b><small>個</small></div><h5>品牌大使</h5><p>TRUDIVE、INSTA360、CREST。</p></li>
			</ul>
					</div>
	</section>

	<section class="cd_sec cdi_k cd_deep" data-name="潛旅日誌">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left"><i>(08)</i>潛旅日誌</div>
			<h2 class="cd_h2" data-animate-in="left">每一趟回來寫下的</h2>
			<ul class="cdi_k01">
				<li data-animate-in="up"><a href="https://www.instagram.com/p/DgcIkgPkfxx/" ${ext}><figure class="cd_ph">${img('c_komodo_pink', '(max-width: 768px) 90vw, 30vw')}</figure><small>2026/12・Instagram</small><h3>Komodo is all shades of pink<i class="ser ita">Komodo</i></h3></a></li>
				<li data-animate-in="up"><a href="https://www.instagram.com/p/Dd6WgLgiZPM/" ${ext}><figure class="cd_ph">${img('c_bali', '(max-width: 768px) 90vw, 30vw')}</figure><small>2026/09・Instagram</small><h3>Bali in my nutshell<i class="ser ita">Bali</i></h3></a></li>
				<li data-animate-in="up"><a href="https://www.instagram.com/reel/DfmT3QATVy_/" ${ext}><figure class="cd_ph">${img('c_dogtooth', '(max-width: 768px) 90vw, 30vw')}</figure><small>2026/11・里洛泡泡基地</small><h3>魚群獵食秀：梳齒大哥開吃<i class="ser ita">Feeding frenzy</i></h3></a></li>
			</ul>
		</div>
	</section>

	<section class="cd_sec cdi_n cd_deep" data-name="相簿">
		<div class="cd_wrap">
			<div class="cdi_n_head">
				<div>
					<div class="cd_eyebrow" data-animate-in="left"><i>(09)</i>相簿</div>
					<h2 class="cd_h2" data-animate-in="left">每一片海，都收在相簿裡</h2>
				</div>
				<a class="cd_btn is-ghost" href="gallery.html" data-animate-in="right">看全部 ${GAL.albums.length} 本相簿<i>→</i></a>
			</div>
			<ul class="cdp_cards cdi_n01">${['komodo', 'philippines', 'maldives', 'taiwan'].map(id => GAL.albums.find(a => a.id === id)).map((a, i) => galCard(a, i)).join('\n\t\t\t\t')}
			</ul>
		</div>
	</section>

	<section class="cd_sec cdi_l cd_deep" data-name="綠島課程">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left"><i>(10)</i>也在綠島教潛水</div>
			<h2 class="cd_h2" data-animate-in="left"><span class="cd_s">想先考證照，</span><span class="cd_s">可以來綠島</span></h2>
			<p class="cdi_l_lede" data-animate-in="up">每年 3–10 月在綠島。潛到那個深度，那堂課就會亮起來。</p>
			${coursesHTML('cdi_course', false)}
			<div class="cd_ctarow"><p>綠島課程用里洛泡泡基地 LINE 報名，加入送 200 元優惠券。</p><a class="cd_btn" href="${LINE_L}" ${ext}>LINE 報名綠島課程<i>↗</i></a><a class="cd_btn is-ghost" href="${IG_L}" ${ext}>IG @lilo.bubble.base<i>↗</i></a><a class="cd_btn is-ghost" href="course.html">看綠島課程<i>→</i></a></div>
		</div>
	</section>

	<section class="cd_sec cdi_m cd_deep" data-name="報名">
		<div class="cd_wrap cdi_m01">
			<div><div class="cd_eyebrow">LINE 報名</div><h2 class="cd_h2">有想潛的海？<br>直接問 Cindy。</h2><p class="cdi_m_sub">潛旅、合作都用 Cindy 的 LINE（@476lqjiz），也可以 <a href="${IG_C}" ${ext}>IG @cozycindyyy</a> 私訊。想在綠島上課，請用 <a href="${LINE_L}" ${ext}>里洛泡泡基地 LINE</a>，加入送 200 元優惠券。</p></div>
			<div class="fxmg_zone"><a href="${LINE}" ${ext} class="fxmg_btn"><span>LINE<br>問 Cindy</span></a></div>
		</div>
	</section>`
};

/* ================= 國內外潛旅（開團總覽；開團卡片來自 TRIP_LIST，下面 CARDS 是已回來的） ================= */
const CARDS = [
    ['back', 'c_komodo_hat', '已回來', '印尼・科摩多', 'Komodo', '2026/12'],
    ['back', 'c_malapascua', '已回來', '菲律賓・馬拉帕斯卡', 'Malapascua', '2026/10'],
    ['back', 'c_bali', '已回來', '印尼・峇里島', 'Bali', '2026/09'],
    ['back', 'c_panglao', '已回來', '菲律賓・薄荷島', 'Panglao, Bohol', '2026/04'],
    ['back', 'c_maldives_boat', '已回來', '中馬爾地夫・船宿', 'Central Maldives', '2025/11・八天七夜'],
    ['back', 'c_mexico', '已回來', '墨西哥', 'Mexico', '2024'],
];
const trips = {
    file: 'trips.html', css: 'cd_trips.css', js: 'cd_pages.js',
    title: '國內外潛旅｜Cindy Liao・里洛泡泡基地',
    desc: '跟 Cindy 去潛水：2027 馬爾地夫深南線、菲律賓媽媽島、澎湖南方四島、印尼科摩多。中英文服務、客製化行程、水下攝影。',
    body: `
	<section class="cd_phead cdt_a" data-name="國內外潛旅">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left"><i>Dive Trips</i>國內外潛旅</div>
			<h1 data-animate-in="left">跟 Cindy<br>去潛水</h1>
			<p class="cd_lede" data-animate-in="up">國內、國外的開團和已經回來的潛旅都在這裡，點開團卡片看每一團。2027 的日期來自 Cindy 的 IG 貼文，行程、費用、名額請用 LINE 詢問。</p>
		</div>
	</section>

	<section class="cd_sec cdt_b" data-name="所有潛旅">
		<div class="cd_wrap">
			<div class="cd_panel" data-animate-in="up">
				<div class="cdt_chips" role="group" aria-label="篩選潛旅"><button class="cdt_chip is-on" type="button" data-f="all" aria-pressed="true">全部</button><button class="cdt_chip" type="button" data-f="open" aria-pressed="false">2027 開團</button><button class="cdt_chip" type="button" data-f="back" aria-pressed="false">已回來</button><button class="cdt_chip" type="button" data-f="domestic" aria-pressed="false">國內</button><button class="cdt_chip" type="button" data-f="abroad" aria-pressed="false">國外</button></div>
				<ul class="cdt_b01">${TRIP_LIST.map(t => tripCard(t, '(max-width: 768px) 90vw, (max-width: 1024px) 45vw, 30vw')).join('')}${CARDS.map(c => `
					<li class="cdt_card" data-k="${c[0]} abroad"><a href="${c[0] === 'open' ? LINE : IG_C}" ${ext}><figure class="cd_ph">${img(c[1], '(max-width: 768px) 90vw, (max-width: 1024px) 45vw, 30vw')}<span class="cdt_go">${c[0] === 'open' ? 'LINE 問 Cindy ↗' : '看 IG ↗'}</span></figure><span class="cd_st${c[0] === 'open' ? ' is-hot' : ''}">${c[2]}</span><h3>${c[3]}<i class="ser ita">${c[4]}</i></h3><p>${c[5]}</p></a></li>`).join('')}
				</ul>
				<div class="cd_ctarow"><p>沒看到想去的地方？告訴 Cindy 你想潛哪裡，可以客製化行程。</p><a class="cd_btn is-ghost" href="${LINE}" ${ext}>LINE 問 Cindy（潛旅）<i>↗</i></a></div>
			</div>
		</div>
	</section>

	<section class="cd_sec cdt_c" data-name="里洛泡泡號">
		<div class="cd_wrap cdt_c01">
			<figure class="cd_ph cdt_c01_l" data-animate-in="fadeIn">${img('c_lilo_wreck', '(max-width: 992px) 90vw, 40vw', 'anima_blur')}</figure>
			<article class="cdt_c01_r fxlr_a">
				<div class="cd_eyebrow" data-animate-in="right">澎湖南方四島・2026/08</div>
				<h2 class="fxlr_text" data-line-reveal>「只有70秒！指北針對180，眼睛看150！下！」</h2>
				<p data-animate-in="up">南方四島流強、能見度低，要照船長的指令才能精準落在船體上。我們是第一組下到這艘漁船的潛水員，所以沉船用我們的名字命名為「里洛泡泡號」。2027 年 5 月，南方四島團再開。</p>
			</article>
		</div>
	</section>

	<section class="cd_sec cdt_d" data-name="怎麼報名">
		<div class="cd_wrap">
			<div class="cd_panel" data-animate-in="up">
				<div class="cd_eyebrow">怎麼報名</div>
				<h2 class="cd_h2">三個步驟，就能出發</h2>
				<ol class="cd_lead">
					<li><i>01</i><h3>LINE 選一團</h3><p>加入 Cindy 的 LINE（@476lqjiz），告訴她你想去哪一團。</p></li>
					<li><i>02</i><h3>確認證照和名額</h3><p>Cindy 會確認你的證照等級、潛水支數和剩下的名額。</p></li>
					<li><i>03</i><h3>行前說明</h3><p>出發前一起對行程、裝備和機票住宿。</p></li>
				</ol>
			</div>
		</div>
	</section>

	<section class="cd_sec cdt_e fxdt_a" data-name="常見問題">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left">常見問題</div>
			<h2 class="cd_h2" data-animate-in="left">出發前常被問的事</h2>
			<div class="fxdt_group" data-single>
				<details class="fxdt"><summary>需要什麼證照才能報名？</summary><div class="fxdt_body"><p>每一團不同，例如南方四島流強、能見度低，適合有經驗的潛水員。請 Cindy 補上各團的證照等級和建議支數。</p></div></details>
				<details class="fxdt"><summary>費用多少？包含什麼？</summary><div class="fxdt_body"><p>費用請用 <a href="${LINE}" ${ext}>LINE 詢問</a>，各團費用與名額不同。</p></div></details>
				<details class="fxdt"><summary>英文不好也可以參加嗎？</summary><div class="fxdt_body"><p>可以。里洛泡泡基地提供中英文服務，和當地潛店、船家的溝通由 Cindy 處理。</p></div></details>
				<details class="fxdt"><summary>可以客製化行程嗎？</summary><div class="fxdt_body"><p>可以，告訴 Cindy 你想去的海和時間。</p></div></details>
			</div>
		</div>
	</section>`
};

/* ================= 關於 ================= */
const about = {
    file: 'about.html', css: 'cd_about.css', js: 'cd_pages.js',
    title: '關於 Cindy｜PADI 水肺潛水教練・里洛泡泡基地創辦人',
    desc: 'Cindy Liao：PADI 水肺潛水教練、全英文潛水節目《Let\'s Go Diving》主持人、TRUDIVE 品牌大使，和 Dan 教練一起創立里洛泡泡基地。',
    body: `
	<section class="cd_phead cda_a" data-name="關於 Cindy">
		<div class="cd_wrap cda_a01">
			<article>
				<div class="cd_eyebrow" data-animate-in="left">PADI 水肺潛水教練・里洛泡泡基地創辦人・hanami_tw 創辦人兼設計師</div>
				<h1 data-animate-in="left">嗨，我是 Cindy<em>a.k.a. Cindy Baby</em></h1>
				<p class="cd_lede" data-animate-in="up">本來應該照著規劃好的人生披上白袍、成為醫生，但從小熱愛野生動物保育，選了一條截然不同的路。如果你發現一隻沒看過的魚，我會比你還急著找出牠的品種。</p>
				<div class="cd_acts" data-animate-in="up"><a class="cd_btn" href="trips.html">看開團行程<i>→</i></a><a class="cd_btn is-ghost" href="${LINE}" ${ext}>LINE 問 Cindy（潛旅）<i>↗</i></a><a class="cd_btn is-ghost" href="${IG_C}" ${ext}>IG @cozycindyyy<i>↗</i></a></div>
			</article>
			<figure class="cd_ph cda_a01_r" data-animate-in="fadeIn">${img('c_camera', '(max-width: 992px) 90vw, 36vw', 'anima_blur')}</figure>
		</div>
	</section>

	<section class="cd_sec cda_b fxlr_a" data-name="珍・古德">
		<div class="cd_wrap">
			<div class="cd_eyebrow">我始終相信</div>
			<p class="fxlr_text cda_b_q" data-line-reveal>Only if we understand, will we care. Only if we care, will we help. Only if we help, shall all be saved.</p>
			<p class="cd_note">— Jane Goodall</p>
			<figure class="cd_ph cda_b01" data-animate-in="fadeIn">${img('c_dolphin', '(max-width: 1100px) 90vw, 1000px', 'anima_blur')}</figure>
		</div>
	</section>

	<section class="cd_sec cda_c fxtm_a" data-name="個人經歷">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left">個人經歷</div>
			<h2 class="cd_h2" data-animate-in="left">從綠島開始</h2>
			<ol class="fxtm_list">
				<i class="fxtm_line" aria-hidden="true"><i></i></i>
				<li><b>2021</b><div><h5>開始在綠島生根</h5><p>搬到綠島，開始每天下水的生活。</p></div></li>
				<li><b>2022</b><div><h5>成為 PADI 水肺潛水教練</h5><p>開始教學生，把每個學生安全地交給大海。</p></div></li>
				<li><b>2024</b><div><h5>《Let's Go Diving》第一季女主持人</h5><p>擔任全英文潛水節目的女主持人。</p></div></li>
				<li><b>2025</b><div><h5>三個品牌的大使</h5><p>擔任 INSTA360 推廣大使、TRUDIVE 品牌大使、CREST 品牌大使；同一年和 Dan 教練成立里洛泡泡基地。</p></div></li>
				<li><b>2026</b><div><h5>《Let's Go Diving》第二季女主持人</h5><p>再次擔任全英文潛水節目的女主持人。</p></div></li>
			</ol>
			<p class="cda_c_note" data-animate-in="up">期間旅行至菲律賓（薄荷島、媽媽島、PG 島）、馬來西亞（西巴丹）、馬爾地夫、墨西哥、帛琉⋯等地，只為帶給學生更棒的潛旅體驗。</p>
			<div class="cda_c_partner" data-animate-in="up">${PARTNERS}<a class="cd_btn is-ghost" href="${LINE}" ${ext}>LINE 合作洽詢<i>↗</i></a></div>
		</div>
	</section>

	<section class="cd_sec cda_d cd_deep fxtf_a" data-name="教學理念">
		<div class="cd_wrap">
			<div class="cd_eyebrow"><i>Core Values</i>教學理念</div>
			<h2 class="cd_h2 cda_d_h">安全探索，快樂吸氣，溫柔守護</h2>
			<p class="fxtf_text">「安全絕對是底線，那快樂就會是無限。」一切以安全為第一優先，一步步替學生建立心理素質、了解如何應對風險。我喜歡正面鼓勵，同時超級有耐心，畢竟每個人的步調本就不同。</p>
			<ul class="cda_d01">
				<li data-animate-in="up"><i>01</i><h3>站在學生的角度</h3><p>我會站在學生角度思考，用更簡單的方式幫助學生理解。</p></li>
				<li data-animate-in="up"><i>02</i><h3>輕鬆但不隨便</h3><p>上課輕鬆但不隨便，標準嚴格但不困難。</p></li>
				<li data-animate-in="up"><i>03</i><h3>不是一場考試</h3><p>學潛水時別把它當作一項考試，這個過程是在教你認識及保護大海。以這個心態學習時，一切就會變得很簡單。</p></li>
			</ul>
			<blockquote class="cda_d_q" data-animate-in="up">我相信潛水不只是一張執照，<br>更是開啟地球 70% <span style="white-space: nowrap">快樂能量的鑰匙！</span></blockquote>
		</div>
	</section>

	<section class="cd_sec cda_e cd_deep" data-name="里洛泡泡基地">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left">LILO BUBBLE BASE</div>
			<h2 class="cd_h2" data-animate-in="left">里洛泡泡基地</h2>
			<p class="cda_e_lede" data-animate-in="up">由兩位 PADI 水肺教練在 Instagram 創立，想把更多潛水、海洋、生物的小知識傳遞給大家。</p>
			<div class="cda_e_val" data-animate-in="up"><b>品牌理念</b><p>在我們心中，不論男女老少、怕不怕水、會不會游泳，只要有心，都有「淺力」潛入大海，探索地球剩下 70% 的蔚藍。我們的目標是陪伴每個你／妳克服恐懼，一起認識大海、了解大海、保護大海。</p></div>
			<ul class="cda_e01">
				<li data-animate-in="up"><figure class="cd_ph">${img('c_team', '(max-width: 768px) 90vw, 45vw')}</figure><h3>Cindy & Dan</h3><p>一起認識大海、了解大海、保護大海。</p></li>
				<li data-animate-in="up"><figure class="cd_ph">${img('c_dan_gear', '(max-width: 768px) 90vw, 45vw')}</figure><h3>Dan 教練</h3><p>前竹科工程師，2023 年成為 PADI 教練，喜歡水下攝影，2026 年取得 DPV 水中推進器教練證。</p></li>
			</ul>
			<div class="cd_ctarow"><a class="cd_btn is-ghost" href="${IG_L}" ${ext}>看里洛泡泡基地 IG<i>↗</i></a></div>
		</div>
	</section>

	<section class="cd_sec cda_f cd_deep" data-name="潛過的海">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left">潛過的海</div>
			<h2 class="cd_h2" data-animate-in="left">去過，也會再帶你去</h2>
			<ul class="cda_f01">
				<li><a href="trips.html">菲律賓<span class="ser ita">Bohol・Malapascua・Puerto Galera</span></a></li>
				<li><a href="trips.html">印尼<span class="ser ita">Bali・Komodo</span></a></li>
				<li><a href="trips.html">馬爾地夫<span class="ser ita">Maldives</span></a></li>
				<li><a href="trips.html">馬來西亞<span class="ser ita">Sipadan</span></a></li>
				<li><a href="trips.html">墨西哥・帛琉<span class="ser ita">Mexico・Palau</span></a></li>
				<li><a href="course.html">綠島・澎湖<span class="ser ita">Taiwan</span></a></li>
			</ul>
		</div>
	</section>`
};

/* ================= 綠島課程 ================= */
const course = {
    file: 'course.html', css: 'cd_course.css', js: 'cd_pages.js', lilo: true,
    title: '綠島潛水課程｜體驗潛水・OW・AOW｜里洛泡泡基地',
    desc: '每年 3–10 月在綠島：水肺潛水證照課程、旅遊潛水（岸潛／船潛）、體驗潛水、包船行程，以及住宿、機車、船票代訂。',
    body: `
	<section class="cd_phead cdg_a" data-name="綠島課程">
		<div class="cd_wrap cdg_a01">
			<article>
				<div class="cd_eyebrow" data-animate-in="left"><i>Green Island</i>綠島課程</div>
				<h1 data-animate-in="left"><span class="cd_s">想先考證照，</span><span class="cd_s">可以來綠島</span></h1>
				<p class="cd_lede" data-animate-in="up">每年 3–10 月，里洛泡泡基地在綠島。往下捲，潛到哪一堂課，那堂課就會亮起來。</p>
			</article>
			<figure class="cd_ph cdg_a01_r" data-animate-in="fadeIn">${img('c_boatdive', '(max-width: 992px) 90vw, 50vw', 'anima_blur')}</figure>
		</div>
	</section>

	<section class="cd_sec cdg_b" data-name="我們在綠島提供">
		<div class="cd_wrap">
			<div class="cd_panel" data-animate-in="up">
				<div class="cd_eyebrow">我們在綠島提供</div>
				<h2 class="cd_h2">岸潛、船潛，到住宿船票</h2>
				<ol class="cd_lead">
					<li><i>01</i><h3>水肺潛水證照課程</h3><p>OW、AOW 等 PADI 證照課程。</p></li>
					<li><i>02</i><h3>體驗潛水</h3><p>不用證照，第一次下水。</p></li>
					<li><i>03</i><h3>旅遊潛水</h3><p>岸潛、船潛都有。</p></li>
					<li><i>04</i><h3>包船行程</h3><p>一群人一起包船出海。</p></li>
					<li><i>05</i><h3>住宿・機車・船票代訂</h3><p>到綠島的交通與住宿一起處理。</p></li>
					<li><i>06</i><h3>中英文服務</h3><p>外國朋友也可以來上課。</p></li>
				</ol>
			</div>
		</div>
	</section>

	<section class="cd_sec cdg_c" data-name="三堂課">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left">三堂課</div>
			<h2 class="cd_h2" data-animate-in="left">潛到哪裡，就亮到哪裡</h2>
			${coursesHTML('cdg_course', false)}
			<div class="cd_ctarow cdg_c_cta" data-animate-in="up"><p>三堂課都用里洛泡泡基地 LINE（@lilobubble）報名，加入送 200 元優惠券。</p><a class="cd_btn" href="${LINE_L}" ${ext}>LINE 報名綠島課程<i>↗</i></a></div>
		</div>
	</section>

	<section class="cd_sec cdg_d cd_deep" data-name="飛馬號沉船">
		<div class="cd_wrap cdg_d01">
			<article class="fxlr_a">
				<div class="cd_eyebrow" data-animate-in="left">綠島潛點介紹</div>
				<h2 class="fxlr_text" data-line-reveal>綠島海底，藏著一座失落之城</h2>
				<p data-animate-in="up">1992 年，一艘載滿玉米、花生的巴拿馬籍貨輪在綠島滾水鼻觸礁沉沒。176 公尺長的飛馬號從此靜靜沉睡在海底，螺旋槳、船錨、鎖鏈都還完整，旁邊就是綠島海底溫泉，礁石間不斷冒出溫泉和泡泡。</p>
			</article>
			<figure class="cd_ph cdg_d03" data-animate-in="fadeIn">${img('c_gi_wreck', '(max-width: 992px) 90vw, 30vw', 'anima_blur')}</figure>
			<ul class="cdg_d02">
				<li data-animate-in="up"><b class="ser ita">1992</b><span>觸礁沉沒</span></li>
				<li data-animate-in="up"><b class="ser ita">176 m</b><span>船身長度</span></li>
				<li data-animate-in="up"><b class="ser ita">34 年</b><span>沉睡至今</span></li>
			</ul>
		</div>
	</section>

	<section class="cd_sec cdg_e cd_deep fxdt_a" data-name="上課前">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left">上課前</div>
			<h2 class="cd_h2" data-animate-in="left">費用和上課方式</h2>
			${faqCourse}
			<div class="cd_ctarow"><p>想約上課時間，直接問 Cindy。</p><a class="cd_btn" href="${LINE_L}" ${ext}>LINE 報名綠島課程<i>↗</i></a><a class="cd_btn is-ghost" href="trips.html">看國內外潛旅<i>→</i></a></div>
		</div>
	</section>`
};

const gallery = {
    file: 'gallery.html', css: 'cd_gallery.css', js: 'cd_pages.js',
    title: '相簿｜Cindy Liao・里洛泡泡基地',
    desc: 'Cindy 的潛水相簿：印尼科摩多、菲律賓、峇里島、馬爾地夫、綠島、澎湖，還有水下瞬間與節目幕後。',
    body: `
	<section class="cd_phead cdp_a" data-name="相簿">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left"><i>Gallery</i>相簿</div>
			<h1 data-animate-in="left">潛過的海，<br>都在這裡</h1>
			<p class="cd_lede" data-animate-in="up">${GAL.albums.length} 本相簿、${galCount} 張照片，來自 Cindy 和里洛泡泡基地的 IG。點相簿封面就會全螢幕播放，左右滑動看下一張。</p>
		</div>
	</section>

	<section class="cd_sec cdp_b" data-name="所有照片">
		<div class="cd_wrap">
			<ul class="cdp_cards">${GAL.albums.map((a, i) => galCard(a, i, true)).join('\n\t\t\t\t')}
			</ul>
			<div class="cd_ctarow"><p>想把自己的照片也放進來？跟 Cindy 去潛一趟。</p><a class="cd_btn" href="trips.html">看開團行程<i>→</i></a><a class="cd_btn is-ghost" href="${LINE}" ${ext}>LINE 問 Cindy（潛旅）<i>↗</i></a></div>
		</div>
	</section>`
};

/* 斷行處理：標題、段落加 .fxor_text（防孤字）；已經被 text-fill / line-reveal 拆字的不加；固定詞不拆開 */
function fixWrap(html) {
    html = html.replace(/<(h1|h2|h3|h5|p|summary)(\s[^>]*)?>/g, (m, tag, attrs = '') => {
        if (/fxtf_text|data-line-reveal|fxor_text|cd_intro|cdi_a01|cd_note|aria-hidden/.test(attrs)) return m;
        attrs += tag === 'p' ? ' data-keep="4"' : ' data-keep="3"';
        if (/class="/.test(attrs)) return '<' + tag + attrs.replace(/class="/, 'class="fxor_text ') + '>';
        return '<' + tag + attrs + ' class="fxor_text">';
    });
    /* 這些詞不要被拆成兩行 */
    const KEEP = ["Let's Go Diving", 'PADI 水肺潛水教練', 'PADI 水肺教練', '里洛泡泡基地', '里洛泡泡號', 'Cindy Liao', 'LILO BUBBLE BASE', 'INSTA360', 'TRUDIVE', 'CREST'];
    return html.replace(/(<main[\s\S]*<\/footer>)/, (block) => block.replace(/>([^<]+)</g, (m, text) => {
        let t = text;
        for (const k of KEEP) t = t.split(k).join('\u0000' + k + '\u0001');
        return '>' + t.replace(/\u0000/g, '<span class="cd_nw">').replace(/\u0001/g, '</span>') + '<';
    }));
}


/* ================= 開團頁（所有開團共用這一個版型；內容來自 TRIP_LIST，樣式在 css/trip.css） ================= */
const ASK = `<a class="trip_ask" href="${LINE}" ${ext}>請用 LINE 詢問</a>`;
const tripWallItem = (t, name) => {
    if (name.startsWith('c:')) {
        const n = name.slice(2), [w, h] = SIZES[n];
        return `<li><a class="fxlb" href="../image/cindy/${n}.webp" data-group="trip-${t.slug}" data-caption="${tripName(t)}"><img src="../image/cindy/480/${n}.webp" width="${w}" height="${h}" loading="lazy" decoding="async" alt=""></a></li>`;
    }
    const it = GAL.albums.flatMap(a => a.items).find(x => galName(x) === name), [w, h] = GAL_SIZES[name];
    const cap = it ? it.date + '｜' + it.cap : tripName(t);
    return `<li><a class="fxlb" href="${G}${name}.webp" data-group="trip-${t.slug}" data-caption="${cap}"><img src="${G}480/${name}.webp" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${it ? it.cap : ''}"></a></li>`;
};
const tripList = (arr) => arr ? `<ul class="trip_dots">${arr.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>${ASK}</p>`;
const tripPage = (t) => ({
    file: tripFile(t), css: 'trip.css', js: 'cd_pages.js', bodyClass: 'trip trip--' + t.slug, og: t.cover,
    title: `${tripName(t)}｜${t.date} ${tripRegion(t)}團・Cindy Liao`,
    desc: `跟 Cindy 去${tripName(t)}：${t.date}，${tripRegion(t)}團。行程、費用、名額請用 LINE 問 Cindy（@476lqjiz）。`,
    body: `
	<section class="cd_phead trip_a" data-name="${t.name}">
		<div class="cd_wrap trip_a01">
			<article class="trip_a01_l">
				<div class="cd_eyebrow" data-animate-in="left"><i>${t.en}</i>${tripRegion(t)}團・開團中</div>
				<h1 data-animate-in="left">${t.name}${t.sub ? `<small>${t.sub}</small>` : ''}</h1>
				<dl class="trip_facts" data-animate-in="up">
					<div><dt>國內／國外</dt><dd>${tripRegion(t)}</dd></div>
					<div><dt>日期</dt><dd>${t.date}</dd></div>
					<div><dt>天數</dt><dd>${t.days || ASK}</dd></div>
					<div><dt>剩餘名額</dt><dd>${ASK}</dd></div>
				</dl>
				<div class="cd_acts" data-animate-in="up"><a class="cd_btn" href="${LINE}" ${ext}>LINE 問 Cindy 這一團<i>↗</i></a><a class="cd_btn is-ghost" href="#trip_f">看照片<i>↓</i></a></div>
			</article>
			<figure class="trip_hero" data-animate-in="fadeIn" role="img" aria-label="${tripName(t)}代表照片"></figure>
		</div>
	</section>

	<section class="cd_sec trip_b" data-name="為什麼去">
		<div class="cd_wrap trip_b01">
			<div>
				<div class="cd_eyebrow" data-animate-in="left"><i>(01)</i>為什麼去</div>
				${t.words ? `<blockquote class="trip_q" data-animate-in="up">${t.words.map(w => `<p>${w}</p>`).join('')}</blockquote>` : `<div class="trip_q is-empty" data-animate-in="up"><p>（Cindy 想對這一團說的話，待補）</p></div>`}
				<p class="cd_note">出處：${t.src}</p>
			</div>
			<div class="trip_b02" data-animate-in="up">
				<h3>會看到的生物</h3>${tripList(t.see)}
				<h3>潛點</h3>${tripList(t.sites)}
			</div>
		</div>
	</section>

	<section class="cd_sec trip_c" data-name="每日行程">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left"><i>(02)</i>每日行程</div>
			<h2 class="cd_h2" data-animate-in="left">每天怎麼潛</h2>
			<div class="trip_table" data-animate-in="up"><table>
				<thead><tr><th>天</th><th>潛水支數</th><th>潛點</th><th>住宿（船宿／陸宿）</th></tr></thead>
				<tbody><tr><td>${t.days || '每一天'}</td><td>${ASK}</td><td>${ASK}</td><td>${ASK}</td></tr></tbody>
			</table></div>
		</div>
	</section>

	<section class="cd_sec trip_d" data-name="適合誰">
		<div class="cd_wrap trip_d01">
			<div>
				<div class="cd_eyebrow" data-animate-in="left"><i>(03)</i>適合誰</div>
				<h2 class="cd_h2" data-animate-in="left">報名前先看證照</h2>
				${t.fit ? `<p class="trip_fit" data-animate-in="up">${t.fit}</p>` : ''}
			</div>
			<dl class="trip_facts is-col" data-animate-in="up">
				<div><dt>證照等級</dt><dd>${ASK}</dd></div>
				<div><dt>潛水支數</dt><dd>${ASK}</dd></div>
			</dl>
		</div>
	</section>

	<section class="cd_sec trip_e" data-name="費用">
		<div class="cd_wrap trip_d01">
			<div>
				<div class="cd_eyebrow" data-animate-in="left"><i>(04)</i>費用</div>
				<h2 class="cd_h2" data-animate-in="left">費用包含什麼</h2>
			</div>
			<dl class="trip_facts is-col" data-animate-in="up">
				<div><dt>費用</dt><dd>${ASK}</dd></div>
				<div><dt>包含</dt><dd>${ASK}</dd></div>
				<div><dt>不包含</dt><dd>${ASK}</dd></div>
			</dl>
		</div>
	</section>

	<section class="cd_sec trip_f cd_deep" id="trip_f" data-name="照片">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left"><i>(05)</i>照片</div>
			<h2 class="cd_h2" data-animate-in="left">Cindy 在這片海拍的</h2>
			<p class="cd_note">${t.wallNote}點照片可以放大。</p>
			<ul class="trip_wall">${t.wall.map(n => tripWallItem(t, n)).join('')}</ul>
			<div class="cd_ctarow"><a class="cd_btn is-ghost" href="gallery.html">看全部相簿<i>→</i></a></div>
		</div>
	</section>

	<section class="cd_sec trip_h cd_deep" data-name="報名">
		<div class="cd_wrap">
			<div class="cd_panel" data-animate-in="up">
				<div class="cd_eyebrow"><i>(06)</i>報名三步驟</div>
				<h2 class="cd_h2">三步驟，就能出發</h2>
				<ol class="cd_lead">
					<li><i>01</i><h3>LINE 問名額</h3><p>加 Cindy 的 LINE（@476lqjiz），說你想去${t.name}。</p></li>
					<li><i>02</i><h3>確認行程費用</h3><p>Cindy 會跟你確認行程、費用和你的證照等級。</p></li>
					<li><i>03</i><h3>付訂金</h3><p>確認後付訂金，名額就保留給你。</p></li>
				</ol>
				<div class="cd_ctarow"><a class="cd_btn" href="${LINE}" ${ext}>LINE 問 Cindy 這一團<i>↗</i></a></div>
			</div>
		</div>
	</section>

	<section class="cd_sec trip_i cd_deep" data-name="其他開團">
		<div class="cd_wrap">
			<div class="cd_eyebrow" data-animate-in="left"><i>(07)</i>其他開團</div>
			<h2 class="cd_h2" data-animate-in="left">也可以一起考慮</h2>
			<ul class="cdt_b01 trip_others">${TRIP_LIST.filter(x => x !== t).map(x => tripCard(x, '(max-width: 768px) 90vw, 30vw')).join('')}
			</ul>
			<div class="cd_ctarow"><a class="cd_btn is-ghost" href="trips.html">看全部國內外潛旅<i>→</i></a></div>
		</div>
	</section>`
});
const TRIP_PAGES = TRIP_LIST.map(tripPage);

for (const p of [index, trips, about, course, gallery, ...TRIP_PAGES]) {
    const html = head(p) + header(p.file) + (p.before || "") + `
<main class="hs_box" id="main">
${p.body}
</main>

` + footer(p);
    fs.writeFileSync(path.join(ROOT, 'html', p.file), fixWrap(html).split("</span><span class=\"cd_s\">").join("</span><wbr><span class=\"cd_s\">").replace(/\r?\n/g, '\r\n'));
    console.log('wrote html/' + p.file);
}
