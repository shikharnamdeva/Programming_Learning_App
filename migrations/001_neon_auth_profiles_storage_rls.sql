-- ============================================================================
-- CODEQUEST — Migration 001: Neon Managed Better Auth + Profiles + Files + RLS
-- Target: Neon Lakebase PostgreSQL 18 (Direct / Unpooled connection required)
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Least-Privilege Application Role (NOBYPASSRLS ensures RLS is strictly enforced)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'codequest_app_user') THEN
    CREATE ROLE codequest_app_user NOLOGIN NOBYPASSRLS;
  ELSE
    ALTER ROLE codequest_app_user NOLOGIN NOBYPASSRLS;
  END IF;
END
$$;

-- Allow the database connection owner role to switch into codequest_app_user per transaction
DO $$
BEGIN
  EXECUTE format('GRANT codequest_app_user TO %I', current_user);
END
$$;

GRANT USAGE ON SCHEMA public TO codequest_app_user;
GRANT USAGE ON SCHEMA neon_auth TO codequest_app_user;
GRANT SELECT (id, name, email, "emailVerified", image, "createdAt", "updatedAt", role)
  ON neon_auth."user" TO codequest_app_user;

-- 2. Verified Authenticated Identity Accessor for RLS Policies
-- Reads transaction-local `app.current_user_id` populated strictly from JWKS-verified JWT `sub`.
CREATE OR REPLACE FUNCTION public.app_current_user_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  raw_uid text;
BEGIN
  raw_uid := NULLIF(current_setting('app.current_user_id', true), '');
  IF raw_uid IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN raw_uid::uuid;
EXCEPTION
  WHEN invalid_text_representation THEN
    RETURN NULL;
END;
$$;

GRANT EXECUTE ON FUNCTION public.app_current_user_id() TO codequest_app_user;

-- Generic updated_at timestamp trigger function
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

-- 3. Private File Metadata & Ownership Table (Neon Object Storage references)
CREATE TABLE IF NOT EXISTS public.user_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  bucket TEXT NOT NULL DEFAULT 'avatars',
  object_key TEXT NOT NULL UNIQUE,
  purpose TEXT NOT NULL DEFAULT 'avatar' CHECK (purpose IN ('avatar')),
  content_type TEXT NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  sha256_hex TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'deleted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_files_owner_status
  ON public.user_files (owner_id, status);

DROP TRIGGER IF EXISTS trg_user_files_updated_at ON public.user_files;
CREATE TRIGGER trg_user_files_updated_at
  BEFORE UPDATE ON public.user_files
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

-- 4. Private User Profiles Table (Linked 1:1 to Neon Managed Better Auth user ID)
CREATE TABLE IF NOT EXISTS public.profiles (
  user_id UUID PRIMARY KEY REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  username TEXT NOT NULL CHECK (username ~ '^[a-z0-9_-]{3,28}$'),
  display_name TEXT NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 60),
  bio TEXT NOT NULL DEFAULT '' CHECK (char_length(bio) <= 500),
  avatar_type TEXT NOT NULL DEFAULT 'preset' CHECK (avatar_type IN ('preset', 'custom')),
  avatar_id TEXT NOT NULL DEFAULT 'cyber-fox',
  avatar_emoji TEXT NOT NULL DEFAULT '🦊',
  avatar_file_id UUID REFERENCES public.user_files(id) ON DELETE SET NULL,
  avatar_photo_version BIGINT NOT NULL DEFAULT 0,
  selected_language TEXT NOT NULL DEFAULT 'c',
  daily_goal_xp INTEGER NOT NULL DEFAULT 50 CHECK (daily_goal_xp BETWEEN 10 AND 500),
  notifications JSONB NOT NULL DEFAULT '{"streakReminders":true,"weeklyDigest":true,"friendActivity":true}'::jsonb,
  total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_profiles_username_lower
  ON public.profiles (LOWER(username));

CREATE INDEX IF NOT EXISTS idx_profiles_avatar_file_id
  ON public.profiles (avatar_file_id);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

-- 5. Private Learner Gamification State Table (Progress, XP Ledger, Streaks, Achievements)
CREATE TABLE IF NOT EXISTS public.user_learner_state (
  user_id UUID PRIMARY KEY REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  progress_map JSONB NOT NULL DEFAULT '{}'::jsonb,
  achievements JSONB NOT NULL DEFAULT '[]'::jsonb,
  xp_transactions JSONB NOT NULL DEFAULT '[]'::jsonb,
  daily_activity JSONB NOT NULL DEFAULT '{}'::jsonb,
  daily_missions JSONB NOT NULL DEFAULT '[]'::jsonb,
  learning_telemetry JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_user_learner_state_updated_at ON public.user_learner_state;
CREATE TRIGGER trg_user_learner_state_updated_at
  BEFORE UPDATE ON public.user_learner_state
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

-- 6. Sanitized Public Leaderboard Projection (Contains NO private email, bio, file keys, or settings)
CREATE TABLE IF NOT EXISTS public.leaderboard_profiles (
  user_id UUID PRIMARY KEY REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  username TEXT NOT NULL CHECK (username ~ '^[a-z0-9_-]{3,28}$'),
  display_name TEXT NOT NULL DEFAULT '' CHECK (char_length(display_name) <= 60),
  avatar_type TEXT NOT NULL DEFAULT 'preset' CHECK (avatar_type IN ('preset', 'custom')),
  avatar_id TEXT NOT NULL DEFAULT 'cyber-fox',
  avatar_emoji TEXT NOT NULL DEFAULT '🦊',
  total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  completed_levels_count INTEGER NOT NULL DEFAULT 0 CHECK (completed_levels_count >= 0),
  badges_count INTEGER NOT NULL DEFAULT 0 CHECK (badges_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_leaderboard_profiles_username_lower
  ON public.leaderboard_profiles (LOWER(username));

CREATE INDEX IF NOT EXISTS idx_leaderboard_profiles_total_xp
  ON public.leaderboard_profiles (total_xp DESC, created_at ASC);

DROP TRIGGER IF EXISTS trg_leaderboard_profiles_updated_at ON public.leaderboard_profiles;
CREATE TRIGGER trg_leaderboard_profiles_updated_at
  BEFORE UPDATE ON public.leaderboard_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

-- 7. Database Privileges (Least Privilege: NO DELETE on profiles or learner_state!)
REVOKE ALL ON public.user_files FROM PUBLIC, codequest_app_user;
REVOKE ALL ON public.profiles FROM PUBLIC, codequest_app_user;
REVOKE ALL ON public.user_learner_state FROM PUBLIC, codequest_app_user;
REVOKE ALL ON public.leaderboard_profiles FROM PUBLIC, codequest_app_user;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_files TO codequest_app_user;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO codequest_app_user;
GRANT SELECT, INSERT, UPDATE ON public.user_learner_state TO codequest_app_user;
GRANT SELECT, INSERT, UPDATE ON public.leaderboard_profiles TO codequest_app_user;

-- 8. Row-Level Security (ENABLED + FORCED on all user-owned tables)
ALTER TABLE public.user_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_files FORCE ROW LEVEL SECURITY;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;

ALTER TABLE public.user_learner_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_learner_state FORCE ROW LEVEL SECURITY;

ALTER TABLE public.leaderboard_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaderboard_profiles FORCE ROW LEVEL SECURITY;

-- Policies for public.user_files (100% private to owner_id)
DROP POLICY IF EXISTS user_files_select_own ON public.user_files;
CREATE POLICY user_files_select_own ON public.user_files
  FOR SELECT TO codequest_app_user
  USING (owner_id = public.app_current_user_id());

DROP POLICY IF EXISTS user_files_insert_own ON public.user_files;
CREATE POLICY user_files_insert_own ON public.user_files
  FOR INSERT TO codequest_app_user
  WITH CHECK (owner_id = public.app_current_user_id());

DROP POLICY IF EXISTS user_files_update_own ON public.user_files;
CREATE POLICY user_files_update_own ON public.user_files
  FOR UPDATE TO codequest_app_user
  USING (owner_id = public.app_current_user_id())
  WITH CHECK (owner_id = public.app_current_user_id());

DROP POLICY IF EXISTS user_files_delete_own ON public.user_files;
CREATE POLICY user_files_delete_own ON public.user_files
  FOR DELETE TO codequest_app_user
  USING (owner_id = public.app_current_user_id());

-- Policies for public.profiles (100% private to user_id — another user CANNOT read or mutate!)
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO codequest_app_user
  USING (user_id = public.app_current_user_id());

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO codequest_app_user
  WITH CHECK (user_id = public.app_current_user_id());

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO codequest_app_user
  USING (user_id = public.app_current_user_id())
  WITH CHECK (user_id = public.app_current_user_id());

-- Policies for public.user_learner_state (100% private to user_id)
DROP POLICY IF EXISTS learner_state_select_own ON public.user_learner_state;
CREATE POLICY learner_state_select_own ON public.user_learner_state
  FOR SELECT TO codequest_app_user
  USING (user_id = public.app_current_user_id());

DROP POLICY IF EXISTS learner_state_insert_own ON public.user_learner_state;
CREATE POLICY learner_state_insert_own ON public.user_learner_state
  FOR INSERT TO codequest_app_user
  WITH CHECK (user_id = public.app_current_user_id());

DROP POLICY IF EXISTS learner_state_update_own ON public.user_learner_state;
CREATE POLICY learner_state_update_own ON public.user_learner_state
  FOR UPDATE TO codequest_app_user
  USING (user_id = public.app_current_user_id())
  WITH CHECK (user_id = public.app_current_user_id());

-- Policies for public.leaderboard_profiles (Public leaderboard read; owner-only write)
DROP POLICY IF EXISTS leaderboard_select_authenticated ON public.leaderboard_profiles;
CREATE POLICY leaderboard_select_authenticated ON public.leaderboard_profiles
  FOR SELECT TO codequest_app_user
  USING (public.app_current_user_id() IS NOT NULL);

DROP POLICY IF EXISTS leaderboard_insert_own ON public.leaderboard_profiles;
CREATE POLICY leaderboard_insert_own ON public.leaderboard_profiles
  FOR INSERT TO codequest_app_user
  WITH CHECK (user_id = public.app_current_user_id());

DROP POLICY IF EXISTS leaderboard_update_own ON public.leaderboard_profiles;
CREATE POLICY leaderboard_update_own ON public.leaderboard_profiles
  FOR UPDATE TO codequest_app_user
  USING (user_id = public.app_current_user_id())
  WITH CHECK (user_id = public.app_current_user_id());

COMMIT;
