-- ============================================================================
-- CODEQUEST 2.0 — Migration 003: CODE TANKS – Battle of Brains (Matches, Rankings & RLS)
-- Target: Neon Lakebase PostgreSQL 18 (Preserves Migrations 001 & 002)
-- ============================================================================

BEGIN;

CREATE TABLE IF NOT EXISTS public.code_tanks_rankings (
  user_id UUID PRIMARY KEY REFERENCES neon_auth."user"(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT '',
  avatar_id TEXT NOT NULL DEFAULT 'cyber-fox',
  avatar_emoji TEXT NOT NULL DEFAULT '🦊',
  wins INTEGER NOT NULL DEFAULT 0 CHECK (wins >= 0),
  losses INTEGER NOT NULL DEFAULT 0 CHECK (losses >= 0),
  draws INTEGER NOT NULL DEFAULT 0 CHECK (draws >= 0),
  ranking_points INTEGER NOT NULL DEFAULT 1000 CHECK (ranking_points >= 0),
  league_id TEXT NOT NULL DEFAULT 'bronze' CHECK (league_id IN ('bronze', 'silver', 'gold', 'platinum', 'diamond')),
  problems_solved INTEGER NOT NULL DEFAULT 0 CHECK (problems_solved >= 0),
  shots_fired INTEGER NOT NULL DEFAULT 0 CHECK (shots_fired >= 0),
  damage_dealt INTEGER NOT NULL DEFAULT 0 CHECK (damage_dealt >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_code_tanks_rankings_rp
  ON public.code_tanks_rankings (ranking_points DESC, wins DESC);

CREATE TABLE IF NOT EXISTS public.code_tanks_matches (
  match_id TEXT PRIMARY KEY,
  room_code TEXT NOT NULL UNIQUE,
  mode TEXT NOT NULL CHECK (mode IN ('quick_match', 'ranked', 'private_room', 'practice')),
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'countdown', 'active', 'completed')),
  difficulty TEXT NOT NULL DEFAULT 'easy' CHECK (difficulty IN ('easy', 'medium', 'hard')),
  member_uids UUID[] NOT NULL,
  tanks JSONB NOT NULL DEFAULT '{}'::jsonb,
  challenge_ids TEXT[] NOT NULL DEFAULT '{}',
  current_round INTEGER NOT NULL DEFAULT 0,
  winner_uid UUID REFERENCES neon_auth."user"(id) ON DELETE SET NULL,
  loser_uid UUID REFERENCES neon_auth."user"(id) ON DELETE SET NULL,
  is_draw BOOLEAN NOT NULL DEFAULT FALSE,
  win_reason TEXT,
  rating_changes JSONB NOT NULL DEFAULT '{}'::jsonb,
  combat_log JSONB NOT NULL DEFAULT '[]'::jsonb,
  battle_starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_code_tanks_matches_members
  ON public.code_tanks_matches USING GIN (member_uids);

GRANT SELECT, INSERT, UPDATE ON public.code_tanks_rankings TO codequest_app_user;
GRANT SELECT, INSERT, UPDATE ON public.code_tanks_matches TO codequest_app_user;

ALTER TABLE public.code_tanks_rankings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_tanks_rankings FORCE ROW LEVEL SECURITY;

ALTER TABLE public.code_tanks_matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.code_tanks_matches FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS code_tanks_rankings_read_all ON public.code_tanks_rankings;
CREATE POLICY code_tanks_rankings_read_all ON public.code_tanks_rankings
  FOR SELECT TO codequest_app_user
  USING (public.app_current_user_id() IS NOT NULL);

DROP POLICY IF EXISTS code_tanks_rankings_write_own ON public.code_tanks_rankings;
CREATE POLICY code_tanks_rankings_write_own ON public.code_tanks_rankings
  FOR ALL TO codequest_app_user
  USING (user_id = public.app_current_user_id())
  WITH CHECK (user_id = public.app_current_user_id());

DROP POLICY IF EXISTS code_tanks_matches_participants ON public.code_tanks_matches;
CREATE POLICY code_tanks_matches_participants ON public.code_tanks_matches
  FOR ALL TO codequest_app_user
  USING (public.app_current_user_id() = ANY (member_uids))
  WITH CHECK (public.app_current_user_id() = ANY (member_uids));

COMMIT;
