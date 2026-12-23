# Maison de Cake — Frontend + Supabase API starter

A React + TypeScript + Vite storefront using the previously selected **Hybrid Romantic Blush × Vintage Patisserie** visual direction and expressive Framer Motion interactions.

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows, copy `.env.example` to `.env` manually. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to connect the browser app to your Supabase project. Without these values, the storefront opens in demo mode; order and enquiry submission are intentionally disabled rather than pretending to save data.

## Build

```bash
npm run build
npm run preview
```

## Folder structure

```text
src/
├── app/                    # App composition and global providers
│   ├── App.tsx
│   └── providers/
├── components/
│   ├── layout/             # Header, navigation, footer
│   ├── ui/                 # Reusable buttons, fields, badges, dialogs
│   └── shared/             # Toasts, empty states, loaders
├── features/
│   ├── products/           # Product domain and sample catalogue
│   ├── cart/               # Cart feature
│   ├── wishlist/           # Wishlist feature
│   ├── checkout/           # Order request flow
│   ├── account/            # Customer account (next implementation stage)
│   └── custom-cakes/       # Custom cake enquiry feature
├── pages/                  # Route-level screens; HomePage currently hosts the storefront
├── hooks/                  # Shared hooks and utilities
├── lib/                    # Small local helpers / compatibility exports
├── services/               # Supabase and external API adapters
├── types/                  # Shared TypeScript types
├── data/                   # Compatibility exports and local static data
└── styles/                 # Additional style modules

supabase/
├── functions/
│   ├── create-order/
│   └── create-custom-request/
└── schema.sql
```

## Current functionality

- Responsive bakery storefront with hero, product catalogue, category filters and search.
- Wishlist, cart drawer, quantity controls and subtotal.
- Custom cake enquiry form and order-request checkout.
- Supabase Edge Function calls for order and custom enquiry submission.
- Telegram alerts to the configured owner chat and staff group from the server-side functions.
- Responsive styling and Framer Motion transitions.

## Supabase and Telegram setup

1. Create a Supabase project and run `supabase/schema.sql` in its SQL Editor.
2. Configure `.env` with the project URL and anon key.
3. Deploy the Edge Functions:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy create-order
supabase functions deploy create-custom-request
```

4. Set Telegram credentials as Supabase Edge Function secrets:

```bash
supabase secrets set TELEGRAM_BOT_TOKEN=YOUR_BOT_TOKEN
supabase secrets set TELEGRAM_OWNER_CHAT_ID=YOUR_OWNER_CHAT_ID
supabase secrets set TELEGRAM_GROUP_CHAT_ID=YOUR_GROUP_CHAT_ID
```

Never put the Telegram bot token or Supabase service-role key in frontend environment variables, React code, or a public repository.

## Important scope notes

This is a structured frontend/API starter, not a finished production commerce platform. The storefront screen is currently composed in `src/pages/HomePage.tsx`; the feature folders are established for the next refactor into smaller components and route-level screens. Customer authentication, admin dashboard, scheduled reminders, notification outbox/retries, online payment, delivery-zone pricing, CAPTCHA/rate limiting, automated tests and load testing are not implemented yet. Sample product names, prices, images, contact details and brand copy must be replaced with approved business information.

The current Edge Functions are included as an MVP integration. Before launch, review RLS, restrict CORS to the production domain, add transactional order persistence and notification retry/outbox handling, validate delivery zones and dates server-side, and test failure paths.
