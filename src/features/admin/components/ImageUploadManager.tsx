import { useState, useRef, useCallback } from "react";
import { Button } from "@/shared/ui/button";
import {
  Upload,
  X,
  Star,
  GripVertical,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import { supabase } from "@/shared/lib/supabase/client";
import { cn } from "@/shared/lib/utils";
import { IMAGE_UPLOAD } from "@/shared/lib/constants";
import { getProductImageUrl, getProductThumbnailUrl, uploadFile, deleteFile } from "@/shared/lib/storage";

export type UploadedImage = {
  id?: string;
  image_url: string;
  storage_path?: string;
  alt_text?: string | null;
  sort_order?: number | null;
  is_main?: boolean;
  file?: File;
  uploadProgress?: number;
  uploadError?: string;
};

interface ImageUploadManagerProps {
  images: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  productId?: string | null;
  maxFiles?: number;
  disabled?: boolean;
}

function isFiniteNumber(value: number): boolean {
  return Number.isFinite(value) && !Number.isNaN(value);
}

export function ImageUploadManager({
  images,
  onChange,
  productId,
  maxFiles = 20,
  disabled = false,
}: ImageUploadManagerProps) {
  const [uploading, setUploading] = useState(false);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [isDragOverZone, setIsDragOverZone] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadFiles = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0 || disabled) return;

      const remainingSlots = maxFiles - images.length;
      if (remainingSlots <= 0) return;

      if (!productId) {
        const tempImages: UploadedImage[] = Array.from(files)
          .slice(0, remainingSlots)
          .map((file) => ({
            image_url: URL.createObjectURL(file),
            alt_text: file.name.replace(/\.[^/.]+$/, ""),
            file,
            sort_order: images.length + 0,
            uploadProgress: 0,
          }));

        const allImages = [...images, ...tempImages];
        onChange(allImages);
        return;
      }

      const filesToUpload = Array.from(files).slice(0, remainingSlots);
      setUploading(true);

      const newImages: UploadedImage[] = [];

      for (let i = 0; i < filesToUpload.length; i++) {
        const file = filesToUpload[i];

        if (
          !(IMAGE_UPLOAD.ALLOWED_TYPES as readonly string[]).includes(file.type)
        ) {
          newImages.push({
            image_url: URL.createObjectURL(file),
            alt_text: file.name.replace(/\.[^/.]+$/, ""),
            file,
            uploadError: `Invalid type: ${file.type || "unknown"}`,
            sort_order: images.length + newImages.length,
          });
          continue;
        }

        if (file.size > IMAGE_UPLOAD.MAX_SIZE_MB * 1024 * 1024) {
          newImages.push({
            image_url: URL.createObjectURL(file),
            alt_text: file.name.replace(/\.[^/.]+$/, ""),
            file,
            uploadError: `File too large (max ${IMAGE_UPLOAD.MAX_SIZE_MB}MB)`,
            sort_order: images.length + newImages.length,
          });
          continue;
        }

        const previewUrl = URL.createObjectURL(file);

        const tempImage: UploadedImage = {
          image_url: previewUrl,
          alt_text: file.name.replace(/\.[^/.]+$/, ""),
          file,
          sort_order: images.length + newImages.length,
          uploadProgress: 0,
        };

        newImages.push(tempImage);
      }

      const allImages = [...images, ...newImages];
      const hasError = newImages.some((img) => img.uploadError);

      if (hasError) {
        onChange(allImages);
        setUploading(false);
        return;
      }

      onChange(allImages);

      for (let i = 0; i < filesToUpload.length; i++) {
        const file = filesToUpload[i];
        const imgIndex = images.length + i;
        const currentImg = allImages[imgIndex];

        if (currentImg.uploadError) continue;

        allImages[imgIndex] = { ...allImages[imgIndex], uploadProgress: 0 };
        onChange([...allImages]);

        try {
          const fileExt = file.name.split('.').pop() || 'jpg';
          const filePath = `${productId}/${crypto.randomUUID()}.${fileExt}`;
          const result = await uploadFile('products', filePath, file);

          allImages[imgIndex] = {
            ...allImages[imgIndex],
            image_url: result.url!,
            storage_path: result.path!,
            file: undefined,
            uploadProgress: 100,
            uploadError: undefined,
          };

          onChange([...allImages]);
        } catch (err: unknown) {
          allImages[imgIndex] = {
            ...allImages[imgIndex],
            uploadError: err instanceof Error ? err.message : "Upload failed",
          };
          onChange([...allImages]);
        }
      }

      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [images, maxFiles, disabled, onChange, productId],
  );

  const removeImage = useCallback(
    async (index: number) => {
      const image = images[index];
      if (!image) return;

      if (image.file && image.image_url.startsWith("blob:")) {
        URL.revokeObjectURL(image.image_url);
      }

      if (image.storage_path) {
        await deleteFile('products', [image.storage_path]).catch(() => {});
      } else if (!image.id && !image.file && image.image_url.startsWith("http")) {
        try {
          const url = new URL(image.image_url);
          const pathParts = url.pathname.split("/");
          const bucketIdx = pathParts.indexOf("product-images");
          if (bucketIdx !== -1) {
            const extractedPath = pathParts.slice(bucketIdx + 1).join("/");
            await deleteFile('products', [extractedPath]).catch(() => {});
          }
        } catch {
          // ignore
        }
      }

      const newImages = images.filter((_, i) => i !== index);
      if (image.is_main && newImages.length > 0) {
        newImages[0] = { ...newImages[0], is_main: true };
      }
      onChange(newImages);
    },
    [images, onChange],
  );

  const setMainImage = useCallback(
    (index: number) => {
      const newImages = images.map((img, i) => ({
        ...img,
        is_main: i === index,
      }));
      onChange(newImages);
    },
    [images, onChange],
  );

  const retryUpload = useCallback(
    async (index: number) => {
      const image = images[index];
      if (!image || !image.file) return;
      if (!productId) return;

      const newImages = [...images];
      newImages[index] = {
        ...newImages[index],
        uploadError: undefined,
        uploadProgress: 0,
      };
      onChange(newImages);

      try {
        const fileExt = image.file.name.split('.').pop() || 'jpg';
        const filePath = `${productId}/${crypto.randomUUID()}.${fileExt}`;
        const result = await uploadFile('products', filePath, image.file);

        newImages[index] = {
          ...newImages[index],
          image_url: result.url!,
          storage_path: result.path!,
          file: undefined,
          uploadProgress: 100,
          uploadError: undefined,
        };

        if (image.image_url.startsWith("blob:")) {
          URL.revokeObjectURL(image.image_url);
        }

        onChange([...newImages]);
      } catch (err: unknown) {
        newImages[index] = {
          ...newImages[index],
          uploadError: err instanceof Error ? err.message : "Upload failed",
        };
        onChange([...newImages]);
      }
    },
    [images, onChange, productId],
  );

  const handleDragStart = useCallback((e: React.DragEvent, index: number) => {
    if (!isFiniteNumber(index)) return;
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
    try {
      e.dataTransfer.setData("text/plain", String(index));
    } catch {
      // noop
    }
  }, []);

  const handleDragOver = useCallback(
    (e: React.DragEvent, index: number) => {
      if (!isFiniteNumber(index)) return;
      e.preventDefault();
      e.stopPropagation();
      if (draggedIndex === null || !isFiniteNumber(draggedIndex)) return;
      setDragOverIndex(index);
    },
    [draggedIndex],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent, index: number) => {
      e.preventDefault();
      e.stopPropagation();

      if (
        draggedIndex === null ||
        !isFiniteNumber(draggedIndex) ||
        !isFiniteNumber(index)
      ) {
        setDraggedIndex(null);
        setDragOverIndex(null);
        return;
      }

      if (draggedIndex === index) {
        setDraggedIndex(null);
        setDragOverIndex(null);
        return;
      }

      const newImages = [...images];
      const [movedItem] = newImages.splice(draggedIndex, 1);
      newImages.splice(index, 0, movedItem);
      const reordered = newImages.map((img, i) => ({
        ...img,
        sort_order: i,
      }));

      setDraggedIndex(null);
      setDragOverIndex(null);
      onChange(reordered);
    },
    [draggedIndex, images, onChange],
  );

  const handleDragEnd = useCallback(() => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  }, []);

  const handleDragOverZone = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverZone(true);
  }, []);

  const handleDragLeaveZone = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverZone(false);
  }, []);

  const handleDropZone = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOverZone(false);
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleUploadFiles(e.dataTransfer.files);
      }
    },
    [handleUploadFiles],
  );

  return (
    <div className="space-y-4">
      {images.length > 0 && (
        <div className="grid gap-3">
          {images.map((image, index) => (
            <div
              key={image.id || `img-${index}`}
              draggable={!disabled}
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              className={cn(
                "group flex items-center gap-3 p-3 bg-gradient-to-r from-card to-muted/50 rounded-xl border-2 transition-all duration-300",
                !disabled && "cursor-move",
                draggedIndex === index
                  ? "border-primary shadow-lg scale-105 opacity-50"
                  : dragOverIndex === index
                    ? "border-primary/70 shadow-md"
                    : "border-border/50 hover:border-primary/50",
                image.uploadError && "border-destructive/50",
                image.is_main && "border-amber-400/70 bg-amber-50/50 dark:bg-amber-950/20",
              )}
            >
              <div className="flex-shrink-0 text-muted-foreground">
                <GripVertical className="h-5 w-5" />
              </div>

              <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                <img
                  src={image.image_url}
                  alt={image.alt_text || `Product image ${index + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80' viewBox='0 0 80 80'%3E%3Crect fill='%23e5e7eb' width='80' height='80'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='10' fill='%239ca3af'%3EError%3C/text%3E%3C/svg%3E";
                  }}
                />
                {image.is_main && (
                  <div className="absolute top-1 left-1 bg-amber-500 text-white rounded-full p-0.5">
                    <Star className="h-3 w-3 fill-current" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">
                    {image.alt_text || `Image ${index + 1}`}
                  </p>
                  {image.is_main && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium bg-amber-100 text-amber-800 rounded-full dark:bg-amber-900/30 dark:text-amber-300">
                      Main
                    </span>
                  )}
                  {image.uploadProgress === 100 && !image.uploadError && !image.file && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  )}
                </div>
                {image.uploadError ? (
                  <p className="text-xs text-destructive mt-1 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {image.uploadError}
                  </p>
                ) : image.uploadProgress !== undefined && image.uploadProgress < 100 ? (
                  <div className="mt-2 w-full bg-muted rounded-full h-1.5">
                    <div
                      className="bg-primary h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${image.uploadProgress}%` }}
                    />
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground mt-1">
                    Position: {(image.sort_order ?? index) + 1}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {!image.is_main && !image.uploadError && !image.file && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => setMainImage(index)}
                    title="Set as main image"
                  >
                    <Star className="h-4 w-4 text-muted-foreground hover:text-amber-500" />
                  </Button>
                )}
                {image.uploadError && image.file && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => retryUpload(index)}
                    title="Retry upload"
                  >
                    <Loader2 className="h-4 w-4 text-amber-500" />
                  </Button>
                )}
                {!disabled && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => removeImage(index)}
                    title="Remove image"
                  >
                    <X className="h-4 w-4 text-destructive" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <div
        onDragOver={handleDragOverZone}
        onDragLeave={handleDragLeaveZone}
        onDrop={handleDropZone}
        className={cn(
          "border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300",
          isDragOverZone
            ? "border-primary bg-primary/5 scale-[1.02]"
            : "border-border hover:border-primary/50 hover:bg-muted/30",
          disabled && "opacity-50 pointer-events-none",
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={IMAGE_UPLOAD.ALLOWED_TYPES.join(",")}
          onChange={(e) => handleUploadFiles(e.target.files)}
          className="hidden"
        />
        <Upload
          className={cn(
            "h-12 w-12 mx-auto mb-3 transition-colors",
            isDragOverZone ? "text-primary" : "text-muted-foreground",
          )}
        />
        <p className="text-sm text-muted-foreground mb-2">
          {isDragOverZone
            ? "Drop files here"
            : images.length === 0
              ? "No images uploaded yet"
              : "Add more images"}
        </p>
        <p className="text-xs text-muted-foreground mb-4">
          Drag & drop or click to browse
        </p>
        <p className="text-xs text-muted-foreground">
          JPG, PNG, WEBP, GIF up to {IMAGE_UPLOAD.MAX_SIZE_MB}MB
          {maxFiles > 0 && ` (max ${maxFiles} files)`}
        </p>
        <Button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading || disabled || images.length >= maxFiles}
          variant="outline"
          size="sm"
          className="mt-4 gap-2"
        >
          {uploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload className="h-4 w-4" />
              {images.length >= maxFiles
                ? "Max files reached"
                : "Upload Images"}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
