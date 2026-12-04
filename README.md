# FTG-SL Graduate Platform

The official registry website for the **Foundation of Türkiye Graduates – Sierra Leone**.
Anyone who studied in Türkiye can register their journey: where they studied, when they graduated
(or stopped), and where they are now.

## What's inside

| Page | What it does |
|---|---|
| **Home** (`#/`) | Landing page with live statistics and a call to register |
| **Register** (`#/register`) | 5-step guided form with autosave, validation, and a searchable list of 180+ Turkish universities that fills in the city for you |
| **Community** (`#/community`) | Public, **anonymous** charts: graduates per year, top cities and universities, where members live now, occupations, sectors |
| **About** (`#/about`) | Mission and privacy notice |
| **Admin** (`#/admin`) | Private dashboard: search and filter, full record view, delete, **export to Excel/CSV** |

What each person can submit:
- **About you:** name, email, phone/WhatsApp, gender, year of birth, home district
- **Studies in Türkiye:** one or more programmes, each with university, city, level, field, start year, funding and language. Each programme is marked as **Graduated** (with graduation year), **Still studying** (expected year), **Stopped** (year stopped and reason) or **Transferred**
- **Now:** country, city, occupation, employer, role, sector, LinkedIn
- **Community:** interests (mentoring, events…), a short story, and consent

## Try it locally

You need Node.js 18 or newer and Python 3. The build step converts the code so it also runs on
older phones (Android Chrome/WebView 64+ from about 2018, iPhones on iOS 14.5+), bundles the
database library, and writes the finished site to `dist/`.

```bash
cd ftg-sl-platform
```

```bash
npm install
```

```bash
npm run serve
```

Then open http://localhost:8080. Netlify runs the same build automatically on every push.

If `js/config.js` has no Supabase details, it runs in **demo mode**: it uses 64 sample records, and new registrations are saved only in your browser.
The admin passcode in demo mode is `ftg-admin`; change it in `js/config.js`.

## Go live (about 15 minutes, free)

### 1. Create the database (Supabase)
1. Create a free account at https://supabase.com and create a **New project**.
2. Open **SQL Editor → New query**, paste the whole of `supabase/schema.sql`, and click **Run**. Then do the same with `supabase/self-update.sql`.
3. Go to **Project Settings → API** and copy the **Project URL** and the **anon / publishable key**.

### 2. Connect the website
Edit `js/config.js`:
```js
SUPABASE_URL: "https://YOUR-PROJECT.supabase.co",
SUPABASE_ANON_KEY: "YOUR-ANON-KEY",
CONTACT_EMAIL: "your-real-email@…",
```
The anon key is safe to publish. The database's security rules let the public **only submit**. They can never read anyone's records.

### 3. Create your admin account
1. In Supabase, go to **Authentication → Users → Add user** and enter your email and a strong password.
2. Copy the new user's **ID**, then run this in the SQL Editor:
   ```sql
   insert into public.admins (user_id) values ('PASTE-USER-ID-HERE');
   ```
3. Sign in at `yoursite/#/admin` with that email and password. Repeat these steps for each extra admin.

### 4. Publish the website
Any static host works. Free options:
- **Netlify:** drag and drop the `ftg-sl-platform` folder onto https://app.netlify.com/drop
- **Vercel** or **Cloudflare Pages:** import the folder or a GitHub repository; no build command is needed
- **GitHub Pages:** push the folder to a repository and enable Pages

The live platform is at **https://alumni.ftgsl.org** (domain `ftgsl.org`, managed in Netlify DNS).

## Privacy and security
- The table is protected by row-level security: anonymous visitors can insert only. Only accounts listed in `admins` can read, update or delete records.
- The public statistics come from a database function (`public_stats`) that returns **totals only**. No names, emails or phone numbers are returned.
- Each email address can register only once.
- A hidden "honeypot" field silently drops simple spam bots.
- CSV exports guard against spreadsheet formula injection.

## Customising
- **Colours and fonts:** the variables at the top of `css/styles.css`
- **Universities, countries, sectors and other lists:** `js/data.js`
- **Logo:** `assets/logo.png`, `assets/emblem.png`, `assets/favicon.png`

## Files
```
index.html          page shell (header, footer, loading screen, old-browser message)
css/styles.css      all styling
js/app.js           pages, registration wizard, charts, admin dashboard
js/store.js         data layer (Supabase or demo)
js/data.js          universities, cities, countries and other lists
js/polyfills.js     fallbacks for older phone browsers
js/config.js        your settings ← edit this
build.mjs           converts and bundles the site into dist/ (npm run build)
netlify.toml        Netlify settings: runs the build, publishes dist/
supabase/schema.sql database tables, security rules, statistics function
supabase/self-update.sql  "Update my details" page: graduates edit their own record with email + reference code (max 10 wrong tries per email per hour)
assets/             logo and icons
```

## If someone can't open the site
- If they see **"This page could not open on your browser"**, their browser is too old or is a
  data-saving browser such as Opera Mini. Ask them to open the link in an up-to-date Google Chrome.
- If they see a **Netlify login page**, the project is private. In Netlify go to
  **Manage → General → Project visibility** and make production public.

## Keeping the free database awake
Supabase pauses free-plan projects after about a week without activity. The GitHub Action
`.github/workflows/keep-database-awake.yml` asks the database for the public statistics once a
day so that never happens. If a run fails, GitHub emails you: open the Supabase dashboard and
click **Restore**. You can also run it by hand from the repository's **Actions** tab.

## Backups
The free plan has no automatic backups. Once a month, sign in to **Admin** and click
**Export CSV**, and keep the file somewhere safe (for example Google Drive).
