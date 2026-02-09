-- Add medication_streak: consecutive days with at least one dose logged.
-- Resets to 0 when the user breaks their streak (misses a day).
ALTER TABLE public.tamagotchis
  ADD COLUMN IF NOT EXISTS medication_streak INTEGER NOT NULL DEFAULT 0 CHECK (medication_streak >= 0);

-- Index for leaderboard ordering by medication streak
CREATE INDEX IF NOT EXISTS idx_tamagotchis_medication_streak ON public.tamagotchis(medication_streak DESC);
