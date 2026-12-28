# SmartAnalyticsStudio - Supabase Database Inventory

## Database Tables

1. admin_activity
2. admin_users
3. coupons
4. download_events
5. email_history
6. orders
7. payment_settings
8. products
9. website_settings

## Security

- Row Level Security enabled on all 9 public tables.
- No public-schema policies returned by pg_policies.
- No storage-schema policies returned by pg_policies.
- Security configuration requires further review.

## Storage Buckets

| Bucket | Public | Maximum Size |
|---|---|---|
| ebook-covers | Yes | 2 MB |
| ebook-samples | No | 5 MB |
| ebooks | No | 20 MB |
| payment-assets | Yes | 1 MB |
| payment-receipts | No | 2 MB |

## Important

This document is an inventory, not a complete database backup.

Database records, table constraints, indexes, triggers,
functions, and actual storage files must be backed up separately.

Do not store passwords, API secrets, payment credentials,
or Supabase service-role keys in this repository.
