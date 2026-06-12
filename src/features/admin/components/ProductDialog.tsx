import { useState, useEffect, useRef, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { Checkbox } from "@/shared/ui/checkbox";
import { toast } from "sonner";
import { supabase } from "@/shared/lib/supabase/client";
import { LuxurySelect } from "@/shared/ui/LuxurySelect";
import {
  ImageUploadManager,
  type UploadedImage,
} from "@/features/admin/components/ImageUploadManager";
import {
  useCreateProduct,
  useUpdateProduct,
} from "@/features/admin/hooks/useAdminProducts";
import type { Product } from "@/entities/product/types";
import { z } from "zod";

type ProductDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product?: Product | null;
  onSuccess: () => void;
};

const productFormSchema = z.object({
  name: z.string().min(1, "Product name is required").max(255),
  description: z.string().max(5000).nullable().optional(),
  price: z.number().positive("Price must be greater than 0"),
  slug: z.string().min(1, "Slug is required").max(255),
  category: z.string().min(1, "Category is required"),
  stock: z.number().int().nonnegative("Stock cannot be negative"),
  sale_price: z.number().nonnegative().nullable().optional(),
  is_featured: z.boolean().optional(),
  is_new_arrival: z.boolean().optional(),
  stripe_enabled: z.boolean().optional(),
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .substring(0, 255);
}

export function ProductDialog({
  open,
  onOpenChange,
  product,
  onSuccess,
}: ProductDialogProps) {
  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();

  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: null as string | null,
    price: 0,
    sale_price: null as number | null,
    category: "",
    stock: 0,
    is_featured: false,
    is_new_arrival: false,
    stripe_enabled: false,
  });
  const [productImages, setProductImages] = useState<UploadedImage[]>([]);
  const [categories, setCategories] = useState<
    Array<{ id: string; name: string; slug: string }>
  >([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const submittingRef = useRef(false);

  useEffect(() => {
    const loadCategories = async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, slug")
        .eq("active", true)
        .order("name", { ascending: true });

      if (!error && data) {
        setCategories(data);
      }
    };

    loadCategories();
  }, []);

  const resetForm = useCallback(() => {
    setFormData({
      name: "",
      slug: "",
      description: null,
      price: 0,
      sale_price: null,
      category: "",
      stock: 0,
      is_featured: false,
      is_new_arrival: false,
      stripe_enabled: false,
    });
    setProductImages([]);
    setFieldErrors({});
    submittingRef.current = false;
  }, []);

  const fetchProductImages = async (productId: string) => {
    const { data, error } = await supabase
      .from("product_images")
      .select("*")
      .eq("product_id", productId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (!error && data) {
      setProductImages(
        data.map((img) => ({
          id: img.id,
          image_url: img.image_url,
          storage_path: img.storage_path ?? "",
          alt_text: img.alt_text,
          sort_order: img.sort_order,
          is_main: img.is_main ?? false,
        })),
      );
    }
  };

  useEffect(() => {
    if (product?.id) {
      setFormData({
        name: product.name,
        slug: product.slug,
        description: product.description,
        price: Number(product.price),
        sale_price: product.sale_price ? Number(product.sale_price) : null,
        category: product.category,
        stock: product.stock,
        is_featured: product.is_featured ?? false,
        is_new_arrival: product.is_new_arrival ?? false,
        stripe_enabled: product.stripe_enabled ?? false,
      });
      fetchProductImages(product.id);
    } else {
      resetForm();
    }
  }, [product, resetForm]);

  useEffect(() => {
    if (!open) {
      resetForm();
    }
  }, [open, resetForm]);

  const handleNameChange = (name: string) => {
    setFormData((prev) => ({
      ...prev,
      name,
      slug: product?.id ? prev.slug : slugify(name),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (submittingRef.current) return;
    submittingRef.current = true;

    setFieldErrors({});

    const validationResult = productFormSchema.safeParse(formData);
    if (!validationResult.success) {
      const errors: Record<string, string> = {};
      validationResult.error.issues.forEach((issue) => {
        const path = issue.path.join(".");
        if (!errors[path]) errors[path] = issue.message;
      });
      setFieldErrors(errors);

      toast.error("Validation Error", {
        description:
          validationResult.error.issues[0]?.message ||
          "Please check your inputs",
      });
      submittingRef.current = false;
      return;
    }

    const hasUploadingFiles = productImages.some((img) => img.file);
    if (hasUploadingFiles) {
      toast.error("Upload in Progress", {
        description: "Please wait for all images to finish uploading",
      });
      submittingRef.current = false;
      return;
    }

    const failedUploads = productImages.filter((img) => img.uploadError);
    if (failedUploads.length > 0) {
      toast.error("Upload Errors", {
        description: `${failedUploads.length} image(s) failed. Retry or remove them first.`,
      });
      submittingRef.current = false;
      return;
    }

    setLoading(true);

    try {
      // Check slug uniqueness before submitting
      const { data: existingSlug } = await supabase
        .from("products")
        .select("id, slug")
        .eq("slug", formData.slug)
        .eq("category", formData.category)
        .maybeSingle();

      if (existingSlug && existingSlug.id !== product?.id) {
        toast.error("Duplicate Slug", {
          description: `The slug "${formData.slug}" is already in use by another product. Please choose a different slug.`,
        });
        setLoading(false);
        submittingRef.current = false;
        return;
      }

      const mainImage = productImages.find((img) => img.is_main);
      const mainImageUrl =
        mainImage?.image_url || productImages[0]?.image_url || null;

      const imagesPayload = productImages.map((img) => ({
        image_url: img.image_url,
        storage_path: img.storage_path ?? "",
        alt_text: img.alt_text || "",
        sort_order: img.sort_order ?? 0,
        is_main: img.is_main ?? false,
      }));

      if (product?.id) {
        await updateMutation.mutateAsync({
          id: product.id,
          ...formData,
          main_image: mainImageUrl,
          image_url: mainImageUrl,
        });

        const { error: delError } = await supabase
          .from("product_images")
          .delete()
          .eq("product_id", product.id);

        if (delError) throw delError;

        if (imagesPayload.length > 0) {
          const { error: imgError } = await supabase
            .from("product_images")
            .insert(
              imagesPayload.map((img) => ({
                product_id: product.id,
                ...img,
              })),
            );

          if (imgError) throw imgError;
        }

        toast("Success", {
          description: "Product updated successfully",
        });
      } else {
        const newProduct = await createMutation.mutateAsync({
          ...formData,
          main_image: mainImageUrl,
          image_url: mainImageUrl,
        });

        if (imagesPayload.length > 0 && newProduct?.id) {
          const { error: imgError } = await supabase
            .from("product_images")
            .insert(
              imagesPayload.map((img) => ({
                product_id: newProduct.id,
                ...img,
              })),
            );

          if (imgError) throw imgError;
        }

        toast("Success", {
          description: "Product created successfully",
        });
      }

      onSuccess();
      onOpenChange(false);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : "Failed to save product";
      toast.error("Error", {
        description: message,
      });
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const setField = useCallback(
    <K extends keyof typeof formData>(key: K, value: (typeof formData)[K]) => {
      setFormData((prev) => ({ ...prev, [key]: value }));
      if (fieldErrors[key]) {
        setFieldErrors((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
      }
    },
    [fieldErrors],
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogTitle className="text-2xl bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-6">
          {product ? "Edit Product" : "Add New Product"}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {product
            ? "Edit the selected product details"
            : "Fill in the details to add a new product"}
        </DialogDescription>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Product Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Enter product name"
              required
            />
            {fieldErrors.name && (
              <p className="text-xs text-destructive">{fieldErrors.name}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="slug">Slug *</Label>
            <Input
              id="slug"
              value={formData.slug}
              onChange={(e) => setField("slug", e.target.value)}
              placeholder="product-url-slug"
              required
            />
            {fieldErrors.slug && (
              <p className="text-xs text-destructive">{fieldErrors.slug}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              value={formData.description || ""}
              onChange={(e) => setField("description", e.target.value || null)}
              placeholder="Enter product description"
              rows={4}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <LuxurySelect
                value={formData.category}
                onValueChange={(value) => setField("category", value)}
                options={categories.map((cat) => ({
                  value: cat.slug,
                  label: cat.name,
                }))}
                width="w-full"
                placeholder="Select Category"
              />
              {fieldErrors.category && (
                <p className="text-xs text-destructive">
                  {fieldErrors.category}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="price">Original Price (PKR) *</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0.01"
                value={formData.price || ""}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setField("price", isNaN(val) ? 0 : val);
                }}
                placeholder="e.g., 2500"
                required
              />
              {fieldErrors.price && (
                <p className="text-xs text-destructive">{fieldErrors.price}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sale_price">Sale Price (PKR)</Label>
              <Input
                id="sale_price"
                type="number"
                step="0.01"
                min="0"
                value={formData.sale_price ?? ""}
                onChange={(e) => {
                  const val = e.target.value;
                  setField(
                    "sale_price",
                    val
                      ? isNaN(parseFloat(val))
                        ? null
                        : parseFloat(val)
                      : null,
                  );
                }}
                placeholder="Leave empty if not on sale"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="stock">Stock *</Label>
              <Input
                id="stock"
                type="number"
                min="0"
                value={formData.stock || ""}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setField("stock", isNaN(val) ? 0 : val);
                }}
                required
              />
              {fieldErrors.stock && (
                <p className="text-xs text-destructive">{fieldErrors.stock}</p>
              )}
            </div>
          </div>

          <div className="space-y-4 mt-6">
            <div className="flex items-center justify-between">
              <Label className="text-lg font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Product Images
              </Label>
            </div>
            <ImageUploadManager
              images={productImages}
              onChange={setProductImages}
              productId={product?.id || null}
              maxFiles={20}
            />
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Checkbox
                id="is_featured"
                checked={formData.is_featured}
                onCheckedChange={(checked) =>
                  setField("is_featured", checked === true)
                }
              />
              <Label
                htmlFor="is_featured"
                className="font-normal cursor-pointer"
              >
                Featured Product
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="is_new_arrival"
                checked={formData.is_new_arrival}
                onCheckedChange={(checked) =>
                  setField("is_new_arrival", checked === true)
                }
              />
              <Label
                htmlFor="is_new_arrival"
                className="font-normal cursor-pointer"
              >
                New Arrival
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="stripe_enabled"
                checked={formData.stripe_enabled}
                onCheckedChange={(checked) =>
                  setField("stripe_enabled", checked === true)
                }
              />
              <Label
                htmlFor="stripe_enabled"
                className="font-normal cursor-pointer"
              >
                Enable Stripe Payments
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Save Product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
