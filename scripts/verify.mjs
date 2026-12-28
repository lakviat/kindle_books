// Run from the web root after generation. This checks deployable files offline.
import { readdirSync, readFileSync, statSync } from 'node:fs';

const errors = new Set();
const check = (ok, message) => { if (!ok) errors.add(message); };
const read = path => readFileSync(path, 'utf8');
const initialBooks = ['animals', 'million', 'whys', 'express'];
function* walk(dir = '') {
  for (const entry of readdirSync(dir || '.', { withFileTypes: true })) {
    if (['.git', '.github', 'node_modules', '.DS_Store'].includes(entry.name)) continue;
    const file = dir + entry.name;
    if (entry.isDirectory()) yield* walk(file + '/');
    else if (entry.isFile()) yield file;
    else check(false, 'Unexpected non-file entry ' + file);
  }
}
const files = new Set(walk());
const catalog = files.has('content/books.json') ? JSON.parse(read('content/books.json')) : [];
const books = [...new Set([...initialBooks, ...catalog.map(item => item.id)])];
const articles = files.has('content/articles.json') ? JSON.parse(read('content/articles.json')) : [];
for (const { slug } of articles) check(files.has('blog/' + slug + '/index.html'), 'Missing article ' + slug);
for (const file of files) {
  check(!/(^|\/)(downloads?|production|dashboard)(\/|\.|$)|\/part-\d+$|\.(pdf|zip|epub|mobi|kpf|docx?|indd|psd|rar|7z|tar|gz)$|^(files|publishing|whys|express|million)\.js$/i.test(file),
    'Remove internal material from the public site — ' + file);
}
for (const book of books) {
  const dir = 'assets/books/' + book + '/';
  for (let i = 1; i <= 5; i++) {
    const file = dir + i + '.webp';
    if (!files.has(file)) { check(false, 'Missing sample ' + file); continue; }
    const bytes = readFileSync(file);
    check(bytes.length > 16 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
      'Invalid WebP sample ' + file);
  }
  for (const file of files) if (file.startsWith(dir)) {
    check(/^(?:[1-5]\.webp|(?:cover|kindle)\.(?:jpe?g|webp|png))$/i.test(file.slice(dir.length)),
      'Unrecognized public book file — ' + file);
  }
}

// The static generator uses conventional HTML attributes and inline JSON-LD.
const decode = s => s.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");
const tags = html => [...html.matchAll(/<([a-z][\w:-]*)\b((?:[^<>"']|"[^"]*"|'[^']*')*)>/gi)].map(m => {
  const attrs = {};
  for (const a of m[2].matchAll(/([:\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4]);
  }
  return { tag: m[1].toLowerCase(), ...attrs };
});
const pages = new Map();
for (const file of files) if (file.endsWith('.html')) {
  const html = read(file);
  const elements = tags(html.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, script =>
    script.startsWith('<!--') ? '' : script.slice(0, script.indexOf('>') + 1)));
  const ids = elements.map(el => el.id).filter(Boolean);
  check(ids.length === new Set(ids).size, file + ' — duplicate ID');
  const canonicals = elements.filter(el => el.tag === 'link' && el.rel === 'canonical');
  if (file !== '404.html') check(canonicals.length === 1, file + ' — expected one canonical link');
  pages.set(file, { html, elements, ids: new Set(ids), canonical: canonicals[0]?.href });
}
for (const file of ['index.html', '404.html', 'about/index.html', 'blog/index.html', 'sitemap.xml']) {
  check(files.has(file), 'Missing ' + file);
}
for (const dir of ['books', 'blog']) {
  const count = [...pages.keys()].filter(file => file.startsWith(dir + '/') && /^[^/]+\/[^/]+\/index\.html$/.test(file)).length;
  check(count >= books.length, 'Only ' + count + ' entries under ' + dir + '/');
}
const asins = new Set();
for (const { slug, paperback, kindle } of catalog) {
  const file = 'books/' + slug + '/index.html';
  // The shopping dialog lists every title. Check purchases in the actual detail content.
  const html = pages.get(file)?.html || '';
  const detail = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? html;
  const links = tags(detail).filter(el => el.tag === 'a').map(el => el.href);
  for (const asin of [paperback, kindle].filter(Boolean)) {
    check(/^[A-Z0-9]{10}$/.test(asin) && !asins.has(asin), 'Invalid or duplicate catalog ASIN ' + asin);
    asins.add(asin);
    check(links.includes('https://www.amazon.com/dp/' + asin), file + ' — missing Amazon link for ' + asin);
  }
}
const root = pages.get('index.html')?.canonical;
check(/^https:\/\/[^?#]+\/$/.test(root), 'Homepage canonical must be an absolute HTTPS directory URL');
const base = new URL(/^https:\/\/[^?#]+\/$/.test(root) ? root : 'https://invalid.example/');
const pageUrl = file => new URL(file.replace(/index\.html$/, ''), base).href;
const products = new Set();
function verifyRef(file, ref) {
  if (!ref?.trim() || ref === '#') return check(false, file + ' — empty or placeholder URL');
  if (/^(?:data:|mailto:|tel:)/i.test(ref)) return;
  const problem = file + ' → ' + ref;
  let url, path, fragment;
  try {
    url = new URL(ref, pageUrl(file));
    path = decodeURIComponent(url.pathname.slice(base.pathname.length));
    fragment = decodeURIComponent(url.hash.slice(1));
  } catch { return check(false, 'Malformed URL ' + problem); }
  if (url.origin !== base.origin) {
    check(url.protocol === 'https:', 'Non-HTTPS link ' + problem);
    check(url.hostname !== 'kdp.amazon.com', 'Publisher dashboard link ' + problem);
    if (/(^|\.)amazon\.com$/.test(url.hostname) && /^\/(?:dp|gp\/product|gp\/aw\/d)(?:\/|$)/i.test(url.pathname)) {
      const valid = /^https:\/\/www\.amazon\.com\/dp\/[A-Z0-9]{10}$/.test(ref);
      check(valid, 'Use https://www.amazon.com/dp/ASIN for ' + problem);
      if (valid) {
        products.add(ref);
        if (asins.size) check(asins.has(ref.slice(-10)), 'Unrecognized book link ' + problem);
      }
    }
    return;
  }
  if (!url.pathname.startsWith(base.pathname)) return check(false, 'Link escapes the project path ' + problem);
  if (!path || path.endsWith('/')) path += 'index.html';
  else if (!files.has(path) && files.has(path + '/index.html')) path += '/index.html';
  if (!files.has(path)) return check(false, 'Missing target ' + problem);
  check(statSync(path).size > 0, 'Empty file ' + path);
  if (fragment && pages.has(path)) check(pages.get(path).ids.has(fragment), 'Missing anchor ' + problem);
}
function checkCss(file, text) {
  for (const match of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
    if (!match[1].startsWith('#')) verifyRef(file, match[1].trim());
  }
}
for (const file of files) if (file.endsWith('.css')) checkCss(file, read(file));
const expected = new Set();
for (const [file, { html, elements, canonical }] of pages) {
  for (const el of elements) {
    for (const key of ['href', 'src', 'poster', 'data-src', 'data-page', 'xlink:href']) if (key in el) verifyRef(file, el[key]);
    for (const key of ['srcset', 'imagesrcset']) if (el[key] && !el[key].includes('data:')) {
      for (const candidate of el[key].split(',')) verifyRef(file, candidate.trim().split(/\s+/)[0]);
    }
    if (el.style) checkCss(file, el.style);
    if (el.tag === 'img') check('alt' in el, file + ' — missing alt attribute for ' + el.src);
  }
  for (const style of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) checkCss(file, style[1]);
  check(!/kdp\.amazon\.com|(?:production|downloads)\/00\d|publishing dashboard|print-ready downloads|\/Users\//i.test(html),
    file + ' — internal links or publishing material');
  if (file === '404.html') continue;
  expected.add(pageUrl(file));
  const meta = name => elements.find(el => el.tag === 'meta' && (el.name || el.property) === name)?.content;
  const need = (ok, msg) => check(ok, file + ' — ' + msg);
  need(/<title>\s*[^<\s]/i.test(html), 'missing title');
  need(canonical === pageUrl(file), 'expected canonical ' + pageUrl(file));
  need(!/noindex/i.test(meta('robots')), 'page blocks indexing');
  for (const name of ['description', 'og:title', 'og:description', 'og:type', 'og:url', 'og:image']) {
    need(meta(name)?.trim(), 'missing ' + name);
  }
  need(meta('og:url') === canonical, 'og:url must match canonical');
  const image = meta('og:image');
  need(image?.startsWith(base.href), 'og:image must be an absolute site URL');
  if (image) verifyRef(file, image);
  const schemas = [...html.matchAll(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  need(schemas.length, 'missing JSON-LD');
  for (const [, json] of schemas) {
    try {
      const items = [JSON.parse(json)].flat();
      need(items.length, 'empty JSON-LD schema');
      for (const item of items) {
        need(item?.['@context'] && (item['@type'] || item['@graph']?.length), 'invalid JSON-LD schema');
      }
    } catch (e) { need(false, 'invalid JSON-LD — ' + e.message); }
  }
}
if (files.has('sitemap.xml')) {
  const xml = read('sitemap.xml');
  const loc = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => decode(m[1]));
  check(/<urlset\b/.test(xml) && /<\/urlset>/.test(xml), 'Invalid sitemap root');
  check(loc.length === new Set(loc).size, 'Duplicate sitemap entries');
  for (const url of expected) check(loc.includes(url), 'Sitemap missing ' + url);
  for (const url of loc) check(expected.has(url), 'Unexpected sitemap entry ' + url);
}
check(products.size >= books.length, 'Expected a distinct Amazon product link for each book');
// Protect search discovery on the public pages as the catalog grows.
const home = pages.get('index.html');
const guide = pages.get('books/index.html');
const robots = read('robots.txt');
const sitemap = read('sitemap.xml');
const plain = read('llms.txt');
check(home?.elements.some(el => el.name === 'google-site-verification' && el.content), 'Missing Google ownership tag');
check(robots.includes('User-agent: *') && robots.includes('Allow: /') && !/^Disallow:/mi.test(robots), 'Check crawler access');
check(robots.includes('Sitemap: ' + base + 'sitemap.xml'), 'Wrong sitemap directive');
check(guide?.canonical === pageUrl('books/index.html'), 'Missing reading guide');
const metadata = (page, name) => page?.elements.find(el => el.name === name)?.content || '';
for (const b of catalog) {
  const file = 'books/' + b.slug + '/index.html';
  const page = pages.get(file);
  const html = page?.html || '';
  const info = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1] || '{}');
  const query = home?.elements.find(el => el.class === 'match' && el.href === './books/' + b.slug + '/')?.['data-terms'] || '';
  const main = decode(html.split('</main>')[0].split('<main id="main">')[1] || '');
  check(main.includes('<h1>' + b.title + '</h1>') && main.includes(b.isbn), 'Incorrect visible title or ISBN for ' + b.id);
  check(decode(html).includes('<title>' + b.title + ' |') && metadata(page, 'description').includes(b.title), 'Missing title in search preview for ' + b.id);
  for (const target of [home, guide, page]) {
    check(metadata(target, 'keywords').includes(b.title), 'Missing title in metadata for ' + b.id);
  }
  for (const term of ['Nora Books', b.title, ...b.aliases, ...b.keywords, b.isbn, b.paperback, b.kindle].filter(Boolean)) {
    check(query.includes(term), 'Missing local search term for ' + b.id + ' — ' + term);
  }
  check(info['@type'] === 'Book' && info.name === b.title && info.author?.name === 'Nora Books' &&
    info.typicalAgeRange === b.ages.join('-') && info.workExample?.some(e => e.isbn === b.isbn), 'Check Book data for ' + b.id);
  check(plain.includes('[' + b.title + '](' + pageUrl(file) + ')'), 'Missing plain catalog entry for ' + b.id);
  check(sitemap.includes('<loc>' + pageUrl(file) + '</loc><image:image><image:loc>' + info.image + '</image:loc>'), 'Missing cover in sitemap for ' + b.id);
}
for (const a of articles) {
  const b = catalog.find(book => book.id === a.book);
  const page = pages.get('blog/' + a.slug + '/index.html');
  check(b && metadata(page, 'description').includes(b.title), 'Missing related title in description for ' + a.slug);
}
if (errors.size) {
  for (const message of errors) console.error('• ' + message);
  process.exitCode = 1;
} else {
  console.log('Verified ' + pages.size + ' pages, ' + products.size + ' Amazon product URLs, ' +
    books.length * 5 + ' sample images, links, metadata and sitemap.');
}
