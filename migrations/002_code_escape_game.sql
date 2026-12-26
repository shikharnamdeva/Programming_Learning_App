-- ============================================================================
-- CODEQUEST 2.0 — Migration 002: CODE ESCAPE Rooms, Progress, Results, Stats & RLS
-- Target: Neon Lakebase PostgreSQL 18 (Preserves existing Migration 001 tables & RLS)
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.code_escape_rooms (
  room_id TEXT PRIMARY KEY,
  room_code TEXT NOT NULL UNIQUE,
  mode TEXT NOT NULL CHECK (mode IN ('single', 'multiplayer')),
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'escaped', 'expired')),
  host_uid UUID NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  language_id TEXT NOT NULL DEFAULT 'c',
  difficulty TEXT NOT NULL DEFAULT 'medium' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  duration_minutes INTEGER NOT NULL DEFAULT 10 CHECK (duration_minutes IN (5, 10, 15)),
  max_players INTEGER NOT NULL DEFAULT 4 CHECK (max_players BETWEEN 1 AND 4),
  member_uids UUID[] NOT NULL,
  members JSONB NOT NULL DEFAULT '{}'::jsonb,
  puzzle_ids TEXT[] NOT NULL DEFAULT '{}',
  started_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  winner_uid UUID REFERENCES neon_auth."user"(id) ON DELETE SET NULL,
  is_tie BOOLEAN NOT NULL DEFAULT FALSE,
  tied_winner_uids UUID[] NOT NULL DEFAULT '{}',
  win_reason TEXT,
  feed_events JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_code_escape_rooms_code
  ON public.code_escape_rooms (room_code);

CREATE INDEX IF NOT EXISTS idx_code_escape_rooms_members
  ON public.code_escape_rooms USING GIN (member_uids);

CREATE TABLE IF NOT EXISTS public.code_escape_player_progress (
  room_id TEXT NOT NULL REFERENCES public.code_escape_rooms(room_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  keys_collected INTEGER NOT NULL DEFAULT 0 CHECK (keys_collected BETWEEN 0 AND 5),
  collected_stages INTEGER[] NOT NULL DEFAULT '{}',
  current_stage INTEGER NOT NULL DEFAULT 1 CHECK (current_stage BETWEEN 1 AND 5),
  final_exit_available BOOLEAN NOT NULL DEFAULT FALSE,
  total_attempts INTEGER NOT NULL DEFAULT 0,
  wrong_attempts INTEGER NOT NULL DEFAULT 0,
  last_key_collected_at TIMESTAMPTZ,
  escaped_at TIMESTAMPTZ,
  final_score INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (room_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.code_escape_results (
  result_id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES public.code_escape_rooms(room_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('single', 'multiplayer')),
  did_escape BOOLEAN NOT NULL DEFAULT FALSE,
  is_winner BOOLEAN NOT NULL DEFAULT FALSE,
  is_tie BOOLEAN NOT NULL DEFAULT FALSE,
  win_reason TEXT,
  keys_collected INTEGER NOT NULL DEFAULT 0 CHECK (keys_collected BETWEEN 0 AND 5),
  total_attempts INTEGER NOT NULL DEFAULT 0,
  wrong_attempts INTEGER NOT NULL DEFAULT 0,
  difficulty TEXT NOT NULL,
  language_id TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  completion_time_ms BIGINT NOT NULL DEFAULT 0,
  final_score INTEGER NOT NULL DEFAULT 0,
  is_personal_best BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_code_escape_results_user
  ON public.code_escape_results (user_id, completed_at DESC);

CREATE TABLE IF NOT EXISTS public.code_escape_stats (
  user_id UUID PRIMARY KEY REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  games_played INTEGER NOT NULL DEFAULT 0,
  successful_escapes INTEGER NOT NULL DEFAULT 0,
  best_completion_time_ms BIGINT,
  total_keys_collected INTEGER NOT NULL DEFAULT 0,
  multiplayer_wins INTEGER NOT NULL DEFAULT 0,
  highest_score INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

GRANT SELECT, INSERT, UPDATE ON public.code_escape_rooms TO codequest_app_user;
GRANT SELECT, INSERT, UPDATE ON public.code_escape_player_progress TO codequest_app_user;
GRANT SELECT, INSERT ON public.code_escape_results TO codequest_app_user;
GRANT SELECT, INSERT, UPDATE ON public.code_escape_stats TO codequest_app_user;

ALTER TABLE public.code_escape_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_escape_rooms FORCE ROW LEVEL SECURITY;

ALTER TABLE public.code_escape_player_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_escape_player_progress FORCE ROW LEVEL SECURITY;

ALTER TABLE public.code_escape_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_escape_results FORCE ROW LEVEL SECURITY;

ALTER TABLE public.code_escape_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_escape_stats FORCE ROW LEVEL SECURITY;

-- Only registered room members can read or update a private escape room
DROP POLICY IF EXISTS escape_rooms_member_access ON public.code_escape_rooms;
CREATE POLICY escape_rooms_member_access ON public.code_escape_rooms
  FOR ALL TO codequest_app_user
  USING (public.app_current_user_id() = ANY (member_uids))
  WITH CHECK (public.app_current_user_id() = ANY (member_uids));

-- Room members can view co-player progress inside rooms they belong to; only owner updates own progress
DROP POLICY IF EXISTS escape_progress_member_read ON public.code_escape_player_progress;
CREATE POLICY escape_progress_member_read ON public.code_escape_player_progress
  FOR SELECT TO codequest_app_user
  USING (
    EXISTS (
      SELECT 1 FROM public.code_escape_rooms r
      WHERE r.room_id = code_escape_player_progress.room_id
        AND public.app_current_user_id() = ANY (r.member_uids)
    )
  );

DROP POLICY IF EXISTS escape_progress_owner_write ON public.code_escape_player_progress;
CREATE POLICY escape_progress_owner_write ON public.code_escape_player_progress
  FOR INSERT TO codequest_app_user
  WITH CHECK (user_id = public.app_current_user_id());

DROP POLICY IF EXISTS escape_progress_owner_update ON public.code_escape_player_progress;
CREATE POLICY escape_progress_owner_update ON public.code_escape_player_progress
  FOR UPDATE TO codequest_app_user
  USING (user_id = public.app_current_user_id())
  WITH CHECK (user_id = public.app_current_user_id());

-- Results & Personal Stats strictly isolated to owner
DROP POLICY IF EXISTS escape_results_owner ON public.code_escape_results;
CREATE POLICY escape_results_owner ON public.code_escape_results
  FOR ALL TO codequest_app_user
  USING (user_id = public.app_current_user_id())
  WITH CHECK (user_id = public.app_current_user_id());

DROP POLICY IF EXISTS escape_stats_owner ON public.code_escape_stats;
CREATE POLICY escape_stats_owner ON public.code_escape_stats
  FOR ALL TO codequest_app_user
  USING (user_id = public.app_current_user_id())
  WITH CHECK (user_id = public.app_current_user_id());

COMMIT;
