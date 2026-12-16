# Amelia & Drake Wedding Website

Custom wedding website for Thursday, December 2, 2027 at Barceló Puerto Vallarta, Mexico.

## Stack

- Next.js on Vercel
- Supabase Postgres, Auth, and Storage
- Resend transactional email
- Stripe Checkout for card gifts
- Venmo link with manual confirmation in the admin dashboard

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Current build

Phase 1 is in place:

- Black/ivory design matching Amelia's reference: A & D monogram, script “Wedding,” spaced serif names, live countdown.
- Home, Our Story, Schedule, Travel & Stay, Attire, Registry, FAQ, RSVP, Gallery, Wedding Party, Things to Do, Song Requests.
- Travel page with known Funjet terms: $50/person deposit, final payment October 17, 2027, shorter stays available.
- Registry cash funds with Stripe Checkout route, cover-the-fee option, Venmo manual-confirmation route, and Stripe webhook confirmation.
- RSVP lookup/submit API routes for invited households, plus-ones, meals, dietary needs, contact info, custom answers, and confirmation email.
- Guest password gate, noindex metadata/robots, and an admin dashboard shell with setup status.
- Supabase schema for admins, settings, pages, households, guests, events, invitations, RSVP questions/responses, funds, gifts, registries, FAQs, budget, checklist, song requests, email campaigns, and media.

## Setup needed before launch

1. Create Supabase project and run `supabase/migrations/202612150001_initial_schema.sql`.
2. Create admin users in Supabase Auth and add them to `app_admins`.
3. Add environment variables from `.env.example` locally and in Vercel.
4. Create Stripe account, add keys, and point the webhook to `/api/stripe/webhook`.
5. Verify the sending domain in Resend and set `EMAIL_FROM`.
6. Add the Funjet booking link, travel-agent subscription link, Venmo handle, guest password, engagement photos, guest list, meal options, RSVP deadline, and event times.
7. Deploy to Vercel, attach the custom domain, enable HTTPS, generate the invitation QR code, and test RSVP/gift/email flows end to end.

## Privacy notes

- Guest and gift writes go through server routes with validation; browsers never write directly to private tables.
- Card numbers are handled by Stripe Checkout and are never stored by this site.
- The site sends noindex directives so search engines are asked not to list it.
