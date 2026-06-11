import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { logger } from "@/shared/lib/logger";

export const useProductDetails = (id: string | undefined) => {
    return useQuery({
        queryKey: ["product", id],
        queryFn: async () => {
            if (!id) throw new Error("Product ID is required");

            // Fetch Product
            const { data: product, error: productError } = await supabase
                .from("products")
                .select("*")
                .eq("id", id)
                .maybeSingle();

            if (productError) throw productError;
            if (!product) throw new Error("Product not found");

            // Fetch Images
            const { data: images, error: imagesError } = await supabase
                .from("product_images")
                .select("image_url")
                .eq("product_id", id)
                .order("sort_order", { ascending: true });

            if (imagesError) throw imagesError;

            // Fetch Variants
            const { data: variants, error: variantsError } = await supabase
                .from("product_variants")
                .select("*")
                .eq("product_id", id);

            if (variantsError) throw variantsError;

            // Fetch Average Rating
            const { data: reviews, error: reviewsError } = await supabase
                .from("reviews")
                .select("rating")
                .eq("product_id", id);

            if (reviewsError) throw reviewsError;

            const ratingCount = reviews?.length || 0;
            const avgRating = ratingCount
                ? (reviews || []).reduce((sum, r) => sum + r.rating, 0) / ratingCount
                : 0;

            return {
                product,
                images: images && images.length > 0 ? images.map((img) => img.image_url) : (product.image_url ? [product.image_url] : []),
                variants: variants || [],
                rating: {
                    average: avgRating,
                    count: ratingCount,
                },
            };
        },
        enabled: !!id,
        staleTime: 5 * 60 * 1000,
    });
};
