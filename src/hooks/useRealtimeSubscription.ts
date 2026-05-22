import { useEffect, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type {
  RealtimeChannel,
  REALTIME_SUBSCRIBE_STATES,
} from "@supabase/supabase-js";
import { logger } from "@/lib/logger";

let instanceCounter = 0;

type PostgresChangesFilter = {
  event: "*" | "INSERT" | "UPDATE" | "DELETE";
  schema: string;
  table: string;
  filter?: string;
};

type UseRealtimeSubscriptionOptions = {
  channelName: string;
  filter: PostgresChangesFilter;
  callback: (payload: any) => void;
  enabled: boolean;
  onStatus?: (status: `${REALTIME_SUBSCRIBE_STATES}`) => void;
};

export function useRealtimeSubscription({
  channelName,
  filter,
  callback,
  enabled,
  onStatus,
}: UseRealtimeSubscriptionOptions) {
  const callbackRef = useRef(callback);
  const onStatusRef = useRef(onStatus);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const instanceId = useRef(++instanceCounter);

  callbackRef.current = callback;
  onStatusRef.current = onStatus;

  useEffect(() => {
    if (!enabled) {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      return;
    }

    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
      channelRef.current = null;
    }

    const channel = supabase.channel(`${channelName}:${instanceId.current}`);
    channelRef.current = channel;

    channel.on("postgres_changes", filter as any, (payload) => {
      callbackRef.current(payload);
    });

    channel.subscribe((status) => {
      onStatusRef.current?.(status);
      if (status === "CHANNEL_ERROR") {
        logger.warn(`Realtime channel error: ${channelName}`);
      }
    });

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    channelName,
    enabled,
    filter.event,
    filter.schema,
    filter.table,
    filter.filter,
  ]);
}
