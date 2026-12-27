/* milliygvardiya.uz янгиликларини тўрт тилда йиғади:
     assets/data/news.json  — сарлавҳа, матн, сана, ҳавола
     assets/img/news/*.webp — сиқилган расмлар (sharp бўлса)
   Расмий сайт CORS рухсатини бермайди, шунинг учун браузер уни тўғридан-тўғри
   ўқий олмайди. Бу скрипт GitHub Actions да жадвал бўйича ишлайди
   (.github/workflows/news.yml), қўлда эса: node scripts/fetch-news.mjs */
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'assets/data/news.json');
const IMG_DIR = join(ROOT, 'assets/img/news');
const SITE = 'https://milliygvardiya.uz';
const LANGS = { 'uz-cyrl': 'uz', 'uz-latn': 'oz', ru: 'ru', en: 'en' };
const LIMIT = 7;
// расмий сайтда ой номлари тўрт хил ёзилади: Dec, Dekabr, Декабр, Декабря
const MONTHS = ['jan|yan|янв', 'feb|fev|фев', 'mar|мар', 'apr|апр', 'may|май|мая', 'jun|iyun|июн', 'jul|iyul|июл', 'aug|avg|авг', 'sep|sen|сен', 'oct|okt|окт', 'nov|noy|ноя', 'dec|dek|дек'].map((m) => new RegExp('^(' + m + ')', 'i'));

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…' };
function text(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ').trim();
}
const pick = (s, re) => (s.match(re) || [])[1] || '';
function isoDate(s) {
  const m = s.match(/(\d{1,2})[\s.-]+(\p{L}+)\s+(\d{4})/u);
  const mon = m ? MONTHS.findIndex((re) => re.test(m[2])) : -1;
  return mon < 0 ? '' : `${m[3]}-${String(mon + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}
/* Фақат расмий сайт манзилини қабул қиламиз */
function safeUrl(u) {
  try { const x = new URL(u, SITE); return x.protocol === 'https:' && x.hostname === 'milliygvardiya.uz' ? x.href : ''; } catch { return ''; }
}

export function parse(html, prefix) {
  const out = [], seen = new Set();
  for (const m of html.matchAll(/<a\b[^>]*class="news-item"[^>]*>[\s\S]*?<\/a>/g)) {
    const a = m[0];
    const raw = safeUrl(pick(a, /href="([^"]+)"/));
    const slug = pick(raw, /\/news\/(.+)$/);
    const title = text(pick(a, /<h2[^>]*>([\s\S]*?)<\/h2>/)).replace(/\s*\.{3,}$/, '…');
    if (!slug || !title || seen.has(slug)) continue; // тендерлар ва такрорлар ўтказиб юборилади
    seen.add(slug);
    out.push({
      href: `${SITE}/${prefix}/news/${slug}`,
      date: isoDate(text(pick(a, /class="date"[^>]*>([\s\S]*?)<\/span>/))),
      title,
      text: text(pick(a, /<p[^>]*>([\s\S]*?)<\/p>/)).replace(/[.…]+$/, '…'),
      src: safeUrl(pick(a, /<img[^>]+src="([^"]+)"/))
    });
  }
  return out.sort((x, y) => y.date.localeCompare(x.date)).slice(0, LIMIT);
}

async function get(url, as) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; news-sync)' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return as === 'buf' ? Buffer.from(await r.arrayBuffer()) : await r.text();
    } catch (e) { last = e; await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); }
  }
  throw new Error(`${url}: ${last.message}`);
}

async function main() {
  const old = existsSync(OUT) ? JSON.parse(await readFile(OUT, 'utf8')) : { items: {} };
  const items = {};
  await Promise.all(Object.entries(LANGS).map(async ([id, prefix]) => {
    try {
      const list = parse(await get(`${SITE}/${prefix}/news`), prefix);
      if (!list.length) throw new Error('янгилик топилмади (саҳифа тузилиши ўзгарган бўлиши мумкин)');
      items[id] = list;
    } catch (e) {
      console.warn(`[${id}] ${e.message}`);
      items[id] = null; // эски маълумот сақланиб қолади
    }
  }));
  if (Object.values(items).every((v) => !v)) throw new Error('Бирорта тил ҳам янгиланмади');

  let sharp = null;
  try { sharp = (await import('sharp')).default; } catch { console.warn('sharp йўқ: расмлар расмий сайтдан олинади'); }
  await mkdir(IMG_DIR, { recursive: true });
  const srcs = [...new Set(Object.values(items).flatMap((l) => (l || []).map((n) => n.src)).filter(Boolean))];
  const local = {};
  await Promise.all(srcs.map(async (src) => {
    const name = createHash('sha1').update(src).digest('hex').slice(0, 12) + '.webp';
    const file = join(IMG_DIR, name);
    try {
      if (!existsSync(file)) {
        if (!sharp) return;
        await sharp(await get(src, 'buf')).rotate().resize({ width: 1120, height: 700, fit: 'cover', position: 'attention', withoutEnlargement: true }).webp({ quality: 74 }).toFile(file);
      }
      local[src] = 'assets/img/news/' + name;
    } catch (e) { console.warn('расм: ' + e.message); }
  }));

  // тиллар доим бир хил тартибда ёзилади: жавоблар турли вақтда келгани учун файл бекорга ўзгармасин
  const next = {};
  for (const id of Object.keys(LANGS)) {
    next[id] = items[id] ? items[id].map(({ src, ...n }) => ({ ...n, img: local[src] || src })) : (old.items[id] || []);
  }
  if (Object.keys(LANGS).every((id) => JSON.stringify(next[id]) === JSON.stringify(old.items[id]))) { console.log('Ўзгариш йўқ'); return; }

  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ source: SITE, updated: new Date().toISOString(), items: next }, null, 1) + '\n');
  // рўйхатдан чиққан расмларни тозалаш
  const used = new Set(Object.values(next).flat().map((n) => n.img.split('/').pop()));
  for (const f of await readdir(IMG_DIR)) if (/^[0-9a-f]{12}\.webp$/.test(f) && !used.has(f)) await rm(join(IMG_DIR, f));
  console.log(Object.entries(next).map(([k, v]) => `${k}: ${v.length}`).join(', '));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch((e) => { console.error(e.message); process.exit(1); });
