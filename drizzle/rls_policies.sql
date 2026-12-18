-- ============================================================================
-- Altus Finance — Row Level Security (RLS) Policies for Supabase
-- IMPORTANT: Run drizzle/phase1_schema.sql BEFORE this script.
-- Idempotent script: safe to re-run on staging/beta and production.
-- ============================================================================

-- 1. Private schema & SECURITY DEFINER helpers (prevents RLS infinite recursion)
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;

CREATE OR REPLACE FUNCTION private.is_goal_owner(p_goal_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (select auth.uid()) IS NOT NULL AND (
    EXISTS (
      SELECT 1
      FROM public.shared_goals g
      WHERE g.id = p_goal_id
        AND g.creator_id = (select auth.uid())
    )
    OR EXISTS (
      SELECT 1
      FROM public.shared_goal_members m
      WHERE m.goal_id = p_goal_id
        AND m.user_id = (select auth.uid())
        AND m.role = 'owner'
        AND m.status = 'active'
    )
  );
$$;

CREATE OR REPLACE FUNCTION private.is_goal_member(p_goal_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (select auth.uid()) IS NOT NULL AND (
    EXISTS (
      SELECT 1
      FROM public.shared_goals g
      WHERE g.id = p_goal_id
        AND g.creator_id = (select auth.uid())
    )
    OR EXISTS (
      SELECT 1
      FROM public.shared_goal_members m
      WHERE m.goal_id = p_goal_id
        AND m.user_id = (select auth.uid())
        AND m.status = 'active'
    )
  );
$$;

CREATE OR REPLACE FUNCTION private.is_goal_collaborator(p_goal_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (select auth.uid()) IS NOT NULL AND (
    EXISTS (
      SELECT 1
      FROM public.shared_goals g
      WHERE g.id = p_goal_id
        AND g.creator_id = (select auth.uid())
    )
    OR EXISTS (
      SELECT 1
      FROM public.shared_goal_members m
      WHERE m.goal_id = p_goal_id
        AND m.user_id = (select auth.uid())
        AND m.status = 'active'
        AND m.role IN ('owner', 'collaborator')
    )
  );
$$;

CREATE OR REPLACE FUNCTION private.shares_goal_with(p_other_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (select auth.uid()) IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.shared_goal_members me
      JOIN public.shared_goal_members them
        ON me.goal_id = them.goal_id
      WHERE me.user_id = (select auth.uid())
        AND me.status = 'active'
        AND them.user_id = p_other_user_id
        AND them.status IN ('active', 'pending')
    );
$$;

REVOKE ALL ON FUNCTION private.is_goal_owner(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_goal_member(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_goal_collaborator(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.shares_goal_with(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION private.is_goal_owner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_goal_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_goal_collaborator(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.shares_goal_with(uuid) TO authenticated;

-- ============================================================================
-- 2. Enable RLS on all public tables
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_goal_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_goal_contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_goal_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_goal_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.travel_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 3. Table Policies
-- ============================================================================

-- --- profiles ---
DROP POLICY IF EXISTS "profiles_select_self_or_shared" ON public.profiles;
CREATE POLICY "profiles_select_self_or_shared"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = (select auth.uid())
    OR private.shares_goal_with(id)
  );

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = (select auth.uid()));

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()));

-- --- accounts ---
DROP POLICY IF EXISTS "accounts_select_own" ON public.accounts;
CREATE POLICY "accounts_select_own"
  ON public.accounts FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "accounts_insert_own" ON public.accounts;
CREATE POLICY "accounts_insert_own"
  ON public.accounts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "accounts_update_own" ON public.accounts;
CREATE POLICY "accounts_update_own"
  ON public.accounts FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "accounts_delete_own" ON public.accounts;
CREATE POLICY "accounts_delete_own"
  ON public.accounts FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- --- categories ---
DROP POLICY IF EXISTS "categories_select_own_or_global" ON public.categories;
CREATE POLICY "categories_select_own_or_global"
  ON public.categories FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()) OR user_id IS NULL);

DROP POLICY IF EXISTS "categories_insert_own" ON public.categories;
CREATE POLICY "categories_insert_own"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "categories_update_own" ON public.categories;
CREATE POLICY "categories_update_own"
  ON public.categories FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "categories_delete_own" ON public.categories;
CREATE POLICY "categories_delete_own"
  ON public.categories FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- --- transactions ---
DROP POLICY IF EXISTS "transactions_select_own" ON public.transactions;
CREATE POLICY "transactions_select_own"
  ON public.transactions FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "transactions_insert_own" ON public.transactions;
CREATE POLICY "transactions_insert_own"
  ON public.transactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "transactions_update_own" ON public.transactions;
CREATE POLICY "transactions_update_own"
  ON public.transactions FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "transactions_delete_own" ON public.transactions;
CREATE POLICY "transactions_delete_own"
  ON public.transactions FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- --- bills ---
DROP POLICY IF EXISTS "bills_select_own" ON public.bills;
CREATE POLICY "bills_select_own"
  ON public.bills FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "bills_insert_own" ON public.bills;
CREATE POLICY "bills_insert_own"
  ON public.bills FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "bills_update_own" ON public.bills;
CREATE POLICY "bills_update_own"
  ON public.bills FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "bills_delete_own" ON public.bills;
CREATE POLICY "bills_delete_own"
  ON public.bills FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- --- subscriptions (Read-only for authenticated users; managed by backend/service_role) ---
DROP POLICY IF EXISTS "subscriptions_select_own" ON public.subscriptions;
CREATE POLICY "subscriptions_select_own"
  ON public.subscriptions FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- --- shared_goals ---
-- Clean up legacy public-role policies (avoid recursion/join bugs)
DROP POLICY IF EXISTS "Members can view goals" ON public.shared_goals;
DROP POLICY IF EXISTS "Creator can insert goal" ON public.shared_goals;
DROP POLICY IF EXISTS "Creator can update goal" ON public.shared_goals;
DROP POLICY IF EXISTS "Creator can delete goal" ON public.shared_goals;

DROP POLICY IF EXISTS "shared_goals_select_member" ON public.shared_goals;
CREATE POLICY "shared_goals_select_member"
  ON public.shared_goals FOR SELECT
  TO authenticated
  USING (
    creator_id = (select auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.shared_goal_members m
      WHERE m.goal_id = shared_goals.id
        AND m.user_id = (select auth.uid())
        AND m.status IN ('active', 'pending')
    )
  );

DROP POLICY IF EXISTS "shared_goals_insert_creator" ON public.shared_goals;
CREATE POLICY "shared_goals_insert_creator"
  ON public.shared_goals FOR INSERT
  TO authenticated
  WITH CHECK (creator_id = (select auth.uid()));

DROP POLICY IF EXISTS "shared_goals_update_creator" ON public.shared_goals;
CREATE POLICY "shared_goals_update_creator"
  ON public.shared_goals FOR UPDATE
  TO authenticated
  USING (creator_id = (select auth.uid()))
  WITH CHECK (creator_id = (select auth.uid()));

DROP POLICY IF EXISTS "shared_goals_delete_creator" ON public.shared_goals;
CREATE POLICY "shared_goals_delete_creator"
  ON public.shared_goals FOR DELETE
  TO authenticated
  USING (creator_id = (select auth.uid()));

-- --- shared_goal_members ---
-- Clean up legacy public-role policies (avoid infinite recursion)
DROP POLICY IF EXISTS "Creator can manage members" ON public.shared_goal_members;
DROP POLICY IF EXISTS "Members can view other members" ON public.shared_goal_members;
DROP POLICY IF EXISTS "Users can insert themselves as pending" ON public.shared_goal_members;

DROP POLICY IF EXISTS "shared_goal_members_select" ON public.shared_goal_members;
CREATE POLICY "shared_goal_members_select"
  ON public.shared_goal_members FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR private.is_goal_owner(goal_id)
    OR private.is_goal_member(goal_id)
  );

DROP POLICY IF EXISTS "shared_goal_members_insert" ON public.shared_goal_members;
CREATE POLICY "shared_goal_members_insert"
  ON public.shared_goal_members FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      user_id = (select auth.uid())
      AND role = 'collaborator'
      AND status = 'pending'
    )
    OR (
      user_id = (select auth.uid())
      AND role = 'owner'
      AND status = 'active'
      AND EXISTS (
        SELECT 1
        FROM public.shared_goals g
        WHERE g.id = goal_id
          AND g.creator_id = (select auth.uid())
      )
    )
  );

DROP POLICY IF EXISTS "shared_goal_members_update_owner" ON public.shared_goal_members;
CREATE POLICY "shared_goal_members_update_owner"
  ON public.shared_goal_members FOR UPDATE
  TO authenticated
  USING (private.is_goal_owner(goal_id))
  WITH CHECK (private.is_goal_owner(goal_id));

DROP POLICY IF EXISTS "shared_goal_members_delete_owner_or_self" ON public.shared_goal_members;
CREATE POLICY "shared_goal_members_delete_owner_or_self"
  ON public.shared_goal_members FOR DELETE
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR private.is_goal_owner(goal_id)
  );

-- --- shared_goal_contributions ---
-- Clean up legacy public-role policies
DROP POLICY IF EXISTS "Active members can insert contributions" ON public.shared_goal_contributions;
DROP POLICY IF EXISTS "Members can view contributions" ON public.shared_goal_contributions;

DROP POLICY IF EXISTS "shared_goal_contributions_select" ON public.shared_goal_contributions;
CREATE POLICY "shared_goal_contributions_select"
  ON public.shared_goal_contributions FOR SELECT
  TO authenticated
  USING (private.is_goal_member(goal_id));

DROP POLICY IF EXISTS "shared_goal_contributions_insert" ON public.shared_goal_contributions;
CREATE POLICY "shared_goal_contributions_insert"
  ON public.shared_goal_contributions FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND private.is_goal_collaborator(goal_id)
  );

DROP POLICY IF EXISTS "shared_goal_contributions_update" ON public.shared_goal_contributions;
CREATE POLICY "shared_goal_contributions_update"
  ON public.shared_goal_contributions FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()) OR private.is_goal_owner(goal_id))
  WITH CHECK (user_id = (select auth.uid()) OR private.is_goal_owner(goal_id));

DROP POLICY IF EXISTS "shared_goal_contributions_delete" ON public.shared_goal_contributions;
CREATE POLICY "shared_goal_contributions_delete"
  ON public.shared_goal_contributions FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()) OR private.is_goal_owner(goal_id));

-- --- shared_goal_notes ---
DROP POLICY IF EXISTS "shared_goal_notes_select" ON public.shared_goal_notes;
CREATE POLICY "shared_goal_notes_select"
  ON public.shared_goal_notes FOR SELECT
  TO authenticated
  USING (private.is_goal_member(goal_id));

DROP POLICY IF EXISTS "shared_goal_notes_insert" ON public.shared_goal_notes;
CREATE POLICY "shared_goal_notes_insert"
  ON public.shared_goal_notes FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND private.is_goal_collaborator(goal_id)
  );

DROP POLICY IF EXISTS "shared_goal_notes_update" ON public.shared_goal_notes;
CREATE POLICY "shared_goal_notes_update"
  ON public.shared_goal_notes FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()) OR private.is_goal_owner(goal_id))
  WITH CHECK (user_id = (select auth.uid()) OR private.is_goal_owner(goal_id));

DROP POLICY IF EXISTS "shared_goal_notes_delete" ON public.shared_goal_notes;
CREATE POLICY "shared_goal_notes_delete"
  ON public.shared_goal_notes FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()) OR private.is_goal_owner(goal_id));

-- --- shared_goal_media ---
DROP POLICY IF EXISTS "shared_goal_media_select" ON public.shared_goal_media;
CREATE POLICY "shared_goal_media_select"
  ON public.shared_goal_media FOR SELECT
  TO authenticated
  USING (private.is_goal_member(goal_id));

DROP POLICY IF EXISTS "shared_goal_media_insert" ON public.shared_goal_media;
CREATE POLICY "shared_goal_media_insert"
  ON public.shared_goal_media FOR INSERT
  TO authenticated
  WITH CHECK (
    uploaded_by = (select auth.uid())
    AND private.is_goal_collaborator(goal_id)
  );

DROP POLICY IF EXISTS "shared_goal_media_delete" ON public.shared_goal_media;
CREATE POLICY "shared_goal_media_delete"
  ON public.shared_goal_media FOR DELETE
  TO authenticated
  USING (uploaded_by = (select auth.uid()) OR private.is_goal_owner(goal_id));

-- --- travel_expenses ---
DROP POLICY IF EXISTS "travel_expenses_select" ON public.travel_expenses;
CREATE POLICY "travel_expenses_select"
  ON public.travel_expenses FOR SELECT
  TO authenticated
  USING (private.is_goal_member(goal_id));

DROP POLICY IF EXISTS "travel_expenses_insert" ON public.travel_expenses;
CREATE POLICY "travel_expenses_insert"
  ON public.travel_expenses FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND private.is_goal_collaborator(goal_id)
  );

DROP POLICY IF EXISTS "travel_expenses_update" ON public.travel_expenses;
CREATE POLICY "travel_expenses_update"
  ON public.travel_expenses FOR UPDATE
  TO authenticated
  USING (private.is_goal_collaborator(goal_id))
  WITH CHECK (private.is_goal_collaborator(goal_id));

DROP POLICY IF EXISTS "travel_expenses_delete" ON public.travel_expenses;
CREATE POLICY "travel_expenses_delete"
  ON public.travel_expenses FOR DELETE
  TO authenticated
  USING (private.is_goal_collaborator(goal_id));

-- --- feedback_submissions ---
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

-- --- budgets ---
DROP POLICY IF EXISTS "budgets_select_own" ON public.budgets;
CREATE POLICY "budgets_select_own"
  ON public.budgets FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "budgets_insert_own" ON public.budgets;
CREATE POLICY "budgets_insert_own"
  ON public.budgets FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "budgets_update_own" ON public.budgets;
CREATE POLICY "budgets_update_own"
  ON public.budgets FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "budgets_delete_own" ON public.budgets;
CREATE POLICY "budgets_delete_own"
  ON public.budgets FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- --- ai_usage_logs ---
DROP POLICY IF EXISTS "ai_usage_select_own" ON public.ai_usage_logs;
CREATE POLICY "ai_usage_select_own"
  ON public.ai_usage_logs FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

-- --- payment_requests ---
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

