# SmartAnalyticsStudio — supplied production website source

This repository contains the website files from the supplied
`SAS-free-sample-website-production.zip` archive. The original HTML, CSS,
JavaScript, images, icons, and other supplied assets have been copied without
redesigning or rewriting them.

## Project type

This is a static Cloudflare Pages frontend. The supplied archive does **not**
contain a Node/React build project: there is no `package.json`, lockfile,
bundler configuration, or `node_modules` tree. No package dependencies are
required to serve these static files as provided.

## Included site areas

- Storefront and catalogue: `index.html`, `storefront.css`
- Browser analytics: `analytics.js`
- Customer policy and information pages: `privacy.html`, `terms.html`,
  `refund.html`, `delivery.html`, `contact.html`
- Admin UI: `admin/index.html`, `admin/admin.js`, `admin/layout.js`
- Images and brand assets: `logo.webp`, `bookstore-hero.webp`,
  `social-logo.png`, `favicon.png`
- Search/deployment metadata: `robots.txt`, `sitemap.xml`, `_headers`
- Google site-verification file: `google6029749c756f3f7f.html`

## Cloudflare Pages deployment

For the supplied static frontend:

1. Create or select a Cloudflare Pages project.
2. Connect this GitHub repository.
3. Set the **build command** to empty / no build.
4. Set the **build output directory** to `/` (the repository root).
5. Deploy.

The supplied `_headers` file is retained. Cloudflare Pages supports clean URLs
for the existing `privacy.html`, `terms.html`, `refund.html`, `delivery.html`,
and `contact.html` pages. The original `sitemap.xml` and `robots.txt` are also
retained.

A `wrangler.toml` is not included because this source is a static Pages upload
and the archive did not include an existing Wrangler configuration. Do not
invent a Worker or Pages Functions entry point for this frontend.

## Important: backend is a separate dependency

The frontend references these existing hosted services:

- Supabase project URL: `https://nlhekkxdrejudvkqquwf.supabase.co`
- Cloudflare Worker API: `https://smartanalyticsstudio-backend.smartanalyticsstudio.workers.dev`

The storefront and admin code call backend routes for catalogue data,
payment settings, order creation/status, downloads, admin operations, and
related workflows. The Worker implementation, Supabase database schema,
storage policies/buckets, email/PDF delivery implementation, and backend
deployment configuration were **not present in the supplied archive**.

Therefore this repository is the complete contents of the supplied archive,
but it is not a complete export of the full production system. The backend
must remain deployed and configured for checkout, UPI payment confirmation,
order management, and PDF delivery to work. Do not delete or replace the
existing hosted Worker or Supabase resources during deployment.

## Secrets and environment configuration

- The Supabase URL and a Supabase publishable/anonymous browser key are
  referenced by the supplied admin JavaScript. A publishable key is intended
  for browser use; it is not a substitute for database Row Level Security.
- The Cloudflare Worker URL is public endpoint configuration, not a secret.
- No server-side secret values or backend environment-variable definitions
  were included in this archive. No `.env` file is needed to serve the static
  frontend as supplied.
- Configure any payment-provider credentials, Supabase service-role key,
  email-provider credentials, signing secrets, and other private values only
  in the backend Worker/Supabase secret settings, if the backend requires
  them. Their exact names cannot be verified without the Worker source or
  backend configuration.
- Never commit `.env`, service-role keys, payment secrets, private keys,
  access tokens, or customer data.

## Validation notes

See `SOURCE_AUDIT.md` for the inventory and known completeness limitations.
