# Deploy Eventora FREE (no paid domain)

You get a free public URL like: `https://eventora-xxxx.onrender.com`

## What you need (all free)

1. **Neon** — free PostgreSQL → https://console.neon.tech  
2. **GitHub** — host the code → https://github.com  
3. **Render** — free web hosting → https://render.com  

---

## Step 1 — Free database (Neon)

1. Sign up at Neon  
2. Create a project (name: `eventora`)  
3. Copy the **connection string** (looks like `postgresql://...@ep-....neon.tech/neondb?sslmode=require`)

---

## Step 2 — Push code to GitHub

In the project folder:

```bash
git init
git add .
git commit -m "Prepare Eventora for free Render deploy"
```

Create a new empty repo on GitHub named `eventora`, then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/eventora.git
git branch -M main
git push -u origin main
```

---

## Step 3 — Deploy on Render (free subdomain)

1. Sign up at https://render.com with GitHub  
2. **New → Blueprint** → select your `eventora` repo  
   (or **New → Web Service** → connect the repo)  
3. Settings (if not using Blueprint):
   - **Build Command:** `npm run install:all && npm run build`
   - **Start Command:** `npm start`
   - **Instance type:** Free  
4. Environment variables:

| Key | Value |
|-----|--------|
| `NODE_ENV` | `production` |
| `SERVE_CLIENT` | `true` |
| `SKIP_DB_CREATE` | `true` |
| `JWT_SECRET` | any long random string |
| `DATABASE_URL` | paste Neon connection string |
| `APP_URL` | your Render URL after first deploy (e.g. `https://eventora.onrender.com`) |

5. Click **Deploy**  
6. Wait 5–10 minutes (free tier is slow on first boot)  
7. Open your site → `/api/health` should return `"status":"ok"`

Demo logins still work after seed:  
`customer@eventora.pk` / `business@eventora.pk` / `admin@eventora.pk` — password `password123`

---

## Notes

- Free Render apps **sleep** after ~15 min idle; first visit can take 30–60s to wake.  
- Uploaded images on free disk may reset when the service restarts — seed Unsplash URLs still work.  
- No custom paid domain needed — use the free `*.onrender.com` URL for your FYP demo.
