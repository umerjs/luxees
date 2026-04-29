import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";

/**
 * Realtime inventory sync hook
 * Subscribes to products table changes and invalidates inventory + product queries
 */
export const useRealtimeInventory = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    // Subscribe to all changes on products table
    const channel = supabase
      .channel("inventory-changes")
      .on(
        "postgres_changes",
        {
          event: "*", // INSERT, UPDATE, DELETE
          schema: "public",
          table: "products",
        },
        (payload: RealtimePostgresChangesPayload<any>) => {
          console.log("[Realtime] Product change detected:", payload.eventType, payload.new?.id);

          // Invalidate all inventory and product queries to refetch fresh data
          queryClient.invalidateQueries({ queryKey: ["admin-inventory"] });
          queryClient.invalidateQueries({ queryKey: ["products"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);
};
