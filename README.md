# Cut Tracker

A mobile-first PWA for tracking calories and protein on a vegetarian fat-loss recomp. Built with Next.js 16 (App Router), Tailwind CSS 4, Supabase (Google sign-in + Postgres), Dexie (offline IndexedDB) and the OpenAI API.

## Features

- **Onboarding:** baseline (sex, age, height, weight, optional body fat and waist), activity, goal and pace. It calculates BMR (Katch-McArdle with body fat, otherwise Mifflin-St Jeor), TDEE, a calorie target, macros and a goal date. You can scan an InBody or smart-scale report to fill in body fat.
- **Today:** a calorie ring coloured by status (on track / nearly there / over), macro tiles and a rule-based protein insight.
  - Log food by **hold-to-talk voice** (Web Speech API), **AI estimate** (OpenAI), **barcode** (Open Food Facts) or a **nutrition-label photo** (OpenAI vision).
  - Quick add from the built-in Indian vegetarian library or your **History** of everything you've logged, with a servings multiplier.
  - Custom foods, a meal log with delete, and daily weight, waist and steps.
- **Progress:** week/month calorie bars against target, protein line, weight and waist trend, average intake, protein days hit and projected fat change.
- **History:** a day strip with status dots, each day's log with **Add again**, and search across past foods.
- **You:** editable targets, body details, recalculate plan, sync status, JSON export/import (also imports backups from the original Cut Tracker page), install prompt, log out and delete account.
- **PWA:** manifest, icons, service worker with an offline app shell, and offline logging that syncs when you're back online.

## Getting started

```bash
npm install
cp .env.example .env.local   # optional: leave empty for demo mode
npm run dev
```

Open http://localhost:3000. With no Supabase keys the app runs in **demo mode**: no sign-in, and data stays in the browser.

## Set up Supabase and Google sign-in

1. Create a project at [supabase.com](https://supabase.com). In Project Settings → API Keys, copy the **Project URL** into `NEXT_PUBLIC_SUPABASE_URL` and the **publishable key** (`sb_publishable_…`) into `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Older projects can use the legacy anon key as `NEXT_PUBLIC_SUPABASE_ANON_KEY` instead.
2. In the SQL editor, run `supabase/migrations/0001_init.sql`. This creates the tables and row-level security.
3. In Google Cloud Console, create an **OAuth client ID** (Web application). Add this authorised redirect URI:
   `https://<your-project>.supabase.co/auth/v1/callback`
4. In Supabase → Authentication → Providers → **Google**, paste the client ID and secret.
5. In Supabase → Authentication → URL Configuration:
   - Site URL: `http://localhost:3000` (your production URL later)
   - Redirect URLs: `http://localhost:3000/auth/callback`, `https://<your-domain>/auth/callback`
6. Optional: add the **secret key** (`sb_secret_…`) as `SUPABASE_SECRET_KEY` to enable **Delete account**. Keep it server-side only. The JWKS URL isn't needed: the app checks sessions through Supabase Auth.

## Set up OpenAI

Create an API key at [platform.openai.com/api-keys](https://platform.openai.com/api-keys) and set `OPENAI_API_KEY`. The account needs billing enabled. The key is only used in server route handlers (`/api/ai/*`) and never reaches the browser.

- The default model is `gpt-5-mini` (vision + structured outputs). Override it with `OPENAI_MODEL`.
- Requests are limited per user to 10 a minute and 60 a day (`src/lib/rate-limit.ts`). The limiter is in memory, so swap it for Redis/Upstash when you run more than one instance.

## Testing the PWA

The service worker registers in **production builds only**:

```bash
npm run build && npm start
```

- Install prompts and the camera and microphone need HTTPS on a phone. Use `next dev --experimental-https`, a tunnel such as ngrok or Cloudflare Tunnel, or deploy.
- Voice input uses the browser's speech recognition: Chrome and Edge on Android and desktop, and Safari on iOS 14.5 and later.
- Barcode detection uses `BarcodeDetector`, available in Chrome on Android. Elsewhere, scanning falls back to reading the label with OpenAI.

## Deploy

Deploy to Vercel. Add the same environment variables, then add the production `/auth/callback` URL to Supabase's redirect URLs.

## Project structure

```
src/
  app/
    (app)/today|progress|history|you   tabbed screens (floating glass tab bar)
    onboarding/  login/  offline/
    auth/callback/route.ts             Supabase OAuth code exchange
    api/ai/macros|label|report         OpenAI routes (text, label photo, body report)
    api/barcode/[ean]                  Open Food Facts lookup
    api/account                        delete account
    manifest.ts  globals.css (design tokens + glass utilities)
  components/  ui/ today/ progress/ onboarding/ you/ pwa/ layout/ auth/
  lib/
    db.ts        Dexie schema (entries, dayStats, history, profile)
    data.ts      live queries + writes + backup import/export
    sync.ts      offline-first push/pull with Supabase (tombstones, dirty flags)
    nutrition.ts BMR / TDEE / plan maths
    foods.ts     built-in food library
    openai.ts    prompts + structured JSON output
  proxy.ts       session refresh + auth redirect (Next 16 "proxy", formerly middleware)
public/sw.js     service worker
supabase/migrations/0001_init.sql
scripts/make_icons.py   regenerates PWA icons
```

## Design system

The colours, radii and glass surfaces follow the **Calorie Tracker** design system (Midnight Lime palette). The tokens live at the top of `src/app/globals.css`, under names that match the design system's `tokens.css`. To use another palette (Fresh Mint, Citrus Sunrise or Berry Calm), swap the token values.
