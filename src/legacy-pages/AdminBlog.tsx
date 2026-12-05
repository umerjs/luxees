"use client";

import { useState, useEffect, useRef } from "react";
import AdminLayout from "@/app/layouts/AdminLayout";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input } from "@/shared/ui/input";
import { Badge } from "@/shared/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui/breadcrumb";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "sonner";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { cn } from "@/shared/lib/utils";
import { queryClient } from "@/shared/lib/queryClient";
import {
  uploadImageToCloudinary,
  isCloudinaryConfigured,
} from "@/shared/lib/cloudinary";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  Loader2,
  Upload,
  Globe,
  DraftingCompass,
} from "lucide-react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import LinkExtension from "@tiptap/extension-link";
import ImageExtension from "@tiptap/extension-image";

const blogPostFormSchema = z.object({
  id: z.string().optional(),
  title: z.string().min(1, { error: "Title is required" }),
  slug: z
    .string()
    .min(1, { error: "Slug is required" })
    .regex(/^[a-z0-9-]+$/, {
      error: "Slug can only contain lowercase letters, numbers and hyphens",
    }),
  excerpt: z
    .string()
    .max(400, { error: "Excerpt must be at most 400 characters" })
    .optional()
    .or(z.literal("")),
  content: z.string().min(1, { error: "Content is required" }),
  image_url: z
    .string()
    .url({ error: "Must be a valid URL" })
    .optional()
    .or(z.literal("")),
  category: z.string().optional().or(z.literal("")),
  author: z.string().optional().or(z.literal("")),
  status: z
    .enum(["draft", "published", "scheduled"])
    .optional()
    .pipe(z.enum(["draft", "published", "scheduled"]).default("draft")),
  published_at: z.string().optional().or(z.literal("")),
});

type BlogPostFormValues = z.infer<typeof blogPostFormSchema>;

type BlogPostRow = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  image_url: string | null;
  category: string;
  author: string;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type StatusFilter = "all" | "draft" | "published" | "scheduled";

function generateSlug(title: string) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

type RichTextEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      LinkExtension.configure({
        openOnClick: false,
      }),
      ImageExtension,
    ],
    content: value,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value);
    }
  }, [value, editor]);

  if (!editor) {
    return (
      <div className="flex items-center justify-center py-8 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin mr-2" />
        Loading editor...
      </div>
    );
  }

  return (
    <div className="border rounded-md">
      <div className="flex flex-wrap items-center gap-1 border-b bg-muted px-2 py-1 text-xs">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn("h-7 px-2", editor.isActive("bold") && "bg-background")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          Bold
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            "h-7 px-2",
            editor.isActive("italic") && "bg-background",
          )}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          Italic
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            "h-7 px-2",
            editor.isActive("bulletList") && "bg-background",
          )}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          Bullet list
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn(
            "h-7 px-2",
            editor.isActive("heading", { level: 2 }) && "bg-background",
          )}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          H2
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2"
          onClick={() =>
            editor.chain().focus().unsetAllMarks().clearNodes().run()
          }
        >
          Clear
        </Button>
      </div>
      <EditorContent
        editor={editor}
        className="prose prose-sm max-w-none min-h-45 p-3 focus:outline-none"
      />
    </div>
  );
}

const AdminBlog = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState<string | null>(null);
  const [initialFormValues, setInitialFormValues] =
    useState<BlogPostFormValues | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const { data: posts, isLoading } = useQuery<BlogPostRow[]>({
    queryKey: ["admin-blog-posts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("blog_posts")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);

      if (error) throw error;
      return data || [];
    },
  });

  const form = useForm({
    resolver: zodResolver(blogPostFormSchema),
    defaultValues: {
      title: "",
      slug: "",
      excerpt: "",
      content: "",
      image_url: "",
      category: "",
      author: "",
      status: "draft",
      published_at: "",
    },
  });

  useEffect(() => {
    if (initialFormValues) {
      form.reset(initialFormValues);
    } else {
      form.reset({
        title: "",
        slug: "",
        excerpt: "",
        content: "",
        image_url: "",
        category: "",
        author: "",
        status: "draft",
        published_at: "",
      });
    }
  }, [initialFormValues, form]);

  const filteredPosts =
    posts?.filter((post) => {
      const matchesSearch =
        post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        post.slug.toLowerCase().includes(searchQuery.toLowerCase());

      let derivedStatus: StatusFilter = "draft";
      if (post.published && post.published_at) {
        derivedStatus = "published";
      } else if (post.published && !post.published_at) {
        derivedStatus = "scheduled";
      }

      const matchesStatus =
        statusFilter === "all" || derivedStatus === statusFilter;

      return matchesSearch && matchesStatus;
    }) || [];

  const handleNewPost = () => {
    setInitialFormValues(null);
    setDialogOpen(true);
  };

  const handleEditPost = (post: BlogPostRow) => {
    let status: BlogPostFormValues["status"] = "draft";
    if (post.published && post.published_at) {
      status = "published";
    } else if (post.published && !post.published_at) {
      status = "scheduled";
    }

    setInitialFormValues({
      id: post.id,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt || "",
      content: post.content,
      image_url: post.image_url || "",
      category: post.category,
      author: post.author,
      status,
      published_at: post.published_at ? post.published_at.substring(0, 10) : "",
    });
    setDialogOpen(true);
  };

  const handleDeleteClick = (id: string) => {
    setPostToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!postToDelete) return;

    try {
      const { error } = await supabase
        .from("blog_posts")
        .delete()
        .eq("id", postToDelete);
      if (error) throw error;

      toast("Post deleted", {
        description: "The blog post has been removed.",
      });
      queryClient.invalidateQueries({ queryKey: ["admin-blog-posts"] });
    } catch (error: unknown) {
      toast.error("Error", {
        description:
          error instanceof Error ? error.message : "Failed to delete post",
      });
    } finally {
      setDeleteDialogOpen(false);
      setPostToDelete(null);
    }
  };

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];

    if (!file.type.startsWith("image/")) {
      toast.error("Invalid file", {
        description: "Please upload an image file",
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large", {
        description: "Image must be less than 10MB",
      });
      return;
    }

    setUploadingImage(true);
    try {
      if (!isCloudinaryConfigured()) {
        throw new Error(
          "Image uploads are not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME and NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET.",
        );
      }

      const result = await uploadImageToCloudinary(file);
      if (result.error || !result.url) {
        throw result.error ?? new Error("Upload failed");
      }

      form.setValue("image_url", result.url, { shouldValidate: true });

      toast("Image uploaded", {
        description: "Featured image has been uploaded successfully.",
      });
    } catch (error: unknown) {
      toast.error("Upload failed", {
        description:
          error instanceof Error ? error.message : "Could not upload image",
      });
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const onSubmit = async (values: BlogPostFormValues) => {
    try {
      const nowIso = new Date().toISOString();

      const isPublished =
        values.status === "published" || values.status === "scheduled";
      const publishedAt =
        values.status === "published"
          ? values.published_at
            ? new Date(values.published_at).toISOString()
            : nowIso
          : values.status === "scheduled" && values.published_at
            ? new Date(values.published_at).toISOString()
            : null;

      const payload: Partial<BlogPostRow> = {
        title: values.title,
        slug: values.slug,
        excerpt: values.excerpt || null,
        content: values.content,
        image_url: values.image_url || null,
        category: values.category || "General",
        author: values.author || "Admin",
        published: isPublished,
        published_at: publishedAt,
        updated_at: nowIso,
      };

      if (!values.id) {
        const insertPayload = {
          title: values.title,
          slug: values.slug,
          excerpt: values.excerpt || null,
          content: values.content,
          image_url: values.image_url || null,
          category: values.category || "General",
          author: values.author || "Admin",
          published: isPublished,
          published_at: publishedAt,
        };
        const { error } = await supabase
          .from("blog_posts")
          .insert([insertPayload]);
        if (error) throw error;
        toast("Post created", {
          description: "The blog post has been created successfully.",
        });
      } else {
        const { error } = await supabase
          .from("blog_posts")
          .update(payload)
          .eq("id", values.id);
        if (error) throw error;
        toast("Post updated", {
          description: "The blog post has been updated successfully.",
        });
      }

      queryClient.invalidateQueries({ queryKey: ["admin-blog-posts"] });
      setDialogOpen(false);
      setInitialFormValues(null);
    } catch (error: unknown) {
      toast.error("Error", {
        description:
          error instanceof Error ? error.message : "Failed to save post",
      });
    }
  };

  const handleAutoSlug = (title: string) => {
    const currentSlug = form.getValues("slug");
    const auto = generateSlug(title);
    if (
      !currentSlug ||
      currentSlug === generateSlug(form.formState.defaultValues?.title || "")
    ) {
      form.setValue("slug", auto, { shouldValidate: true });
    }
  };

  return (
    <AdminLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/admin">Admin</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Blog Posts</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div>
            bg-linear
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
              Blog Management
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {isLoading
                ? "Loading posts..."
                : `${filteredPosts.length} posts found`}
            </p>
          </div>
          <Button onClick={handleNewPost} className="gap-2">
            <Plus className="h-4 w-4" />
            New Post
          </Button>
        </div>

        <Card className="mb-6">
          <CardContent className="pt-6 space-y-4">
            <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative w-full md:max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search posts by title or slug..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-3">
                <Label className="text-sm text-muted-foreground">Status</Label>
                <Select
                  value={statusFilter}
                  onValueChange={(v: StatusFilter) => setStatusFilter(v)}
                >
                  <SelectTrigger className="w-45">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>All Posts</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                No posts found. Click &quot;New Post&quot; to create your first
                article.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Slug</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Published</TableHead>
                      <TableHead>Author</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPosts.map((post) => {
                      let status: StatusFilter = "draft";
                      if (post.published && post.published_at) {
                        status = "published";
                      } else if (post.published && !post.published_at) {
                        status = "scheduled";
                      }

                      return (
                        <TableRow key={post.id}>
                          <TableCell className="font-medium">
                            <div className="flex flex-col">
                              <span>{post.title}</span>
                              <span className="text-xs text-muted-foreground line-clamp-1">
                                {post.excerpt || ""}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <code className="text-xs bg-muted px-2 py-1 rounded">
                              {post.slug}
                            </code>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                status === "published"
                                  ? "success"
                                  : status === "scheduled"
                                    ? "warning"
                                    : "secondary"
                              }
                            >
                              {status === "published"
                                ? "Published"
                                : status === "scheduled"
                                  ? "Scheduled"
                                  : "Draft"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {post.published_at
                              ? new Date(post.published_at).toLocaleDateString()
                              : "—"}
                          </TableCell>
                          <TableCell>{post.author}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-primary"
                                asChild
                                aria-label="Preview post"
                              >
                                <Link href={`/blog/${post.slug}`}>
                                  <Eye className="h-4 w-4" />
                                </Link>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleEditPost(post)}
                                aria-label="Edit post"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive"
                                onClick={() => handleDeleteClick(post.id)}
                                aria-label="Delete post"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {initialFormValues?.id ? (
                  <>
                    <DraftingCompass className="h-5 w-5" />
                    Edit Post
                  </>
                ) : (
                  <>
                    <Plus className="h-5 w-5" />
                    New Post
                  </>
                )}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            onChange={(e) => {
                              field.onChange(e);
                              handleAutoSlug(e.target.value);
                            }}
                            placeholder="Enter post title"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="slug"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Slug</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="url-friendly-slug" />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          Used in the URL:{" "}
                          <code>/blog/{field.value || "your-slug"}</code>
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="author"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Author</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Author name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="e.g., Style, Trends" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="excerpt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Excerpt</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Short summary shown in blog listing..."
                          rows={3}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-2">
                  <Label>Featured Image</Label>
                  <div className="flex items-center gap-4">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImage}
                    >
                      <Upload className="h-4 w-4" />
                      {uploadingImage ? "Uploading..." : "Upload Image"}
                    </Button>
                    <FormField
                      control={form.control}
                      name="image_url"
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <Input
                              {...field}
                              placeholder="Or paste an image URL"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  {form.watch("image_url") && (
                    <div className="mt-3">
                      <Label className="text-xs text-muted-foreground mb-1 block">
                        Preview
                      </Label>
                      <div className="w-full max-w-xs aspect-video rounded-md overflow-hidden border bg-muted">
                        <img
                          src={form.watch("image_url")}
                          alt="Featured"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Content</FormLabel>
                      <FormControl>
                        <RichTextEditor
                          value={field.value}
                          onChange={field.onChange}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select
                          value={field.value}
                          onValueChange={(v: BlogPostFormValues["status"]) =>
                            field.onChange(v)
                          }
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="scheduled">Scheduled</SelectItem>
                            <SelectItem value="published">Published</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="published_at"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Publish Date</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            {...field}
                            disabled={form.watch("status") === "draft"}
                          />
                        </FormControl>
                        <p className="text-xs text-muted-foreground">
                          Required for scheduled posts; optional for immediate
                          publish.
                        </p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-2">
                    <FormLabel>Public URL</FormLabel>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Globe className="h-4 w-4" />
                      <span>/blog/{form.watch("slug") || "your-slug"}</span>
                    </div>
                  </div>
                </div>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setDialogOpen(false);
                      setInitialFormValues(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">
                    {initialFormValues?.id ? "Save Changes" : "Create Post"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete blog post</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this blog post? This action
                cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
};

export default AdminBlog;
