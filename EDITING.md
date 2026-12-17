# Editing your site by hand

Everything is plain HTML, CSS and JavaScript. No build tools, nothing to install.
Open a file in any text editor (VS Code is a good free one), change it, save it, and upload it to GitHub.
The site updates about a minute later.

To preview changes on your computer before uploading, open the folder in VS Code,
install the **Live Server** extension, then right-click `index.html` → **Open with Live Server**.

---

## Where everything lives

```
index.html            the home page: all the words, links and the order of the 5 slides
thread.html           the blog feed page
post.html             a single blog post page
privacy.html          the privacy page

assets/
  css/hub.css         how the home page looks: colours, fonts, sizes, positions
  css/blog.css        how the blog pages look
  js/settings.js      work cards and the ticker schedule  ← the one JS file you'll edit
  js/hub.js           makes the home page move (swiping, ticker, strands, eyes). No need to edit.
  js/strands.js       the traced shapes of the orange and blue strands. No need to edit.
  js/art.js           the moving eye drawings. No need to edit.
  js/jp.js            writes the Japanese labels from the titles above them
  js/blog.js          the blog pages' code
  img/                pictures used on the home page (work cards, your face, arrow)
  threads/            the neon sign drawings for each blog thread
  fonts/              the font files

admin/                the phone editor for posting (set up in SETUP.md)
content/              your blog posts and threads (written by the phone editor)
```

---

## Common changes

**Change words on the home page**
Open `index.html`. Each slide is marked with a comment like `<!-- ============ SLIDE 2 · MY WORK ============ -->`.
Change the text between the tags. `<br>` is a line break.

**Change a colour**
Open `assets/css/hub.css`. The colours are at the very top under **SETTINGS** (for example `--orange: #f46036;`).
Change the hex code and every place that uses that colour updates.

**Change the fonts**
Same place, just below the colours: `--disp` (big headings), `--sans` (labels and buttons),
`--px` (blog pixel text), `--wide` ("OPERATOR ENTRIES").

**Add, remove or reorder work cards**
Open `assets/js/settings.js` → **WORK CARDS**. One line per card:
```js
{ img: 'assets/img/my-new-project.jpg', t: 'PROJECT NAME · WEBSITE' },
```
Put the picture in `assets/img/` first. Tall pictures (3:4) fit the cards best.

**Change what the ticker says**
Open `assets/js/settings.js` → **TICKER**. Add lines like:
```js
{ from: '06:00', to: '08:00', text: 'MAKING COFFEE' },
{ from: '09:00', to: '12:00', text: 'AT CHURCH', days: ['Sun'] },
```
Times are Nashville time on a 24-hour clock. The first matching line wins; the last line is the fallback.

**Link your apps and the "Tell me ur ideas" button**
In `index.html`, change `href="#builds"` on each app to the app's address
(for example `href="https://operator-terminal-six.vercel.app"`), and the idea button's
`href="#ideas"` to your email, like `href="mailto:you@example.com"`.

**Change the spinning ring of words on slide 1**
In `index.html`, slide 1: edit the words inside `<textPath ...>…</textPath>`.
If you change the length a lot, adjust `textLength="1238"` so it wraps around exactly once.

**Move or resize something on desktop**
In `assets/css/hub.css`, scroll to **DESKTOP LAYOUT**, then find the slide.
Positions use the same numbers as Figma: `--x: 864; --y: 294;` is X 864, Y 294 in the 1728 × 1117 frame.
Sizes are written `calc(85 * var(--d))`, meaning 85 px in the Figma frame.
`--L: 120` at the top of that section is the left edge of all text on every slide.

**Move or resize something on phones**
Same file, **PHONE LAYOUT** section. Sizes are written `calc(45 * var(--u))`, meaning 45 px in the 402-wide Figma phone frame.

**Blog threads and posts**
Posts: use the phone editor at `/admin` (see SETUP.md). Dates and Japanese labels update on their own.
Threads live in two places, and both must match:
1. `content/threads.json`: one block per thread (id, title, tab name, colours, neon sign files). Their order in the file is the order of the signs and the tabs..
2. `admin/config.yml`: the Thread dropdown under `options:`, where `value` is the thread's id.
A brand-new thread also needs its neon sign drawing in `assets/threads/` (icon-ID.svg and anim-ID.json). Easiest is to send Claude a drawing.

---

## Tips

- Change one thing at a time, then check it. If something breaks, undo that one change.
- Each slide has an id: `#hi`, `#work`, `#blog`, `#builds`, `#ideas`. Search `hub.css` for it to find every style for that slide.
- GitHub keeps every old version. In your repository, click a file → **History** to see or restore an earlier one.
