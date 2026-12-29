# DEV LABS — Step-by-Step Deployment Guide

1. **Create GitHub Repository**
   - Create a new repo named `dev-labs` on GitHub and push all files in this folder to `main`.
2. **Enable GitHub Pages**
   - Go to **Settings -> Pages -> Build and deployment -> Source** -> select **GitHub Actions**.
   - Go to **Settings -> Secrets and variables -> Actions -> Variables** and add `VITE_API_URL` (your Cloudflare Worker URL).
3. **Create Cloudflare D1 & R2**
   - Inside `worker/`, run `npm install`.
   - Run `npx wrangler d1 create dev-labs-db` and copy `database_id` into `worker/wrangler.jsonc`.
   - Run `npx wrangler r2 bucket create dev-labs-assets`.
4. **Run SQL Migration & Set Secrets**
   - Run `npx wrangler d1 execute dev-labs-db --remote --file=./migrations/0001_init.sql`.
   - Run `npx wrangler secret put SETUP_SECRET`
   - Run `npx wrangler secret put SESSION_PEPPER`
5. **Deploy Cloudflare Worker**
   - Update `ALLOWED_ORIGIN` and `PUBLIC_ASSET_BASE` in `worker/wrangler.jsonc`.
   - Run `npm run deploy`.
6. **Initialize Admin Account**
   - Send a one-time POST request to `https://YOUR_WORKER/api/admin/setup` with JSON `{ "setupSecret": "...", "password": "YourStrong12+CharPassword" }`.
   - Sign in at `/admin/login` using `debargha.is.online@gmail.com`.
