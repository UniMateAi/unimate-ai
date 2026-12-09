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

1. Run `supabase/schema.sql` once in the Supabase SQL Editor.
2. In Netlify (Site configuration -> Environment variables) set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, then redeploy.

Without these the app still works and saves on the device only.

## Deploy

Hosted on Netlify: connect this GitHub repo, and it builds with `npm run build`.
