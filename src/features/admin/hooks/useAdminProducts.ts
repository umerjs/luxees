import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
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
      const { error } = await supabase.from("products").delete().eq("id", id);

      if (error) throw error;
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
      const { data: image, error: fetchError } = await supabase
        .from("product_images")
        .select("image_url, storage_path")
        .eq("id", imageId)
        .single();

      if (fetchError) throw fetchError;

      const { error: unsetError } = await supabase
        .from("product_images")
        .update({ is_main: false })
        .eq("product_id", productId)
        .eq("is_main", true);

      if (unsetError) throw unsetError;

      const { error: setError } = await supabase
        .from("product_images")
        .update({ is_main: true })
        .eq("id", imageId);

      if (setError) throw setError;

      const { error: productError } = await supabase
        .from("products")
        .update({ main_image: image.image_url })
        .eq("id", productId);

      if (productError) throw productError;
    },
    onSuccess: (_data, { productId }) => {
      queryClient.invalidateQueries({ queryKey: PRODUCTS_KEY });
      queryClient.invalidateQueries({ queryKey: IMAGES_KEY(productId) });
    },
  });
}
