import { useState, useEffect, useRef, useCallback } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Upload, GripVertical, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { LuxurySelect } from "@/components/ui/LuxurySelect";
import { z } from "zod";

type Product = {
  id?: string;
  name: string;
  description: string | null;
  price: number;
  sale_price?: number | null;
  category: string;
  stock: number;
  image_url?: string | null;
  is_featured?: boolean;
  is_new_arrival?: boolean;
  stripe_enabled?: boolean;
};

type ProductImage = {
  id?: string;
  image_url: string;
  alt_text?: string | null;
  position?: number | null;
};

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
  category: z.string().min(1, "Category is required"),
  stock: z.number().int().nonnegative("Stock cannot be negative"),
  sale_price: z.number().nonnegative().nullable().optional(),
  is_featured: z.boolean().optional(),
  is_new_arrival: z.boolean().optional(),
  stripe_enabled: z.boolean().optional(),
});

export function ProductDialog({ open, onOpenChange, product, onSuccess }: ProductDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<Product>({
    name: "",
    description: null,
    price: 0,
    sale_price: null,
    category: "",
    stock: 0,
    image_url: null,
    is_featured: false,
    is_new_arrival: false,
    stripe_enabled: false,
  });
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [uploading, setUploading] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [categories, setCategories] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const { data, error } = await supabase
          .from("categories")
          .select("id, name, slug")
          .eq("active", true)
          .order("name", { ascending: true });

        if (error) throw error;
        setCategories(data || []);
      } catch (error) {
        console.error("Failed to load categories:", error);
      }
    };

    loadCategories();
  }, []);

  const resetForm = useCallback(() => {
    setFormData({
      name: "",
      description: null,
      price: 0,
      sale_price: null,
      category: "",
      stock: 0,
      image_url: null,
      is_featured: false,
      is_new_arrival: false,
      stripe_enabled: false,
    });
    setProductImages([]);
    setFieldErrors({});
    submittingRef.current = false;
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const fetchProductImages = async (productId: string) => {
    const { data, error } = await supabase
      .from('product_images')
      .select('*')
      .eq('product_id', productId)
      .order('position', { ascending: true });

    if (!error && data) {
      setProductImages(data);
    }
  };

  useEffect(() => {
    if (product?.id) {
      setFormData(product);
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

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    setUploading(true);
    const uploadedImages: ProductImage[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        if (!file.type.startsWith('image/')) {
          toast({
            title: "Invalid file",
            description: `${file.name} is not an image`,
            variant: "destructive",
          });
          continue;
        }

        if (file.size > 10485760) {
          toast({
            title: "File too large",
            description: `${file.name} exceeds 10MB limit`,
            variant: "destructive",
          });
          continue;
        }

        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
        const filePath = `products/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(filePath, file);

        if (uploadError) {
          toast({
            title: "Upload failed",
            description: uploadError.message,
            variant: "destructive",
          });
          continue;
        }

        const { data: { publicUrl } } = supabase.storage
          .from('product-images')
          .getPublicUrl(filePath);

        uploadedImages.push({
          image_url: publicUrl,
          alt_text: file.name.replace(/\.[^/.]+$/, ""),
          position: productImages.length + uploadedImages.length,
        });
      }

      if (uploadedImages.length > 0) {
        setProductImages(prev => [...prev, ...uploadedImages]);
        toast({
          title: "Success",
          description: `${uploadedImages.length} image(s) uploaded`,
        });
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Error",
        description: "Failed to upload images",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const removeImage = async (index: number) => {
    const image = productImages[index];

    if (!image.id) {
      try {
        const urlParts = image.image_url.split('/');
        const filePath = `products/${urlParts[urlParts.length - 1]}`;

        await supabase.storage
          .from('product-images')
          .remove([filePath]);
      } catch (error) {
        console.error('Error deleting image:', error);
      }
    }

    setProductImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();

    if (draggedIndex === null || draggedIndex === index) return;

    setProductImages(prev => {
      const newImages = [...prev];
      const draggedItem = newImages[draggedIndex];
      newImages.splice(draggedIndex, 1);
      newImages.splice(index, 0, draggedItem);
      return newImages.map((img, i) => ({ ...img, position: i }));
    });
    setDraggedIndex(index);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (submittingRef.current) return;
    submittingRef.current = true;

    setFieldErrors({});

    const validationResult = productFormSchema.safeParse(formData);
    if (!validationResult.success) {
      const errors: Record<string, string> = {};
      validationResult.error.issues.forEach(issue => {
        const path = issue.path.join('.');
        if (!errors[path]) errors[path] = issue.message;
      });
      setFieldErrors(errors);

      toast({
        title: "Validation Error",
        description: validationResult.error.issues[0]?.message || "Please check your inputs",
        variant: "destructive",
      });
      submittingRef.current = false;
      return;
    }

    setLoading(true);

    try {
      const mainImageUrl = productImages[0]?.image_url || '';
      const imagesPayload = productImages.map((img) => ({
        image_url: img.image_url,
        alt_text: img.alt_text || '',
        position: img.position ?? 0,
      }));

      const { data, error } = await supabase.functions.invoke('admin-products', {
        body: product?.id
          ? { action: 'update', id: product.id, ...formData, image_url: mainImageUrl, images: imagesPayload }
          : { action: 'create', ...formData, image_url: mainImageUrl, images: imagesPayload },
      });

      if (error) throw error;

      if (!data?.success) {
        throw new Error(data?.error || "Failed to save product");
      }

      toast({
        title: "Success",
        description: `Product ${product?.id ? 'updated' : 'created'} successfully`,
      });

      onSuccess();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error saving product:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to save product",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      submittingRef.current = false;
    }
  };

  const setField = useCallback(<K extends keyof Product>(key: K, value: Product[K]) => {
    setFormData(prev => ({ ...prev, [key]: value }));
    if (fieldErrors[key as string]) {
      setFieldErrors(prev => {
        const next = { ...prev };
        delete next[key as string];
        return next;
      });
    }
  }, [fieldErrors]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            {product ? "Edit Product" : "Add New Product"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">Product Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setField("name", e.target.value)}
              placeholder="Enter product name"
              required
            />
            {fieldErrors.name && <p className="text-xs text-destructive">{fieldErrors.name}</p>}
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
                options={[
                  { value: "", label: "Select Category" },
                  ...categories.map((cat) => ({
                    value: cat.slug,
                    label: cat.name,
                  })),
                ]}
                width="w-full"
              />
              {fieldErrors.category && <p className="text-xs text-destructive">{fieldErrors.category}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="price">Original Price (PKR) *</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0.01"
                value={formData.price || ''}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setField("price", isNaN(val) ? 0 : val);
                }}
                placeholder="e.g., 2500"
                required
              />
              {fieldErrors.price && <p className="text-xs text-destructive">{fieldErrors.price}</p>}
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
                value={formData.sale_price ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setField("sale_price", val ? (isNaN(parseFloat(val)) ? null : parseFloat(val)) : null);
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
                value={formData.stock || ''}
                onChange={(e) => {
                  const val = parseInt(e.target.value);
                  setField("stock", isNaN(val) ? 0 : val);
                }}
                required
              />
              {fieldErrors.stock && <p className="text-xs text-destructive">{fieldErrors.stock}</p>}
            </div>
          </div>

          <div className="space-y-4 mt-6">
            <div className="flex items-center justify-between">
              <Label className="text-lg font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Product Images {productImages.length === 0 && "*"}
              </Label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => handleFileUpload(e.target.files)}
                className="hidden"
              />
              <Button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <Upload className="h-4 w-4" />
                {uploading ? "Uploading..." : "Upload Images"}
              </Button>
            </div>

            {productImages.length > 0 ? (
              <div className="grid gap-3">
                {productImages.map((image, index) => (
                  <div
                    key={image.id || `new-${index}`}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDragEnd={handleDragEnd}
                    className={`group flex items-center gap-3 p-3 bg-gradient-to-r from-card to-muted/50 rounded-xl border-2 transition-all duration-300 cursor-move hover:shadow-md ${draggedIndex === index
                      ? 'border-primary shadow-lg scale-105 opacity-50'
                      : 'border-border/50 hover:border-primary/50'
                      }`}
                  >
                    <GripVertical className="h-5 w-5 text-muted-foreground flex-shrink-0" />

                    <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      <img
                        src={image.image_url}
                        alt={image.alt_text || 'Product image'}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        Image {index + 1}
                      </p>
                      {image.alt_text && (
                        <p className="text-xs text-muted-foreground truncate mt-1">
                          {image.alt_text}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-1">
                        Position: {index + 1}
                      </p>
                    </div>

                    <Button
                      type="button"
                      onClick={() => removeImage(index)}
                      variant="ghost"
                      size="sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border-2 border-dashed border-border rounded-xl p-8 text-center">
                <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-2">
                  No images uploaded yet
                </p>
                <p className="text-xs text-muted-foreground">
                  Click "Upload Images" to add product photos
                </p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Checkbox
                id="is_featured"
                checked={formData.is_featured}
                onCheckedChange={(checked) => setField("is_featured", checked === true)}
              />
              <Label htmlFor="is_featured" className="font-normal cursor-pointer">
                Featured Product
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="is_new_arrival"
                checked={formData.is_new_arrival}
                onCheckedChange={(checked) => setField("is_new_arrival", checked === true)}
              />
              <Label htmlFor="is_new_arrival" className="font-normal cursor-pointer">
                New Arrival
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="stripe_enabled"
                checked={formData.stripe_enabled}
                onCheckedChange={(checked) => setField("stripe_enabled", checked === true)}
              />
              <Label htmlFor="stripe_enabled" className="font-normal cursor-pointer">
                Enable Stripe Payments
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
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
