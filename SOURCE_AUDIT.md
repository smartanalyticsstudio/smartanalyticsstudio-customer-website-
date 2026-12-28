# Source audit

## Archive inventory

- Original archive: `SAS-free-sample-website-production.zip`
- Original files: **19**
- Files in this GitHub-ready folder (including documentation): **21**
- Original website files were retained byte-for-byte; only repository documentation and `.gitignore` were added.

## Supplied files

| File | Size (bytes) | SHA-256 (first 16 hex) |
|---|---:|---|
| `.gitignore` | 240 | `28d6e2e53b6d76b1` |
| `README.md` | 3935 | `77f3aa3bb117ec9d` |
| `_headers` | 1561 | `c94bc040a3f4ebf8` |
| `admin/admin.js` | 41738 | `472f55e27e2dcb21` |
| `admin/index.html` | 40415 | `ec216b662426793b` |
| `admin/layout.js` | 1845 | `fd1c014c7f68449f` |
| `analytics.js` | 2972 | `c9235bcb1687455b` |
| `bookstore-hero.webp` | 39640 | `2fd4ce60c3533b3f` |
| `contact.html` | 3569 | `1bc402073b454e20` |
| `delivery.html` | 4002 | `c4c833c911123909` |
| `favicon.png` | 8509 | `91ac2ceb153b8d36` |
| `google6029749c756f3f7f.html` | 53 | `9cd040dab212ed22` |
| `index.html` | 43692 | `5fdd079ab1e1296a` |
| `logo.webp` | 53000 | `428a6f2cb519bd9d` |
| `privacy.html` | 5619 | `e1f2602703f421e5` |
| `refund.html` | 4559 | `911ce9716dba974c` |
| `robots.txt` | 84 | `19383a811e8a8aad` |
| `sitemap.xml` | 527 | `d3e5b7bf49b073a7` |
| `social-logo.png` | 238633 | `75405f501b853b2a` |
| `storefront.css` | 18751 | `6b5958999858d315` |
| `terms.html` | 4256 | `e04e92cacd59ca5e` |

## Completeness findings

- **Present:** static storefront, styles, analytics script, policy pages, admin interface and scripts, brand images, favicon, robots/sitemap, and `_headers`.
- **Not present:** `package.json`, lockfile, React source tree, build tooling, Cloudflare Worker source, Pages Functions, database migrations/schema, storage policies, and backend secrets/configuration.
- The absence of `package.json` is consistent with a static HTML/CSS/JavaScript deployment; it is not proof that the separate backend has no dependencies.
- The frontend contains calls to the hosted Supabase project and Cloudflare Worker. Their presence does not include or export those services' source code or data.
- The archive contains a public Supabase browser/publishable key in `admin/admin.js`. It is retained as supplied; confirm that database access is protected by appropriate Row Level Security policies.
- The backend source is required to audit exact secret names and verify the full payment, order, and PDF delivery implementation.

## Deployment readiness

- Static frontend files are organized at the repository root for Cloudflare Pages.
- No build command or package installation is required for the supplied files.
- Set Cloudflare Pages build output directory to `/` (repository root).
- Keep the existing Worker and Supabase services available; this archive alone cannot recreate them.

## Recommended next source exports

To make this a full-system source backup, also export the Cloudflare Worker project (including its `wrangler.toml` and source modules, but excluding secret values), any Supabase migrations/schema and storage policy definitions, and backend dependency lockfiles. Do not export customer/order records unless separately required and safely redacted.
