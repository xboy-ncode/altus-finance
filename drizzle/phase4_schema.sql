-- ============================================================================
-- Altus Finance — Phase 4 SaaS Schema (Subscriptions, AI Usage, Payments)
-- Idempotent script: safe to re-run in Supabase SQL Editor or psql.
-- ============================================================================

-- 1. Extend subscriptions table for SaaS plans and payment providers
ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS plan text NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS provider text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS provider_customer_id text,
  ADD COLUMN IF NOT EXISTS provider_subscription_id text,
  ADD COLUMN IF NOT EXISTS updated_at timestamp NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS subscriptions_provider_sub_idx
  ON public.subscriptions (provider_subscription_id);

-- Backfill existing active subscriptions (preserve pro_beta testers)
UPDATE public.subscriptions
SET plan = CASE
  WHEN status = 'active' AND price_id = 'pro_beta' THEN 'pro_beta'
  WHEN status = 'active' THEN 'pro'
  ELSE 'free'
END
WHERE plan = 'free' AND status = 'active';

-- 2. AI Usage Logs (read-only for authenticated users; written by backend)
CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  model text NOT NULL,
  prompt_tokens integer NOT NULL DEFAULT 0,
  completion_tokens integer NOT NULL DEFAULT 0,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_usage_user_created_idx
  ON public.ai_usage_logs (user_id, created_at DESC);

ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "ai_usage_select_own" ON public.ai_usage_logs;
CREATE POLICY "ai_usage_select_own"
  ON public.ai_usage_logs FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- 3. Regional Payment Requests (Venezuela PPP: Pago Móvil / Binance Pay)
CREATE TABLE IF NOT EXISTS public.payment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  method text NOT NULL,
  billing_cycle text NOT NULL DEFAULT 'monthly',
  amount_usd numeric(10, 2) NOT NULL,
  amount_ves numeric(14, 2),
  reference_code text NOT NULL,
  payer_info text,
  status text NOT NULL DEFAULT 'pending',
  notes text,
  reviewed_at timestamp,
  created_at timestamp NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS payment_requests_user_created_idx
  ON public.payment_requests (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS payment_requests_status_idx
  ON public.payment_requests (status);

ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "payment_requests_select_own" ON public.payment_requests;
CREATE POLICY "payment_requests_select_own"
  ON public.payment_requests FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "payment_requests_insert_own" ON public.payment_requests;
CREATE POLICY "payment_requests_insert_own"
  ON public.payment_requests FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()) AND status = 'pending');

