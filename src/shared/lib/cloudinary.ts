import { IMAGE_UPLOAD } from "@/shared/lib/constants";

export const CLOUDINARY_CONFIG = {
  cloudName:
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    process.env.VITE_CLOUDINARY_CLOUD_NAME ||
    "",
  uploadPreset:
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET ||
    process.env.VITE_CLOUDINARY_UPLOAD_PRESET ||
    "",
} as const;

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    CLOUDINARY_CONFIG.cloudName && CLOUDINARY_CONFIG.uploadPreset,
  );
}

export function isCloudinaryUrl(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return (
      hostname === "res.cloudinary.com" ||
      hostname.endsWith(".res.cloudinary.com") ||
      hostname === "cloudinary.com"
    );
  } catch {
    return false;
  }
}

export function extractCloudinaryPublicId(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!isCloudinaryUrl(url)) return null;

    const uploadIdx = parsed.pathname.indexOf("/image/upload/");
    if (uploadIdx === -1) return null;

    let rest = parsed.pathname.slice(uploadIdx + "/image/upload/".length);
    if (!rest) return null;

    const segments = rest.split("/");
    if (segments[0]?.includes(",")) {
      segments.shift();
    }
    rest = segments.join("/");
    if (!rest) return null;

    const versionMatch = rest.match(/^v\d+\//);
    if (versionMatch) rest = rest.slice(versionMatch[0].length);

    return rest.replace(/\.[a-zA-Z0-9]+$/, "") || null;
  } catch {
    return null;
  }
}

export type CloudinaryTransform = {
  width?: number;
  height?: number;
  quality?: string | number;
  crop?: string;
  format?: string;
};

function buildTransformString(t: CloudinaryTransform): string {
  const parts: string[] = [];
  parts.push(`f_${t.format ?? "auto"}`);
  if (t.quality !== undefined && t.quality !== null) parts.push(`q_${t.quality}`);
  if (t.width) parts.push(`w_${t.width}`);
  if (t.height) parts.push(`h_${t.height}`);
  if (t.crop) parts.push(`c_${t.crop}`);
  return parts.join(",");
}

export function buildCloudinaryUrl(
  url: string,
  transform?: CloudinaryTransform,
): string {
  if (!transform || !isCloudinaryUrl(url)) return url;
  const transformStr = buildTransformString(transform);

  try {
    const parsed = new URL(url);
    const uploadIdx = parsed.pathname.indexOf("/image/upload/");
    if (uploadIdx === -1) return url;

    const prefix = parsed.pathname.slice(0, uploadIdx + "/image/upload".length);
    let rest = parsed.pathname.slice(uploadIdx + "/image/upload/".length);
    const segments = rest.split("/");
    if (segments[0]?.includes(",")) {
      segments.shift();
    }
    rest = segments.join("/");
    parsed.pathname = `${prefix}/${transformStr}/${rest}`;
    return parsed.toString();
  } catch {
    return url;
  }
}

export function validateCloudinaryFile(file: File): string | null {
  if (!(IMAGE_UPLOAD.ALLOWED_TYPES as readonly string[]).includes(file.type)) {
    return `Invalid type: ${file.type || "unknown"}`;
  }
  if (file.size > IMAGE_UPLOAD.MAX_SIZE_MB * 1024 * 1024) {
    return `File too large (max ${IMAGE_UPLOAD.MAX_SIZE_MB}MB)`;
  }
  return null;
}

export async function uploadImageToCloudinary(file: File): Promise<{
  url: string;
  publicId: string;
  error: Error | null;
}> {
  const { cloudName, uploadPreset } = CLOUDINARY_CONFIG;
  if (!cloudName || !uploadPreset) {
    return {
      url: "",
      publicId: "",
      error: new Error("Cloudinary is not configured"),
    };
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", uploadPreset);

  try {
    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      {
        method: "POST",
        body: formData,
      },
    );

    if (!response.ok) {
      const errorBody = (await response.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      return {
        url: "",
        publicId: "",
        error: new Error(
          errorBody?.error?.message || `Upload failed (${response.status})`,
        ),
      };
    }

    const data = (await response.json()) as {
      secure_url?: string;
      public_id?: string;
    };
    if (!data.secure_url || !data.public_id) {
      return {
        url: "",
        publicId: "",
        error: new Error("Upload failed: missing response data"),
      };
    }

    return { url: data.secure_url, publicId: data.public_id, error: null };
  } catch (err) {
    return {
      url: "",
      publicId: "",
      error: err instanceof Error ? err : new Error("Upload failed"),
    };
  }
}
