/* URBSDESIGN CO · comments helper (runs free on Cloudflare Workers)

   What it does: when someone posts a comment on your blog, this saves it to your
   GitHub repository as a file in content/comments/, marked "not approved".
   You approve it in your editor (/admin → Comments) and it shows up on the site.

   Setup (once, in the Cloudflare dashboard):
   1. Workers & Pages → Create → Create Worker → name it "comments" → Deploy.
   2. Edit code → delete what's there → paste this whole file → Deploy.
   3. Settings → Variables and Secrets → Add → Type: Secret,
      Name: GITHUB_TOKEN, Value: your "blog comments" GitHub key → Deploy.
   Nothing in this file is secret; the key lives only in Cloudflare. */

const REPO = 'Urbsdesign/urbsdesign.github.io';   // where comments are saved
const SITE = 'https://urbsdesign.github.io';       // the only site allowed to send comments
const FOLDER = 'content/comments';

const recent = new Map();   // best-effort limit: a few comments per visitor per 10 minutes

export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': SITE,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };
    const reply = (status, msg) => new Response(JSON.stringify({ ok: status === 200, msg }), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return reply(405, 'Only comments are accepted here.');
    if (request.headers.get('Origin') !== SITE) return reply(403, 'Comments only come from the site.');
    if (!env.GITHUB_TOKEN) return reply(500, 'Comments are not set up yet.');

    // a few comments per visitor every 10 minutes
    const who = request.headers.get('CF-Connecting-IP') || 'unknown', now = Date.now();
    const times = (recent.get(who) || []).filter(t => now - t < 600000);
    if (times.length >= 3) return reply(429, 'Slow down a little and try again in a few minutes.');

    let body;
    try { body = await request.json(); } catch { return reply(400, 'That didn’t come through right.'); }
    const clean = (v, max) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim().slice(0, max);
    const post = clean(body.post, 120), name = clean(body.name, 40), text = clean(body.text, 1000);
    if (clean(body.website, 200)) return reply(200, 'Thanks!');                         // the hidden trap field: a bot filled it in
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(post)) return reply(400, 'Unknown post.');
    if (!text) return reply(400, 'Write something first.');
    if ((text.match(/https?:\/\//gi) || []).length > 2) return reply(400, 'Too many links in one comment.');

    // only posts that exist on the site
    try {
      const data = await (await fetch(`${SITE}/assets/blog.json`, { cf: { cacheTtl: 300 } })).json();
      if (!data.posts.some(p => p.id === post)) return reply(400, 'Unknown post.');
    } catch { return reply(502, 'The site didn’t answer. Try again in a minute.'); }

    const date = new Date().toISOString();
    const file = `${FOLDER}/${date.slice(0, 19).replace(/[-:T]/g, '')}-${crypto.randomUUID().slice(0, 8)}.json`;
    const json = JSON.stringify({ approved: false, post, name, text, date }, null, 2) + '\n';
    const bytes = new TextEncoder().encode(json);
    let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);

    const gh = await fetch(`https://api.github.com/repos/${REPO}/contents/${file}`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${env.GITHUB_TOKEN}`,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'urbsdesign-comments'
      },
      body: JSON.stringify({ message: `New comment on ${post} (waiting for approval)`, content: btoa(bin) })
    });
    if (!gh.ok) return reply(502, 'Couldn’t save it. Try again in a minute.');

    times.push(now); recent.set(who, times);
    return reply(200, 'Thanks!');
  }
};
