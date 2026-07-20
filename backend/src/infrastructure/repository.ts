import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { pool, query } from "./database";
import type { Profile, Recommendation, RecommendationResponse, WellnessEvent } from "../domain/types";

type ProfileRow = {
  user_id: string;
  display_name: string;
  water_goal_ml: number;
  bottle_capacity_ml: number;
  quiet_start: string;
  quiet_end: string;
  class_days: unknown;
  class_start: string;
  class_end: string;
  focus_mode: Profile["focusMode"];
  tone: Profile["tone"];
  demo_seeded: boolean;
};

type EventRow = {
  id: string;
  user_id: string;
  category: WellnessEvent["category"];
  value: string;
  metadata: Record<string, unknown>;
  source: WellnessEvent["source"];
  occurred_at: Date;
  created_at: Date;
};

type RecommendationRow = {
  id: string;
  user_id: string;
  action_id: string;
  title: string;
  body: string;
  reason: string;
  duration_minutes: number;
  reduced_label: string;
  provider: Recommendation["provider"];
  status: string;
  created_at: Date;
};

type SavedRecommendation = Recommendation & {
  status: "pending" | RecommendationResponse["response"];
};

function mapProfile(row: ProfileRow): Profile {
  const classDays = Array.isArray(row.class_days)
    ? row.class_days.filter((day): day is number => Number.isInteger(day) && day >= 0 && day <= 6)
    : [1, 2, 3, 4, 5];
  return {
    userId: row.user_id,
    displayName: row.display_name,
    waterGoalMl: row.water_goal_ml,
    bottleCapacityMl: row.bottle_capacity_ml,
    quietStart: row.quiet_start,
    quietEnd: row.quiet_end,
    classDays,
    classStart: row.class_start,
    classEnd: row.class_end,
    focusMode: row.focus_mode,
    tone: row.tone,
    demoSeeded: row.demo_seeded,
  };
}

function mapEvent(row: EventRow): WellnessEvent {
  return {
    id: row.id,
    userId: row.user_id,
    category: row.category,
    value: Number(row.value),
    metadata: row.metadata,
    source: row.source,
    occurredAt: row.occurred_at.toISOString(),
    createdAt: row.created_at.toISOString(),
  };
}

function mapRecommendation(row: RecommendationRow): SavedRecommendation {
  const status = ["pending", "done-now", "remind-later", "reduce-goal", "dismissed"].includes(row.status)
    ? row.status as SavedRecommendation["status"]
    : "pending";
  return {
    id: row.id,
    userId: row.user_id,
    actionId: row.action_id,
    title: row.title,
    body: row.body,
    reason: row.reason,
    durationMinutes: row.duration_minutes,
    reducedLabel: row.reduced_label,
    provider: row.provider,
    createdAt: row.created_at.toISOString(),
    status,
  };
}

export async function ensureProfile(userId: string): Promise<Profile> {
  const result = await query<ProfileRow>(
    `INSERT INTO profiles (user_id)
     VALUES ($1)
     ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
     RETURNING user_id, display_name, water_goal_ml, bottle_capacity_ml,
       quiet_start, quiet_end, class_days, class_start, class_end, focus_mode, tone, demo_seeded`,
    [userId],
  );
  return mapProfile(result.rows[0]);
}

export async function getProfile(userId: string): Promise<Profile> {
  const result = await query<ProfileRow>(
    `SELECT user_id, display_name, water_goal_ml, bottle_capacity_ml,
       quiet_start, quiet_end, class_days, class_start, class_end, focus_mode, tone, demo_seeded
     FROM profiles WHERE user_id = $1`,
    [userId],
  );
  if (!result.rows[0]) return ensureProfile(userId);
  return mapProfile(result.rows[0]);
}

export async function updateProfile(
  input: Partial<Omit<Profile, "userId" | "demoSeeded">> & { userId: string },
): Promise<Profile> {
  await ensureProfile(input.userId);
  const current = await getProfile(input.userId);
  const result = await query<ProfileRow>(
    `UPDATE profiles SET
       display_name = $2,
       water_goal_ml = $3,
       bottle_capacity_ml = $4,
       quiet_start = $5,
       quiet_end = $6,
       class_days = $7::jsonb,
       class_start = $8,
       class_end = $9,
       focus_mode = $10,
       tone = $11,
       updated_at = NOW()
     WHERE user_id = $1
     RETURNING user_id, display_name, water_goal_ml, bottle_capacity_ml,
       quiet_start, quiet_end, class_days, class_start, class_end, focus_mode, tone, demo_seeded`,
    [
      input.userId,
      input.displayName ?? current.displayName,
      input.waterGoalMl ?? current.waterGoalMl,
      input.bottleCapacityMl ?? current.bottleCapacityMl,
      input.quietStart ?? current.quietStart,
      input.quietEnd ?? current.quietEnd,
      JSON.stringify(input.classDays ?? current.classDays),
      input.classStart ?? current.classStart,
      input.classEnd ?? current.classEnd,
      input.focusMode ?? current.focusMode,
      input.tone ?? current.tone,
    ],
  );
  return mapProfile(result.rows[0]);
}

export async function listRecentEvents(userId: string, days = 8): Promise<WellnessEvent[]> {
  const result = await query<EventRow>(
    `SELECT id, user_id, category, value, metadata, source, occurred_at, created_at
     FROM wellness_events
     WHERE user_id = $1 AND occurred_at >= NOW() - ($2 * INTERVAL '1 day')
     ORDER BY occurred_at ASC`,
    [userId, days],
  );
  return result.rows.map(mapEvent);
}

export async function listRecommendationResponses(userId: string, days = 370): Promise<RecommendationResponse[]> {
  const result = await query<{
    recommendation_id: string;
    action_id: string;
    response: RecommendationResponse["response"];
    created_at: Date;
  }>(
    `SELECT responses.recommendation_id, recommendations.action_id, responses.response, responses.created_at
     FROM recommendation_responses AS responses
     INNER JOIN recommendations ON recommendations.id = responses.recommendation_id
     WHERE responses.user_id = $1 AND responses.created_at >= NOW() - ($2 * INTERVAL '1 day')
     ORDER BY responses.created_at ASC`,
    [userId, days],
  );
  return result.rows.map((row) => ({
    recommendationId: row.recommendation_id,
    actionId: row.action_id,
    response: row.response,
    createdAt: row.created_at.toISOString(),
  }));
}

export async function listRecentWaterGoalAdjustments(userId: string, days = 8): Promise<Record<string, number>> {
  const result = await query<{ date: string; water_goal_ml: number }>(
    `SELECT date::text AS date, water_goal_ml
     FROM daily_goal_adjustments
     WHERE user_id = $1
       AND date >= ((NOW() AT TIME ZONE 'Asia/Taipei')::date - ($2 - 1))`,
    [userId, days],
  );
  return Object.fromEntries(result.rows.map((row) => [row.date, row.water_goal_ml]));
}

export async function insertEvent(input: {
  userId: string;
  category: WellnessEvent["category"];
  value: number;
  metadata: Record<string, unknown>;
  source: WellnessEvent["source"];
  occurredAt?: string;
}): Promise<WellnessEvent> {
  await ensureProfile(input.userId);
  const result = await query<EventRow>(
    `INSERT INTO wellness_events
       (id, user_id, category, value, metadata, source, occurred_at)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7)
     RETURNING id, user_id, category, value, metadata, source, occurred_at, created_at`,
    [
      randomUUID(),
      input.userId,
      input.category,
      input.value,
      JSON.stringify(input.metadata),
      input.source,
      input.occurredAt ?? new Date().toISOString(),
    ],
  );
  return mapEvent(result.rows[0]);
}

async function insertDemoEvents(client: PoolClient, userId: string) {
  for (let day = 6; day >= 0; day -= 1) {
    const date = new Date();
    date.setUTCHours(7, 30, 0, 0);
    date.setUTCDate(date.getUTCDate() - day);
    const water = 900 + (6 - day) * 110 + (day % 2) * 120;
    const sleep = 370 + (day % 3) * 35;
    const mood = 3 + (day % 3) * 0.5;
    const sedentary = 180 - (6 - day) * 8;
    const records = [
      ["water", water, { containerCapacityMl: 600 }],
      ["sleep", sleep, { quality: Math.min(5, Math.round(mood)) }],
      ["mood", mood, {}],
      ["activity", sedentary, { kind: "sedentary" }],
    ] as const;

    for (const [category, value, metadata] of records) {
      await client.query(
        `INSERT INTO wellness_events
             (id, user_id, category, value, metadata, source, occurred_at)
           VALUES ($1, $2, $3, $4, $5::jsonb, 'demo-seed', $6)`,
        [randomUUID(), userId, category, value, JSON.stringify(metadata), date.toISOString()],
      );
    }

    if (day % 2 === 0) {
      const drinkTime = new Date(date);
      drinkTime.setUTCHours(13, 20, 0, 0);
      await client.query(
        `INSERT INTO wellness_events
             (id, user_id, category, value, metadata, source, occurred_at)
           VALUES ($1, $2, 'drink', 500, $3::jsonb, 'demo-seed', $4)`,
        [
          randomUUID(),
          userId,
          JSON.stringify({ drinkType: "tea", sweetness: day === 0 ? "unsweetened" : "half" }),
          drinkTime.toISOString(),
        ],
      );
    }
  }
}

export async function seedDemoEvents(userId: string): Promise<boolean> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "INSERT INTO profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING",
      [userId],
    );
    const profile = await client.query<{ demo_seeded: boolean }>(
      "SELECT demo_seeded FROM profiles WHERE user_id = $1 FOR UPDATE",
      [userId],
    );
    const count = await client.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM wellness_events WHERE user_id = $1",
      [userId],
    );
    if (profile.rows[0]?.demo_seeded || Number(count.rows[0]?.count ?? 0) > 0) {
      await client.query("COMMIT");
      return false;
    }

    await insertDemoEvents(client, userId);
    await client.query(
      "UPDATE profiles SET demo_seeded = TRUE, updated_at = NOW() WHERE user_id = $1",
      [userId],
    );
    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function saveRecommendation(recommendation: Recommendation): Promise<SavedRecommendation> {
  const result = await query<RecommendationRow>(
    `INSERT INTO recommendations
       (id, user_id, action_id, title, body, reason, duration_minutes,
        reduced_label, provider, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     ON CONFLICT (id) DO UPDATE SET
       action_id = EXCLUDED.action_id,
       title = EXCLUDED.title,
       body = EXCLUDED.body,
       reason = EXCLUDED.reason,
       duration_minutes = EXCLUDED.duration_minutes,
       reduced_label = EXCLUDED.reduced_label,
       provider = EXCLUDED.provider,
       updated_at = NOW()
     WHERE NOT EXISTS (
       SELECT 1 FROM recommendation_responses
       WHERE recommendation_id = recommendations.id
     )
     RETURNING id, user_id, action_id, title, body, reason, duration_minutes,
       reduced_label, provider, status, created_at`,
    [
      recommendation.id,
      recommendation.userId,
      recommendation.actionId,
      recommendation.title,
      recommendation.body,
      recommendation.reason,
      recommendation.durationMinutes,
      recommendation.reducedLabel,
      recommendation.provider,
      recommendation.createdAt,
    ],
  );
  if (result.rows[0]) return mapRecommendation(result.rows[0]);

  const existing = await query<RecommendationRow>(
    `SELECT id, user_id, action_id, title, body, reason, duration_minutes,
       reduced_label, provider, status, created_at
     FROM recommendations
     WHERE id = $1 AND user_id = $2`,
    [recommendation.id, recommendation.userId],
  );
  if (!existing.rows[0]) {
    throw new Error("recommendation could not be saved");
  }
  return mapRecommendation(existing.rows[0]);
}

export async function saveRecommendationResponse(input: {
  userId: string;
  recommendationId: string;
  response: "done-now" | "remind-later" | "reduce-goal" | "dismissed";
  remindAfterMinutes?: number;
}) {
  const remindAt = input.remindAfterMinutes
    ? new Date(Date.now() + input.remindAfterMinutes * 60_000).toISOString()
    : null;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const owned = await client.query<{ action_id: string }>(
      "SELECT action_id FROM recommendations WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [input.recommendationId, input.userId],
    );
    if (!owned.rowCount) {
      const error = new Error("recommendation not found");
      Object.assign(error, { statusCode: 404, code: "recommendation_not_found" });
      throw error;
    }
    const previousResponse = await client.query<{ remind_at: Date | null }>(
      "SELECT remind_at FROM recommendation_responses WHERE recommendation_id = $1 LIMIT 1",
      [input.recommendationId],
    );
    if (previousResponse.rowCount) {
      await client.query("COMMIT");
      return { remindAt: previousResponse.rows[0]?.remind_at?.toISOString() ?? null, alreadyResponded: true, reducedWaterGoalMl: null };
    }
    await client.query<{ remind_at: Date | null }>(
      `INSERT INTO recommendation_responses
         (id, recommendation_id, user_id, response, remind_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING remind_at`,
      [randomUUID(), input.recommendationId, input.userId, input.response, remindAt],
    );
    let reducedWaterGoalMl: number | null = null;
    if (input.response === "reduce-goal" && owned.rows[0]?.action_id === "drink-water-200") {
      const profile = await client.query<{ water_goal_ml: number }>(
        "SELECT water_goal_ml FROM profiles WHERE user_id = $1 FOR UPDATE",
        [input.userId],
      );
      const currentGoal = profile.rows[0]?.water_goal_ml ?? 2000;
      const consumed = await client.query<{ water_ml: string }>(
        `SELECT COALESCE(SUM(value), 0)::text AS water_ml
         FROM wellness_events
         WHERE user_id = $1 AND category = 'water'
           AND (occurred_at AT TIME ZONE 'Asia/Taipei')::date = (NOW() AT TIME ZONE 'Asia/Taipei')::date`,
        [input.userId],
      );
      const todayWater = Number(consumed.rows[0]?.water_ml ?? 0);
      reducedWaterGoalMl = Math.max(todayWater, 500, Math.round((currentGoal * 0.75) / 50) * 50);
      await client.query(
        `INSERT INTO daily_goal_adjustments (user_id, date, water_goal_ml)
         VALUES ($1, (NOW() AT TIME ZONE 'Asia/Taipei')::date, $2)
         ON CONFLICT (user_id, date) DO UPDATE SET water_goal_ml = EXCLUDED.water_goal_ml`,
        [input.userId, reducedWaterGoalMl],
      );
    }
    await client.query(
      "UPDATE recommendations SET status = $3, updated_at = NOW() WHERE id = $1 AND user_id = $2",
      [input.recommendationId, input.userId, input.response],
    );
    await client.query("COMMIT");
    return { remindAt, alreadyResponded: false, reducedWaterGoalMl };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function resetDemoData(userId: string) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "INSERT INTO profiles (user_id) VALUES ($1) ON CONFLICT (user_id) DO NOTHING",
      [userId],
    );
    await client.query("SELECT 1 FROM profiles WHERE user_id = $1 FOR UPDATE", [userId]);
    await client.query("DELETE FROM recommendations WHERE user_id = $1", [userId]);
    await client.query("DELETE FROM daily_goal_adjustments WHERE user_id = $1", [userId]);
    await client.query("DELETE FROM wellness_events WHERE user_id = $1", [userId]);
    await insertDemoEvents(client, userId);
    await client.query(
      "UPDATE profiles SET demo_seeded = TRUE, updated_at = NOW() WHERE user_id = $1",
      [userId],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function deleteUser(userId: string) {
  await query("DELETE FROM profiles WHERE user_id = $1", [userId]);
}
