import { useState, useEffect, useCallback } from "react";
import { Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface ViewingIndicatorProps {
  productId: string;
}

/** Real-time "people viewing" indicator based on product_views in the last 15 minutes */
export const ViewingIndicator = ({ productId }: ViewingIndicatorProps) => {
  const [viewers, setViewers] = useState<number | null>(null);

  const fetchViewerCount = useCallback(async () => {
    const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();

    const { count, error } = await supabase
      .from("product_views")
      .select("session_id", { count: "exact", head: true })
      .eq("product_id", productId)
      .gte("viewed_at", fifteenMinAgo);

    if (!error && count !== null) {
      setViewers(count);
    }
  }, [productId]);

  useEffect(() => {
    fetchViewerCount();

    // Refresh every 30 seconds
    const interval = setInterval(fetchViewerCount, 30_000);

    // Listen to realtime inserts for this product
    const channel = supabase
      .channel(`viewers-${productId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "product_views",
          filter: `product_id=eq.${productId}`,
        },
        () => {
          fetchViewerCount();
        },
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [productId, fetchViewerCount]);

  if (viewers === null || viewers < 2) return null;

  return (
    <div className="flex items-center gap-4 text-sm text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
        </span>
        <Eye className="h-3.5 w-3.5" />
        <span className="font-medium">{viewers} people</span> viewing now
      </span>
    </div>
  );
};
