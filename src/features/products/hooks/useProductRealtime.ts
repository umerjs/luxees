import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { useAuth } from "@/app/providers/AuthContext";
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from "@supabase/supabase-js";
import { logger } from "@/shared/lib/logger";

type ProductRow = Record<string, unknown>;

export function useProductRealtime() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const channelRef = useRef<RealtimeChannel | null>(null);
  const createdRef = useRef(false);

  useEffect(() => {
    if (!session) return;
    if (createdRef.current) return;

    const channel = supabase
      .channel("admin-products-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "products",
        },
        (payload: RealtimePostgresChangesPayload<ProductRow>) => {
          logger.info("Realtime product change", payload.eventType);
          queryClient.invalidateQueries({ queryKey: ["admin-products"] });
          queryClient.invalidateQueries({ queryKey: ["products"] });
        },
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          logger.warn("Realtime channel error: admin-products-changes");
        }
      });

    channelRef.current = channel;
    createdRef.current = true;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
        createdRef.current = false;
      }
    };
  }, [session, queryClient]);
}
