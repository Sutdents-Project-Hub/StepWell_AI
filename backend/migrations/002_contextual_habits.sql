ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS class_days JSONB NOT NULL DEFAULT '[1,2,3,4,5]'::jsonb,
  ADD COLUMN IF NOT EXISTS class_start TEXT NOT NULL DEFAULT '08:00',
  ADD COLUMN IF NOT EXISTS class_end TEXT NOT NULL DEFAULT '16:00',
  ADD COLUMN IF NOT EXISTS focus_mode TEXT NOT NULL DEFAULT 'standard';

ALTER TABLE profiles
  DROP CONSTRAINT IF EXISTS profiles_focus_mode_check;

ALTER TABLE profiles
  ADD CONSTRAINT profiles_focus_mode_check CHECK (focus_mode IN ('standard', 'exam'));

CREATE TABLE IF NOT EXISTS daily_goal_adjustments (
  user_id TEXT NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  date DATE NOT NULL,
  water_goal_ml INTEGER NOT NULL CHECK (water_goal_ml BETWEEN 500 AND 5000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, date)
);
