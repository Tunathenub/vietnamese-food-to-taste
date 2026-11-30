# Live Demo Deployment Guide

This guide walks through deploying **Vietnamese Food - To Taste (VFT)** for a live portfolio demo using free-tier cloud services:
- **Frontend (`@vft/web`)** on **Vercel**
- **Backend API (`@vft/api`) + PostgreSQL** on **Render** (via [`render.yaml`](../render.yaml))

---

## 1. Deploy Backend + PostgreSQL on Render

1. Push the latest `main` branch to GitHub.
2. Open [Render Dashboard](https://dashboard.render.com) → **New +** → **Blueprint**.
3. Connect your `vietnamese-food-to-taste` repository; Render automatically reads [`render.yaml`](../render.yaml) to provision:
   - `vft-postgres` (PostgreSQL database)
   - `vft-api` (Node.js Express API)
4. When prompted for manual env vars:
   - `CORS_ORIGIN`: temporary `http://localhost:5173` (update this to your Vercel URL after Step 2).
   - `FRONTEND_URL`: same as `CORS_ORIGIN`.
   - `GEMINI_API_KEY`: your Google Gemini API key *(optional — if omitted, the app runs seamlessly in Smart Fallback mode)*.
5. Wait for the first deploy to finish. Render automatically runs:
   - `prisma migrate deploy`
   - `pnpm --filter @vft/api db:seed` (seeds 8 dishes, 5 taste profiles, demo accounts, and sample orders)
6. Verify the API is live by opening `https://<your-render-service>.onrender.com/api/health`.

---

## 2. Deploy Frontend on Vercel

1. Open [Vercel Dashboard](https://vercel.com/new) and import `vietnamese-food-to-taste`.
2. Configure the project settings:
   - **Root Directory**: `packages/web`
   - **Framework Preset**: `Vite`
   - **Install Command**: `pnpm install --frozen-lockfile` *(run from repo root if Vercel asks, or leave default if auto-detected)*
   - **Build Command**: `pnpm --filter @vft/shared build && pnpm --filter @vft/web build`
   - **Output Directory**: `dist`
3. Add Environment Variable in Vercel:
   - `VITE_API_URL` = `https://<your-render-service>.onrender.com` *(no trailing slash)*
4. Deploy! [`packages/web/vercel.json`](../packages/web/vercel.json) handles SPA rewrites so refreshing routes like `/menu/pho-bo` or `/staff/orders` works cleanly.

---

## 3. Connect CORS Between Vercel & Render

1. Copy your deployed Vercel domain (e.g., `https://vietnamese-food-to-taste.vercel.app`).
2. Go back to Render → `vft-api` → **Environment**:
   - Set `CORS_ORIGIN` = `https://vietnamese-food-to-taste.vercel.app`
   - Set `FRONTEND_URL` = `https://vietnamese-food-to-taste.vercel.app`
3. Save changes (Render will redeploy automatically).

> **Note on Cross-Origin Auth & SSE:** In `NODE_ENV=production`, `@vft/api` enables `trust proxy` and sets `vft_session` cookies with `SameSite=None; Secure` so both REST calls and real-time Staff KDS Server-Sent Events (`/api/events/orders`) work across Vercel and Render domains.

---

## 4. Portfolio Demo Verification Checklist

Once deployed, open your Vercel URL and test:
- [ ] Home & Menu page load 8 dishes and local imagery cleanly
- [ ] AI Taste Concierge floating button recommends a dish and rejects off-topic prompts
- [ ] 1-Click Customer Login (`customer@demo.com`) & Checkout with VietQR sandbox payment (`MOCK_PAYMENT`)
- [ ] 1-Click Staff Login (`staff@demo.com`) → `/staff/orders` (KDS + WhatsApp link) and `/staff/analytics` (Taste Radar + AI Briefing)
