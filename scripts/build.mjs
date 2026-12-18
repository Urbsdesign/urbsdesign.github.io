// Turns the posts you write in /admin into assets/blog.json, which the site reads.
// Runs automatically on GitHub every time you publish. No packages needed: `node scripts/build.mjs`
//
// It's strict on purpose: anything that doesn't look exactly like a post from the editor is
// left out (with a warning in the GitHub log) instead of being shown on your site.

import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const warn = msg => console.warn(`::warning::${msg}`);

// Threads, as edited under Threads in /admin. Each one is checked; anything odd is fixed or left out.
const SIGN = new Set(['pink', 'violet', 'amber', 'orange', 'cyan', 'mint', 'blue']);
const FEED = new Set(['pink', 'violet', 'orange', 'amber', 'blue']);
const SIGN_FILE = /^assets\/threads\/[a-z0-9-]{1,40}\.(?:json|svg)$/;
const DRAWING = /^\/?(media\/threads\/[A-Za-z0-9][A-Za-z0-9._-]{0,150}\.(?:webp|png|svg|gif|avif))$/i;
const threads = [];
for (const t of JSON.parse(readFileSync(join(ROOT, 'content/threads.json'), 'utf8')).threads || []) {
  const s = v => (typeof v === 'string' ? v.trim() : '');
  const id = s(t?.id), title = s(t?.title).slice(0, 40);
  if (!/^[a-z0-9][a-z0-9-]{0,29}$/.test(id) || threads.some(x => x.id === id)) { warn(`Skipped thread "${id}": odd or repeated link name`); continue; }
  if (!title) { warn(`Skipped thread "${id}": no name`); continue; }
  const out = { id, title, tab: s(t.tab).slice(0, 20) || title, description: s(t.description).slice(0, 300), color: SIGN.has(t.color) ? t.color : 'pink', blog: FEED.has(t.blog) ? t.blog : 'pink',
    order: threads.length + 1 };   // the order in the list (drag to change it in /admin) sets both the signs and the tabs
  for (const k of ['anim', 'icon']) if (SIGN_FILE.test(s(t[k])) && existsSync(join(ROOT, t[k]))) out[k] = s(t[k]);
  const m = s(t.drawing).match(DRAWING);
  if (m && existsSync(join(ROOT, m[1]))) out.drawing = m[1]; else if (s(t.drawing)) warn(`Thread "${id}": drawing ${t.drawing} not found`);
  if (typeof t.glow === 'number' && t.glow >= 0.1 && t.glow <= 2) out.glow = t.glow;
  threads.push(out);
}
if (!threads.length) throw new Error('No usable threads in content/threads.json');
const ids = new Set(threads.map(t => t.id));

// photo names may have spaces and other letters ("Screenshot 2026-12-14 at 3.14.22 PM.webp"), but no folders
const PHOTO = /^\/?(media\/posts\/[\p{L}\p{N}_][\p{L}\p{N} ._()+,'&-]{0,150}\.(?:webp|jpe?g|png|gif|avif))$/iu;
const DATE = /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

// Only YouTube and Vimeo, reduced to an id, so the site never embeds an arbitrary link
function video(url) {
  if (!url) return null;
  let m = url.match(/^https:\/\/(?:www\.)?youtube\.com\/(?:watch\?v=|shorts\/)([A-Za-z0-9_-]{11})(?:[&?#].*)?$/)
       || url.match(/^https:\/\/youtu\.be\/([A-Za-z0-9_-]{11})(?:[?#].*)?$/);
  if (m) return { kind: 'youtube', id: m[1] };
  m = url.match(/^https:\/\/(?:www\.)?vimeo\.com\/(\d{4,12})(?:[/?#].*)?$/);
  if (m) return { kind: 'vimeo', id: m[1] };
  return undefined;
}

const posts = [];
const dir = join(ROOT, 'content/posts');
for (const file of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
  const id = file.slice(0, -5);
  const skip = why => warn(`Skipped ${file}: ${why}`);
  let p;
  try { p = JSON.parse(readFileSync(join(dir, file), 'utf8')); } catch { skip('not valid JSON'); continue; }
  if (!/^[a-z0-9-]{1,80}$/.test(id)) { skip('odd file name'); continue; }
  if (!ids.has(p.thread)) { skip(`unknown thread "${p.thread}"`); continue; }
  const str = v => (typeof v === 'string' ? v.trim() : '');
  const title = str(p.title), description = str(p.description);
  if (!title || title.length > 90) { skip('title missing or too long'); continue; }
  if (!description || description.length > 4000) { skip('description missing or too long'); continue; }
  const d = typeof p.date === 'string' && p.date.match(DATE);
  if (!d) { skip(`bad date "${p.date}"`); continue; }

  const cleanPhotos = list => {
    const out = [];
    for (const ph of Array.isArray(list) ? list : []) {
      const m = typeof ph === 'string' && ph.match(PHOTO);
      if (!m) { warn(`${file}: left out photo "${ph}" (not an uploaded photo)`); continue; }
      if (!existsSync(join(ROOT, m[1]))) { warn(`${file}: photo ${m[1]} is missing`); continue; }
      out.push(encodeURI(m[1]));   // spaces become %20 so the address always works
    }
    return out.slice(0, 10);
  };
  // the post body: text, photos and video blocks in the order you stacked them
  const raw = Array.isArray(p.body) ? p.body.slice(0, 40) : [];
  if (Array.isArray(p.photos) && p.photos.length) raw.unshift({ type: 'photos', photos: p.photos });   // older posts
  if (p.video) raw.push({ type: 'video', url: p.video });
  const blocks = [];
  for (const b of raw) {
    if (!b || typeof b !== 'object') continue;
    if (b.type === 'text') { const t = str(b.text).slice(0, 8000); if (t) blocks.push({ type: 'text', text: t }); }
    else if (b.type === 'photos') { const ph = cleanPhotos(b.photos); if (ph.length) blocks.push({ type: 'photos', photos: ph }); }
    else if (b.type === 'video') { const v = video(str(b.url)); if (v) blocks.push({ type: 'video', video: v }); else warn(`${file}: left out video link (only YouTube or Vimeo)`); }
  }
  const photos = blocks.filter(b => b.type === 'photos').flatMap(b => b.photos).slice(0, 10);
  posts.push({ id, thread: p.thread, title, date: d[1], time: d[2] || '', description, photos, blocks });
}
posts.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time) || a.id.localeCompare(b.id));

writeFileSync(join(ROOT, 'assets/blog.json'), JSON.stringify({ threads, posts }, null, 1) + '\n');

// Comments: only the ones you've approved in /admin → Comments, for posts that exist. Shown as plain text.
const comments = {};
const cdir = join(ROOT, 'content/comments');
if (existsSync(cdir)) for (const file of readdirSync(cdir).filter(f => f.endsWith('.json')).sort()) {
  let c; try { c = JSON.parse(readFileSync(join(cdir, file), 'utf8')); } catch { warn(`Skipped comment ${file}: not readable`); continue; }
  if (c?.approved !== true) continue;
  const post = typeof c.post === 'string' ? c.post : '', text = typeof c.text === 'string' ? c.text.trim().slice(0, 1000) : '';
  if (!text || !posts.some(p => p.id === post)) continue;
  (comments[post] ||= []).push({ name: typeof c.name === 'string' ? c.name.trim().slice(0, 40) : '', text, date: typeof c.date === 'string' ? c.date.slice(0, 30) : '' });
}
for (const k in comments) comments[k].sort((a, b) => a.date.localeCompare(b.date));
writeFileSync(join(ROOT, 'assets/comments.json'), JSON.stringify(comments, null, 1) + '\n');
console.log(`comments.json: ${Object.values(comments).flat().length} approved comment(s)`);
console.log(`blog.json: ${posts.length} post(s) across ${threads.length} threads`);

// Feeds (RSS): one for everything and one per thread, so a newsletter service or a reader app can pick up new posts.
const SITE = 'https://urbsdesign.github.io/';
const x = v => String(v).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
const rfc = p => new Date(`${p.date}T${p.time || '12:00'}:00-06:00`).toUTCString();
const feed = (title, about, link, list) => `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>${x(title)}</title><link>${x(link)}</link><description>${x(about)}</description>
${list.slice(0, 30).map(p => { const url = `${SITE}post.html?p=${encodeURIComponent(p.id)}`; const pic = p.photos[0] ? `<img src="${SITE}${p.photos[0]}" alt=""><br>` : '';
  return `<item><title>${x(p.title)}</title><link>${x(url)}</link><guid isPermaLink="true">${x(url)}</guid><pubDate>${rfc(p)}</pubDate><description>${x(pic + x(p.description))}</description></item>`; }).join('\n')}
</channel></rss>
`;
rmSync(join(ROOT, 'feeds'), { recursive: true, force: true });
mkdirSync(join(ROOT, 'feeds'));
writeFileSync(join(ROOT, 'feeds/all.xml'), feed('Operator entries', 'Every post from URBSDESIGN CO', `${SITE}thread.html`, posts));
for (const t of threads) writeFileSync(join(ROOT, `feeds/${t.id}.xml`), feed(t.title, t.description || t.title, `${SITE}thread.html?t=${t.id}`, posts.filter(p => p.thread === t.id)));
console.log(`feeds: all + ${threads.length} threads`);
