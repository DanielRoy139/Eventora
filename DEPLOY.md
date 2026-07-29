# Deploy Eventora FREE (Vercel + Neon — no credit card)

You get a free public URL like: `https://eventora.vercel.app`

## What you need (all free, no card)

1. **Neon** — free PostgreSQL → https://console.neon.tech  
2. **Vercel** — free hosting → https://vercel.com (login with GitHub)

---

## Step 1 — Free database (Neon)

1. Sign up at https://console.neon.tech  
2. Create a project named `eventora`  
3. Copy the **connection string**  
   (looks like `postgresql://...@ep-....neon.tech/neondb?sslmode=require`)

---

## Step 2 — Push code to GitHub

Make sure your latest code is on:
`https://github.com/DanielRoy139/Eventora`

---

## Step 3 — Deploy on Vercel (free)

1. Go to https://vercel.com → **Add New → Project**  
2. Import **DanielRoy139/Eventora**  
3. Leave Framework as Other / Vite settings from `vercel.json`  
4. Add **Environment Variables**:

| Key | Value |
|-----|--------|
| `DATABASE_URL` | Neon connection string |
| `JWT_SECRET` | any long random text |
| `SKIP_DB_CREATE` | `true` |
| `APP_URL` | your Vercel URL after first deploy (e.g. `https://eventora.vercel.app`) |

5. Click **Deploy**  
6. Wait a few minutes  
7. Open your site → `/api/health` should return `"status":"ok"`

Demo logins after auto-seed:  
`customer@eventora.pk` / `business@eventora.pk` / `admin@eventora.pk` — password `password123`

---

## Notes

- Vercel free tier does **not** require a credit card for personal projects.  
- New owner image uploads may not persist on free serverless storage — curated catering/decoration images are included.  
- First API request after idle can be slower (cold start).  
- If `/api/health` fails, check Vercel → Project → Logs for `DATABASE_URL` errors.

## Optional: seed Neon from your PC

```powershell
cd "C:\Users\Danial Khan\Projects\eventora\server"
$env:DATABASE_URL="paste-neon-connection-string-here"
$env:SKIP_DB_CREATE="true"
npm run db:setup
```
