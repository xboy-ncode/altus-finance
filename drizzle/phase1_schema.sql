-- ============================================================================
-- Altus Finance — Phase 1 Schema & RLS Updates
-- Idempotent script: safe to re-run in Supabase SQL Editor.
-- ============================================================================

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS color text NOT NULL DEFAULT '#10b981';

CREATE TABLE IF NOT EXISTS public.feedback_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'general',
  rating integer NOT NULL DEFAULT 0,
  subject text NOT NULL,
  message text NOT NULL,
  created_at timestamp NOT NULL DEFAULT now()
);

ALTER TABLE public.feedback_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "feedback_select_own" ON public.feedback_submissions;
CREATE POLICY "feedback_select_own"
  ON public.feedback_submissions FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "feedback_insert_own" ON public.feedback_submissions;
CREATE POLICY "feedback_insert_own"
  ON public.feedback_submissions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

