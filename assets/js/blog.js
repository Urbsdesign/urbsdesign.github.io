// Operator entries: shared code for the blog feed (thread.html) and a post (post.html).
// Everything from your posts is put on the page as plain text, never as HTML, so nothing in a post can run code.
'use strict';
const Blog = (() => {
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v == null || v === false) continue;
      if (k === 'style') n.style.cssText = v;
      else if (k in n && !['list', 'type'].includes(k)) n[k] = v;
      else n.setAttribute(k, v === true ? '' : v);
    }
    n.append(...kids.filter(k => k != null && k !== false));
    return n;
  };
  const COLORS = new Set(['pink', 'violet', 'blue', 'orange', 'amber']);
  const color = t => `var(--${COLORS.has(t.blog) ? t.blog : 'pink'})`;
  const fmt = d => { const [y, m, dd] = d.split('-'); return `${m}/${dd}/${y.slice(2)}`; };
  // only photos from your own media/posts folder; names may hold %20-style codes (spaces etc.), never a folder
  const PHOTO = /^media\/posts\/(?!.*%(?:2f|5c))(?:[A-Za-z0-9._()+,'&-]|%[0-9A-F]{2})+\.(webp|jpe?g|png|gif|avif)$/i;
  const photosOf = list => (list || []).filter(src => PHOTO.test(src));
  const postUrl = p => 'post.html?p=' + encodeURIComponent(p.id);
  const threadUrl = t => t ? 'thread.html?t=' + encodeURIComponent(t.id) : 'thread.html';

  // approved comments live in assets/comments.json (none until the comment service is set up)
  const load = () => Promise.all([
    fetch('assets/blog.json', { cache: 'no-cache' }).then(r => r.json()),
    fetch('assets/comments.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({})),
  ]).then(([data, cm]) => {
    const threads = [...data.threads].sort((a, b) => (a.order || 9) - (b.order || 9));
    const byId = Object.fromEntries(threads.map(t => [t.id, t]));
    const posts = data.posts.filter(p => byId[p.thread]);
    return { threads, byId, posts, comments: cm && typeof cm === 'object' ? cm : {} };
  });

  function tabs(threads, cur) {
    const nav = document.getElementById('tabs');
    nav.append(el('a', { href: 'thread.html', 'data-all': true, style: '--tc:var(--pink)', 'aria-current': !cur && 'page' }, 'ALL THREADS'),
      ...threads.map(t => el('a', { href: threadUrl(t), style: `--tc:${color(t)}`, 'aria-current': cur === t && 'page' }, t.tab || t.title)));
    const on = nav.querySelector('[aria-current]');
    // start with the row lined up with the title; slide it only if the current tab would be cut off on the right
    if (on) {
      const n = nav.getBoundingClientRect(), r = on.getBoundingClientRect(), pad = parseFloat(getComputedStyle(nav).paddingRight) || 0;
      if (r.right > n.right - pad) nav.scrollLeft += r.right - (n.right - pad);
    }
  }

  // Follow is remembered on this device only for now; it becomes the "get notified" signup later
  const followed = id => { try { return localStorage.getItem('follow:' + id) === '1'; } catch { return false; } };
  function followButton(t) {
    const b = el('button', { type: 'button', className: 'chip', 'aria-pressed': String(followed(t.id)) }, followed(t.id) ? 'FOLLOWING' : 'FOLLOW');
    b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      try { localStorage.setItem('follow:' + t.id, on ? '1' : '0'); } catch {}
      document.querySelectorAll(`[data-follow="${t.id}"] .chip[aria-pressed]`).forEach(x => { x.setAttribute('aria-pressed', String(on)); x.textContent = on ? 'FOLLOWING' : 'FOLLOW'; });
    });
    return b;
  }

  function strip(photos, alt, eager) {
    const s = el('div', { className: 'strip' }, ...photos.map((src, i) => el('img', {
      src, loading: eager && i === 0 ? 'eager' : 'lazy', decoding: 'async',
      alt: alt + (photos.length > 1 ? ` (photo ${i + 1} of ${photos.length})` : ''),
    })));
    return s;
  }

  // comments: new ones go to COMMENTS_API and wait for your approval.
  // Until that service is set up, the form only shows what it will look like.
  const COMMENTS_API = '';
  const day = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`; };
  const item = (c, mine) => el('li', { className: 'cm-item' + (mine ? ' mine' : '') },
    el('b', {}, c.name || 'ANONYMOUS'), el('time', {}, day(c.date)), mine && el('span', { className: 'pend' }, 'WAITING FOR APPROVAL'), el('p', {}, c.text));
  function comments(p, list, toggle) {
    list = (list || []).filter(c => c && typeof c.text === 'string');
    const ul = el('ul', { className: 'cm-list' }, ...list.map(c => item(c)));
    const name = el('input', { id: 'cm-name', name: 'name', maxLength: 40, autocomplete: 'nickname', placeholder: 'Optional' });
    const text = el('textarea', { id: 'cm-text', name: 'text', maxLength: 1000, required: true, placeholder: 'Say something nice…' });
    const hp = el('input', { name: 'website', tabIndex: -1, autocomplete: 'off', 'aria-hidden': 'true' });
    const send = el('button', { type: 'submit', className: 'chip fill' }, 'POST COMMENT');
    const form = el('form', { className: 'cm-form' },
      el('label', { htmlFor: 'cm-name' }, 'Name'), name, el('label', { htmlFor: 'cm-text' }, 'Comment'), text,
      el('div', { className: 'hp' }, hp),
      el('div', { className: 'cm-row' }, el('span', { className: 'cm-note' }, 'No account or email needed. Comments show up after I approve them.'), send));
    const body = el('div', { className: 'cm-body', id: 'comments', hidden: true }, list.length ? ul : el('p', { className: 'cm-none' }, 'No comments yet. Be the first =)'), form);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const c = { name: name.value.trim().slice(0, 40), text: text.value.trim().slice(0, 1000), date: new Date().toISOString() };
      if (!c.text || hp.value) return;
      send.disabled = true;
      try {
        if (COMMENTS_API) {
          const r = await fetch(COMMENTS_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ post: p.id, name: c.name, text: c.text, website: hp.value }) });
          if (!r.ok) throw new Error();
        }
        body.querySelector('.cm-none')?.replaceWith(ul);
        ul.append(item(c, true));
        form.replaceWith(el('p', { className: 'cm-thanks' }, 'Thanks! Your comment shows up for everyone once I approve it.'));
      } catch { send.disabled = false; send.textContent = 'TRY AGAIN'; }
    });
    toggle.setAttribute('aria-controls', 'comments');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open)); toggle.classList.toggle('fill', true); body.hidden = !open;
      if (open && !list.length) text.focus();
    });
    return body;
  }
  const commentLabel = n => n ? `COMMENTS (${n})` : 'COMMENT';

  return { el, color, fmt, photosOf, postUrl, threadUrl, load, tabs, followButton, strip, comments, commentLabel };
})();
