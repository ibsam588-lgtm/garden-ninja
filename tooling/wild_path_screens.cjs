/**
 * Render Wild Path store screenshots from real device recordings. No app builds
 * or credentials needed. Requires ffmpeg on PATH, Sharp, and the Windows fonts
 * used by the original store gallery. Run from the checkout with
 *   node tooling/wild_path_screens.cjs [--modules /path/to/node_modules]
 * Use --proof for small contact sheets in build/wild-screens without publishing
 * any files. --play and --apple can limit the export to a single storefront.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '..');
const work = path.join(root, 'build/wild-screens');
fs.mkdirSync(work, {recursive: true});
process.env.XDG_CACHE_HOME = work;
const modules = process.argv.indexOf('--modules');
const sharp = require(modules < 0 ? 'sharp' : path.resolve(process.argv[modules + 1], 'sharp'));
sharp.cache(false);
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const write = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
const relative = (dir, file) => path.relative(dir, file).split(path.sep).join('/');
const localized = path.join(root, 'store-assets/localized');
const android = path.join(root, 'fastlane/metadata/android');
const apple = path.join(root, 'store-assets/apple');
const copy = read(path.join(localized, 'copy.json'));
const spanish = ['100 NIVELES|SALVAJES', 'MONTA EL|KOI DORADO', 'ESQUIVA|LOS RAYOS',
  'CONGELA|LA MALEZA', 'ELUDE|LA MIRADA', '60 RETOS|DE JARDÍN', 'SALTA LAS|ESPINAS'];
const headings = {
  'en-US': ['100 WILD|LEVELS', 'RIDE THE|GOLDEN KOI', 'DODGE THE|TWIN BEAMS',
    'FREEZE|THE WEEDS', 'SLIP PAST|THE EYE', '60 GARDEN|PUZZLES', 'LEAP OVER|THORNS'],
  'fr-FR': ['100 NIVEAUX|SAUVAGES', 'CHEVAUCHE|LA CARPE', 'ÉVITE LES|RAYONS',
    'GÈLE LES|MAUVAISES HERBES', 'ÉCHAPPE|À L’ŒIL', '60 DÉFIS|AU JARDIN', 'SAUTE PAR-DESSUS|LES ÉPINES'],
  'de-DE': ['100 WILDE|LEVEL', 'REITE DEN|GOLDKOI', 'WEICHE DEN|STRAHLEN AUS',
    'FRIERE DAS|UNKRAUT EIN', 'ENTKOMME|DEM AUGE', '60 GARTEN-|RÄTSEL', 'SPRING ÜBER|DORNEN'],
  'es-ES': spanish, 'es-419': spanish,
  'pt-BR': ['100 FASES|SELVAGENS', 'MONTE NA|CARPA DOURADA', 'DESVIE DOS|RAIOS',
    'CONGELE|AS ERVAS DANINHAS', 'ESCAPE|DO OLHAR', '60 DESAFIOS|NO JARDIM', 'PULE OS|ESPINHOS'],
  id: ['100 LEVEL|SERU', 'TUNGGANGI|KOI EMAS', 'HINDARI|SINAR KEMBAR',
    'BEKUKAN|GULMA', 'KECOH|SI MATA', '60 TEKA-TEKI|KEBUN', 'LOMPATI|DURI'],
  ar: ['١٠٠ مرحلة|مليئة بالمغامرات', 'اركب سمكة|الكوي الذهبية', 'تفادَ|الشعاعين',
    'جمّد|الأعشاب الضارة', 'تسلّل بعيدًا|عن الأنظار', '٦٠ لغزًا|في الحديقة', 'اقفز فوق|الأشواك'],
  'hi-IN': ['१०० रोमांचक|लेवल', 'सुनहरी कोई|की सवारी करें', 'दोनों किरणों|से बचें',
    'खरपतवार|जमा दें', 'नज़र बचाकर|निकलें', 'बगीचे की|६० पहेलियाँ', 'काँटों के ऊपर|छलाँग लगाएँ'],
  'ja-JP': ['大冒険の|100ステージ', '黄金の鯉に|乗ろう', 'ダブルビームを|かわせ',
    '雑草を|凍らせよう', '目を盗んで|進もう', '庭を彩る|60のパズル', 'トゲを|飛び越えろ'],
  'ko-KR': ['모험 가득한|100개 레벨', '황금 잉어를|타고 달려요', '쌍둥이 광선을|피하세요',
    '잡초를|얼리세요', '눈을 피해|잠입하세요', '정원 퍼즐|60개', '가시를|뛰어넘어요']
};
const scenes = ['thornjaw', 'golden-koi', 'dragon-crown', 'slicer', 'night-watch', 'terrace', 'bamboo-dash'];
const filenames = scenes.map((name, i) => '0' + (i + 1) + '-' + name + '.jpg');
const frames = new Map();
const captions = new Map();
const bottomHeading = new Set([1, 2, 4]);
const svg = (w, h, content) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${content}</svg>`);

function captures() {
  // Timestamps in seconds in the original 720 x 1600 Android captures.
  for (const [i, clip, at] of [[0, 'tour', 19.49], [1, 'tour', 25.70],
    [2, 'dragon', 17.60], [4, 'tour', 15.6], [6, 'tour', 3.34]]) {
    frames.set(i, execFileSync('ffmpeg', ['-v', 'error', '-ss', String(at), '-i',
      path.join(root, 'build/wild-device/garden-' + clip + '.mp4'), '-frames:v', '1',
      '-c:v', 'png', '-f', 'image2pipe', '-'], {maxBuffer: 8 * 1024 * 1024}));
  }
  const campaign = path.join(root, 'build/marketing/terrace-campaign');
  frames.set(3, fs.readFileSync(path.join(campaign, 'refresh-phone-wave.png')));
  frames.set(5, fs.readFileSync(path.join(campaign, 'twin-new-win.png')));
}

const languages = {
  ar: ['Segoe UI Bold', 'segoeuib.ttf'], 'hi-IN': ['Nirmala UI Bold', 'Nirmala.ttc'],
  'ja-JP': ['Yu Gothic Bold', 'YuGothB.ttc'], 'ko-KR': ['Malgun Gothic Bold', 'malgunbd.ttf']
};
async function lettering(locale, text, color, note = false) {
  const [family, file] = languages[locale] || (note ? ['Segoe UI Bold', 'segoeuib.ttf']
    : ['Segoe UI Black Italic', 'seguibli.ttf']);
  return sharp({text: {
    text: `<span foreground="${color}">${text}</span>`, rgba: true, dpi: 72,
    font: family + (note ? ' 64' : ' 370'), fontfile: path.join('C:/Windows/Fonts', file)
  }}).png().toBuffer({resolveWithObject: true});
}

// Fit ink bounds, including non-Latin marks, rather than estimating by character count.
async function caption(locale, scene, w, h) {
  const key = [locale, scene, w, h].join('-');
  if (captions.has(key)) return captions.get(key);
  const layers = [];
  const lines = headings[locale][scene].split('|');
  const latin = !languages[locale];
  const compact = h < w * .28;
  const reshape = async (line, i, maxWidth, maxHeight) => {
    const {data, info} = await lettering(locale, line, i ? '#ffce49' : '#fff6d8');
    const height = Math.min(maxHeight, maxWidth / info.width * info.height * (latin ? 1.32 : 1.06));
    const width = Math.min(maxWidth, height / info.height * info.width * (latin ? 1.05 : 1));
    const pixels = await sharp(data).resize(Math.round(width), Math.round(height), {fit: 'fill'}).png().toBuffer();
    return {w: Math.round(width), h: Math.round(height), pixels};
  };
  if (compact) {
    const maxWidth = w * .89;
    const line = await reshape(lines.join(' '), 0, maxWidth, h * .48);
    layers.push({...line, x: (w - line.w) * .5, y: (h - line.h) * .43});
  } else {
    const maxH = Math.min(w * .38, h * .68);
    const a = await reshape(lines[0], 0, w * .835, maxH * .405);
    const b = await reshape(lines[1], 1, w * .875, maxH * .485);
    const gap = maxH * .065;
    const y = (h - a.h - b.h - gap) * .44;
    layers.push({...a, x: (w - a.w) * .5, y},
      {...b, x: (w - b.w) * .5, y: y + a.h + gap});
  }
  const last = layers.at(-1);
  const shadow = Math.max(2, Math.round(w * .007));
  const imageTags = layers.map(line =>
    `<image x="${line.x}" y="${line.y}" width="${line.w}" height="${line.h}"
      href="data:image/png;base64,${line.pixels.toString('base64')}"/>`).join('');
  const swash = Math.min(.86 * w, last.w * 1.13);
  const result = await sharp(svg(w, h, `
    <defs><filter id="shadow" x="-10%" y="-15%" width="120%" height="145%">
      <feOffset in="SourceAlpha" dx="${shadow * -.45}" dy="${shadow}" result="alpha"/>
      <feFlood flood-color="#041613"/><feComposite in2="alpha" operator="in"/>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter></defs>
    <g transform="rotate(-3 ${w/2} ${h/2})">
      <g transform="translate(${(w-swash)/2} ${last.y + last.h + h*.012}) scale(${swash/1000} ${Math.min(w*.039,h*.092)/45})">
        <path fill="#c9291b" d="M0 21 Q318 -4 981 10 L864 17 934 20 Q555 19 145 44 L183 35 32 39 67 29Z"/>
        <path fill="#ff4e30" d="M14 18 Q400 -18 1000 3 L833 6 948 10 Q486 3 66 34 L124 24 7 30 72 21Z"/>
        <path fill="#ff9756" d="M73 16 Q261 -1 558 2 Q339 4 73 19Z"/>
      </g>
      <g filter="url(#shadow)">${imageTags}</g>
    </g>`)).png().toBuffer();
  if (locale === 'en-US' && w === 1080) captions.set(key, result);
  return result;
}

function jade(w, h, bottom) {
  // Bamboo at the margins frames the heading without covering the playfield.
  const mirror = bottom ? `translate(0,${h}) scale(1,-1)` : '';
  return svg(w, h, `
    <defs>
      <linearGradient id="ink" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#061e1a"/><stop offset=".5" stop-color="#08392e"/>
        <stop offset=".91" stop-color="#07342a"/><stop offset="1" stop-color="#05211d" stop-opacity="0"/>
      </linearGradient>
      <g id="spray">
        <path d="M-14 24 Q66 51 125 198 Q77 41 -10 14M15 31 Q-1 114 50 200 Q27 117 15 31
          M49 67 Q117 98 187 100 Q112 55 49 67 M75 103 Q56 168 100 253 Q73 150 75 103
          M8 20 Q113 19 175 49 Q130 2 8 20M89 127 Q155 142 222 205 Q182 140 89 127"/>
      </g>
    </defs>
    <g transform="${mirror}">
      <rect width="${w}" height="${h}" fill="url(#ink)"/>
      <g fill="#1c6142" opacity=".64" transform="scale(${w/1080} ${h/480})">
        <use href="#spray"/><use href="#spray" transform="translate(1080 36) scale(-.88 .91)"/>
        <use href="#spray" opacity=".58" transform="translate(6 305) rotate(-48) scale(.8 .8)"/>
        <use href="#spray" opacity=".7" transform="translate(1077 308) scale(-.8 .8) rotate(-65)"/>
      </g>
    </g>`);
}

// Each crop is an unmodified rectangle from the live app. Preserve the complete
// board on phones, and focus on the playfield on shorter tablet displays.
function composition(scene, w, h) {
  const ratio = h / w;
  const wide = ratio < 1.57, tall = ratio > 2;
  if (scene === 3) {
    // Freeze power is active. Keep both weeds and the selected ice control.
    const width = 840;
    const height = Math.round((ratio - (tall ? .49 : wide ? .24 : .39)) * width);
    return {left: 120, top: 1915 - height, width, height};
  }
  if (scene === 5) {
    // Keep the original puzzle and its completion message together.
    return {left: 0, top: wide ? 488 : 102, width: 1080,
      height: wide ? 1160 : tall ? 1710 : 1541};
  }
  if (wide) {
    const top = [426, 417, 448, 0, 425, 0, 418][scene];
    return {left: 0, top, width: 720, height: Math.min(838, Math.round((ratio - .207) * 720))};
  }
  return {left: 1, top: 310, width: 718, height: tall ? 1148 : 1024};
}

async function render(scene, locale, w, h) {
  const rect = composition(scene, w, h);
  const pictureH = Math.round(rect.height * w / rect.width);
  const band = h - pictureH;
  assert.ok(band > w * .115, 'Caption is too short');
  const bottom = bottomHeading.has(scene);
  const fade = Math.round(w * .033);
  const noteH = locale === 'en-US' ? 0 : Math.round(w * .046);
  const titleH = band - noteH;
  const title = await caption(locale, scene, w, titleH);
  const image = await sharp(frames.get(scene)).extract(rect).resize(w).sharpen({sigma: .7}).png().toBuffer();
  const inkH = band + fade;
  const layers = [
    {input: image, left: 0, top: bottom ? 0 : band},
    {input: jade(w, inkH, bottom), left: 0, top: bottom ? h - inkH : 0},
    {input: title, left: 0, top: bottom ? pictureH : 0},
  ];
  if (noteH) {
    const note = await lettering(locale, copy[locale].footer, '#d6e8ca', true);
    const text = await sharp(note.data).resize({height: Math.round(noteH * .65)}).png().toBuffer({resolveWithObject: true});
    layers.push({input: text.data, left: Math.round((w-text.info.width)/2),
      top: (bottom ? h : band) - noteH});
  }
  return sharp({create: {width: w, height: h, channels: 3, background: '#06221b'}})
    .composite(layers).jpeg({quality: 90, optimiseCoding: true}).toBuffer();
}

async function contact(files, dims, columns, file) {
  const [w,h] = dims, layers = [], gap = 4;
  for (let i = 0; i < files.length; i++) {
    const input = await sharp(files[i]).resize(w, h, {fit: 'contain', background: '#06221b'}).png().toBuffer();
    layers.push({input, left: i%columns * (w+gap), top: Math.floor(i/columns) * (h+gap)});
  }
  const out = sharp({create: {width: columns*(w+gap)-gap,
    height: Math.ceil(files.length/columns)*(h+gap)-gap, channels: 3, background: '#ded7c3'}});
  await out.composite(layers).png({palette: true, dither: .55, effort: 3}).toFile(file);
}

async function foldables() {
  const square = await sharp(frames.get(1))
    .extract({left: 0, top: 421, width: 720, height: 584}).resize(1440).png().toBuffer();
  const koi = await sharp({create: {width: 1440, height: 1440, channels: 3, background: '#06221b'}})
    .composite([{input: square, top: 0, left: 0},
      {input: jade(1440, 332, true), top: 1108, left: 0},
      {input: await caption('en-US', 1, 1440, 272), top: 1168, left: 0}])
    .jpeg({quality: 90}).toBuffer();
  // Two consecutive live action shots side by side on a landscape display.
  const halves = [];
  for (const i of [0, 2]) {
    const input = await sharp(frames.get(i))
      .extract({left: 0, top: i === 0 ? 429 : 449, width: 720, height: 822})
      .resize(960).png().toBuffer();
    halves.push({input, top: 344, left: i === 0 ? 0 : 960});
  }
  const wide = await sharp({create: {width: 1920, height: 1440, channels: 3, background: '#06221b'}})
    .composite([...halves, {input: jade(1920, 411, false), left: 0, top: 0},
      {input: await caption('en-US', 0, 1920, 344), top: 0, left: 0}])
    .jpeg({quality: 90}).toBuffer();
  return [koi, wide, await render(4, 'en-US', 1080, 1728)];
}

function imageNames(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(name => /\.(jpe?g|png)$/i.test(name)).sort();
}

async function saveGroup(dir, images, names, sizes) {
  assert.equal(images.length, names.length);
  assert.ok((dir.startsWith(android + path.sep) && path.basename(dir).endsWith('Screenshots')) ||
    dir.startsWith(path.join(apple, 'screenshots') + path.sep));
  const targets = [];
  for (let i = 0; i < names.length; i++) {
    const {width, height, hasAlpha, format} = await sharp(images[i]).metadata();
    assert.deepEqual([width, height], sizes[i]);
    assert.ok(format === 'jpeg' && !hasAlpha && images[i].length < 8000000);
    targets.push(path.join(dir, names[i]));
  }
  // Keep the prior gallery, including the uncompressed device captures, out of
  // the upload directories. Never remove unrelated files or overwrite a backup.
  const originals = path.join(work, 'originals', relative(root, dir));
  for (const name of imageNames(dir)) {
    if (names.includes(name)) continue;
    assert.match(name, /^\d{1,2}[-_][\w-]+\.(jpg|png)$/);
    fs.mkdirSync(originals, {recursive: true});
    assert.ok(!fs.existsSync(path.join(originals, name)), 'Backup exists: ' + name);
    fs.renameSync(path.join(dir, name), path.join(originals, name));
  }
  fs.mkdirSync(dir, {recursive: true});
  targets.forEach((file, i) => fs.writeFileSync(file, images[i]));
  assert.deepEqual(imageNames(dir), names);
  return targets;
}

async function gallery(dir, locale, dimensions) {
  const images = [];
  for (let i=0; i<scenes.length; i++) images.push(await render(i,locale,...dimensions));
  const files = await saveGroup(dir, images, filenames, filenames.map(() => dimensions));
  console.log(relative(root, dir), dimensions.join('x'), files.length, 'screenshots');
  return files;
}

async function play() {
  const manifestFile = path.join(localized, 'manifest.json');
  const manifest = read(manifestFile);
  const en = path.join(android, 'en-US/images');
  for (const locale of Object.keys(headings)) {
    const dir = path.join(android, locale, 'images');
    const files = await gallery(path.join(dir, 'phoneScreenshots'), locale, [1080, 1920]);
    manifest[locale] ??= {featureGraphic: relative(root, path.join(dir, 'featureGraphic.png'))};
    manifest[locale].phoneScreenshots = files.map(file => relative(root, file));
    await contact(files, [216,384], 7, path.join(localized, 'previews', locale + '-screenshots.png'));
    if (locale === 'en-US')
      await saveGroup(path.join(en, 'sevenInchScreenshots'), files.map(file => fs.readFileSync(file)),
        filenames, files.map(() => [1080,1920]));
  }
  await gallery(path.join(en, 'tenInchScreenshots'), 'en-US', [1440,2560]);
  const fold = await foldables();
  await saveGroup(path.join(en, 'foldableScreenshots'), fold,
    ['01-square-koi.jpg','02-wide-bosses.jpg','03-cover-night-watch.jpg'],
    [[1440,1440],[1920,1440],[1080,1728]]);
  write(manifestFile, manifest);
}

async function appStore() {
  for (const mode of ['manifest.json', 'duo-manifest.json']) {
    const file = path.join(apple, mode);
    const manifest = read(file);
    for (const entry of manifest.screenshots ?? manifest.groups) {
      const dir = path.join(apple, 'screenshots', 'en-US', entry.display_type ?? entry.display);
      const files = await gallery(dir, 'en-US', entry.dimensions);
      entry[entry.display_type ? 'files' : 'screenshots'] = files.map(item => relative(apple, item));
    }
    if (manifest.groups) {
      manifest.capture = 'Wild Path device recordings and Flutter captures of Slicer and Terrace Garden';
      manifest.preview_source = 'Shared gameplay canvas, Wild Path tour and Dragon Crown with Slicer and Terrace Garden gameplay';
    }
    write(file, manifest);
  }
}

async function proof() {
  for (const [w, h] of [[1080,1920], [760,1650], [900,1200]]) {
    const items = [];
    for (let i=0; i<scenes.length; i++) items.push(await render(i,'en-US',w,h));
    await contact(items, [280, Math.round(h/w*280)], 4, path.join(work, 'proof-' + w + '.png'));
  }
}

async function main() {
  captures();
  if (process.argv.includes('--proof')) return proof();
  if (!process.argv.includes('--apple')) await play();
  if (!process.argv.includes('--play')) await appStore();
}
main().catch(error => {console.error(error); process.exitCode = 1;});
