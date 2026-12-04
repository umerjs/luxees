"use client";

import { useState } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { Badge } from "@/shared/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  Mail,
  Send,
  Users,
  History,
  BarChart3,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Eye,
  Trash2,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { toast } from "sonner";
import { format } from "date-fns";

interface EmailCampaign {
  id: string;
  subject: string;
  message: string;
  recipient_count: number;
  sent_count: number;
  failed_count: number;
  status: string;
  created_at: string;
  completed_at: string | null;
}

interface Subscriber {
  id: string;
  email: string;
  subscribed: boolean;
  created_at: string;
}

export default function AdminEmails() {
  const [searchQuery, setSearchQuery] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("");
  const [previewOpen, setPreviewOpen] = useState(false);

  const queryClient = useQueryClient();

  // Fetch subscribers from newsletter_subscribers table (correct table name)
  const { data: subscribers, isLoading: loadingSubscribers } = useQuery({
    queryKey: ["newsletter-subscribers", searchQuery],
    queryFn: async () => {
      let query = supabase
        .from("newsletter_subscribers")
        .select("*")
        .eq("subscribed", true);

      if (searchQuery) {
        query = query.ilike("email", `%${searchQuery}%`);
      }

      const { data, error } = await query
        .order("created_at", {
          ascending: false,
        })
        .limit(500);
      if (error) throw error;
      return (data || []).map((sub) => ({
        id: sub.id,
        email: sub.email,
        subscribed: sub.subscribed ?? true,
        created_at: sub.created_at || new Date().toISOString(),
      })) as Subscriber[];
    },
  });

  // Fetch templates
  const { data: templates } = useQuery({
    queryKey: ["email-templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("email_templates")
        .select("*")
        .order("name", { ascending: true })
        .limit(200);
      if (error) throw error;
      return data;
    },
  });

  // Fetch campaign history from email_campaigns table
  const {
    data: campaigns,
    isLoading: loadingCampaigns,
    refetch: refetchCampaigns,
  } = useQuery({
    queryKey: ["email-campaigns"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("email_campaigns")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data || []).map((c) => ({
        id: c.id,
        subject: c.subject,
        message: c.message,
        recipient_count: c.recipient_count || 0,
        sent_count: c.sent_count || 0,
        failed_count: c.failed_count || 0,
        status: c.status || "pending",
        created_at: c.created_at,
        completed_at: c.completed_at || null,
      })) as EmailCampaign[];
    },
  });

  // Calculate stats
  const totalSent =
    campaigns?.reduce((acc, c) => acc + (c.sent_count || 0), 0) || 0;
  const totalRecipients =
    campaigns?.reduce((acc, c) => acc + (c.recipient_count || 0), 0) || 0;
  const stats = {
    totalSubscribers: subscribers?.length || 0,
    totalCampaigns: campaigns?.length || 0,
    totalSent,
    successRate:
      totalRecipients > 0 ? Math.round((totalSent / totalRecipients) * 100) : 0,
  };

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = templates?.find((t) => t.id === templateId);
    if (template) {
      setSubject(template.subject);
      setMessage(template.body?.replace(/<[^>]*>/g, "") || "");
    }
  };

  // Send bulk email mutation
  const sendEmailMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke(
        "send-bulk-email",
        {
          body: { subject, message, templateId: selectedTemplate || undefined },
        },
      );

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast("Campaign Sent!", {
        description: `Successfully sent to ${data?.sent_count || 0} of ${data?.total_subscribers || 0} subscribers.`,
      });
      setSubject("");
      setMessage("");
      setSelectedTemplate("");
      queryClient.invalidateQueries({ queryKey: ["email-campaigns"] });
    },
    onError: (error) => {
      toast.error("Error", {
        description:
          error instanceof Error ? error.message : "Failed to send campaign",
      });
    },
  });

  // Delete subscriber mutation
  const deleteSubscriberMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("newsletter_subscribers")
        .update({ subscribed: false })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["newsletter-subscribers"] });
      toast("Subscriber removed");
    },
    onError: () => {
      toast.error("Error", { description: "Failed to remove subscriber" });
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return (
          <Badge className="bg-green-500/10 text-green-500 border-green-500/20">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Completed
          </Badge>
        );
      case "failed":
        return (
          <Badge variant="destructive">
            <XCircle className="w-3 h-3 mr-1" /> Failed
          </Badge>
        );
      case "sending":
        return (
          <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20">
            <Loader2 className="w-3 h-3 mr-1 animate-spin" /> Sending
          </Badge>
        );
      default:
        return (
          <Badge variant="secondary">
            <Clock className="w-3 h-3 mr-1" /> Pending
          </Badge>
        );
    }
  };

  return (
    <RouteGuard requiredRole="admin">
      <AdminLayout>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent flex items-center gap-3">
              <Mail className="h-8 w-8 text-primary" />
              Email Marketing Hub
            </h1>
            <p className="text-muted-foreground mt-2">
              Send newsletters, manage subscribers, and track campaigns
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card className="border-primary/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Subscribers</p>
                    <p className="text-2xl font-bold">
                      {stats.totalSubscribers}
                    </p>
                  </div>
                  <Users className="h-8 w-8 text-primary/50" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-primary/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Campaigns</p>
                    <p className="text-2xl font-bold">{stats.totalCampaigns}</p>
                  </div>
                  <History className="h-8 w-8 text-primary/50" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-primary/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Emails Sent</p>
                    <p className="text-2xl font-bold">
                      {stats.totalSent.toLocaleString()}
                    </p>
                  </div>
                  <Send className="h-8 w-8 text-primary/50" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-primary/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Success Rate
                    </p>
                    <p className="text-2xl font-bold">{stats.successRate}%</p>
                  </div>
                  <BarChart3 className="h-8 w-8 text-primary/50" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="compose" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3 max-w-lg">
              <TabsTrigger value="compose">Compose</TabsTrigger>
              <TabsTrigger value="history">Campaign History</TabsTrigger>
              <TabsTrigger value="subscribers">Subscribers</TabsTrigger>
            </TabsList>

            {/* Compose Tab */}
            <TabsContent value="compose">
              <div className="grid lg:grid-cols-2 gap-6">
                <Card className="border-primary/20 shadow-lg">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Send className="h-5 w-5" />
                      New Campaign
                    </CardTitle>
                    <CardDescription>
                      Compose and send emails to {subscribers?.length || 0}{" "}
                      active subscribers
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Template (Optional)
                      </label>
                      <Select
                        value={selectedTemplate}
                        onValueChange={handleTemplateSelect}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a template or write from scratch" />
                        </SelectTrigger>
                        <SelectContent>
                          {templates?.map((template) => (
                            <SelectItem key={template.id} value={template.id}>
                              {template.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Subject Line
                      </label>
                      <Input
                        placeholder="Enter a compelling subject line..."
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Message</label>
                      <Textarea
                        placeholder="Write your email message here..."
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        rows={12}
                        className="resize-none"
                      />
                    </div>

                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => setPreviewOpen(true)}
                        disabled={!subject || !message}
                        className="flex-1"
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        Preview
                      </Button>
                      <Button
                        onClick={() => sendEmailMutation.mutate()}
                        disabled={
                          sendEmailMutation.isPending || !subject || !message
                        }
                        className="flex-1"
                      >
                        {sendEmailMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />{" "}
                            Sending...
                          </>
                        ) : (
                          <>
                            <Send className="h-4 w-4 mr-2" /> Send Campaign
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Tips Card */}
                <Card className="border-primary/20 h-fit">
                  <CardHeader>
                    <CardTitle className="text-lg">Email Tips</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 text-sm text-muted-foreground">
                    <div className="flex gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <p>
                        Keep subject lines under 50 characters for better open
                        rates
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <p>
                        Personalize when possible - use customer names and
                        preferences
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <p>Include a clear call-to-action in every email</p>
                    </div>
                    <div className="flex gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <p>Test your emails before sending to the full list</p>
                    </div>
                    <div className="flex gap-3">
                      <AlertCircle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                      <p>
                        Emails are sent in batches of 50 to ensure
                        deliverability
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Campaign History Tab */}
            <TabsContent value="history">
              <Card className="border-primary/20 shadow-lg">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <History className="h-5 w-5" />
                        Campaign History
                      </CardTitle>
                      <CardDescription>
                        View past email campaigns and their performance
                      </CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => refetchCampaigns()}
                    >
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Refresh
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {loadingCampaigns ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                      Loading campaigns...
                    </div>
                  ) : !campaigns?.length ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No campaigns sent yet</p>
                      <p className="text-sm">
                        Create your first campaign to get started!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {campaigns.map((campaign) => (
                        <div
                          key={campaign.id}
                          className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-1">
                              <h4 className="font-medium truncate">
                                {campaign.subject}
                              </h4>
                              {getStatusBadge(campaign.status)}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {format(
                                new Date(campaign.created_at),
                                "MMM d, yyyy 'at' h:mm a",
                              )}
                            </p>
                          </div>
                          <div className="flex items-center gap-6">
                            <div className="text-right">
                              <p className="font-medium text-green-600">
                                {campaign.sent_count}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Sent
                              </p>
                            </div>
                            {campaign.failed_count > 0 && (
                              <div className="text-right">
                                <p className="font-medium text-destructive">
                                  {campaign.failed_count}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Failed
                                </p>
                              </div>
                            )}
                            <div className="text-right">
                              <p className="font-medium">
                                {campaign.recipient_count}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Total
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Subscribers Tab */}
            <TabsContent value="subscribers">
              <Card className="border-primary/20 shadow-lg">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Newsletter Subscribers
                      </CardTitle>
                      <CardDescription>
                        {subscribers?.length || 0} active subscribers
                      </CardDescription>
                    </div>
                    <SearchInput
                      placeholder="Search by email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onClear={() => setSearchQuery("")}
                      containerClassName="max-w-[250px]"
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  {loadingSubscribers ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                      Loading subscribers...
                    </div>
                  ) : !subscribers?.length ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No subscribers yet</p>
                      <p className="text-sm">
                        Subscribers will appear here when they sign up
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {subscribers.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                              <Mail className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{sub.email}</p>
                              <p className="text-xs text-muted-foreground">
                                Joined{" "}
                                {format(
                                  new Date(sub.created_at),
                                  "MMM d, yyyy",
                                )}
                              </p>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() =>
                              deleteSubscriberMutation.mutate(sub.id)
                            }
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Preview Dialog */}
          <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Email Preview</DialogTitle>
              </DialogHeader>
              <div className="border rounded-lg p-6 bg-white">
                <div className="border-b pb-4 mb-4">
                  <p className="text-sm text-muted-foreground">Subject:</p>
                  <p className="font-semibold">{subject}</p>
                </div>
                <div className="whitespace-pre-wrap">{message}</div>
              </div>
            </DialogContent>
          </Dialog>
        </main>
      </AdminLayout>
    </RouteGuard>
  );
}
