# 🍲 Vietnamese Food - To Taste (VFT)

> **Authentic Vietnamese Cuisine, Tailored to International Tourist Palates & Powered by Gemini AI.**  
> A full-stack TypeScript monorepo featuring a Sweetgreen-inspired editorial storefront, 6-axis interactive taste customization, real-time Kitchen Display System (SSE), 6-axis Taste Radar analytics, and Gemini AI with 2-layer safety guardrails.

[![CI](https://github.com/Tunathenub/vietnamese-food-to-taste/actions/workflows/ci.yml/badge.svg)](https://github.com/Tunathenub/vietnamese-food-to-taste/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?logo=typescript&logoColor=white)
![Express 5](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-PostgreSQL_15-2d3748?logo=prisma&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4?logo=tailwindcss&logoColor=white)

> 🚀 **Live Demo Setup:** Ready for zero-cost cloud deployment on **Vercel** (Frontend) + **Render** (Backend + PostgreSQL) via [`render.yaml`](render.yaml) and [`packages/web/vercel.json`](packages/web/vercel.json). Follow [`docs/deployment.md`](docs/deployment.md) to publish your live link here.

---

## 📸 Interface Preview

| Storefront & Country Taste Profiles | 6-Axis Interactive Taste Customizer |
| :---: | :---: |
| ![Storefront Home](docs/screenshots/home.png) | ![Dish Detail Customizer](docs/screenshots/dish-detail.png) |
| **AI Taste Concierge (2-Layer Guardrails)** | **Staff Taste Radar & Kitchen Intelligence** |
| ![AI Taste Concierge Modal](docs/screenshots/ai-concierge.png) | ![Staff Taste Analytics](docs/screenshots/staff-analytics.png) |

---

## 🌟 Highlights & Key Engineering Pillars

### 1. 🌍 Tourist-First Experience & 5-Language i18n
- **5 Languages**: Instant switching across **Vietnamese (`vi`)**, **English (`en`)**, **Korean (`ko`)**, **Japanese (`ja`)**, and **Chinese (`zh`)** with persistent state.
- **Real-Time Multi-Currency**: Displays authentic **VND** alongside converted estimates in **USD ($)**, **KRW (원)**, and **JPY (円)**.
- **8 Curated Vietnamese Dishes & 5 Country Profiles**: Full dataset (`pho-bo`, `bun-bo-hue`, `bun-cha`, `banh-mi`, `com-tam`, `goi-cuon`, `banh-xeo`, `pho-chay`) with dietary/allergen tags and 5 preset profiles (`AUTHENTIC_VN`, `KR_INSPIRED`, `WESTERN_MILD`, `JP_DELICATE`, `FR_BALANCED`).
- **Hotel Delivery & Cross-Border Dispatch**: Auto-fills international dial codes, structures hotel/room drop-off notes for eSIM travelers, and generates direct **WhatsApp (`wa.me/<phone>`)** and **Zalo** links for staff.
- **Frictionless Sandbox Checkout**: Includes a **Sandbox VietQR (`MOCK_PAYMENT`)** flow so reviewers and recruiters can test the entire checkout-to-kitchen lifecycle without real card credentials.

### 2. 🎛️ 6-Axis Taste Customization & Slide-Over Bag
- Fine-tunes every dish across 6 dimensions (`0–5`): `spice_level`, `sweetness`, `sourness`, `fish_sauce_intensity`, `herb_intensity`, and `oil_richness`.
- Supports ingredient omissions (e.g., no cilantro/scallions/chili), dietary substitutions (e.g., lemongrass tofu), and a persistent slide-over `CartDrawer`.

### 3. 🤖 Gemini AI Suite (`gemini-3.6-flash` + 2-Layer Guardrails + Zero-Failure Fallback)
- **AI Taste Concierge** (Global floating widget):
  - Parses natural-language cravings (including Web Speech voice input) into dish recommendations + custom taste parameters + **1-click cart insertion**.
  - **2-Layer Safety Guardrails**: Layer 1 deterministic validation (`2–300` chars, anti-spam, multilingual prompt-injection patterns, culinary domain allowlist across Latin & CJK scripts, explicit off-topic rejection) + Layer 2 LLM untrusted-input isolation & strict JSON schema refusal.
  - **8-Second Timeout + Smart Fallback**: Guarantees 100% uptime even when offline or when `GEMINI_API_KEY` is absent.
- **AI Cultural Dish Storyteller** (`/dishes/:dishSlug`): Generates origin history, numbered local eating etiquette, and insider tips across all 5 languages, with `forceRefresh` creative angle rotation and in-memory caching.
- **AI Kitchen Operating Briefing** (`/staff/analytics`): Summarizes active order volume, tourist palate shifts, and chef prep directives.

### 4. ⚡ Real-Time Kitchen Display System (SSE) & RBAC Security
- **Server-Sent Events (SSE)**: Live `/api/events/orders` kitchen board stream + `/api/events/orders/:orderNumber` customer tracker, paired with Web Audio dual-tone bell alerts (`C6/G6`).
- **Taste Radar Intelligence**: 6-axis SVG radar chart comparing authentic Vietnamese baseline vs. international tourist orders, ingredient aversion rankings, and 1-click CSV export.
- **Backend RBAC & Hardening**: Protects `/api/staff/*`, `/api/analytics/*`, `/api/events/orders`, and `/api/ai/kitchen-briefing` via `JWT` + HTTP-only `vft_session` cookies, enforces `CUSTOMER`-only public registration, and hashes guest order lookup phones with HMAC.

---

## 🏗️ Monorepo Structure

```text
├── .github/workflows/
│   └── ci.yml                 # GitHub Actions CI (Postgres 15 + build + lint + 60-check verify)
├── packages/
│   ├── api/                   # Express 5 REST API + SSE + Prisma + Gemini AI service
│   │   ├── prisma/            # PostgreSQL schema, migrations & idempotent seed
│   │   ├── src/middleware/    # RBAC (requireAuth / requireRole), Zod validation, error handler
│   │   ├── src/routes/        # /auth, /ai, /analytics, /events, /orders, /dishes, /staff, /taste-profiles
│   │   └── src/services/      # ai-service, order-events, taste-analytics, demo-orders
│   ├── web/                   # React 19 + Vite + Tailwind CSS v4 + Zustand SPA
│   │   ├── src/components/    # CartDrawer, AITasteConciergeModal, CulturalStorySection, KitchenBriefingCard
│   │   ├── src/pages/         # Customer storefront + Staff KDS & Analytics portal
│   │   └── src/i18n/          # 5-language dictionaries (vi, en, ko, ja, zh) & currency helpers
│   └── shared/                # Shared Zod schemas & TypeScript contracts
├── scripts/                   # Automated verification & AI test scripts
├── docs/                      # Architecture, API contracts, deployment guide & screenshots
├── render.yaml                # Render Blueprint (API + PostgreSQL 15)
└── docker-compose.yml         # Local PostgreSQL 15 container
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js `>= 20`
- pnpm `>= 10` (repo uses `pnpm@12.9.1`)
- Docker Desktop *(optional — runs PostgreSQL 15; when offline, the API automatically uses resilient fallback stores)*

### 1. Install Dependencies
```bash
git clone https://github.com/Tunathenub/vietnamese-food-to-taste.git
cd vietnamese-food-to-taste
pnpm install
```

### 2. Environment & PostgreSQL Setup
Copy `.env.example` to `packages/api/.env` (auto-loaded by `src/lib/env.ts`):
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/vft_dev
PORT=3000
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
JWT_SECRET=replace-with-strong-random-hex
PHONE_SECRET=replace-with-strong-random-hex
GEMINI_API_KEY=your_gemini_api_key_here
```

Start PostgreSQL, apply migrations, and seed sample data:
```bash
docker compose up -d
pnpm --filter @vft/api exec prisma migrate deploy
pnpm db:seed
```

### 3. Run Development Servers
```bash
pnpm dev:all
```
- **Customer Web App**: `http://localhost:5173`
- **Staff KDS Portal**: `http://localhost:5173/staff/orders`
- **Taste Analytics**: `http://localhost:5173/staff/analytics`
- **API Health**: `http://localhost:3000/api/health`

### 4. 1-Click Demo Accounts (Password: `password123`)
- **Customer**: `customer@demo.com` (also `demo@vietnamesefood.com`, `tourist@example.com`, `user@example.com`)
- **Staff / Kitchen**: `staff@demo.com` (also `staff@vietnamesefood.com`)

---

## 🧪 Testing & Verification

```bash
# Build & lint all packages
pnpm -r build
pnpm -r lint

# Run AI Concierge & 2-layer guardrail tests
pnpm --filter @vft/api exec tsx ../../scripts/test-concierge.ts

# Run Cultural Storyteller & i18n tests
pnpm --filter @vft/api exec tsx ../../scripts/test-cultural-story.ts

# Run full 60-check integration suite
pnpm verify
```

---

## ☁️ Live Demo Deployment

See [`docs/deployment.md`](docs/deployment.md) for step-by-step instructions to deploy the frontend on **Vercel** and backend + PostgreSQL on **Render** using [`render.yaml`](render.yaml) and [`packages/web/vercel.json`](packages/web/vercel.json).

---

## 📚 Documentation Index

- [Deployment Guide (Vercel + Render)](docs/deployment.md)
- [Architecture & Order Model](docs/architecture/order-model.md)
- [API Contract & Specifications](docs/api/api-contract.md)
- [Data Model & Entities](docs/data-model.md)
- [Product User Flows](docs/product/user-flows.md)
- [Roadmap](docs/roadmap.md)

---

## 📄 License
MIT © 2026 Vietnamese Food - To Taste.
