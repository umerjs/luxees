import { useState } from "react";
import AdminLayout from "@/layouts/AdminLayout";
import { ProtectedAdminRoute } from "@/components/admin/ProtectedAdminRoute";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  Mail, Send, Users, Search, History, BarChart3,
  CheckCircle2, XCircle, Clock, Loader2, Eye, Trash2,
  RefreshCw, AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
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
  const [selectedCampaign, setSelectedCampaign] = useState<EmailCampaign | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch subscribers
  const { data: subscribers, isLoading: loadingSubscribers } = useQuery({
    queryKey: ["newsletter-subscribers", searchQuery],
    queryFn: async () => {
      let query = supabase
        .from("newsletter_subscriptions")
        .select("*")
        .eq("status", "active");

      if (searchQuery) {
        query = query.ilike("email", `%${searchQuery}%`);
      }

      const { data, error } = await query.order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []).map(sub => ({
        id: sub.id,
        email: sub.email,
        subscribed: sub.status === 'active',
        created_at: sub.created_at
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
        .order("name", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  // Fetch campaign history
  const { data: campaigns, isLoading: loadingCampaigns, refetch: refetchCampaigns } = useQuery({
    queryKey: ["email-campaigns"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("email_campaigns")
        .select("*, email_campaign_stats(*)")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data || []).map((c: any) => {
        const stats = c.email_campaign_stats?.[0]; // Assuming 1:1 or taking first
        return {
          id: c.id,
          subject: c.subject,
          message: c.content,
          recipient_count: stats?.recipients_count || 0,
          sent_count: stats?.recipients_count || 0, // Fallback as we don't have explicit sent count yet
          failed_count: 0, // Not in schema yet
          status: c.status || 'draft',
          created_at: c.created_at,
          completed_at: stats?.send_date || null
        };
      }) as EmailCampaign[];
    },
  });

  // Calculate stats
  const totalSent = campaigns?.reduce((acc, c) => acc + (c.sent_count || 0), 0) || 0; // sent_count might not exist in types yet?
  const totalRecipients = campaigns?.reduce((acc, c) => acc + (c.recipient_count || 0), 0) || 0;
  const stats = {
    totalSubscribers: subscribers?.length || 0,
    totalCampaigns: campaigns?.length || 0,
    totalSent,
    successRate: totalRecipients > 0
      ? Math.round((totalSent / totalRecipients) * 100)
      : 0,
  };

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId);
    const template = templates?.find(t => t.id === templateId);
    if (template) {
      setSubject(template.subject);
      setMessage(template.html_content?.replace(/<[^>]*>/g, '') || ''); // Strip HTML for textarea
    }
  };

  // Send bulk email mutation
  const sendEmailMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("send-bulk-email", {
        body: { subject, message, templateId: selectedTemplate || undefined },
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast({
        title: "Campaign Sent!",
        description: `Successfully sent to ${data.sent_count} of ${data.total_subscribers} subscribers.`,
      });
      setSubject("");
      setMessage("");
      setSelectedTemplate("");
      queryClient.invalidateQueries({ queryKey: ["email-campaigns"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to send campaign",
        variant: "destructive",
      });
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20"><CheckCircle2 className="w-3 h-3 mr-1" /> Completed</Badge>;
      case 'failed':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" /> Failed</Badge>;
      case 'sending':
        return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20"><Loader2 className="w-3 h-3 mr-1 animate-spin" /> Sending</Badge>;
      default:
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" /> Pending</Badge>;
    }
  };

  return (
    <ProtectedAdminRoute>
      <AdminLayout>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent flex items-center gap-3">
              <Mail className="h-8 w-8 text-primary" />
              Email Marketing Hub
            </h1>
            <p className="text-muted-foreground mt-2">Send newsletters, manage subscribers, and track campaigns</p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <Card className="border-primary/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Subscribers</p>
                    <p className="text-2xl font-bold">{stats.totalSubscribers}</p>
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
                    <p className="text-2xl font-bold">{stats.totalSent.toLocaleString()}</p>
                  </div>
                  <Send className="h-8 w-8 text-primary/50" />
                </div>
              </CardContent>
            </Card>
            <Card className="border-primary/20">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Success Rate</p>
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
                      Compose and send emails to {subscribers?.length || 0} active subscribers
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Template (Optional)</label>
                      <Select value={selectedTemplate} onValueChange={handleTemplateSelect}>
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
                      <label className="text-sm font-medium">Subject Line</label>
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
                        disabled={sendEmailMutation.isPending || !subject || !message}
                        className="flex-1"
                      >
                        {sendEmailMutation.isPending ? (
                          <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending...</>
                        ) : (
                          <><Send className="h-4 w-4 mr-2" /> Send Campaign</>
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
                      <p>Keep subject lines under 50 characters for better open rates</p>
                    </div>
                    <div className="flex gap-3">
                      <CheckCircle2 className="h-5 w-5 text-green-500 shrink-0 mt-0.5" />
                      <p>Personalize when possible - use customer names and preferences</p>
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
                      <p>Emails are sent in batches of 50 to ensure deliverability</p>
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
                      <CardDescription>View past email campaigns and their performance</CardDescription>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => refetchCampaigns()}>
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
                      <p className="text-sm">Create your first campaign to get started!</p>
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
                              <h4 className="font-medium truncate">{campaign.subject}</h4>
                              {getStatusBadge(campaign.status)}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(campaign.created_at), "MMM d, yyyy 'at' h:mm a")}
                            </p>
                          </div>
                          <div className="flex items-center gap-6">
                            <div className="text-right">
                              <p className="font-medium text-green-600">{campaign.sent_count}</p>
                              <p className="text-xs text-muted-foreground">Sent</p>
                            </div>
                            {campaign.failed_count > 0 && (
                              <div className="text-right">
                                <p className="font-medium text-destructive">{campaign.failed_count}</p>
                                <p className="text-xs text-muted-foreground">Failed</p>
                              </div>
                            )}
                            <div className="text-right">
                              <p className="font-medium">{campaign.recipient_count}</p>
                              <p className="text-xs text-muted-foreground">Recipients</p>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedCampaign(campaign)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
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
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Newsletter Subscribers
                  </CardTitle>
                  <CardDescription>
                    {subscribers?.length || 0} active subscribers
                  </CardDescription>

                  <div className="relative mt-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </CardHeader>
                <CardContent>
                  {loadingSubscribers ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                      Loading...
                    </div>
                  ) : !subscribers?.length ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No subscribers found</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {subscribers.map((subscriber) => (
                        <div
                          key={subscriber.id}
                          className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-primary-foreground font-semibold">
                              {subscriber.email.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-medium">{subscriber.email}</p>
                              <p className="text-xs text-muted-foreground">
                                Subscribed {format(new Date(subscriber.created_at), "MMM d, yyyy")}
                              </p>
                            </div>
                          </div>
                          <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                            Active
                          </Badge>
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
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Email Preview</DialogTitle>
                <DialogDescription>
                  This is how your email will appear to subscribers
                </DialogDescription>
              </DialogHeader>
              <div className="border rounded-lg p-6 bg-muted/20">
                <div className="mb-4 pb-4 border-b">
                  <p className="text-sm text-muted-foreground">Subject:</p>
                  <p className="font-semibold">{subject}</p>
                </div>
                <div className="whitespace-pre-wrap">{message}</div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Campaign Details Dialog */}
          <Dialog open={!!selectedCampaign} onOpenChange={() => setSelectedCampaign(null)}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Campaign Details</DialogTitle>
              </DialogHeader>
              {selectedCampaign && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-lg">{selectedCampaign.subject}</h3>
                    {getStatusBadge(selectedCampaign.status)}
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="p-4 bg-muted/50 rounded-lg text-center">
                      <p className="text-2xl font-bold text-green-600">{selectedCampaign.sent_count}</p>
                      <p className="text-sm text-muted-foreground">Sent</p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg text-center">
                      <p className="text-2xl font-bold text-destructive">{selectedCampaign.failed_count}</p>
                      <p className="text-sm text-muted-foreground">Failed</p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-lg text-center">
                      <p className="text-2xl font-bold">{selectedCampaign.recipient_count}</p>
                      <p className="text-sm text-muted-foreground">Total</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Message:</p>
                    <div className="p-4 bg-muted/30 rounded-lg whitespace-pre-wrap text-sm">
                      {selectedCampaign.message}
                    </div>
                  </div>
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <p>Created: {format(new Date(selectedCampaign.created_at), "PPpp")}</p>
                    {selectedCampaign.completed_at && (
                      <p>Completed: {format(new Date(selectedCampaign.completed_at), "PPpp")}</p>
                    )}
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </main>
      </AdminLayout>
    </ProtectedAdminRoute>
  );
}
