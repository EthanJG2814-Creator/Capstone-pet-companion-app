-- Add total_points for cumulative points (no cap) used for levels 1-10
-- Level 1: 0-99, Level 2: 100-299, Level 3: 300-599, ... Level 10: 4500+
ALTER TABLE public.tamagotchis
  ADD COLUMN IF NOT EXISTS total_points INTEGER NOT NULL DEFAULT 0 CHECK (total_points >= 0);

-- Index for leaderboard ordering by level (derived from total_points)
CREATE INDEX IF NOT EXISTS idx_tamagotchis_total_points ON public.tamagotchis(total_points DESC);
