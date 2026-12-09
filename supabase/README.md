# Shared Formatly database

CitePilot uses Formatly's Supabase Auth and reads Formatly's `public.subscriptions` and `public.subscription_plans` for paid access. It must not create or alter those tables.

The only current CitePilot migration is `migrations/001_create_citepilot_audits.sql`. It creates `public.citepilot_audits`, `public.citepilot_rate_limit_counters`, and `public.citepilot_consume_rate_limit`. All names are CitePilot-specific. Run this migration against the shared Formatly project before deploying the matching application code.

`legacy-migrations/` contains the original standalone schema for historical reference. **Do not apply it to Formatly's database.** Its unqualified `users` and `subscriptions` definitions and Auth trigger would conflict with Formatly.
