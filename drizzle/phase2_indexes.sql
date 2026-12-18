-- ============================================================================
-- Altus Finance — Phase 2 Performance & Integrity Indexes
-- Idempotent script: safe to re-run in Supabase SQL Editor or psql.
-- ============================================================================

CREATE INDEX IF NOT EXISTS accounts_user_id_idx
  ON public.accounts (user_id);

CREATE INDEX IF NOT EXISTS categories_user_id_idx
  ON public.categories (user_id);

CREATE INDEX IF NOT EXISTS transactions_user_date_idx
  ON public.transactions (user_id, date DESC);

CREATE INDEX IF NOT EXISTS transactions_account_id_idx
  ON public.transactions (account_id);

CREATE INDEX IF NOT EXISTS transactions_category_id_idx
  ON public.transactions (category_id);

CREATE INDEX IF NOT EXISTS bills_user_due_date_idx
  ON public.bills (user_id, due_date);

CREATE INDEX IF NOT EXISTS subscriptions_user_id_idx
  ON public.subscriptions (user_id);

CREATE INDEX IF NOT EXISTS feedback_user_id_idx
  ON public.feedback_submissions (user_id);

CREATE INDEX IF NOT EXISTS shared_goals_creator_id_idx
  ON public.shared_goals (creator_id);

CREATE UNIQUE INDEX IF NOT EXISTS shared_goal_members_goal_user_uniq
  ON public.shared_goal_members (goal_id, user_id);

CREATE INDEX IF NOT EXISTS shared_goal_members_user_status_idx
  ON public.shared_goal_members (user_id, status);

CREATE INDEX IF NOT EXISTS shared_goal_contributions_goal_created_idx
  ON public.shared_goal_contributions (goal_id, created_at DESC);

CREATE INDEX IF NOT EXISTS shared_goal_contributions_user_id_idx
  ON public.shared_goal_contributions (user_id);

CREATE INDEX IF NOT EXISTS shared_goal_notes_goal_id_idx
  ON public.shared_goal_notes (goal_id);

CREATE INDEX IF NOT EXISTS shared_goal_media_goal_id_idx
  ON public.shared_goal_media (goal_id);

CREATE INDEX IF NOT EXISTS travel_expenses_goal_id_idx
  ON public.travel_expenses (goal_id);

