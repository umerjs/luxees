"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import AdminLayout from "@/app/layouts/AdminLayout";
import { RouteGuard } from "@/app/router/RouteGuard";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { Mail, Plus, Edit, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/shared/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { Eye, Send, Info } from "lucide-react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui/breadcrumb";

// Match the actual database schema - uses 'body' not 'html_content'
interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
  category: string | null;
  created_by: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export default function AdminEmailTemplates() {
  const searchParams = useSearchParams();
  const searchParam = searchParams?.get("search") ?? null;

  const [open, setOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(
    null,
  );

  const [formData, setFormData] = useState({
    name: "",
    subject: "",
    body: "",
    category: "",
  });

  const queryClient = useQueryClient();

  const { data: templates, isLoading } = useQuery({
    queryKey: ["email-templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("email_templates")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return data as EmailTemplate[];
    },
  });

  const resetForm = () => {
    setFormData({ name: "", subject: "", body: "", category: "" });
    setEditingTemplate(null);
    setOpen(false);
  };

  const handleEdit = (template: EmailTemplate) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      subject: template.subject,
      body: template.body,
      category: template.category || "",
    });
    setOpen(true);
  };

  useEffect(() => {
    if (searchParam && templates) {
      const template = templates.find((t) =>
        t.name.toLowerCase().includes(searchParam.toLowerCase()),
      );
      if (template) {
        const timer = setTimeout(() => {
          handleEdit(template);
        }, 0);
        return () => clearTimeout(timer);
      }
    }
  }, [searchParam, templates]);

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const { error } = await supabase.from("email_templates").insert([
        {
          name: data.name,
          subject: data.subject,
          body: data.body,
          category: data.category || null,
        },
      ]);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["email-templates"] });
      toast("Success", { description: "Template created successfully" });
      resetForm();
    },
    onError: () => {
      toast.error("Error", { description: "Failed to create template" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: typeof formData & { id: string }) => {
      const { error } = await supabase
        .from("email_templates")
        .update({
          name: data.name,
          subject: data.subject,
          body: data.body,
          category: data.category || null,
        })
        .eq("id", data.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["email-templates"] });
      toast("Success", { description: "Template updated successfully" });
      resetForm();
    },
    onError: () => {
      toast.error("Error", { description: "Failed to update template" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("email_templates")
        .delete()
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["email-templates"] });
      toast("Success", { description: "Template deleted successfully" });
    },
    onError: () => {
      toast.error("Error", { description: "Failed to delete template" });
    },
  });

  const sendTestMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke(
        "send-order-confirmation",
        {
          body: {
            type: "welcome",
            user_id: (await supabase.auth.getUser()).data.user?.id,
            test_mode: true,
          },
        },
      );
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      toast("Test Sent", {
        description: "Verification email sent to your inbox!",
      });
    },
    onError: (error) => {
      toast.error("Error", { description: error.message });
    },
  });

  const getPreviewHtml = () => {
    const variables = {
      userName: "Alex Luxee",
      orderNumber: "LX-9999",
      orderAmount: "$1,299.00",
      year: new Date().getFullYear().toString(),
    };

    let html = formData.body;
    Object.entries(variables).forEach(([key, value]) => {
      const regex = new RegExp(`{{${key}}}`, "g");
      html = html.replace(regex, value);
    });

    return html;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTemplate) {
      updateMutation.mutate({ ...formData, id: editingTemplate.id });
    } else {
      createMutation.mutate(formData);
    }
  };

  return (
    <RouteGuard requiredRole="admin">
      <AdminLayout>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Breadcrumb className="mb-6">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/admin">Admin</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Email Templates</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="mb-8 flex items-center justify-between">
            <div>
              bg-linear
              <h1 className="text-3xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent flex items-center gap-3">
                <FileText className="h-8 w-8 text-primary" />
                Email Templates
              </h1>
              <p className="text-muted-foreground mt-2">
                Create and manage reusable email templates
              </p>
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button
                  onClick={resetForm}
                  className="shadow-premium hover:scale-105 transition-all"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Template
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-6xl w-[95vw] h-[90vh] flex flex-col p-0">
                <div className="flex flex-col h-full">
                  <DialogHeader className="p-6 border-b">
                    <div className="flex items-center justify-between pr-8">
                      <div>
                        <DialogTitle className="text-2xl">
                          {editingTemplate
                            ? "Edit Template"
                            : "Create Template"}
                        </DialogTitle>
                        <DialogDescription>
                          Design a premium email experience for your customers.
                        </DialogDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => sendTestMutation.mutate()}
                          disabled={sendTestMutation.isPending}
                        >
                          <Send className="h-4 w-4 mr-2" /> Test
                        </Button>
                      </div>
                    </div>
                  </DialogHeader>

                  <div className="flex-1 flex overflow-hidden">
                    {/* Editor Side */}
                    <div className="w-1/2 flex flex-col border-r bg-muted/5">
                      <form
                        onSubmit={handleSubmit}
                        id="template-form"
                        className="flex-1 flex flex-col p-6 overflow-y-auto space-y-6"
                      >
                        <div className="space-y-2">
                          <Label htmlFor="name">Internal Name</Label>
                          <Input
                            id="name"
                            placeholder="Welcome Email"
                            value={formData.name}
                            onChange={(e) =>
                              setFormData({ ...formData, name: e.target.value })
                            }
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="subject">Subject Line</Label>
                          <Input
                            id="subject"
                            placeholder="Welcome to Luxee Store!"
                            value={formData.subject}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                subject: e.target.value,
                              })
                            }
                            required
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="category">Category (Optional)</Label>
                          <Input
                            id="category"
                            placeholder="e.g. Marketing, Transactional"
                            value={formData.category}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                category: e.target.value,
                              })
                            }
                          />
                        </div>

                        <div className="flex-1 flex flex-col space-y-2 min-h-75">
                          <div className="flex items-center justify-between">
                            <Label htmlFor="body">Email Body (HTML)</Label>
                            <div className="flex gap-2">
                              <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded uppercase font-bold">
                                HTML Supported
                              </span>
                            </div>
                          </div>
                          <Textarea
                            id="body"
                            placeholder="<h2>Hello {{userName}}!</h2>..."
                            value={formData.body}
                            onChange={(e) =>
                              setFormData({ ...formData, body: e.target.value })
                            }
                            className="flex-1 font-mono text-sm resize-none bg-background border-primary/20"
                            required
                          />
                        </div>

                        <div className="bg-primary/5 rounded-lg p-4 border border-primary/10">
                          <h4 className="text-xs font-bold uppercase text-primary mb-2 flex items-center gap-2">
                            <Info className="h-3 w-3" /> Available Variables
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {[
                              "userName",
                              "orderNumber",
                              "orderAmount",
                              "itemsList",
                              "trackingLink",
                            ].map((v) => (
                              <button
                                key={v}
                                type="button"
                                onClick={() =>
                                  setFormData({
                                    ...formData,
                                    body: formData.body + ` {{${v}}}`,
                                  })
                                }
                                className="text-[11px] px-2 py-1 bg-background border rounded hover:border-primary transition-colors"
                              >
                                {`{{${v}}}`}
                              </button>
                            ))}
                          </div>
                        </div>
                      </form>
                    </div>

                    {/* Preview Side */}
                    <div className="w-1/2 bg-white flex flex-col">
                      <div className="p-2 border-b bg-muted/20 flex items-center justify-between px-4">
                        <span className="text-xs font-medium text-muted-foreground flex items-center gap-2">
                          <Eye className="h-3 w-3" /> Live Preview
                        </span>
                        <Tabs defaultValue="desktop">
                          <TabsList className="h-8">
                            <TabsTrigger
                              value="desktop"
                              className="text-[10px] h-7 px-2"
                            >
                              Desktop
                            </TabsTrigger>
                            <TabsTrigger
                              value="mobile"
                              className="text-[10px] h-7 px-2"
                            >
                              Mobile
                            </TabsTrigger>
                          </TabsList>
                        </Tabs>
                      </div>
                      <div className="flex-1 overflow-hidden p-4 bg-muted/10 relative">
                        <div className="w-full h-full bg-white shadow-2xl rounded-lg overflow-hidden border">
                          <iframe
                            title="Preview"
                            srcDoc={getPreviewHtml()}
                            className="w-full h-full border-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-6 border-t bg-muted/5 flex justify-end gap-3">
                    <Button type="button" variant="ghost" onClick={resetForm}>
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      form="template-form"
                      disabled={
                        createMutation.isPending || updateMutation.isPending
                      }
                    >
                      {editingTemplate ? "Save Changes" : "Create Template"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              Loading templates...
            </div>
          ) : templates?.length === 0 ? (
            <Card className="border-primary/20">
              <CardContent className="py-12 text-center">
                <Mail className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No templates yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create your first email template to get started
                </p>
                <Button onClick={() => setOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Template
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {templates?.map((template) => (
                <Card
                  key={template.id}
                  className="border-primary/20 shadow-lg hover:shadow-xl transition-shadow"
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">
                          {template.name}
                        </CardTitle>
                        {template.category && (
                          <span className="text-xs bg-muted px-2 py-0.5 rounded mt-1 inline-block">
                            {template.category}
                          </span>
                        )}
                      </div>
                    </div>
                    <CardDescription className="mt-2 font-semibold">
                      Subject: {template.subject}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-3 mb-4">
                      {template.body.replace(/<[^>]*>/g, "")}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleEdit(template)}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => deleteMutation.mutate(template.id)}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </main>
      </AdminLayout>
    </RouteGuard>
  );
}
