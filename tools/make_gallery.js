/* 相簿圖片產生器
 * 讀 tools/gallery.json → 從 ../images/ 裁切、壓縮到 image/gallery/（大圖 1600 寬 webp＋jpg、480/ 和 960/ 縮圖 webp）
 * 會把每張圖的寬高寫回 tools/gallery.sizes.json，給 render_pages.js 用（避免版面跳動）
 * 需要 sharp：npm i sharp（或用 NODE_PATH 指到裝了 sharp 的資料夾）
 * 用法：在 site/ 底下執行 node tools/make_gallery.js
 */
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, '..'), SRC = path.join(SITE, '..', 'images'), OUT = path.join(SITE, 'image', 'gallery');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'gallery.json'), 'utf8'));

(async () => {
    for (const d of ['', '480', '960']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
    const sizes = {};
    for (const a of data.albums) for (const it of a.items) {
        const name = it.src.replace(/\.jpg$/, '');
        const file = path.join(SRC, it.src), m = await sharp(file).metadata();
        const [t, b] = it.crop || [0, 0];
        const top = Math.round(m.height * t), h = Math.round(m.height * (1 - t - b));
        const base = () => sharp(file).extract({ left: 0, top, width: m.width, height: h });
        const big = Math.min(1600, m.width);
        await base().resize({ width: big }).jpeg({ quality: 84 }).toFile(path.join(OUT, name + '.jpg'));
        await base().resize({ width: big }).webp({ quality: 80 }).toFile(path.join(OUT, name + '.webp'));
        await base().resize({ width: 480 }).webp({ quality: 76 }).toFile(path.join(OUT, '480', name + '.webp'));
        if (m.width >= 960) await base().resize({ width: 960 }).webp({ quality: 78 }).toFile(path.join(OUT, '960', name + '.webp'));
        sizes[name] = [m.width, h];
        console.log(name, m.width + 'x' + h);
    }
    fs.writeFileSync(path.join(__dirname, 'gallery.sizes.json'), JSON.stringify(sizes, null, 1));
})();
