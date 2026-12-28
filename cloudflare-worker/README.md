SmartAnalyticsStudio – Cloudflare Worker

This folder contains the backend Worker source code for SmartAnalyticsStudio.

Files

- "workers-production.mjs" – Cloudflare Worker backend source code.

Deployment

The Worker is deployed through the Cloudflare dashboard.

Configuration and Security

- Worker environment variables and secrets are managed separately in Cloudflare.
- Never commit API keys, database passwords, Supabase service-role keys, or payment secrets.
- Keep production credentials private.
