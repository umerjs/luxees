import { useState } from "react";
import AdminLayout from "@/layouts/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Loader2,
  FolderOpen,
  HelpCircle,
  ArrowUp,
  ArrowDown,
} from "lucide-react";

// Types
interface FAQCategory {
  id: string;
  name: string;
  description: string | null;
  sort_order: number;
  active: boolean;
  created_at: string;
}

interface FAQItem {
  id: string;
  category_id: string | null;
  question: string;
  answer: string;
  sort_order: number;
  active: boolean;
  created_at: string;
}

// Schemas
const categorySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, { error: "Name is required" }),
  description: z.string().optional(),
  sort_order: z.number().optional().pipe(z.number().default(0)),
  active: z.boolean().optional().pipe(z.boolean().default(true)),
});

const faqItemSchema = z.object({
  id: z.string().optional(),
  category_id: z.string().optional(),
  question: z.string().min(1, { error: "Question is required" }),
  answer: z.string().min(1, { error: "Answer is required" }),
  sort_order: z.number().optional().pipe(z.number().default(0)),
  active: z.boolean().optional().pipe(z.boolean().default(true)),
});

type CategoryFormValues = z.infer<typeof categorySchema>;
type FAQItemFormValues = z.infer<typeof faqItemSchema>;

export default function AdminFAQ() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<FAQCategory | null>(
    null,
  );
  const [selectedItem, setSelectedItem] = useState<FAQItem | null>(null);
  const [deleteType, setDeleteType] = useState<"category" | "item">("category");

  // Forms
  const categoryForm = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: "", description: "", sort_order: 0, active: true },
  });

  const itemForm = useForm({
    resolver: zodResolver(faqItemSchema),
    defaultValues: {
      question: "",
      answer: "",
      category_id: "__none__",
      sort_order: 0,
      active: true,
    },
  });

  // Queries
  const { data: categories = [], isLoading: loadingCategories } = useQuery({
    queryKey: ["admin-faq-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faq_categories")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as FAQCategory[];
    },
  });

  const { data: faqItems = [], isLoading: loadingItems } = useQuery({
    queryKey: ["admin-faq-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("faq_items")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return data as FAQItem[];
    },
  });

  // Mutations
  const saveCategoryMutation = useMutation({
    mutationFn: async (values: CategoryFormValues) => {
      if (values.id) {
        const { error } = await supabase
          .from("faq_categories")
          .update({
            name: values.name,
            description: values.description,
            sort_order: values.sort_order,
            active: values.active,
          })
          .eq("id", values.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("faq_categories")
          .insert([
            {
              name: values.name,
              description: values.description,
              sort_order: values.sort_order,
              active: values.active,
            },
          ]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-faq-categories"] });
      setCategoryDialogOpen(false);
      categoryForm.reset();
      toast({ title: "Success", description: "Category saved successfully." });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const saveItemMutation = useMutation({
    mutationFn: async (values: FAQItemFormValues) => {
      const payload = {
        question: values.question,
        answer: values.answer,
        category_id: values.category_id === "__none__" ? null : values.category_id,
        sort_order: values.sort_order,
        active: values.active,
      };
      if (values.id) {
        const { error } = await supabase
          .from("faq_items")
          .update(payload)
          .eq("id", values.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("faq_items").insert([payload]);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-faq-items"] });
      setItemDialogOpen(false);
      itemForm.reset();
      toast({ title: "Success", description: "FAQ item saved successfully." });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (deleteType === "category" && selectedCategory) {
        const { error } = await supabase
          .from("faq_categories")
          .delete()
          .eq("id", selectedCategory.id);
        if (error) throw error;
      } else if (deleteType === "item" && selectedItem) {
        const { error } = await supabase
          .from("faq_items")
          .delete()
          .eq("id", selectedItem.id);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-faq-categories"] });
      queryClient.invalidateQueries({ queryKey: ["admin-faq-items"] });
      setDeleteDialogOpen(false);
      toast({
        title: "Deleted",
        description: `${deleteType === "category" ? "Category" : "FAQ item"} deleted.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateSortOrder = async (
    type: "category" | "item",
    id: string,
    direction: "up" | "down",
  ) => {
    const items = type === "category" ? categories : faqItems;
    const currentIndex = items.findIndex((item) => item.id === id);
    if (currentIndex === -1) return;

    const newIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= items.length) return;

    const currentItem = items[currentIndex];
    const swapItem = items[newIndex];

    const table = type === "category" ? "faq_categories" : "faq_items";
    await supabase
      .from(table)
      .update({ sort_order: swapItem.sort_order })
      .eq("id", currentItem.id);
    await supabase
      .from(table)
      .update({ sort_order: currentItem.sort_order })
      .eq("id", swapItem.id);

    queryClient.invalidateQueries({
      queryKey:
        type === "category" ? ["admin-faq-categories"] : ["admin-faq-items"],
    });
  };

  const openCategoryDialog = (category?: FAQCategory) => {
    if (category) {
      categoryForm.reset({
        id: category.id,
        name: category.name,
        description: category.description || "",
        sort_order: category.sort_order,
        active: category.active,
      });
    } else {
      categoryForm.reset({
        name: "",
        description: "",
        sort_order: categories.length,
        active: true,
      });
    }
    setCategoryDialogOpen(true);
  };

  const openItemDialog = (item?: FAQItem) => {
    if (item) {
      itemForm.reset({
        id: item.id,
        question: item.question,
        answer: item.answer,
        category_id: item.category_id || "__none__",
        sort_order: item.sort_order,
        active: item.active,
      });
    } else {
      itemForm.reset({
        question: "",
        answer: "",
        category_id: "__none__",
        sort_order: faqItems.length,
        active: true,
      });
    }
    setItemDialogOpen(true);
  };

  const filteredItems = faqItems.filter(
    (item) =>
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.answer.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const getCategoryName = (categoryId: string | null) => {
    if (!categoryId || categoryId === "__none__") return "Uncategorized";
    return categories.find((c) => c.id === categoryId)?.name || "Unknown";
  };

  const isEditingCategory = categoryForm.watch("id");
  const isEditingItem = itemForm.watch("id");

  return (
    <AdminLayout>
      <div className="space-y-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/admin">Admin</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>FAQ Management</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold">FAQ Management</h1>
            <p className="text-muted-foreground">
              Manage FAQ categories and questions
            </p>
          </div>
        </div>

        <Tabs defaultValue="items" className="space-y-4">
          <TabsList>
            <TabsTrigger value="items" className="gap-2">
              <HelpCircle className="h-4 w-4" />
              FAQ Items ({faqItems.length})
            </TabsTrigger>
            <TabsTrigger value="categories" className="gap-2">
              <FolderOpen className="h-4 w-4" />
              Categories ({categories.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="items" className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search questions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Button onClick={() => openItemDialog()}>
                <Plus className="mr-2 h-4 w-4" />
                Add FAQ
              </Button>
            </div>

            <Card>
              <CardContent className="p-0">
                {loadingItems ? (
                  <div className="p-6 space-y-4">
                    {[...Array(5)].map((_, i) => (
                      <Skeleton key={i} className="h-16 w-full" />
                    ))}
                  </div>
                ) : filteredItems.length === 0 ? (
                  <div className="p-12 text-center text-muted-foreground">
                    <HelpCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No FAQ items found</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">Order</TableHead>
                        <TableHead>Question</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredItems.map((item, index) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() =>
                                  updateSortOrder("item", item.id, "up")
                                }
                                disabled={index === 0}
                              >
                                <ArrowUp className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() =>
                                  updateSortOrder("item", item.id, "down")
                                }
                                disabled={index === filteredItems.length - 1}
                              >
                                <ArrowDown className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="max-w-md">
                            <p className="font-medium truncate">
                              {item.question}
                            </p>
                            <p className="text-sm text-muted-foreground truncate">
                              {item.answer.slice(0, 100)}...
                            </p>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {getCategoryName(item.category_id)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={item.active ? "default" : "secondary"}
                            >
                              {item.active ? "Active" : "Hidden"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openItemDialog(item)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedItem(item);
                                  setDeleteType("item");
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="categories" className="space-y-4">
            <div className="flex justify-end">
              <Button onClick={() => openCategoryDialog()}>
                <Plus className="mr-2 h-4 w-4" />
                Add Category
              </Button>
            </div>

            <Card>
              <CardContent className="p-0">
                {loadingCategories ? (
                  <div className="p-6 space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-12 w-full" />
                    ))}
                  </div>
                ) : categories.length === 0 ? (
                  <div className="p-12 text-center text-muted-foreground">
                    <FolderOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No categories found</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">Order</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Items</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {categories.map((category, index) => (
                        <TableRow key={category.id}>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() =>
                                  updateSortOrder("category", category.id, "up")
                                }
                                disabled={index === 0}
                              >
                                <ArrowUp className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() =>
                                  updateSortOrder(
                                    "category",
                                    category.id,
                                    "down",
                                  )
                                }
                                disabled={index === categories.length - 1}
                              >
                                <ArrowDown className="h-3 w-3" />
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">
                            {category.name}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {category.description || "—"}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {
                                faqItems.filter(
                                  (i) => i.category_id === category.id,
                                ).length
                              }{" "}
                              items
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={
                                category.active ? "default" : "secondary"
                              }
                            >
                              {category.active ? "Active" : "Hidden"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => openCategoryDialog(category)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setSelectedCategory(category);
                                  setDeleteType("category");
                                  setDeleteDialogOpen(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Category Dialog */}
        <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {isEditingCategory ? "Edit Category" : "Add Category"}
              </DialogTitle>
            </DialogHeader>
            <Form {...categoryForm}>
              <form
                onSubmit={categoryForm.handleSubmit((v: CategoryFormValues) =>
                  saveCategoryMutation.mutate(v),
                )}
                className="space-y-4"
              >
                <FormField
                  control={categoryForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="e.g. Shipping & Returns"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={categoryForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Brief description..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={categoryForm.control}
                  name="active"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <FormLabel>Active</FormLabel>
                        <p className="text-sm text-muted-foreground">
                          Show this category on the public FAQ page
                        </p>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCategoryDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={saveCategoryMutation.isPending}
                  >
                    {saveCategoryMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Save
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* FAQ Item Dialog */}
        <Dialog open={itemDialogOpen} onOpenChange={setItemDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {isEditingItem ? "Edit FAQ" : "Add FAQ"}
              </DialogTitle>
            </DialogHeader>
            <Form {...itemForm}>
              <form
                onSubmit={itemForm.handleSubmit((v: FAQItemFormValues) =>
                  saveItemMutation.mutate(v),
                )}
                className="space-y-4"
              >
                <FormField
                  control={itemForm.control}
                  name="category_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="__none__">Uncategorized</SelectItem>
                          {categories.map((cat) => (
                            <SelectItem key={cat.id} value={cat.id}>
                              {cat.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={itemForm.control}
                  name="question"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Question</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="How do I...?" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={itemForm.control}
                  name="answer"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Answer</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          rows={6}
                          placeholder="Write the answer here..."
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={itemForm.control}
                  name="active"
                  render={({ field }) => (
                    <FormItem className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <FormLabel>Active</FormLabel>
                        <p className="text-sm text-muted-foreground">
                          Show this FAQ on the public page
                        </p>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setItemDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saveItemMutation.isPending}>
                    {saveItemMutation.isPending && (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    )}
                    Save
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Delete Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                {deleteType === "category"
                  ? "This will delete the category and all its FAQ items. This action cannot be undone."
                  : "This will permanently delete this FAQ item."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteMutation.mutate()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Delete"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </AdminLayout>
  );
}
