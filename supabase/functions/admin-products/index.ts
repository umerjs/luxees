import { serve } from "std/http/server.ts";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getCorsHeaders } from "../_shared/cors.ts";
import { withValidation } from "../_shared/withValidation.ts";
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("admin-products");

const PRODUCT_IMAGES_BUCKET = "product-images";

const success = (data: unknown, corsHeaders: any, status = 200) =>
  new Response(JSON.stringify({ success: true, data }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const fail = (
  message: string,
  corsHeaders: any,
  status = 400,
  details?: unknown,
) =>
  new Response(JSON.stringify({ success: false, error: message, details }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const ProductSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().nullable().optional(),
  price: z.number().positive(),
  category: z.string().min(1),
  stock: z.number().int().nonnegative().default(0),
  image_url: z.string().optional().nullable(),
  sale_price: z.number().nonnegative().nullable().optional(),
  is_featured: z.boolean().optional().default(false),
  is_new_arrival: z.boolean().optional().default(false),
  stripe_enabled: z.boolean().optional().default(false),
});

const UpdateProductSchema = ProductSchema.partial();

const ProductImageSchema = z.object({
  image_url: z.string().min(1),
  storage_path: z.string().optional().default(""),
  alt_text: z.string().optional().default(""),
  sort_order: z.number().int().nonnegative().optional().default(0),
  position: z.number().int().nonnegative().optional().default(0),
  is_main: z.boolean().optional().default(false),
});

class UnauthorizedError extends Error {}
class ForbiddenError extends Error {}

async function verifyAdminAndGetServiceClient(
  req: Request,
): Promise<{ supabase: SupabaseClient; user: any }> {
  const authHeader = req.headers.get("Authorization");

  if (!authHeader) {
    throw new UnauthorizedError("Missing authorization header");
  }

  if (!authHeader.startsWith("Bearer ")) {
    throw new UnauthorizedError("Invalid authorization format");
  }

  const token = authHeader.substring(7);

  if (!token || token.length < 10 || token.length > 5000) {
    throw new UnauthorizedError("Invalid token");
  }

  const supabaseAuth = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? "",
    {
      global: {
        headers: { Authorization: authHeader },
      },
    },
  );

  const {
    data: { user },
    error,
  } = await supabaseAuth.auth.getUser(token);

  if (error || !user) {
    throw new UnauthorizedError("Authentication failed");
  }

  const supabaseService = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

  const { data: roleData, error: roleError } = await supabaseService
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();

  if (roleError) {
    throw new Error(roleError.message);
  }
  if (!roleData) {
    throw new ForbiddenError("Forbidden: Admin access required");
  }

  return { supabase: supabaseService, user };
}

function extractStoragePathsFromImages(images: Array<{ image_url: string }>): string[] {
  const paths: string[] = [];
  for (const img of images) {
    try {
      const url = new URL(img.image_url);
      const pathParts = url.pathname.split("/");
      const bucketIndex = pathParts.indexOf(PRODUCT_IMAGES_BUCKET);
      if (bucketIndex !== -1) {
        paths.push(pathParts.slice(bucketIndex + 1).join("/"));
      }
    } catch {
      if (img.image_url.includes(PRODUCT_IMAGES_BUCKET)) {
        const parts = img.image_url.split(PRODUCT_IMAGES_BUCKET);
        if (parts[1]) {
          const cleanPath = parts[1].replace(/^\/?(public\/)?/, "");
          if (cleanPath) paths.push(cleanPath);
        }
      }
    }
  }
  return paths;
}

async function deleteStorageFiles(supabase: SupabaseClient, paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .remove(paths);
  if (error) {
    log.error("Failed to delete storage files", error);
  }
}

async function handleCreateProduct(
  supabase: SupabaseClient,
  body: any,
  corsHeaders: any,
) {
  const data = ProductSchema.parse(body);

  const { data: product, error } = await supabase
    .from("products")
    .insert(data)
    .select()
    .single();

  if (error) {
    throw error;
  }

  if (!product?.id) {
    throw new Error("Product created but no ID returned");
  }

  const images: Array<{
    image_url: string;
    alt_text: string;
    position: number;
    is_main: boolean;
  }> = [];
  if (body.images && Array.isArray(body.images)) {
    for (const img of body.images) {
      const parsed = ProductImageSchema.parse(img);
      images.push(parsed);
    }
  }

  if (images.length > 0) {
    const { error: imgError } = await supabase.from("product_images").insert(
      images.map((img) => ({
        product_id: product.id,
        ...img,
      })),
    );

    if (imgError) {
      await supabase.from("products").delete().eq("id", product.id);
      throw new Error(`Failed to save images: ${imgError.message}`);
    }
  }

  return success(product, corsHeaders, 201);
}

async function handleUpdateProduct(
  supabase: SupabaseClient,
  productId: string,
  body: any,
  corsHeaders: any,
) {
  const updateData = UpdateProductSchema.parse(body);

  const { data: product, error } = await supabase
    .from("products")
    .update(updateData)
    .eq("id", productId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  const images: Array<{
    image_url: string;
    alt_text: string;
    position: number;
    is_main: boolean;
  }> = [];
  if (body.images && Array.isArray(body.images)) {
    for (const img of body.images) {
      const parsed = ProductImageSchema.parse(img);
      images.push(parsed);
    }
  }

  const { data: oldImages, error: fetchError } = await supabase
    .from("product_images")
    .select("image_url")
    .eq("product_id", productId);

  if (!fetchError && oldImages) {
    const oldUrls = new Set(oldImages.map((img: any) => img.image_url));
    const newUrls = new Set(images.map((img) => img.image_url));
    const removedUrls = [...oldUrls].filter((url) => !newUrls.has(url));
    const pathsToDelete = extractStoragePathsFromImages(
      removedUrls.map((url) => ({ image_url: url }))
    );
    if (pathsToDelete.length > 0) {
      await deleteStorageFiles(supabase, pathsToDelete);
    }
  }

  const { error: deleteError } = await supabase
    .from("product_images")
    .delete()
    .eq("product_id", productId);

  if (deleteError) {
    throw new Error(`Failed to clear old images: ${deleteError.message}`);
  }

  if (images.length > 0) {
    const { error: imgError } = await supabase.from("product_images").insert(
      images.map((img) => ({
        product_id: productId,
        ...img,
      })),
    );

    if (imgError) {
      throw new Error(`Failed to save images: ${imgError.message}`);
    }
  }

  return success(product, corsHeaders);
}

async function handleDeleteProduct(
  supabase: SupabaseClient,
  productId: string,
  corsHeaders: any,
) {
  const { data: productImages, error: fetchError } = await supabase
    .from("product_images")
    .select("image_url")
    .eq("product_id", productId);

  if (fetchError) {
    throw new Error(`Failed to fetch product images: ${fetchError.message}`);
  }

  const { error: imgError } = await supabase
    .from("product_images")
    .delete()
    .eq("product_id", productId);

  if (imgError) {
    throw new Error(`Failed to delete product images: ${imgError.message}`);
  }

  if (productImages && productImages.length > 0) {
    const pathsToDelete = extractStoragePathsFromImages(productImages);
    await deleteStorageFiles(supabase, pathsToDelete);
  }

  const { error } = await supabase
    .from("products")
    .delete()
    .eq("id", productId);

  if (error) {
    throw error;
  }

  return success({ deleted: true }, corsHeaders);
}

const handler = async (
  req: Request,
  _validatedData: any,
  corsHeaders: Headers,
) => {
  try {
    const { supabase, user } = await verifyAdminAndGetServiceClient(req);

    const body = await req.json();
    const action = body.action || "list";
    const productId = body.id;

    const corsObj = Object.fromEntries(corsHeaders);

    switch (action) {
      case "create":
        return await handleCreateProduct(supabase, body, corsObj);

      case "update":
        if (!productId) return fail("Product ID required", corsObj, 400);
        return await handleUpdateProduct(supabase, productId, body, corsObj);

      case "delete":
        if (!productId) return fail("Product ID required", corsObj, 400);
        return await handleDeleteProduct(supabase, productId, corsObj);

      case "list": {
        const { data: products, error: listError } = await supabase
          .from("products")
          .select("*")
          .order("created_at", { ascending: false });

        if (listError) throw listError;
        return success({ products: products || [] }, corsObj);
      }

      default:
        return fail("Invalid action", corsObj, 400);
    }
  } catch (error: any) {
    const corsObj = Object.fromEntries(corsHeaders);

    if (error instanceof z.ZodError) {
      return fail(
        "Invalid product data",
        corsObj,
        400,
        error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      );
    }
    if (error instanceof UnauthorizedError) {
      return fail(error.message, corsObj, 401);
    }
    if (error instanceof ForbiddenError) {
      return fail(error.message, corsObj, 403);
    }

    return fail("Unable to process request", corsObj, 500);
  }
};

serve(
  withValidation(
    {
      allowedMethods: ["POST", "GET"],
      requireAuth: true,
    },
    handler,
  ),
);
