-- ============================================================================
-- Altus Finance — Supabase Storage RLS Policies for 'shared-goal-media'
-- Folder convention: {goal_id}/{user_id}/{filename}
-- ============================================================================

DROP POLICY IF EXISTS "shared_goal_media_storage_select" ON storage.objects;
CREATE POLICY "shared_goal_media_storage_select"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'shared-goal-media'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND private.is_goal_member(((storage.foldername(name))[1])::uuid)
  );

DROP POLICY IF EXISTS "shared_goal_media_storage_insert" ON storage.objects;
CREATE POLICY "shared_goal_media_storage_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'shared-goal-media'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND (storage.foldername(name))[2] = (select auth.uid())::text
    AND private.is_goal_collaborator(((storage.foldername(name))[1])::uuid)
  );

DROP POLICY IF EXISTS "shared_goal_media_storage_update" ON storage.objects;
CREATE POLICY "shared_goal_media_storage_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'shared-goal-media'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND (storage.foldername(name))[2] = (select auth.uid())::text
    AND private.is_goal_collaborator(((storage.foldername(name))[1])::uuid)
  )
  WITH CHECK (
    bucket_id = 'shared-goal-media'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND (storage.foldername(name))[2] = (select auth.uid())::text
    AND private.is_goal_collaborator(((storage.foldername(name))[1])::uuid)
  );

DROP POLICY IF EXISTS "shared_goal_media_storage_delete" ON storage.objects;
CREATE POLICY "shared_goal_media_storage_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'shared-goal-media'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND (
      (storage.foldername(name))[2] = (select auth.uid())::text
      OR private.is_goal_owner(((storage.foldername(name))[1])::uuid)
    )
  );

