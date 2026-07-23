import { makeRaidResult, makeUserProgress } from "../helpers/factories";
import { MockSupabaseClient } from "../helpers/mockSupabase";
import { assert, equal, test } from "../testRunner";
import { saveRaidCompletionWithClient } from "../../src/services/raidService";

test("integration/raidService delegates solo completion to the authoritative RPC", async () => {
  const client = new MockSupabaseClient({
    rpc: {
      complete_solo_raid: (payload) => ({
        data: {
          focus_session_id: "focus-1",
          progress: makeUserProgress({ total_xp: 100, level: 2, current_streak: 2 })
        },
        error: null
      })
    }
  });

  const result = await saveRaidCompletionWithClient(client, "user-1", makeRaidResult());
  const rpcCall = client.calls.find((call) => call.operation === "rpc");

  equal(result.errorMessage, null);
  equal(result.focusSessionId, "focus-1");
  equal(result.progress?.total_xp, 100);
  equal(rpcCall?.table, "complete_solo_raid");
  const args = rpcCall?.payload as Record<string, unknown>;
  equal(args.p_completion_key, "11111111-1111-4111-8111-111111111111");
  equal(args.p_focused_seconds, 1500);
  assert(!Object.prototype.hasOwnProperty.call(args, "xp_gained"), "Client must not submit authoritative XP");
  assert(!Object.prototype.hasOwnProperty.call(args, "damage_dealt"), "Client must not submit authoritative damage");
});

test("integration/raidService preserves the same completion key for safe retries", async () => {
  const completionKeys: unknown[] = [];
  const client = new MockSupabaseClient({
    rpc: {
      complete_solo_raid: (payload) => {
        completionKeys.push((payload as Record<string, unknown>).p_completion_key);
        return {
          data: { focus_session_id: "focus-1", progress: makeUserProgress() },
          error: null
        };
      }
    }
  });
  const raid = makeRaidResult();
  await saveRaidCompletionWithClient(client, "user-1", raid);
  await saveRaidCompletionWithClient(client, "user-1", raid);
  equal(completionKeys[0], completionKeys[1]);
});

test("integration/raidService reports a migration message when the RPC is unavailable", async () => {
  const client = new MockSupabaseClient({
    rpc: {
      complete_solo_raid: () => ({
        data: null,
        error: { message: "Could not find the function public.complete_solo_raid in the schema cache" }
      })
    }
  });

  const result = await saveRaidCompletionWithClient(client, "user-1", makeRaidResult());
  assert(Boolean(result.errorMessage?.includes("cooperative-raids Supabase migration")), "Expected migration guidance");
  equal(result.focusSessionId, null);
});
