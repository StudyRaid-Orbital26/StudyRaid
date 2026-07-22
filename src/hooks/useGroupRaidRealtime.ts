import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

import { supabase } from "../../lib/supabase";
import type { RealtimeConnectionStatus } from "../types/cooperative";

export function useGroupRaidRealtime(raidId: string | null, refreshAuthoritativeState: () => Promise<void>) {
  const [status, setStatus] = useState<RealtimeConnectionStatus>(raidId ? "connecting" : "offline");
  const refreshRef = useRef(refreshAuthoritativeState);
  refreshRef.current = refreshAuthoritativeState;

  const refresh = useCallback(() => refreshRef.current(), []);

  useEffect(() => {
    if (!raidId) {
      setStatus("offline");
      return;
    }

    let active = true;
    setStatus("connecting");
    const channel = supabase
      .channel(`group-raid:${raidId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "group_raids", filter: `id=eq.${raidId}` },
        () => {
          if (active) void refresh();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "group_raid_contributions",
          filter: `group_raid_id=eq.${raidId}`
        },
        () => {
          if (active) void refresh();
        }
      )
      .subscribe((channelStatus) => {
        if (!active) return;
        if (channelStatus === "SUBSCRIBED") {
          setStatus("connected");
          void refresh();
        } else if (channelStatus === "CHANNEL_ERROR" || channelStatus === "TIMED_OUT") {
          setStatus("reconnecting");
        } else if (channelStatus === "CLOSED") {
          setStatus("offline");
        }
      });

    const appStateSubscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active" && active) {
        setStatus("reconnecting");
        void refresh().finally(() => {
          if (active) setStatus("connected");
        });
      }
    });

    return () => {
      active = false;
      appStateSubscription.remove();
      void supabase.removeChannel(channel);
    };
  }, [raidId, refresh]);

  return status;
}
