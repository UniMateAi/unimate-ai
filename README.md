# UniMate AI

A grade and due date tracker for Australian uni students. Add your units and assessments (weights, due dates, marks), pick a target grade, and see what you need on the remaining work. GPA (7-point) and WAM are worked out automatically.

## Run it locally

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Where things live

- `src/lib/grades.ts` - all the grade maths (what you need, GPA, WAM)
- `src/lib/store.tsx` - saves data in the browser for now (Supabase logins come later)
- `src/app/page.tsx` - landing page
- `src/app/onboarding/page.tsx` - sign-up steps (name, uni, degree, units)
- `src/app/tracker/page.tsx` - the tracker
- `src/components/UnitCard.tsx` - one unit with its assessments

## Logins (Supabase)

1. Run `supabase/schema.sql` in the Supabase SQL Editor (safe to re-run after updates). It creates private user data plus the shared tables for leaderboards, study groups and shared question sets. Speed Race uses Supabase Realtime (no tables).
2. In Netlify (Site configuration -> Environment variables) set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, then redeploy.

Without these the app still works and saves on the device only.

For password resets, add `https://unimate-ai.netlify.app/reset-password` under Supabase -> Authentication -> URL Configuration -> Redirect URLs.

## AI question generation

`src/app/api/generate/route.ts` turns a PDF or pasted notes into questions with Claude Haiku 5.5. Set `ANTHROPIC_API_KEY` in Netlify (mark it secret, never `NEXT_PUBLIC_`) and redeploy. Set a monthly spend limit in the Claude Console. When logins are on, only signed-in users can call it. The free weekly upload limit is enforced in the browser for now.

## Deploy

Hosted on Netlify: connect this GitHub repo, and it builds with `npm run build`.

## Payments (Stripe)

Premium is A$4.99/month or A$29.99/year. The Stripe prices are created automatically on the first checkout.

Set these in Netlify (all secret, none start with `NEXT_PUBLIC_`):
- `SUPABASE_SECRET_KEY`: Supabase -> Project Settings -> API Keys -> Secret key. Lets the server save Premium and count AI uploads.
- `STRIPE_SECRET_KEY`: Stripe -> Developers -> API keys -> Secret key.
- `STRIPE_WEBHOOK_SECRET`: from the webhook endpoint `https://unimate-ai.netlify.app/api/stripe/webhook` listening to `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`.

Premium status lives in the `subscriptions` table, which only the server can write.

## Tests

- `npm test`: unit tests plus a stress test (50 simulated students x 4,000 random actions).
- `npm run build && npm start`, then in another terminal:
  - `CHROME_PATH=/path/to/chrome npm run test:clicks`: clicks every button on every page.
  - `CHROME_PATH=/path/to/chrome node scripts/new-student.mjs`: sign-up to first practice.
  - `npm run test:load`: 100 simultaneous users for 10 seconds.
