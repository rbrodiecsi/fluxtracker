# Flux — Setup Instructions

## What you need (you already have these)
- GitHub account
- Supabase account
- Vercel account (connected to GitHub)

---

## Step 1 — Run the database schema in Supabase

1. Go to supabase.com → your project
2. Click **SQL Editor** in the left sidebar
3. Click **New query**
4. Open the file `SCHEMA.sql` from this folder, copy the entire contents, paste it in, click **Run**
5. You should see "Success. No rows returned" — that's correct.

---

## Step 2 — Enable magic link auth in Supabase

1. In your Supabase project go to **Authentication → Providers**
2. **Email** should already be enabled — confirm it is
3. Go to **Authentication → URL Configuration**
4. In **Site URL** put: `https://YOUR-APP-NAME.vercel.app` (you'll update this after deploy)
5. In **Redirect URLs** add the same URL

---

## Step 3 — Get your Supabase keys

1. Go to **Settings → API** in your Supabase project
2. Copy:
   - **Project URL** (looks like `https://xyzxyz.supabase.co`)
   - **anon public** key (long string starting with `eyJ...`)

---

## Step 4 — Push to GitHub

1. Create a new **private** repository on github.com (name it anything, e.g. `flux-tracker`)
2. Open a terminal in this folder and run:

```bash
git init
git add .
git commit -m "initial"
git remote add origin https://github.com/YOUR_USERNAME/flux-tracker.git
git push -u origin main
```

---

## Step 5 — Deploy on Vercel

1. Go to vercel.com → **Add New Project**
2. Import your `flux-tracker` GitHub repo
3. In the **Environment Variables** section add:
   - `VITE_SUPABASE_URL` = your Project URL from Step 3
   - `VITE_SUPABASE_ANON_KEY` = your anon key from Step 3
4. Click **Deploy**
5. Vercel gives you a URL like `https://flux-tracker-xyz.vercel.app`

---

## Step 6 — Update Supabase with your live URL

1. Go back to Supabase → **Authentication → URL Configuration**
2. Update **Site URL** to your actual Vercel URL from Step 5
3. Add it to **Redirect URLs** too

---

## Done!

Visit your Vercel URL, enter your email, click the link in your inbox, and you're in.

From now on any `git push` to your repo will automatically redeploy on Vercel.

---

## Local development (optional)

```bash
npm install
# edit .env.local with your real Supabase keys
npm run dev
```
