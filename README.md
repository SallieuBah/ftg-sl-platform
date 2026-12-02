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

The site has no build step. Serve the folder with any static server:

```bash
cd ftg-sl-platform
```

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080. Opening `index.html` by double-clicking will not work; it must be served.

Out of the box it runs in **demo mode**: it uses 64 sample records, and new registrations are saved only in your browser.
The admin passcode in demo mode is `ftg-admin`; change it in `js/config.js`.

## Go live (about 15 minutes, free)

### 1. Create the database (Supabase)
1. Create a free account at https://supabase.com and create a **New project**.
2. Open **SQL Editor → New query**, paste the whole of `supabase/schema.sql`, and click **Run**.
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

Then point your domain (for example `ftg-sl.org`) at it from the host's dashboard.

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
index.html          page shell (header, footer)
css/styles.css      all styling
js/app.js           pages, registration wizard, charts, admin dashboard
js/store.js         data layer (Supabase or demo)
js/data.js          universities, cities, countries and other lists
js/config.js        your settings ← edit this
supabase/schema.sql database tables, security rules, statistics function
assets/             logo and icons
```
