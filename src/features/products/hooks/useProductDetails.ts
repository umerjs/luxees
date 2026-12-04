import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const useProductDetails = (idOrSlug: string | undefined) => {
  return useQuery({
    queryKey: ["product", idOrSlug],
    queryFn: async () => {
      if (!idOrSlug) throw new Error("Product ID is required");

      const lookupField = UUID_RE.test(idOrSlug) ? "id" : "slug";
      const { data: product, error: productError } = await supabase
        .from("products")
        .select("*")
        .eq(lookupField, idOrSlug)
        .maybeSingle();

      if (productError) throw productError;
      if (!product) throw new Error("Product not found");

      const productId = product.id;

      const [{ data: images, error: imagesError }, { data: variants, error: variantsError }, { data: reviews, error: reviewsError }] =
        await Promise.all([
          supabase
            .from("product_images")
            .select("image_url")
            .eq("product_id", productId)
            .order("sort_order", { ascending: true }),
          supabase
            .from("product_variants")
            .select("*")
            .eq("product_id", productId),
          supabase
            .from("reviews")
            .select("rating")
            .eq("product_id", productId),
        ]);

      if (imagesError) throw imagesError;
      if (variantsError) throw variantsError;
      if (reviewsError) throw reviewsError;

      const ratingCount = reviews?.length || 0;
      const avgRating = ratingCount
        ? (reviews || []).reduce((sum, r) => sum + r.rating, 0) / ratingCount
        : 0;

      return {
        product,
        images:
          images && images.length > 0
            ? images.map((img) => img.image_url)
            : product.image_url
              ? [product.image_url]
              : [],
        variants: variants || [],
        rating: {
          average: avgRating,
          count: ratingCount,
        },
      };
    },
    enabled: !!idOrSlug,
    staleTime: 5 * 60 * 1000,
  });
};
