# MAKING HITS

A browser-based artist workspace with Supabase authentication and private audio storage, browser recording/import, and Stripe subscription checkout.

## Required Vercel environment variables
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- SUPABASE_URL (server-side project URL; may match the public URL)
- SUPABASE_SERVICE_ROLE_KEY (server-only secret)
- STRIPE_SECRET_KEY
- STRIPE_WEBHOOK_SECRET
- STRIPE_PRICE_RECORDING_PASS
- STRIPE_PRICE_ALL_ACCESS
- STRIPE_PRICE_ANNUAL_ALL_ACCESS
- STRIPE_PRICE_AI_MIXING
- STRIPE_PRICE_AI_PROMOTION

Run supabase/setup.sql in the Supabase SQL editor. Stripe is currently intended for test mode. AI mixing/mastering and promotion provider integrations are not included yet and must not be represented as active services.