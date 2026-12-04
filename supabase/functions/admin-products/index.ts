import { serve } from "std/http/server.ts";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { withValidation } from "../_shared/withValidation.ts";
import { createLogger } from "../_shared/logger.ts";

const log = createLogger("admin-products");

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
  sale_ends_at: z.string().nullable().optional(),
  is_featured: z.boolean().optional().default(false),
  is_new_arrival: z.boolean().optional().default(false),
  stripe_enabled: z.boolean().optional().default(true),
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

const ProductVariantSchema = z.object({
  id: z.string().uuid().optional(),
  size: z.string().nullable().optional(),
  color: z.string().nullable().optional(),
  stock: z.number().int().nonnegative().optional().default(0),
  price_adjustment: z.number().optional().default(0),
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

function extractCloudinaryPublicIdsFromImages(
  images: Array<{ image_url: string }>,
): string[] {
  const ids: string[] = [];
  for (const img of images) {
    try {
      const url = new URL(img.image_url);
      if (
        url.hostname !== "res.cloudinary.com" &&
        !url.hostname.endsWith(".res.cloudinary.com")
      ) {
        continue;
      }
      const parts = url.pathname.split("/");
      const uploadIdx = parts.indexOf("upload");
      if (uploadIdx === -1) continue;
      let rest = parts.slice(uploadIdx + 1).join("/");
      if (!rest) continue;
      const versionMatch = rest.match(/^v\d+\//);
      if (versionMatch) rest = rest.slice(versionMatch[0].length);
      const publicId = rest.replace(/\.[a-zA-Z0-9]+$/, "");
      if (publicId) ids.push(publicId);
    } catch {
      // ignore invalid URLs
    }
  }
  return ids;
}

async function sha1Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest("SHA-1", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function destroyCloudinaryAssets(publicIds: string[]): Promise<void> {
  const cloudName = Deno.env.get("CLOUDINARY_CLOUD_NAME");
  const apiKey = Deno.env.get("CLOUDINARY_API_KEY");
  const apiSecret = Deno.env.get("CLOUDINARY_API_SECRET");
  if (!cloudName || !apiKey || !apiSecret) return;

  for (const publicId of publicIds) {
    if (!publicId) continue;
    try {
      const timestamp = Math.floor(Date.now() / 1000).toString();
      const signature = await sha1Hex(
        `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`,
      );

      const form = new URLSearchParams();
      form.append("public_id", publicId);
      form.append("timestamp", timestamp);
      form.append("api_key", apiKey);
      form.append("signature", signature);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`,
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: form,
        },
      );
      const body = await response.json().catch(() => null);
      if (response.ok && body?.result === "ok") {
        log.info(`Destroyed Cloudinary asset: ${publicId}`);
      } else {
        log.warn(`Cloudinary destroy failed for ${publicId}`, body);
      }
    } catch (err) {
      log.error(`Failed to destroy Cloudinary asset ${publicId}`, err);
    }
  }
}

async function parseVariants(
  variants: any,
): Promise<Array<z.infer<typeof ProductVariantSchema>>> {
  if (!variants || !Array.isArray(variants)) return [];
  const parsed: Array<z.infer<typeof ProductVariantSchema>> = [];
  for (const v of variants) {
    const row = ProductVariantSchema.parse(v);
    if (row.size?.trim() || row.color?.trim()) {
      parsed.push(row);
    }
  }
  return parsed;
}

async function syncVariants(
  supabase: SupabaseClient,
  productId: string,
  variants: any,
): Promise<void> {
  const payload = await parseVariants(variants);

  const { data: existing, error: fetchError } = await supabase
    .from("product_variants")
    .select("id")
    .eq("product_id", productId);
  if (fetchError)
    throw new Error(`Failed to fetch variants: ${fetchError.message}`);

  const existingIds = new Set((existing || []).map((v: any) => v.id));
  const keepIds = new Set(payload.filter((v) => v.id).map((v) => v.id));
  const idsToDelete = [...existingIds].filter((id) => !keepIds.has(id));

  if (idsToDelete.length > 0) {
    const { error: delError } = await supabase
      .from("product_variants")
      .delete()
      .in("id", idsToDelete);
    if (delError)
      throw new Error(`Failed to remove variants: ${delError.message}`);
  }

  for (const v of payload) {
    const row = {
      size: v.size?.trim() || null,
      color: v.color?.trim() || null,
      stock: v.stock ?? 0,
      price_adjustment: v.price_adjustment ?? 0,
    };
    if (v.id) {
      const { error } = await supabase
        .from("product_variants")
        .update(row)
        .eq("id", v.id);
      if (error) throw new Error(`Failed to update variant: ${error.message}`);
    } else {
      const { error } = await supabase
        .from("product_variants")
        .insert({ product_id: productId, ...row });
      if (error) throw new Error(`Failed to insert variant: ${error.message}`);
    }
  }
}

async function handleCreateProduct(
  supabase: SupabaseClient,
  body: any,
  corsHeaders: any,
) {
  const data = ProductSchema.parse(body);
  const variants = await parseVariants(body.variants);

  if (variants.length > 0) {
    data.stock = variants.reduce((sum, v) => sum + (v.stock ?? 0), 0);
  }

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

  if (variants.length > 0) {
    await syncVariants(supabase, product.id, variants);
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

  if (body.variants !== undefined) {
    const variants = await parseVariants(body.variants);
    await syncVariants(supabase, productId, variants);
    if (variants.length > 0) {
      updateData.stock = variants.reduce((sum, v) => sum + (v.stock ?? 0), 0);
    }
  }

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
    const removedImageObjs = removedUrls.map((url) => ({ image_url: url }));
    const cloudinaryIds =
      extractCloudinaryPublicIdsFromImages(removedImageObjs);
    if (cloudinaryIds.length > 0) {
      await destroyCloudinaryAssets(cloudinaryIds);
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
    const cloudinaryIds = extractCloudinaryPublicIdsFromImages(productImages);
    if (cloudinaryIds.length > 0) {
      await destroyCloudinaryAssets(cloudinaryIds);
    }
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
        error.issues.map((i: any) => ({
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
