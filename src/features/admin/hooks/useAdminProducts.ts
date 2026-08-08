import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabaseExtended as supabase } from "@/shared/lib/supabase/client";
import type { Product, ProductImage } from "@/entities/product/types";

const PRODUCTS_KEY = ["admin-products"];
const PRODUCT_KEY = (id: string) => ["admin-product", id];
const IMAGES_KEY = (id: string) => ["product-images", id];

export function useAdminProducts(
  page: number,
  pageSize: number,
  filters?: {
    search?: string;
    category?: string;
  },
) {
  return useQuery({
    queryKey: [...PRODUCTS_KEY, page, pageSize, filters],
    queryFn: async () => {
      let q = supabase.from("products").select("*", { count: "exact" });

      if (filters?.search) {
        q = q.or(
          `name.ilike.%${filters.search}%,description.ilike.%${filters.search}%`,
        );
      }

      if (filters?.category && filters.category !== "all") {
        q = q.eq("category", filters.category);
      }

      q = q.order("created_at", { ascending: false });

      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      q = q.range(from, to);

      const { data, error, count } = await q;
      if (error) throw error;

      return {
        products: (data || []) as Product[],
        total: count || 0,
      };
    },
    staleTime: 30_000,
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (product: {
      name: string;
      slug: string;
      description?: string | null;
      price: number;
      category: string;
      stock?: number;
      sale_price?: number | null;
      sale_ends_at?: string | null;
      is_featured?: boolean;
      is_new_arrival?: boolean;
      stripe_enabled?: boolean;
      main_image?: string | null;
      image_url?: string | null;
    }) => {
      const { data, error } = await supabase
        .from("products")
        .insert({
          name: product.name,
          slug: product.slug,
          description: product.description ?? null,
          price: product.price,
          category: product.category,
          stock: product.stock ?? 0,
          sale_price: product.sale_price ?? null,
          sale_ends_at: product.sale_ends_at ?? null,
          is_featured: product.is_featured ?? false,
          is_new_arrival: product.is_new_arrival ?? false,
          stripe_enabled: product.stripe_enabled ?? true,
          main_image: product.main_image ?? null,
          image_url: product.image_url ?? product.main_image ?? null,
        })
        .select()
        .single();

      if (error) throw error;
      return data as Product;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<Product> & { id: string }) => {
      const { data, error } = await supabase
        .from("products")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data as Product;
    },
    onMutate: async ({ id, ...updates }) => {
      await queryClient.cancelQueries({ queryKey: PRODUCTS_KEY });

      const previousQueries = queryClient.getQueriesData({
        queryKey: PRODUCTS_KEY,
      });

      queryClient.setQueriesData({ queryKey: PRODUCTS_KEY }, (old: unknown) => {
        if (!old || typeof old !== "object") return old;
        const typed = old as { products: Product[]; total: number };
        return {
          ...typed,
          products: typed.products.map((p) =>
            p.id === id ? { ...p, ...updates } : p,
          ),
        };
      });

      return { previousQueries };
    },
    onError: (_err, _vars, context) => {
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      // Route through the admin-products edge function so Cloudinary assets are
      // destroyed before the product row (and its cascaded images) are removed.
      const { data, error } = await supabase.functions.invoke(
        "admin-products",
        {
          body: { action: "delete", id },
        },
      );

      if (error || !data?.success) {
        throw new Error(error?.message || "Failed to delete product");
      }
    },
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: PRODUCTS_KEY });

      const previousQueries = queryClient.getQueriesData({
        queryKey: PRODUCTS_KEY,
      });

      queryClient.setQueriesData({ queryKey: PRODUCTS_KEY }, (old: unknown) => {
        if (!old || typeof old !== "object") return old;
        const typed = old as { products: Product[]; total: number };
        return {
          ...typed,
          products: typed.products.filter((p) => p.id !== id),
          total: typed.total - 1,
        };
      });

      return { previousQueries };
    },
    onError: (_err, _id, context) => {
      if (context?.previousQueries) {
        for (const [key, data] of context.previousQueries) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
    },
  });
}

export function useSetMainImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      productId,
      imageId,
    }: {
      productId: string;
      imageId: string;
    }) => {
      const { error } = await supabase.rpc("set_main_product_image", {
        p_product_id: productId,
        p_image_id: imageId,
      });
      if (error) throw error;
    },
    onSuccess: (_data, { productId }) => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      queryClient.invalidateQueries({ queryKey: IMAGES_KEY(productId) });
    },
  });
}
