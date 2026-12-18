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

  // Follow: with a Buttondown username in settings.js, it opens a small email signup (one list for all posts;
  // the thread they signed up from is saved with them). Without one, it's remembered on this device only.
  const followed = id => { try { return localStorage.getItem('follow:' + id) === '1'; } catch { return false; } };
  const remember = (id, on) => {
    try { localStorage.setItem('follow:' + id, on ? '1' : '0'); } catch {}
    document.querySelectorAll(`[data-follow="${id}"] .chip[data-follow-btn]`).forEach(x => { x.setAttribute('aria-pressed', String(on)); x.textContent = on ? 'FOLLOWING' : 'FOLLOW'; });
  };
  const DEMO = typeof NEWSLETTER === 'string' && NEWSLETTER === '(preview)';   // shows the signup without sending anything
  const LIST = DEMO ? 'preview' : typeof NEWSLETTER === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(NEWSLETTER) ? NEWSLETTER : '';
  let boxes = 0;
  function followBox(t, btn) {
    const id = 'fb' + (++boxes);
    const email = el('input', { type: 'email', name: 'email', id: id + 'e', required: true, autocomplete: 'email', placeholder: 'you@email.com' });
    const form = el('form', { className: 'follow-box', id, action: 'https://buttondown.com/api/emails/embed-subscribe/' + encodeURIComponent(LIST), method: 'post', target: '_blank' },
      el('label', { htmlFor: id + 'e' }, 'Get new posts by email'),
      el('div', { className: 'row' }, email, el('button', { type: 'submit', className: 'chip fill' }, 'FOLLOW')),
      el('input', { type: 'hidden', name: 'metadata__thread', value: t.id }),   // which thread they followed from (shows on their subscriber page)
      el('input', { type: 'hidden', name: 'embed', value: '1' }),
      el('p', { className: 'note' }, 'An email when I post something new. Unsubscribe anytime.'));
    form.addEventListener('submit', e => { if (DEMO) e.preventDefault(); setTimeout(() => {
      remember(t.id, true);
      form.replaceChildren(el('p', { className: 'done' }, 'Almost done: check your email and tap the link to confirm.'));
    }, 0); });
    btn.setAttribute('aria-controls', id);
    return form;
  }
  function followButton(t) {
    const b = el('button', { type: 'button', className: 'chip', 'data-follow-btn': true, 'aria-pressed': String(followed(t.id)) }, followed(t.id) ? 'FOLLOWING' : 'FOLLOW');
    b.addEventListener('click', () => {
      if (!LIST) return remember(t.id, b.getAttribute('aria-pressed') !== 'true');
      const host = b.closest('[data-follow]'), open = host.querySelector(':scope > .follow-box');
      if (open) { open.remove(); b.setAttribute('aria-expanded', 'false'); return; }
      const box = followBox(t, b);
      b.closest('.actions').after(box); b.setAttribute('aria-expanded', 'true');
      box.querySelector('input[type=email]')?.focus();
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

  // comments: new ones go to your Cloudflare helper (COMMENTS_URL in settings.js) and wait for your approval in /admin.
  // Until it's set, posts say comments are coming soon, so nobody types a comment that goes nowhere.
  const COMMENTS_API = typeof COMMENTS_URL === 'string' && /^https:\/\/[a-z0-9.-]+\.workers\.dev\/?$/i.test(COMMENTS_URL) ? COMMENTS_URL : '';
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
    const body = el('div', { className: 'cm-body', id: 'comments', hidden: true }, list.length ? ul : el('p', { className: 'cm-none' }, COMMENTS_API ? 'No comments yet. Be the first =)' : 'Comments are coming soon =)'), COMMENTS_API && form);
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const c = { name: name.value.trim().slice(0, 40), text: text.value.trim().slice(0, 1000), date: new Date().toISOString() };
      if (!c.text || hp.value) return;
      send.disabled = true;
      try {
        const r = await fetch(COMMENTS_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ post: p.id, name: c.name, text: c.text, website: hp.value }) });
        if (!r.ok) { const m = (await r.json().catch(() => ({}))).msg; throw new Error(m); }
        body.querySelector('.cm-none')?.replaceWith(ul);
        ul.append(item(c, true));
        form.replaceWith(el('p', { className: 'cm-thanks' }, 'Thanks! Your comment shows up for everyone once I approve it.'));
      } catch (err) { send.disabled = false; send.textContent = 'TRY AGAIN'; if (err.message) form.querySelector('.cm-note').textContent = err.message; }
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
