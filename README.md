# Sai Rajaram J: portfolio

Next.js (App Router) and CSS Modules. Projects are stored in Postgres and edited at `/?admin=true`.

## Put it online

The site is on Vercel, so these steps use Vercel with a free Neon Postgres database.

1. **Push this code** to the GitHub repository that your Vercel project uses.
2. **Add the database.** In the Vercel project, open **Storage**, create a **Neon** Postgres database and connect it
   to the project. This adds `DATABASE_URL`.
3. **Add two environment variables** under **Settings > Environment Variables**:
   - `ADMIN_PASSWORD`: your admin password, at least 12 characters.
   - `SESSION_SECRET`: a random value, at least 32 characters. Create one with
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
4. **Redeploy**, because environment variables apply only to new deployments.
5. Open `https://your-site.vercel.app/?admin=true` and sign in.

The tables and starting projects are created on the first connection. Before the database is added, the site still
works and shows the starting projects, but admin mode stays off.

## Run it locally

Requires Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in the three values
npm run dev
```

Open http://localhost:3000, or http://localhost:3000/?admin=true. With the same `DATABASE_URL` as the live site,
local edits change the live data, but the live page shows them only after the next save or deployment there.
Use a separate Neon branch for experiments.

## Manage projects

| To do this | Do this in admin mode |
|---|---|
| Choose the large card | Move that project above the other featured ones |
| Show a project as a card | Turn on **Featured** |
| Show it in the More projects list | Turn off **Featured** |
| Hide a Live demo or GitHub button | Leave that URL empty |
| Add a case study | Edit the project and use **Case study sections** |

Saved changes appear on the public site straight away.

## Change the other sections

These lists are in the code, at the top of each file. Edit, then push to redeploy.

| Section | File |
|---|---|
| Internships and college activities | `components/Experience.jsx` |
| Achievements, certifications and highlights | `components/ProfileHighlights.jsx` |
| Currently learning | `components/CurrentlyLearning.jsx` |

Internships change from Upcoming to Ongoing to Completed by themselves, using today's date.

## Security

- `?admin=true` only opens the sign-in form. Every read and change is checked on the server against a signed,
  HttpOnly cookie that lasts 8 hours.
- Five failed sign-ins from one address lock it for 15 minutes.
- Changing `ADMIN_PASSWORD` or `SESSION_SECRET` and redeploying signs out every session.
- Never commit `.env.local`. It is already in `.gitignore`.

## Where things are

| Path | Purpose |
|---|---|
| `components/ProjectDashboard.jsx`, `ProjectCard.jsx`, `ProjectDetails.jsx` | Public Projects section |
| `components/admin/` | Admin screen, downloaded only in admin mode |
| `components/SiteShell.jsx` | Shares project data with the page and opens admin mode |
| `lib/projectSchema.js` | Fields, categories, limits and validation |
| `lib/projectStore.js`, `lib/db.js` | Database queries, tables and first-time setup |
| `lib/adminAuth.js` | Sign-in, sessions and request checks |
| `lib/seedProjects.js` | Starting projects, used once |
| `app/api/` | Admin and image endpoints |
