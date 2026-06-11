import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import type { ProductImage } from "@/entities/product/types";

export function useProductImages(productId: string | undefined) {
  return useQuery({
    queryKey: ["product-images", productId],
    queryFn: async () => {
      if (!productId) return [];

      const { data, error } = await supabase
        .from("product_images")
        .select("*")
        .eq("product_id", productId)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

      if (error) throw error;

      return (data || []).map((img) => ({
        id: img.id,
        product_id: img.product_id,
        image_url: img.image_url,
        storage_path: img.storage_path ?? "",
        alt_text: img.alt_text,
        sort_order: img.sort_order,
        is_main: img.is_main ?? false,
        created_at: img.created_at,
      })) as ProductImage[];
    },
    enabled: !!productId,
    staleTime: 5 * 60 * 1000,
  });
}
