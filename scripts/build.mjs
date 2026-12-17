// Turns the posts you write in /admin into assets/blog.json, which the site reads.
// Runs automatically on GitHub every time you publish. No packages needed: `node scripts/build.mjs`
//
// It's strict on purpose: anything that doesn't look exactly like a post from the editor is
// left out (with a warning in the GitHub log) instead of being shown on your site.

import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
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
  const out = { id, title, tab: s(t.tab).slice(0, 20) || title, color: SIGN.has(t.color) ? t.color : 'pink', blog: FEED.has(t.blog) ? t.blog : 'pink',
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
console.log(`blog.json: ${posts.length} post(s) across ${threads.length} threads`);
