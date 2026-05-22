import { supabase } from "@/integrations/supabase/client";
import { IMAGE_UPLOAD } from "@/lib/constants";
import type { StorageUploadResult } from "@/types/database";

function generateId(): string {
  return crypto.randomUUID();
}

const BUCKET = "product-images";
const BASE_PATH = "products";

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").substring(0, 80);
}

function getFileExtension(filename: string): string {
  const ext = filename.split(".").pop()?.toLowerCase() || "jpg";
  const validExts = ["jpg", "jpeg", "png", "webp", "gif", "avif"];
  return validExts.includes(ext) ? ext : "jpg";
}

export function getPublicUrl(storagePath: string): string {
  const { data } = supabase.storage.from(BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}

export async function uploadImage(
  productId: string,
  file: File,
): Promise<StorageUploadResult> {
  if (!(IMAGE_UPLOAD.ALLOWED_TYPES as readonly string[]).includes(file.type)) {
    throw new Error(
      `Invalid file type: ${file.type}. Allowed: ${IMAGE_UPLOAD.ALLOWED_TYPES.join(", ")}`,
    );
  }

  const maxBytes = IMAGE_UPLOAD.MAX_SIZE_MB * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(`File too large (max ${IMAGE_UPLOAD.MAX_SIZE_MB}MB)`);
  }

  const ext = getFileExtension(file.name);
  const safeName = sanitizeFileName(file.name.replace(/\.[^/.]+$/, ""));
  const uniqueId = generateId();
  const fileName = `${safeName}-${uniqueId}.${ext}`;
  const storagePath = `${BASE_PATH}/${productId}/${fileName}`;

  let uploadFile: File | Blob = file;

  if (file.type === "image/jpeg" || file.type === "image/png") {
    try {
      const canvas = document.createElement("canvas");
      const img = await createImageBitmap(file);
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/webp", 0.85),
        );
        if (blob) {
          uploadFile = blob;
        }
      }
    } catch {
      // Fall back to original file if conversion fails
    }
  }

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, uploadFile, {
      contentType: "image/webp",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Upload failed: ${uploadError.message}`);
  }

  const publicUrl = getPublicUrl(storagePath);

  return { publicUrl, storagePath };
}

export async function deleteImage(storagePath: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([storagePath]);

  if (error) {
    throw new Error(`Delete failed: ${error.message}`);
  }
}

export async function reorderImages(
  productId: string,
  orderedImageIds: string[],
): Promise<void> {
  const updates = orderedImageIds.map((id, index) => ({
    id,
    sort_order: index,
  }));

  for (const update of updates) {
    const { error } = await supabase
      .from("product_images")
      .update({ sort_order: update.sort_order })
      .eq("id", update.id);

    if (error) {
      throw new Error(`Reorder failed: ${error.message}`);
    }
  }
}
