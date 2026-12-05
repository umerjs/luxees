"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Textarea } from "@/shared/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  FileText,
  HelpCircle,
  Briefcase,
  Plus,
  RefreshCw,
  Edit,
  Eye,
  Loader2,
  CheckCircle,
  Clock,
  Globe,
  EyeOff,
} from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { format } from "date-fns";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { getErrorMessage } from "@/shared/lib/utils";
import type { Database } from "@/shared/lib/supabase/types";

interface BlogPost {
  id: string;
  title: string;
  slug: string;
  published: boolean;
  created_at: string;
  updated_at: string | null;
  excerpt: string | null;
}

type FAQ = Database["public"]["Tables"]["faq_items"]["Row"];

interface JobPosting {
  id: string;
  title: string;
  department: string;
  type: string;
  active: boolean;
  created_at: string;
}

const ContentCreatorDashboard = () => {
  const [activeTab, setActiveTab] = useState("blog");

  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [editingFaq, setEditingFaq] = useState<FAQ | null>(null);
  const [faqQuestion, setFaqQuestion] = useState("");
  const [faqAnswer, setFaqAnswer] = useState("");
  const [faqCategory, setFaqCategory] = useState("");
  const [savingFaq, setSavingFaq] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [blogsRes, faqsRes, jobsRes] = await Promise.all([
        supabase
          .from("blog_posts")
          .select("id, title, slug, published, created_at, updated_at, excerpt")
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("faq_items")
          .select("id, question, answer, category_id, sort_order")
          .order("sort_order", { ascending: true })
          .limit(100),
        supabase
          .from("job_postings")
          .select("id, title, department, type, active, created_at")
          .order("created_at", { ascending: false })
          .limit(50),
      ]);

      if (blogsRes.error) throw blogsRes.error;
      if (faqsRes.error) throw faqsRes.error;
      if (jobsRes.error) throw jobsRes.error;

      setBlogs(blogsRes.data || []);
      setFaqs((faqsRes.data as FAQ[]) || []);
      setJobs((jobsRes.data as unknown as JobPosting[]) || []);
    } catch (error) {
      toast.error("Failed to load content: " + getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const toggleBlogPublish = async (post: BlogPost) => {
    try {
      const { error } = await supabase
        .from("blog_posts")
        .update({ published: !post.published })
        .eq("id", post.id);

      if (error) throw error;
      toast.success(post.published ? "Post unpublished" : "Post published");
      fetchAll();
    } catch (error) {
      toast.error("Failed: " + getErrorMessage(error));
    }
  };

  const toggleJobActive = async (job: JobPosting) => {
    try {
      const { error } = await supabase
        .from("job_postings")
        .update({ active: !job.active })
        .eq("id", job.id);

      if (error) throw error;
      toast.success(job.active ? "Job deactivated" : "Job activated");
      fetchAll();
    } catch (error) {
      toast.error("Failed: " + getErrorMessage(error));
    }
  };

  const openFaqEditor = (faq: FAQ | null) => {
    setEditingFaq(faq);
    setFaqQuestion(faq?.question || "");
    setFaqAnswer(faq?.answer || "");
    setFaqCategory(faq?.category_id || "");
  };

  const getNextSortOrder = async () => {
    const { count } = await supabase
      .from("faq_items")
      .select("*", { count: "exact", head: true });
    return (count || 0) + 1;
  };

  const handleSaveFaq = async () => {
    if (!faqQuestion.trim() || !faqAnswer.trim()) {
      toast.error("Question and answer are required");
      return;
    }
    setSavingFaq(true);
    try {
      if (editingFaq?.id) {
        const { error } = await supabase
          .from("faq_items")
          .update({
            question: faqQuestion,
            answer: faqAnswer,
            category_id: faqCategory || null,
          })
          .eq("id", editingFaq.id);
        if (error) throw error;
        toast.success("FAQ updated");
      } else {
        const sortOrder = await getNextSortOrder();
        const { error } = await supabase.from("faq_items").insert({
          question: faqQuestion,
          answer: faqAnswer,
          category_id: faqCategory || null,
          sort_order: sortOrder,
        });
        if (error) throw error;
        toast.success("FAQ created");
      }
      setEditingFaq(null);
      fetchAll();
    } catch (error) {
      toast.error("Save failed: " + getErrorMessage(error));
    } finally {
      setSavingFaq(false);
    }
  };

  const publishedCount = blogs.filter((b) => b.published).length;
  const draftCount = blogs.filter((b) => !b.published).length;
  const activeJobsCount = jobs.filter((j) => j.active).length;

  const filteredBlogs = blogs.filter(
    (b) =>
      !search ||
      b.title.toLowerCase().includes(search.toLowerCase()) ||
      b.excerpt?.toLowerCase().includes(search.toLowerCase()),
  );
  const filteredFaqs = faqs.filter(
    (f) =>
      !search ||
      f.question.toLowerCase().includes(search.toLowerCase()) ||
      (f.category_id || "").toLowerCase().includes(search.toLowerCase()),
  );
  const filteredJobs = jobs.filter(
    (j) =>
      !search ||
      j.title.toLowerCase().includes(search.toLowerCase()) ||
      (j.department || "").toLowerCase().includes(search.toLowerCase()),
  );

  if (loading) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-4 md:p-8 max-w-7xl mx-auto space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Content Creator</h1>
          <p className="text-muted-foreground mt-1">
            Manage blog posts, FAQs, and job listings
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={fetchAll}
          className="rounded-xl"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {
            label: "Published Posts",
            value: publishedCount,
            icon: Globe,
            color: "text-emerald-700",
            bg: "bg-emerald-500/10",
          },
          {
            label: "Drafts",
            value: draftCount,
            icon: Clock,
            color: "text-amber-700",
            bg: "bg-amber-500/10",
          },
          {
            label: "FAQs",
            value: faqs.length,
            icon: HelpCircle,
            color: "text-foreground",
            bg: "bg-muted",
          },
          {
            label: "Active Jobs",
            value: activeJobsCount,
            icon: Briefcase,
            color: "text-amber-700",
            bg: "bg-amber-500/10",
          },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <div
                className={`w-9 h-9 rounded-xl ${stat.bg} flex items-center justify-center mb-3`}
              >
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {stat.label}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <TabsList>
            <TabsTrigger value="blog" className="gap-1.5">
              <FileText className="h-4 w-4" /> Blog ({blogs.length})
            </TabsTrigger>
            <TabsTrigger value="faq" className="gap-1.5">
              <HelpCircle className="h-4 w-4" /> FAQs ({faqs.length})
            </TabsTrigger>
            <TabsTrigger value="jobs" className="gap-1.5">
              <Briefcase className="h-4 w-4" /> Jobs ({jobs.length})
            </TabsTrigger>
          </TabsList>
          <div className="flex gap-2">
            <SearchInput
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch("")}
              containerClassName="w-48"
            />
            {activeTab === "faq" && (
              <Button
                size="sm"
                className="bg-amber-600 hover:bg-amber-700 text-white gap-1"
                onClick={() => openFaqEditor(null)}
              >
                <Plus className="h-4 w-4" /> Add FAQ
              </Button>
            )}
          </div>
        </div>

        {/* Blog Tab */}
        <TabsContent value="blog" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {filteredBlogs.length > 0 ? (
                  filteredBlogs.map((post) => (
                    <div
                      key={post.id}
                      className="flex items-start justify-between gap-4 p-4 hover:bg-muted/30 transition-colors"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`p-2 rounded-lg shrink-0 ${
                            post.published
                              ? "bg-emerald-500/10"
                              : "bg-secondary"
                          }`}
                        >
                          {post.published ? (
                            <Globe className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Clock className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">
                            {post.title}
                          </p>
                          {post.excerpt && (
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                              {post.excerpt}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(post.created_at), "MMM dd, yyyy")}
                            {post.updated_at &&
                              ` · Updated ${format(new Date(post.updated_at), "MMM dd")}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          variant={post.published ? "default" : "secondary"}
                          className={
                            post.published
                              ? "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/10 border-0"
                              : ""
                          }
                        >
                          {post.published ? "Published" : "Draft"}
                        </Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 px-2.5"
                          onClick={() => toggleBlogPublish(post)}
                        >
                          {post.published ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5 mr-1" /> Unpublish
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5 mr-1" /> Publish
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-16 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-3 opacity-20" />
                    <p>No blog posts found</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* FAQ Tab */}
        <TabsContent value="faq" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {filteredFaqs.length > 0 ? (
                  filteredFaqs.map((faq) => (
                    <div
                      key={faq.id}
                      className="flex items-start justify-between gap-4 p-4 hover:bg-muted/30 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-sm">{faq.question}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                          {faq.answer}
                        </p>
                        {faq.category_id && (
                          <Badge
                            variant="outline"
                            className="mt-1.5 text-xs capitalize"
                          >
                            {faq.category_id}
                          </Badge>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 shrink-0"
                        onClick={() => openFaqEditor(faq)}
                      >
                        <Edit className="h-3.5 w-3.5 mr-1" /> Edit
                      </Button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-16 text-muted-foreground">
                    <HelpCircle className="h-12 w-12 mx-auto mb-3 opacity-20" />
                    <p>No FAQs found</p>
                    <Button
                      size="sm"
                      className="mt-4 bg-amber-600 hover:bg-amber-700 text-white"
                      onClick={() => openFaqEditor(null)}
                    >
                      <Plus className="h-4 w-4 mr-1" /> Add First FAQ
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Jobs Tab */}
        <TabsContent value="jobs" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Position</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Posted</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredJobs.length > 0 ? (
                      filteredJobs.map((job) => (
                        <TableRow key={job.id}>
                          <TableCell className="font-medium">
                            {job.title}
                          </TableCell>
                          <TableCell className="text-muted-foreground capitalize">
                            {job.department || "—"}
                          </TableCell>
                          <TableCell className="capitalize text-muted-foreground text-sm">
                            {job.type || "—"}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">
                            {format(new Date(job.created_at), "MMM dd, yyyy")}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={job.active ? "default" : "secondary"}
                              className={
                                job.active
                                  ? "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/10 border-0"
                                  : ""
                              }
                            >
                              {job.active ? (
                                <>
                                  <CheckCircle className="h-3 w-3 mr-1" />{" "}
                                  Active
                                </>
                              ) : (
                                "Closed"
                              )}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8"
                              onClick={() => toggleJobActive(job)}
                            >
                              {job.active ? (
                                <>
                                  <EyeOff className="h-3.5 w-3.5 mr-1" /> Close
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3.5 w-3.5 mr-1" /> Reopen
                                </>
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={6}
                          className="text-center py-12 text-muted-foreground"
                        >
                          <Briefcase className="h-10 w-10 mx-auto mb-2 opacity-20" />
                          No job postings found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* FAQ Edit/Create Dialog */}
      <Dialog open={!!editingFaq} onOpenChange={() => setEditingFaq(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingFaq?.id ? "Edit FAQ" : "New FAQ"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Question</Label>
              <Input
                placeholder="What is the return policy?"
                value={faqQuestion}
                onChange={(e) => setFaqQuestion(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Answer</Label>
              <Textarea
                placeholder="You can return items within 30 days..."
                rows={4}
                value={faqAnswer}
                onChange={(e) => setFaqAnswer(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Category (optional)</Label>
              <Input
                placeholder="e.g. Returns, Shipping, Account"
                value={faqCategory}
                onChange={(e) => setFaqCategory(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingFaq(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveFaq}
              disabled={savingFaq}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              {savingFaq && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save FAQ
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default ContentCreatorDashboard;
