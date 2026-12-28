SmartAnalyticsStudio — Database Schema Audit

Tables

- admin_activity
- admin_users
- coupons
- download_events
- email_history
- orders
- payment_settings
- products
- website_settings

Primary Keys

- admin_activity: id
- admin_users: user_id
- coupons: code
- download_events: id
- email_history: id
- orders: id
- payment_settings: id
- products: id
- website_settings: id

Foreign Keys

- orders.coupon_code → coupons.code
- admin_users.user_id: foreign-key relationship; referenced table requires verification.

Important Unique Indexes

- orders_payment_id_key
- orders_payment_id_unique
- orders_razorpay_order_key
- orders_token_unique
- orders_upi_utr_unique

Other Indexes

- email_history_order_idx (order_id, attempted_at DESC)

Security

- RLS enabled on all nine public tables.
- No public-schema policies returned by the policy audit.
- No storage-schema policies returned by the policy audit.

Important

This is a schema audit, not a complete SQL backup.
Actual table definitions, triggers, functions, grants, policies,
database records, and Storage files still require separate backup.
