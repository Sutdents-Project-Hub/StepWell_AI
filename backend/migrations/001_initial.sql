CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL DEFAULT '同學',
  water_goal_ml INTEGER NOT NULL DEFAULT 2000 CHECK (water_goal_ml BETWEEN 500 AND 5000),
  bottle_capacity_ml INTEGER NOT NULL DEFAULT 600 CHECK (bottle_capacity_ml BETWEEN 100 AND 3000),
  quiet_start TEXT NOT NULL DEFAULT '08:00',
  quiet_end TEXT NOT NULL DEFAULT '16:00',
  tone TEXT NOT NULL DEFAULT 'gentle' CHECK (tone IN ('gentle', 'energetic', 'concise')),
  demo_seeded BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wellness_events (
  id UUID PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('water', 'drink', 'sleep', 'mood', 'activity')),
  value NUMERIC NOT NULL CHECK (value > 0),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  source TEXT NOT NULL DEFAULT 'manual' CHECK (source IN ('manual', 'image-confirmed', 'demo-seed')),
  occurred_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS wellness_events_user_time_idx
  ON wellness_events (user_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS recommendations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  action_id TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  reason TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL,
  reduced_label TEXT NOT NULL,
  provider TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS recommendations_user_time_idx
  ON recommendations (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS recommendation_responses (
  id UUID PRIMARY KEY,
  recommendation_id TEXT NOT NULL REFERENCES recommendations(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
  response TEXT NOT NULL CHECK (response IN ('done-now', 'remind-later', 'reduce-goal', 'dismissed')),
  remind_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
