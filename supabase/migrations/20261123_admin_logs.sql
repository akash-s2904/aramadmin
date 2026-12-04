-- ============================================================
-- ADMIN LOGS
-- Records actions that are not tied to a single lead: sign-ins,
-- sign-outs, changes to service categories and to users.
-- Lead activity (status changes, notes, …) stays in lead_activities.
--
-- Run once in the Supabase dashboard → SQL Editor → New query → Run.
-- Safe to run more than once.
-- ============================================================

CREATE TABLE IF NOT EXISTS admin_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID REFERENCES admins(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  description TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_logs_created_at ON admin_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_logs_action ON admin_logs (action);

-- RLS on with NO policies: browsers (anon / signed-in keys) can neither read
-- nor write. Only the app's server code, using the service role key, can.
-- The Settings → Logs screen checks that the viewer is a super admin.
ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;

-- Make the new table visible to the API straight away.
NOTIFY pgrst, 'reload schema';
