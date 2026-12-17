# Your site + blog editor: setup

You do this once, and it takes about 20 minutes. It's easiest on a computer, though a phone works too. After that you post from your phone.

## How it works
- Your site lives on **GitHub** for free, at `https://urbsdesign.github.io`.
- You post from **yoursite/admin** on your phone: pick a thread, add photos, write a description, then tap **Save**.
- About a minute later the post is live on your site.
- There's no database or server for anyone to break into. Each post is a small file in your GitHub project.
- Photos are shrunk and re-saved on your phone before they upload. That strips hidden data like the GPS location where you took them. As a backup, the site strips it again when it publishes.

---

## 1. Make a GitHub account
1. Go to **github.com** and sign up. It's free.
2. Turn on **two-factor authentication** under Settings → Password and authentication. Your account controls your site, so protect it.

## 2. Create the project for your site
1. Tap **+** → **New repository**.
2. For **Repository name**, type exactly `urbsdesign.github.io`, using your real username.
3. Choose **Public**, which is what makes free hosting possible. Then tap **Create repository**.

## 3. Upload the site files
1. Unzip `creative-hub-site.zip` on your computer.
2. In your new repository, click **uploading an existing file**.
3. Drag in **everything inside** the unzipped folder, including the `.github` folder.
   - Mac: Finder hides folders that start with a dot. Press **Cmd + Shift + .** to show them.
   - Windows: in File Explorer, choose View → Show → Hidden items.
4. Click **Commit changes**.

## 4. Tell the editor where your site lives
1. In the repository, open `admin/config.yml` and click the ✏️ pencil.
2. Change `repo: Urbsdesign/urbsdesign.github.io` to your username in both places.
3. Click **Commit changes**.

## 5. Turn on the website
1. Go to **Settings** → **Pages**.
2. Under **Build and deployment** → **Source**, pick **GitHub Actions**.
3. Open the **Actions** tab and wait for the green check (about 1 minute). If it hasn't started, open **Publish site** and tap **Run workflow**.
4. Visit `https://urbsdesign.github.io`. That's your site.

## 6. Make your posting key (on your phone)
This key lets your phone post to this one site and nothing else.
1. On github.com, go to your photo → **Settings** → **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Fill it in:
   - **Name:** `blog posting`
   - **Expiration:** 1 year. Set a reminder to make a new one.
   - **Repository access:** *Only select repositories* → pick your site.
   - **Permissions → Repository permissions → Contents:** **Read and write**. Leave everything else alone.
3. Tap **Generate token** and copy it. GitHub only shows it once.

## 7. Sign in to your editor
1. On your phone, open `https://urbsdesign.github.io/admin/`.
2. Tap **Sign In Using Access Token** and paste the key. Don't use the "Sign In with GitHub" button; it needs extra setup you don't need.
3. Add it to your home screen: Share → **Add to Home Screen**. Now it opens like an app.

## 8. Make a post ☕
Every post has the same parts:

| In the editor | Where it shows up |
|---|---|
| **Thread**: Brewing, Journal, Sketchbook or Meditations (you can rename or add these under **Threads**) | Which tab it's under, and its color |
| **Title** | Big title on the feed and the post page. It's also the ↗ button under other posts. |
| **Short description** | The few lines on the feed, and the opening lines of the post |
| **More** (optional): stack of blocks | The rest of the post page, in the order you stack them |
| **Date** | Fills itself in. Change it if you're posting something from earlier. |

The blocks under **More** are how you put photos anywhere in the post. Tap **Add block** and pick one:
- **Text**: a paragraph or a few.
- **Photos**: a swipeable row of up to 10. Photos in your post also appear at the top of its feed card.
- **Video link**: paste a YouTube or Vimeo link.

Drag blocks to reorder them, or tap ⋮ on a block to delete it. A post can be just a title and description, with no blocks at all.

To post the latte, tap **Posts** → **New**. Pick **Brewing**, type the title and a short description, add a **Photos** block and choose your shots, then tap **Save**. It's live in about a minute. The same editor works from your computer at the same address.

Before you share your site, delete the 4 sample posts: open each one → ⋮ menu → **Delete**.

---

## Keeping it safe
- **Lost your phone?** On github.com, go to Settings → Developer settings → Fine-grained tokens and delete the `blog posting` key. Nobody can post anymore. Make a new key when you're set up again.
- Never paste your key anywhere except your own `/admin` page.
- Videos: paste a YouTube or Vimeo link instead of uploading the file. Phone videos carry your location and are too big for GitHub. On your site, the video only loads when someone taps play.
- The editor (Sveltia CMS 5.7.5) is stored inside your own site in `admin/cms`, so nobody else can change its code. To update it someday, ask Claude to swap in the newer version.

## Where things are
| What | Where |
|---|---|
| Your posts | `content/posts/` (one file per post) |
| Your photos | `media/posts/` |
| Thread names and colors | `content/threads.json` |
| Home page | `index.html` |
| Blog feed page | `thread.html` |
| One post | `post.html` |
| Blog look and code | `assets/css/blog.css`, `assets/js/blog.js` |
| Editor settings | `admin/config.yml` |
| Publishing robot | `.github/workflows/deploy.yml` |
