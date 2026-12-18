/* ==================================================================
   HUB ENGINE: makes index.html move and react.
   You shouldn't need to edit this file: your content lives in
   index.html (words and links) and assets/js/settings.js (work cards, ticker).

   What's in here, in order:
     navigation (swiping, scrolling, arrow keys) · work cards · the buzzing Japanese sign
     blog threads · ticker · wind-blown strands · eyes on slide 1 · eyes on slide 5 · neon sign animation
   ================================================================== */
{
const deck = document.getElementById('deck');
const cards = [...deck.querySelectorAll('.card')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cur = 0;

/* ---------- navigation: one gesture = one slide, eased by hand (no browser snapping to fight with) ---------- */
deck.style.scrollSnapType = 'none';            // the CSS snap stays as a fallback if this script can't run
deck.style.touchAction = 'pan-x';              // vertical drags are ours; sideways swipes still scroll the carousels
const pageH = () => deck.clientHeight;
let anim = null, touch = null;
function setCur(i) { cur = i; }
function animateTo(top, ms) {
  cancelAnimationFrame(anim?.raf);
  const from = deck.scrollTop, dist = top - from;
  if (reduce || !dist) { deck.scrollTop = top; anim = null; return; }
  const t0 = performance.now(), ease = t => 1 - (1 - t) ** 3;          // ease-out: quick to start, soft landing
  anim = { raf: 0 };
  const stepF = now => {
    const t = Math.min(1, (now - t0) / ms);
    deck.scrollTop = from + dist * ease(t);
    if (t < 1) anim.raf = requestAnimationFrame(stepF); else anim = null;
  };
  anim.raf = requestAnimationFrame(stepF);
}
const go = (i, ms = 650) => {
  i = Math.max(0, Math.min(cards.length - 1, i));
  setCur(i); animateTo(i * pageH(), ms);
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b) go(+b.dataset.go);
});
addEventListener('resize', () => { cancelAnimationFrame(anim?.raf); anim = null; deck.scrollTop = cur * pageH(); });
deck.addEventListener('scroll', () => { if (!anim && !touch) setCur(Math.round(deck.scrollTop / pageH())); }, { passive: true });
setCur(0);

/* sideways sliders (work cards, neon signs): one card per swipe, always landing exactly on the next card */
class Pager {
  constructor(el) {
    this.el = el; this.raf = 0;
    el.style.scrollSnapType = 'none';            // we place the cards ourselves (the CSS snap stays as a fallback)
    el.style.touchAction = 'none';               // swipes on a slider are handled below
    let spent = false, acc = 0, lastWheel = 0;   // trackpad: one card per sideways swipe, its momentum ignored
    el.addEventListener('wheel', e => {
      if (Math.abs(e.deltaX) <= 1.4 * Math.abs(e.deltaY)) return;   // only a clearly sideways trackpad swipe moves the cards
      e.preventDefault();
      const now = performance.now();
      if (now - lastWheel > 220) { spent = false; acc = 0; }
      lastWheel = now;
      if (spent) return;
      acc += e.deltaX;
      if (Math.abs(acc) >= 18) { spent = true; this.go(this.index() + Math.sign(acc)); acc = 0; }
    }, { passive: false });
  }
  stops() {                                       // where each card lines up, without repeats at the far end
    const items = [...this.el.children]; if (!items.length) return [0];
    const base = items[0].offsetLeft, max = this.el.scrollWidth - this.el.clientWidth, out = [];
    for (const it of items) { const v = Math.max(0, Math.min(max, it.offsetLeft - base)); if (!out.length || v - out[out.length - 1] > 2) out.push(v); }
    return out;
  }
  index(x = this.el.scrollLeft) {
    const s = this.stops(); let best = 0;
    s.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(s[best] - x)) best = i; });
    return best;
  }
  go(i, ms = 420) {
    const s = this.stops(); i = Math.max(0, Math.min(s.length - 1, i));
    cancelAnimationFrame(this.raf);
    const el = this.el, from = el.scrollLeft, dist = s[i] - from, t0 = performance.now();
    if (reduce || Math.abs(dist) < 1) { el.scrollLeft = s[i]; return; }
    const stepF = now => { const t = Math.min(1, (now - t0) / ms); el.scrollLeft = from + dist * (1 - (1 - t) ** 3); if (t < 1) this.raf = requestAnimationFrame(stepF); };
    this.raf = requestAnimationFrame(stepF);
  }
}
const pagers = new Map([...document.querySelectorAll('.fan, .threads')].map(el => [el, new Pager(el)]));

/* wheel and trackpad: the first push of a gesture turns the page; the rest of that gesture (trackpad inertia) is ignored */
let spent = false, acc = 0, lastWheel = 0;
deck.addEventListener('wheel', e => {
  if (Math.abs(e.deltaX) > 1.4 * Math.abs(e.deltaY) && e.target.closest('.fan, .threads')) return;     // sideways swipe on a slider: the slider takes it
  e.preventDefault();
  const now = performance.now(), dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? pageH() : 1);
  if (now - lastWheel > 220) { spent = false; acc = 0; }    // a pause means a new gesture
  lastWheel = now;
  if (spent) return;
  acc += dy;
  if (Math.abs(acc) >= 18) { spent = true; go(cur + Math.sign(acc)); acc = 0; }
}, { passive: false });

/* touch: the slide follows your finger, then glides to the next one (or back) when you let go */
deck.addEventListener('touchstart', e => {
  if (e.touches.length !== 1) { touch = null; return; }
  cancelAnimationFrame(anim?.raf); anim = null;
  const t = e.touches[0];
  const car = pagers.get(e.target.closest('.fan, .threads'));
  if (car) cancelAnimationFrame(car.raf);
  touch = { x: t.clientX, y: t.clientY, top: deck.scrollTop, axis: null, t0: performance.now(), trail: [[performance.now(), t.clientY]],
            car, left: car ? car.el.scrollLeft : 0, idx: car ? car.index() : 0, xtrail: [[performance.now(), t.clientX]] };
}, { passive: true });
deck.addEventListener('touchmove', e => {
  if (!touch) return;
  const t = e.touches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y, now = performance.now();
  // decide which way the swipe goes once it has moved a little. Up/down wins unless the swipe is clearly sideways,
  // so a thumb swipe that curves (common over the big work cards) still turns the page.
  if (!touch.axis && Math.hypot(dx, dy) > 14) touch.axis = touch.car && Math.abs(dx) > 1.4 * Math.abs(dy) ? 'x' : 'y';
  // a thumb swipe often starts with a sideways curve, then goes up: once it's clearly vertical, put the card back and turn the page instead
  if (touch.axis === 'x' && touch.car && Math.abs(dy) > 36 && Math.abs(dy) > 1.2 * Math.abs(dx)) {
    touch.car.el.scrollLeft = touch.left; touch.axis = 'y';
  }
  if (touch.axis === 'x' && touch.car) {          // follow the finger sideways
    touch.xtrail.push([now, t.clientX]);
    while (touch.xtrail.length > 2 && now - touch.xtrail[0][0] > 100) touch.xtrail.shift();
    touch.car.el.scrollLeft = touch.left - dx;
    return;
  }
  if (touch.axis !== 'y') return;
  touch.trail.push([now, t.clientY]);
  while (touch.trail.length > 2 && now - touch.trail[0][0] > 100) touch.trail.shift();   // keep the last ~0.1 s of movement
  const max = (cards.length - 1) * pageH();
  let top = touch.top - dy;
  if (top < 0) top /= 3; else if (top > max) top = max + (top - max) / 3;   // a little give at the first and last slide
  deck.scrollTop = Math.max(0, Math.min(max, top));
}, { passive: true });
deck.addEventListener('touchend', () => {
  if (touch && touch.axis === 'x' && touch.car) {  // let go: settle on the next card (or back), never further than one
    const { car, xtrail: tr } = touch, a = tr[0], z = tr[tr.length - 1];
    const v = (z[1] - a[1]) / Math.max(16, z[0] - a[0]);
    const w = (car.el.firstElementChild?.getBoundingClientRect().width || car.el.clientWidth) || 1;
    const moved = (car.el.scrollLeft - touch.left) / w, quick = performance.now() - touch.t0 < 350;
    const flick = Math.abs(v) > .25 || (quick && Math.abs(moved) > .05);
    let dir = 0;
    if (moved > .2 || (flick && moved > .02)) dir = 1;
    else if (moved < -.2 || (flick && moved < -.02)) dir = -1;
    const from = touch.idx; touch = null; car.go(from + dir);
    return;
  }
  if (!touch || touch.axis !== 'y') { touch = null; return; }
  const tr = touch.trail, a = tr[0], z = tr[tr.length - 1];
  const v = (z[1] - a[1]) / Math.max(16, z[0] - a[0]);          // finger speed over the last moment (px/ms)
  const moved = (deck.scrollTop - touch.top) / pageH(), quick = performance.now() - touch.t0 < 350;
  const flick = Math.abs(v) > .25 || (quick && Math.abs(moved) > .05);   // a fast speed, or a short sharp swipe
  let dir = 0;
  if (moved > .18 || (flick && moved > .02)) dir = 1;
  else if (moved < -.18 || (flick && moved < -.02)) dir = -1;
  const from = Math.round(touch.top / pageH());
  touch = null;
  go(from + dir, 420);
});
deck.addEventListener('touchcancel', () => { if (touch) { touch = null; go(cur, 300); } });
addEventListener('keydown', e => {
  if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(cur + 1); }
  if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(cur - 1); }
  if (cur === 1 && e.key === 'ArrowRight') step(1);
  if (cur === 1 && e.key === 'ArrowLeft') step(-1);
});

/* ---------- work cards: a plain sideways swipe ---------- */
const fan = document.getElementById('fan');
fan.innerHTML = WORK.map(w => `<figure>${w.img ? `<img src="${w.img}" alt="${w.t}"><figcaption>${w.t}</figcaption>` : `<div class="soon">${w.t}</div>`}</figure>`).join('');
const step = d => { const pg = pagers.get(fan); pg.go(pg.index() + d); };

/* ---------- sign: a few letters on the Japanese tag buzz off and on, each on its own rhythm ---------- */
{
  const tag = document.getElementById('tag');
  const chars = [...tag.textContent];
  const bad = { 2: ['13.7s', '-3s'], 6: ['19.3s', '-11s'], 9: ['23.9s', '-6s'] };
  tag.setAttribute('aria-label', tag.textContent);
  tag.innerHTML = chars.map((c, i) => bad[i] ? `<i class="bz" aria-hidden="true" style="--d:${bad[i][0]};--w:${bad[i][1]}">${c}</i>` : `<i aria-hidden="true">${c}</i>`).join('');
}

/* ---------- blog threads: built from the blog's data file, so they update when a post is published ---------- */
{
  const box = document.getElementById('threads');
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const day = d => { const [y, m, dd] = d.split('-').map(Number); return new Date(y, m - 1, dd); };
  const fmt = d => `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')}/${String(d.getFullYear()).slice(2)}`;
  const NEW_DAYS = 7;
  const followed = id => { try { return localStorage.getItem('follow:' + id) === '1'; } catch (e) { return false; } };
  const icons = {};
  // each icon is drawn from its parts, lit in the thread's colour with a glow that is never cropped;
  // the moving parts get their own groups so they can drift, rise and slosh
  async function loadIcons(threads) {
    await Promise.all(threads.map(async t => {
      // a new thread without its animated sign yet: its uploaded drawing glows in the sign colour, or a blank neon frame with its first letter
      if (!t.anim) {
        const id = 'glow-' + esc(t.id), k = Number(t.glow) || 1;
        const glow = `<filter id="${id}" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${4 * k}" result="a"/><feGaussianBlur in="SourceGraphic" stdDeviation="${12 * k}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="a"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
        icons[t.id] = t.drawing
          ? `<span class="ico ico-draw" style="-webkit-mask-image:url('${esc(t.drawing)}');mask-image:url('${esc(t.drawing)}')" aria-hidden="true"></span>`
          : `<svg class="ico" viewBox="0 0 400 380" aria-hidden="true">${glow}<g filter="url(#${id})" fill="none" stroke="currentColor" stroke-width="10"><rect x="40" y="30" width="320" height="320" rx="44"/><text x="200" y="236" text-anchor="middle" fill="currentColor" stroke="none" style="font:400 190px var(--wide)">${esc([...t.title][0] || '')}</text></g></svg>`;
        return;
      }
      try {
        const a = await (await fetch(t.anim)).json();
        const id = 'glow-' + esc(t.id), k = Number(t.glow) || 1, P = a.parts;
        const path = d => `<path d="${esc(d)}" fill="currentColor" fill-rule="evenodd"/>`;
        let lit = '', over = '', pre = '';
        if (a.kind === 'frames') {   // lights up in order like a neon sign; the unlit tubes stay faintly visible
          lit = `<g data-p="frame">${path(P.frame)}</g><g data-p="a">${path(P.a)}</g><g data-p="b">${path(P.b)}</g>`;
          pre = ['frame', 'a', 'b'].map(n => `<path d="${esc(P[n])}" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="1.4"/>`).join('');
        }
        if (a.kind === 'coffee') lit = path(P.carafe) + ['liquid', 'd1', 'd2'].map(n => `<g data-p="${n}">${path(P[n])}</g>`).join('')
          + a.smoke.map(sm => `<path data-smoke='${esc(JSON.stringify(sm.pts))}' fill="none" stroke="currentColor" stroke-width="${sm.w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
        if (a.kind === 'coffee') {   // the unlit glass tubes of the steam stay faintly visible, like a neon sign that's switched off
          const line = sm => 'M' + sm.pts.map(p => p.join(',')).join(' L');
          pre = ['d1', 'd2'].map(n => `<path d="${esc(P[n])}" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="1.4"/>`).join('') + a.smoke.map(sm => `<path d="${line(sm)}" fill="none" stroke="currentColor" stroke-opacity=".35" stroke-width="${sm.w}" stroke-linecap="round" stroke-linejoin="round"/><path d="${line(sm)}" fill="none" stroke="#0b0710" stroke-width="${sm.w - 3.5}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
        }
        if (a.kind === 'halo') {     // the cross stays lit; the halo sweeps on around it like a loading ring, in the blog's neon orange
          const [cx, cy] = a.center;
          lit = path(P.cross)
            + `<mask id="${id}-sweep" maskUnits="userSpaceOnUse" x="-50" y="-50" width="500" height="500"><path data-p="sweep" data-c="${cx},${cy}" fill="#fff" d=""/></mask>`
            + `<g data-p="halo" mask="url(#${id}-sweep)"><path d="${esc(P.halo)}" style="fill:var(--amber)" fill-rule="evenodd"/></g>`;
          pre = `<path d="${esc(P.halo)}" fill="none" style="stroke:var(--amber)" stroke-opacity=".35" stroke-width="1.4"/>`;   // the unlit tube, faintly visible
        }
        if (a.kind === 'eyes') {
          lit = path(P.base) + a.rings.map(path).join('');
          over = a.whites.map((w, i) => `<clipPath id="${id}-e${i}"><path d="${esc(w)}"/></clipPath><path d="${esc(w)}" fill="#000"/>`).join('')
            + a.pupils.map((p, i) => `<g clip-path="url(#${id}-e${i})">` + GAZES.map(([gx, gy], g) => {
                const cx = (p.cx + gx * p.dx).toFixed(1), cy = (p.cy + gy * p.dy).toFixed(1);
                return `<ellipse data-p="pupil" data-g="${g}" cx="${cx}" cy="${cy}" rx="${p.rx}" ry="${p.ry}" fill="currentColor" opacity="${g ? 0 : 1}"/>`;
              }).join('') + `</g>`).join('')
            + a.rings.map(path).join('');
        }
        icons[t.id] = `<svg class="ico" data-kind="${esc(a.kind)}" viewBox="${esc(a.viewBox)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${pre}<filter id="${id}" x="-40%" y="-40%" width="180%" height="180%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${4 * k}" result="a"/><feGaussianBlur in="SourceGraphic" stdDeviation="${12 * k}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="a"/><feMergeNode in="SourceGraphic"/></feMerge></filter><g filter="url(#${id})">${lit}</g>${over}</svg>`;
      } catch (e) { icons[t.id] = ''; }
    }));
  }
  function render(data) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    box.innerHTML = data.threads.map(t => {
      const dates = data.posts.filter(p => p.thread === t.id).map(p => day(p.date)).sort((a, b) => b - a);
      const last = dates[0], fresh = last && (today - last) / 864e5 <= NEW_DAYS;
      const on = followed(t.id);
      return `<div class="thread" style="--c:var(--${esc(t.color)})">
        <a class="go" href="thread.html?t=${encodeURIComponent(t.id)}">
          <span class="art">${fresh ? '<span class="new">NEW POST</span>' : ''}${icons[t.id] || ''}<span class="jp" lang="ja">${esc(toJP(t.title))}</span></span>
          <b>${esc(t.title)}</b>
          <small>${last ? 'LAST UPD: ' + fmt(last) : 'NO POSTS YET'}</small>
        </a>
        <a class="follow" href="thread.html?t=${encodeURIComponent(t.id)}#follow" aria-label="Follow ${esc(t.title)}">FOLLOW</a>
      </div>`;
    }).join('');
  }
  fetch('assets/blog.json', { cache: 'no-cache' }).then(r => r.json()).then(async data => { await loadIcons(data.threads); render(data); }).catch(() => { box.textContent = 'THREADS COULDN’T LOAD'; });
}

/* ---------- ticker with live Nashville time ---------- */
/* ---------- ticker: an endless loop that always fills the screen, saying what the operator is up to right now ---------- */
function nashville() {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit', hour12: false, weekday: 'short' }).formatToParts(new Date());
  const get = t => p.find(x => x.type === t)?.value;
  return { mins: (+get('hour') % 24) * 60 + +get('minute'), day: get('weekday'),
           shown: new Date().toLocaleTimeString('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' }).replace(' ', '') };
}
const toMins = hm => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
function doingNow(now) {
  const hit = DOING.find(d => (!d.days || d.days.includes(now.day)) &&
    (toMins(d.from) <= toMins(d.to) ? now.mins >= toMins(d.from) && now.mins < toMins(d.to) : now.mins >= toMins(d.from) || now.mins < toMins(d.to)));
  return (hit || DOING[DOING.length - 1]).text;
}
const run = document.getElementById('run');
let tickX = 0, tickHalf = 0, tickLast = 0;
function tick() {
  const now = nashville();
  const unit = `LOCAL TIME NASHVILLE TN ${now.shown}&nbsp;&nbsp;/&nbsp;&nbsp;CURRENTLY OPERATOR IS ${doingNow(now)}&nbsp;&nbsp;/`;
  // one half holds enough copies to cover the screen; the second half repeats it, so the loop never shows a gap
  run.innerHTML = `<span>${unit}</span>`;
  const one = run.firstElementChild.getBoundingClientRect().width || 1;
  const copies = Math.ceil(innerWidth / one) + 1;
  run.innerHTML = `<span>${unit}</span>`.repeat(copies * 2);
  tickHalf = one * copies;
  tickX %= tickHalf;
}
function tickFrame(ms) {
  const dt = tickLast ? Math.min(50, ms - tickLast) : 0; tickLast = ms;
  if (!reduce && tickHalf) {
    tickX = (tickX + dt * TICKER_SPEED / 1000 * Math.max(1, innerWidth / 900)) % tickHalf;   // a touch faster on wide screens
    run.style.transform = `translateX(${-tickX}px)`;
  }
  requestAnimationFrame(tickFrame);
}
tick(); setInterval(tick, 30000); addEventListener('resize', tick);
document.fonts?.ready.then(tick);
requestAnimationFrame(tickFrame);

/* ---------- wind-blown strands ---------- */
function catmull(pts, n) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
const BASE = STRANDS.map(s => catmull(s, 10));
for (const v of Object.values(DESK_SETS)) v.base = v.strands.map(([sw, p]) => [sw, catmull(p, 10)]);

let breeze = 0, lastX = null, lastY = null;
addEventListener('pointermove', e => {
  if (lastX !== null) breeze = Math.min(1.6, breeze + Math.hypot(e.clientX - lastX, e.clientY - lastY) / 300);
  lastX = e.clientX; lastY = e.clientY;
});

// wind like trees: each strand bends from its root as one piece (a slow lean that springs back),
// the outer part whips a little behind the lean, and the very tips flutter like leaves
function sway(s, T, ph, gust) {
  const lean = .55 * Math.sin(T * .55 + ph) + .3 * Math.sin(T * 1.27 + ph * 1.9) + .15 * Math.sin(T * 2.7 + ph * .7);
  const whip = Math.sin(2 * Math.PI * (s * .6 - T * .42) + ph) * s * s;
  const leaf = Math.sin(2 * Math.PI * (s * 3.1 - T * 1.6) + ph * 2) * s ** 3;
  return ((30 * lean * gust + 4) * s * s + 9 * whip * gust + 3 * leaf * (gust + .3)) * (reduce ? .25 : 1);
}
const PAD_T = .45, PAD_B = .25;   // empty room around the strands, as a share of their height
class Wind {
  constructor(cv) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.set = null; this.color = cv.dataset.color;
    this.on = false; this.seed = Math.random() * 100;
    new ResizeObserver(() => this.size()).observe(cv);
    new IntersectionObserver(([e]) => { this.on = e.isIntersecting; }, { root: deck }).observe(cv);
  }
  size() {
    const r = this.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    this.w = r.width; this.h = r.height;
    this.cv.width = r.width * d; this.cv.height = r.height * d;
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  drawDesk(t) {
    const { ctx, w, h } = this, H = h / 2;                     // the seam between the two slides sits at H
    ctx.clearRect(0, 0, w, h);
    const d = Math.min(w / 1728, H / 1117), ox = (w - 1728 * d) / 2, sh = this.set.shift;
    const px = ([fx, fy]) => [ox + fx * d, H + (fy + sh) * d];   // frame units -> canvas pixels, lined up at the seam
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = this.color;
    const T = t + this.seed;
    const gust = .45 + .35 * (.5 + .5 * Math.sin(T * .31)) * (.5 + .5 * Math.sin(T * .113 + 1)) + .25 * Math.max(0, Math.sin(T * .07)) ** 6 + breeze * .5;
    this.set.base.forEach(([sw, pts], si) => {
      const n = pts.length - 1, ph = si * 1.7, k = sw / 17 * d;   // sway grows with the strand's thickness, as on phones
      ctx.lineWidth = sw * d; ctx.beginPath();
      const out = [];
      for (let i = 0; i <= n; i++) {
        const s = i / n, p = pts[i], q = pts[Math.min(n, i + 1)], o = pts[Math.max(0, i - 1)];
        let nx = -(q[1] - o[1]), ny = q[0] - o[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
        const dd = sway(s, T, ph, gust), lift = -8 * s * s * gust;
        const [x, y] = px(p); out.push([x + nx * dd * k, y + (ny * dd + lift) * k]);
      }
      // roots are planted off screen like trees: each one curves out past the nearest screen edge it is heading toward.
      // A tip does the same when it sits outside the Figma frame, so no strand end ever shows unless the design shows it.
      const pad = sw * d + 40, off = ([x, y]) => x < ox || x > ox + 1728 * d || y < 0 || y > h;
      const reachOut = (e, f, root) => {
        let tx = e[0] - f[0], ty = e[1] - f[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
        const edges = root ? [[e[0], -1, 0], [w - e[0], 1, 0]] : [[e[0], -1, 0], [w - e[0], 1, 0], [e[1], 0, -1], [h - e[1], 0, 1]];   // distance, outward normal
        const [, gx, gy] = edges.reduce((best, cur) => {
          const score = Math.max(0, cur[0]) / Math.max(.25, tx * cur[1] + ty * cur[2]);
          return score < best[3] ? [...cur, score] : best;
        }, [0, 0, 0, Infinity]);
        const r = root ? 90 : 160, c = [e[0] + tx * r * d, e[1] + ty * r * d];
        const end = gx ? [gx < 0 ? -pad : w + pad, c[1] + ty * 140 * d] : [c[0] + tx * 140 * d, gy < 0 ? -pad : h + pad];
        return [c, end];
      };
      const tipOff = off(out[n]);
      if (tipOff) { const [c, e] = reachOut(out[n], out[n - 1]); out.push(c, e); }
      { const [c, e] = reachOut(out[0], out[1], true); out.unshift(e, c); }
      let prev;
      out.forEach(([x, y], i) => {
        if (!i) ctx.moveTo(x, y);
        else { const mx = (prev[0] + x) / 2, my = (prev[1] + y) / 2; ctx.quadraticCurveTo(prev[0], prev[1], mx, my); }
        prev = [x, y];
      });
      ctx.lineTo(prev[0], prev[1]); ctx.stroke();
    });
  }
  draw(t) {
    const { ctx, w, h } = this;
    if (!w) return;
    ctx.clearRect(0, 0, w, h);
    if (this.set) return this.drawDesk(t);
    const dh = h / (1 + PAD_T + PAD_B), sx = w / 402, sy = dh / 397, k = Math.min(sx, sy * 1.15), oy = dh * PAD_T, ox = 0;
    ctx.lineWidth = 17 * k; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = this.color;
    // gusts: a slow swell that sometimes surges, like wind crossing a meadow
    const T = t + this.seed;
    const gust = .45 + .35 * (.5 + .5 * Math.sin(T * .31)) * (.5 + .5 * Math.sin(T * .113 + 1)) + .25 * Math.max(0, Math.sin(T * .07)) ** 6 + breeze * .5;
    BASE.forEach((pts, si) => {
      const n = pts.length - 1, ph = si * 1.7;
      ctx.beginPath();
      let prev;
      for (let i = 0; i <= n; i++) {
        const s = i / n, p = pts[i], q = pts[Math.min(n, i + 1)], o = pts[Math.max(0, i - 1)];
        let nx = -(q[1] - o[1]), ny = q[0] - o[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
        const d = sway(s, T, ph, gust);
        const lift = -8 * s * s * gust;                     // gusts lift the strands a little
        const x = ox + p[0] * sx + nx * d * k, y = oy + p[1] * sy + (ny * d + lift) * k;
        if (!i) ctx.moveTo(x, y);
        else { const mx = (prev[0] + x) / 2, my = (prev[1] + y) / 2; ctx.quadraticCurveTo(prev[0], prev[1], mx, my); }
        prev = [x, y];
      }
      ctx.lineTo(prev[0], prev[1]);
      ctx.stroke();
    });
  }
}
const winds = [...document.querySelectorAll('canvas.wind')].map(c => new Wind(c));
// each strand set is one drawing laid across the edge between two slides, as in the Figma file:
// orange crosses from the intro into My Work, blue from Active Builds into the last slide
const SEAMS = [['seam1', 'work', 397 - 44, .32], ['seam2', 'ideas', 236, .5]];
function placeSeam() {
  const desk = innerWidth >= 900;
  for (const w of winds) w.set = desk ? DESK_SETS[w.cv.id] || null : null;
  if (desk) {                                 // desktop: each seam canvas covers the two slides its strands cross
    for (const [id, below] of SEAMS) {
      const c = document.getElementById(id), lower = document.getElementById(below);
      c.style.top = (lower.offsetTop - innerHeight) + 'px'; c.style.height = 2 * innerHeight + 'px';
    }
    return;
  }
  for (const [id, below, above, deskH] of SEAMS) {
    const c = document.getElementById(id), top = document.getElementById(below).offsetTop;
    const h = Math.min(397 * innerWidth / 402, innerHeight * (innerWidth >= 900 ? deskH : .5));
    c.style.height = h * (1 + PAD_T + PAD_B) + 'px'; c.style.top = (top - h * above / 397 - h * PAD_T) + 'px';
  }
}
addEventListener('resize', placeSeam); placeSeam();

/* ---------- eyes: side-to-side glances, timed like hand-drawn animation ---------- */
const EYES = [{"home": [132, 155.0], "range": [-1, 23, -32.0, 20.0]}, {"home": [198, 155.5], "range": [-1, 23, -32.0, 19.0]}];
const eyeEls = [...document.querySelectorAll('#hi .eye')];
const pupils = [...document.querySelectorAll('#hi .pupil')];
const rnd = (a, b) => a + Math.random() * (b - a);
let look = [0, 0], from = [0, 0], to = [0, 0], lookT = 1, nextLook = 2;
function eyesFrame(sec) {
  if (sec >= nextLook && lookT >= 1) {                    // hold, then dart to a new spot
    from = look.slice();
    to = [from[0] > .2 ? 0 : (Math.random() < .7 ? 1 : .5), 0];   // only side to side; home is where you drew them
    lookT = 0; nextLook = sec + (to[0] ? rnd(.8, 1.8) : rnd(2, 4));
  }
  if (lookT < 1) {
    lookT = Math.min(1, lookT + 1 / 5);                   // about five drawings per glance
    const e = 1 - (1 - lookT) ** 3, o = Math.sin(lookT * Math.PI) * .12;
    look = [from[0] + (to[0] - from[0]) * (e + o), from[1] + (to[1] - from[1]) * (e + o)];
  }
  pupils.forEach((p, i) => {
    const r = EYES[i].range;
    const x = look[0] < 0 ? -look[0] * r[0] : look[0] * r[1];
    const y = look[1] < 0 ? -look[1] * r[2] : look[1] * r[3];
    p.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
  });
}

/* ---------- last slide: he looks at you, then up at the words, and back ---------- */
const ME = [{"left": -7.0, "up": -29.0}, {"left": -7.0, "up": -29.0}];
const mp = [...document.querySelectorAll('#ideas .mpupil')];
let mLook = [0, 0], mFrom = [0, 0], mTo = [0, 0], mT = 1, mNext = 1.5, atWords = false;
function meFrame(sec) {
  if (sec >= mNext && mT >= 1) {
    atWords = !atWords;
    mFrom = mLook.slice(); mTo = atWords ? [1, 1] : [0, 0]; mT = 0;
    mNext = sec + (atWords ? rnd(1.2, 2) : rnd(2.2, 3.6));
  }
  if (mT < 1) {
    mT = Math.min(1, mT + 1 / 5);
    const e = 1 - (1 - mT) ** 3, o = Math.sin(mT * Math.PI) * .1;
    mLook = [mFrom[0] + (mTo[0] - mFrom[0]) * (e + o), mFrom[1] + (mTo[1] - mFrom[1]) * (e + o)];
  }
  mp.forEach((p, i) => p.setAttribute('transform', `translate(${(mLook[0] * ME[i].left).toFixed(2)} ${(mLook[1] * ME[i].up * .9).toFixed(2)})`));
}

// the neon eyes' pupil positions, like the frames of a waving neon arm: middle, left, right, up
const GAZES = [[0, .1], [-1, -.15], [1, -.15], [0, -.75]];

/* ---------- the blog signs come alive: frames drift, steam rises, coffee sloshes, eyes look around ---------- */
const signAnim = (() => {
  const box = document.getElementById('threads');
  let cached = null, seen = 0;
  // the eyes switch between their drawn positions with a hard cut, like a neon sign: middle, left, middle, right, middle, up…
  const LOOK = [0, 1, 0, 2, 0, 1, 2, 1, 0, 3];
  let gaze = { step: 0, next: 1.2, cut: 0 }, smokeBoxes = null;
  function parts() {
    const svgs = box.querySelectorAll('svg.ico');
    if (svgs.length === seen && cached) return cached;
    seen = svgs.length; smokeBoxes = null;
    const q = (k, n) => box.querySelector(`svg[data-kind="${k}"] [data-p="${n}"]`);
    cached = { sweep: q('halo', 'sweep'), halo: q('halo', 'halo'), frame: q('frames', 'frame'), a: q('frames', 'a'), b: q('frames', 'b'), liquid: q('coffee', 'liquid'), d1: q('coffee', 'd1'), d2: q('coffee', 'd2'),
      smoke: [...box.querySelectorAll('svg[data-kind="coffee"] [data-smoke]')].map(el => ({ el, pts: JSON.parse(el.dataset.smoke) })), pupils: [...box.querySelectorAll('svg[data-kind="eyes"] [data-p="pupil"]')] };
    return cached;
  }
  const c = el => { const b = el.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  return sec => {
    const p = parts();
    const T = Math.floor(sec * 12) / 12;          // drawn on twos, like hand animation
    // steam: the tubes stay put and light up like a neon sign: one curl after another clicks on with a stutter,
    // they hold, then all switch off together and the cycle starts again
    const cyc = sec % 4.8;
    const neon = (start) => { const dt = cyc - start; return cyc < 3.9 && dt >= 0 && !(dt > .06 && dt < .13) && !(dt > .2 && dt < .24); };
    // frames: the big frame clicks on, then the small picture, then the tall one; they hold, then all switch off together
    [[p.frame, .3], [p.a, .9], [p.b, 1.5]].forEach(([el, t]) => { if (el) el.setAttribute('opacity', neon(t) ? 1 : 0); });
    p.smoke.forEach(({ el, pts }, si) => {
      if (!el._set) { el.setAttribute('d', 'M' + pts.map(q => q.join(',')).join(' L')); el._set = true; }
      el.setAttribute('opacity', neon(1.3 + si * .55) ? 1 : 0);
    });
    // coffee: the surface stays still; the two drips light up like neon, before the steam
    [p.d1, p.d2].forEach((el, i) => { if (el) el.setAttribute('opacity', neon(.3 + i * .45) ? 1 : 0); });
    // halo: sweeps round from the top like a loading ring (in steps, on twos), stutters as it catches, holds, then switches off
    if (p.sweep) {
      const [cx, cy] = p.sweep.dataset.c.split(',').map(Number), R = 400;
      const t = Math.floor(cyc * 12) / 12, fill = Math.max(0, Math.min(1, (t - .4) / 1.3));
      if (fill >= 1) p.sweep.setAttribute('d', 'M-50,-50H450V450H-50Z');
      else {
        const ang = -Math.PI / 2 + fill * 2 * Math.PI, x = cx + R * Math.cos(ang), y = cy + R * Math.sin(ang);
        p.sweep.setAttribute('d', fill <= 0 ? '' : `M${cx},${cy}L${cx},${cy - R}A${R},${R} 0 ${fill > .5 ? 1 : 0} 1 ${x.toFixed(1)},${y.toFixed(1)}Z`);
      }
      p.halo.setAttribute('opacity', cyc < 3.9 && neon(1.7) || (cyc >= .4 && cyc < 1.7) ? 1 : 0);
    }
    // eyes: like the frames of a neon sign, one pupil position is lit at a time and it jumps to the next with a hard cut
    // (a split second dark in between, the way a sign's circuits switch over)
    if (p.pupils.length) {
      if (sec >= gaze.next) { gaze.step = (gaze.step + 1) % LOOK.length; gaze.cut = sec; gaze.next = sec + (LOOK[gaze.step] ? rnd(.55, .9) : rnd(.9, 1.6)); }
      const on = LOOK[gaze.step], dark = sec - gaze.cut < .08;
      p.pupils.forEach(el => el.setAttribute('opacity', !dark && +el.dataset.g === on ? 1 : 0));
    }
  };
})();

let last = 0;
function loop(ms) {
  requestAnimationFrame(loop);
  if (ms - last < 1000 / 24) return;   // drawn at 24 frames a second, like hand animation
  last = ms;
  breeze *= .92;
  winds.forEach(w => w.on && w.draw(ms / 1000));
  if (!reduce && cur === 0) eyesFrame(ms / 1000);
  if (!reduce && cur === 4) meFrame(ms / 1000);
  if (!reduce && cur === 2) signAnim(ms / 1000);
}
requestAnimationFrame(loop);

}
