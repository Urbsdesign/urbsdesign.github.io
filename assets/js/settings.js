/* ==================================================================
   SETTINGS: the content you'll most often want to change.
   Edit the lists below and save; nothing else needs to change.
   ================================================================== */


/* ---------- 1. WORK CARDS (slide 2, "See what I've created") ----------
   One line per card, in the order they appear.
     img: the picture (put image files in assets/img/)
     t:   the caption at the bottom of the card
   A card with no img shows as a grey "coming soon" card. */
const WORK = [
  { img: 'assets/img/work1.jpg', t: 'THE GARDEN CREATIVE · WEBSITE' },
  { img: 'assets/img/work2.jpg', t: 'THE GARDEN · PROJECTS PAGE' },
  { img: 'assets/img/work3.jpg', t: 'THE GARDEN · MOBILE' },
  { t: 'NEXT PROJECT' }
];


/* ---------- 2. TICKER (bottom of slide 4) ----------
   What "CURRENTLY OPERATOR IS ..." says at each time of day, in Nashville time
   (24-hour clock, so 5pm is 17:00). The first line that matches wins.
   Optional: days: ['Sat', 'Sun'] limits a line to those days (Mon Tue Wed Thu Fri Sat Sun).
   A line that runs past midnight works too, e.g. from: '23:00', to: '06:00'.
   Example lines:
     { from: '06:00', to: '08:00', text: 'MAKING COFFEE' },
     { from: '09:00', to: '12:00', text: 'AT CHURCH', days: ['Sun'] },
   The last line is used whenever nothing else matches. */
const DOING = [
  { from: '00:00', to: '24:00', text: 'WORKING' }
];

// how fast the ticker slides, in pixels per second (on phones)
const TICKER_SPEED = 60;


/* ---------- 3. FOLLOW BY EMAIL (blog) ----------
   Your Buttondown username, e.g. 'urbsdesign' (from buttondown.com/urbsdesign).
   While it's empty, Follow only remembers on the visitor's own device. */
const NEWSLETTER = 'urbsdesign';


/* ---------- 4. COMMENTS (blog) ----------
   The web address of your Cloudflare comments helper, e.g. 'https://comments.yourname.workers.dev'.
   While it's empty, posts say comments are coming soon instead of showing the comment box. */
const COMMENTS_URL = 'https://comments.urbsdesignco.workers.dev';
