import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { pool, query } from "./database";
import type { Profile, Recommendation, WellnessEvent } from "../domain/types";

type ProfileRow = {
  user_id: string;
  display_name: string;
  water_goal_ml: number;
  bottle_capacity_ml: number;
  quiet_start: string;
  quiet_end: string;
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

function mapProfile(row: ProfileRow): Profile {
  return {
    userId: row.user_id,
    displayName: row.display_name,
    waterGoalMl: row.water_goal_ml,
    bottleCapacityMl: row.bottle_capacity_ml,
    quietStart: row.quiet_start,
    quietEnd: row.quiet_end,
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

export async function ensureProfile(userId: string): Promise<Profile> {
  const result = await query<ProfileRow>(
    `INSERT INTO profiles (user_id)
     VALUES ($1)
     ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
     RETURNING user_id, display_name, water_goal_ml, bottle_capacity_ml,
       quiet_start, quiet_end, tone, demo_seeded`,
    [userId],
  );
  return mapProfile(result.rows[0]);
}

export async function getProfile(userId: string): Promise<Profile> {
  const result = await query<ProfileRow>(
    `SELECT user_id, display_name, water_goal_ml, bottle_capacity_ml,
       quiet_start, quiet_end, tone, demo_seeded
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
       tone = $7,
       updated_at = NOW()
     WHERE user_id = $1
     RETURNING user_id, display_name, water_goal_ml, bottle_capacity_ml,
       quiet_start, quiet_end, tone, demo_seeded`,
    [
      input.userId,
      input.displayName ?? current.displayName,
      input.waterGoalMl ?? current.waterGoalMl,
      input.bottleCapacityMl ?? current.bottleCapacityMl,
      input.quietStart ?? current.quietStart,
      input.quietEnd ?? current.quietEnd,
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

export async function saveRecommendation(recommendation: Recommendation) {
  const result = await query<{ status: string }>(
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
       status = CASE
         WHEN recommendations.action_id = EXCLUDED.action_id THEN recommendations.status
         ELSE 'pending'
       END,
       updated_at = NOW()
     RETURNING status`,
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
  return result.rows[0]?.status ?? "pending";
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
    const owned = await client.query(
      "SELECT 1 FROM recommendations WHERE id = $1 AND user_id = $2 FOR UPDATE",
      [input.recommendationId, input.userId],
    );
    if (!owned.rowCount) {
      const error = new Error("recommendation not found");
      Object.assign(error, { statusCode: 404, code: "recommendation_not_found" });
      throw error;
    }
    await client.query(
      `INSERT INTO recommendation_responses
         (id, recommendation_id, user_id, response, remind_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [randomUUID(), input.recommendationId, input.userId, input.response, remindAt],
    );
    await client.query(
      "UPDATE recommendations SET status = $3, updated_at = NOW() WHERE id = $1 AND user_id = $2",
      [input.recommendationId, input.userId, input.response],
    );
    await client.query("COMMIT");
    return { remindAt };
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
