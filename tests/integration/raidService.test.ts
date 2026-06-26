import { makeRaidResult, makeUserProgress } from "../helpers/factories";
import { MockSupabaseClient } from "../helpers/mockSupabase";
import { assert, equal, test } from "../testRunner";
import { saveRaidCompletionWithClient } from "../../src/services/raidService";
import { getTodayKey } from "../../src/utils/progression";

function getYesterdayKey() {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  return getTodayKey(yesterday);
}

test("integration/raidService saves focus evidence, raid history, and progress", async () => {
  const client = new MockSupabaseClient({
    maybeSingle: {
      user_progress: () => ({ data: makeUserProgress({ total_xp: 45, last_study_date: getYesterdayKey() }), error: null })
    }
  });

  const result = await saveRaidCompletionWithClient(client, "user-1", makeRaidResult());

  equal(result.errorMessage, null);
  equal(result.progress?.total_xp, 100);
  equal(result.progress?.level, 2);
  equal(result.progress?.current_streak, 2);
  assert(client.calls.some((call) => call.table === "focus_sessions" && call.operation === "insert"), "Expected focus insert");
  assert(client.calls.some((call) => call.table === "raid_sessions" && call.operation === "insert"), "Expected raid insert");
  assert(client.calls.some((call) => call.table === "user_progress" && call.operation === "upsert"), "Expected progress upsert");
});

test("integration/raidService falls back when enriched focus session insert fails", async () => {
  const client = new MockSupabaseClient({
    insert: {
      focus_sessions: [
        () => ({ error: { message: "column planned_minutes does not exist" } }),
        () => ({ error: null })
      ]
    }
  });

  const result = await saveRaidCompletionWithClient(client, "user-1", makeRaidResult({ interruptions: 1 }));
  const focusInserts = client.calls.filter((call) => call.table === "focus_sessions" && call.operation === "insert");

  equal(result.errorMessage, null);
  equal(focusInserts.length, 2);
  assert(
    Object.prototype.hasOwnProperty.call(focusInserts[0].payload as object, "planned_minutes"),
    "First insert should use enriched schema"
  );
  assert(
    !Object.prototype.hasOwnProperty.call(focusInserts[1].payload as object, "planned_minutes"),
    "Fallback insert should use legacy schema"
  );
});

test("integration/raidService reports schema warning for missing raid/progress tables", async () => {
  const client = new MockSupabaseClient({
    insert: {
      raid_sessions: () => ({ error: { message: "Could not find the table public.raid_sessions in the schema cache" } })
    },
    maybeSingle: {
      user_progress: () => ({
        data: null,
        error: { message: "Could not find the table public.user_progress in the schema cache" }
      })
    }
  });

  const result = await saveRaidCompletionWithClient(client, "user-1", makeRaidResult());

  assert(Boolean(result.errorMessage?.includes("Run the latest Supabase schema")), "Expected schema warning");
});
