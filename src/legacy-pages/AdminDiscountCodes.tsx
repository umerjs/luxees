"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/app/layouts/AdminLayout";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Card, CardContent } from "@/shared/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Badge } from "@/shared/ui/badge";
import {
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Tag,
  Percent,
  Ticket,
  TrendingUp,
  Clock,
  CheckCircle2,
  XCircle,
  Copy,
} from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { DiscountCodeDialog } from "@/features/admin/components/DiscountCodeDialog";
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
import { logger } from "@/shared/lib/logger";
import { motion } from "framer-motion";
import { formatCurrency } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui/skeleton";

// Match the actual database schema
interface DiscountCode {
  id: string;
  code: string;
  description: string | null;
  discount_type: string;
  discount_value: number;
  minimum_purchase: number | null;
  usage_limit: number | null;
  usage_count: number | null;
  valid_from: string;
  valid_until: string | null;
  active: boolean | null;
  applies_to: string | null;
  created_at: string | null;
  updated_at: string | null;
}

interface Stats {
  totalCodes: number;
  activeCodes: number;
  expiredCodes: number;
  totalUsage: number;
}

const AdminDiscountCodes = () => {
  const [discountCodes, setDiscountCodes] = useState<DiscountCode[]>([]);
  const [filteredCodes, setFilteredCodes] = useState<DiscountCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "expired" | "inactive"
  >("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCode, setSelectedCode] = useState<DiscountCode | undefined>();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [codeToDelete, setCodeToDelete] = useState<string | null>(null);
  const [stats, setStats] = useState<Stats>({
    totalCodes: 0,
    activeCodes: 0,
    expiredCodes: 0,
    totalUsage: 0,
  });

  useEffect(() => {
    fetchDiscountCodes();
  }, []);

  useEffect(() => {
    let filtered = discountCodes;

    if (searchTerm) {
      filtered = filtered.filter(
        (code) =>
          code.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
          code.description?.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((code) => {
        const expired =
          code.valid_until && new Date(code.valid_until) < new Date();
        const limitReached =
          code.usage_limit &&
          code.usage_count &&
          code.usage_count >= code.usage_limit;

        if (statusFilter === "active")
          return code.active && !expired && !limitReached;
        if (statusFilter === "expired") return expired || limitReached;
        if (statusFilter === "inactive") return !code.active;
        return true;
      });
    }

    setFilteredCodes(filtered);
  }, [searchTerm, statusFilter, discountCodes]);

  const fetchDiscountCodes = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("discount_codes")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;
      const codes = (data || []) as DiscountCode[];
      setDiscountCodes(codes);
      setFilteredCodes(codes);

      // Calculate stats
      const now = new Date();
      const activeCodes = codes.filter((c) => {
        const expired = c.valid_until && new Date(c.valid_until) < now;
        const limitReached =
          c.usage_limit && c.usage_count && c.usage_count >= c.usage_limit;
        return c.active && !expired && !limitReached;
      });
      const expiredCodes = codes.filter((c) => {
        const expired = c.valid_until && new Date(c.valid_until) < now;
        const limitReached =
          c.usage_limit && c.usage_count && c.usage_count >= c.usage_limit;
        return expired || limitReached;
      });
      const totalUsage = codes.reduce(
        (sum, c) => sum + (c.usage_count || 0),
        0,
      );

      setStats({
        totalCodes: codes.length,
        activeCodes: activeCodes.length,
        expiredCodes: expiredCodes.length,
        totalUsage,
      });
    } catch (error) {
      logger.error("Error fetching discount codes", error);
      toast.error("Failed to load discount codes");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (code: DiscountCode) => {
    setSelectedCode(code);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedCode(undefined);
    setDialogOpen(true);
  };

  const handleDeleteClick = (id: string) => {
    setCodeToDelete(id);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!codeToDelete) return;

    try {
      const { error } = await supabase
        .from("discount_codes")
        .delete()
        .eq("id", codeToDelete);

      if (error) throw error;

      toast.success("Discount code deleted successfully");
      fetchDiscountCodes();
    } catch (error) {
      logger.error("Error deleting discount code", error);
      toast.error("Failed to delete discount code");
    } finally {
      setDeleteDialogOpen(false);
      setCodeToDelete(null);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`Copied "${code}" to clipboard`);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Never";
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const isExpired = (validUntil: string | null) => {
    if (!validUntil) return false;
    return new Date(validUntil) < new Date();
  };

  const getStatusBadge = (code: DiscountCode) => {
    if (!code.active) {
      return (
        <Badge
          variant="secondary"
          className="bg-secondary text-muted-foreground dark:text-muted-foreground"
        >
          <XCircle className="h-3 w-3 mr-1" />
          Inactive
        </Badge>
      );
    }
    if (isExpired(code.valid_until)) {
      return (
        <Badge
          variant="destructive"
          className="bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-0"
        >
          <Clock className="h-3 w-3 mr-1" />
          Expired
        </Badge>
      );
    }
    if (
      code.usage_limit &&
      code.usage_count &&
      code.usage_count >= code.usage_limit
    ) {
      return (
        <Badge
          variant="destructive"
          className="bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 border-0"
        >
          <TrendingUp className="h-3 w-3 mr-1" />
          Limit Reached
        </Badge>
      );
    }
    return (
      <Badge className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border-0">
        <CheckCircle2 className="h-3 w-3 mr-1" />
        Active
      </Badge>
    );
  };

  const StatCard = ({
    title,
    value,
    icon: Icon,
    gradient,
    delay,
  }: {
    title: string;
    value: number;
    icon: React.ElementType;
    gradient: string;
    delay: number;
  }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
    >
      <Card
        className={`relative overflow-hidden border-0 shadow-lg ${gradient} text-white`}
      >
        <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-12 translate-x-12" />
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white/80">{title}</p>
              {loading ? (
                <Skeleton className="h-8 w-16 bg-white/20 mt-1" />
              ) : (
                <p className="text-3xl font-bold">{value}</p>
              )}
            </div>
            <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
              <Icon className="h-6 w-6 text-white" />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  // Map selectedCode to the format expected by DiscountCodeDialog
  const dialogCode = selectedCode
    ? {
        id: selectedCode.id,
        code: selectedCode.code,
        discount_type: selectedCode.discount_type as "percentage" | "fixed",
        discount_value: selectedCode.discount_value,
        minimum_purchase: selectedCode.minimum_purchase || undefined,
        usage_limit: selectedCode.usage_limit || undefined,
        valid_from: selectedCode.valid_from,
        valid_until: selectedCode.valid_until || undefined,
        active: selectedCode.active ?? true,
        description: selectedCode.description || undefined,
      }
    : undefined;

  return (
    <AdminLayout>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground dark:text-white flex items-center gap-4">
              <div className="p-3 bg-linear-to-br from-amber-500 via-orange-500 to-rose-500 rounded-2xl shadow-lg shadow-amber-500/30">
                <Percent className="h-7 w-7 text-white" />
              </div>
              Promo Codes
            </h1>
            <p className="text-muted-foreground mt-2 text-lg">
              Create and manage discount codes & vouchers
            </p>
          </div>
          <Button
            onClick={handleCreate}
            className="bg-linear-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-lg shadow-amber-500/25 border-0"
          >
            <Plus className="mr-2 h-4 w-4" />
            Create New Code
          </Button>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            title="Total Codes"
            value={stats.totalCodes}
            icon={Tag}
            gradient="bg-linear-to-br from-amber-500 to-orange-600"
            delay={0.1}
          />
          <StatCard
            title="Active Codes"
            value={stats.activeCodes}
            icon={CheckCircle2}
            gradient="bg-linear-to-br from-emerald-500 to-green-600"
            delay={0.2}
          />
          <StatCard
            title="Expired/Used"
            value={stats.expiredCodes}
            icon={Clock}
            gradient="bg-linear-to-br from-amber-500 to-orange-600"
            delay={0.3}
          />
          <StatCard
            title="Total Redemptions"
            value={stats.totalUsage}
            icon={TrendingUp}
            gradient="bg-linear-to-br from-rose-500 to-pink-600"
            delay={0.4}
          />
        </div>

        {/* Search and Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="mb-6 bg-card border-border dark:border-border shadow-sm">
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <SearchInput
                  placeholder="Search by code..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onClear={() => setSearchTerm("")}
                  containerClassName="flex-1"
                />
                <div className="flex gap-2">
                  {(["all", "active", "expired", "inactive"] as const).map(
                    (status) => (
                      <Button
                        key={status}
                        variant={
                          statusFilter === status ? "default" : "outline"
                        }
                        size="sm"
                        onClick={() => setStatusFilter(status)}
                        className={
                          statusFilter === status
                            ? "bg-linear-to-r from-amber-500 to-orange-600 text-white border-0"
                            : "border-border dark:border-border"
                        }
                      >
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </Button>
                    ),
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          {loading ? (
            <Card className="bg-card border-border dark:border-border">
              <CardContent className="p-8 space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </CardContent>
            </Card>
          ) : filteredCodes.length === 0 ? (
            <Card className="bg-card border-border dark:border-border">
              <CardContent className="text-center py-16">
                <div className="mx-auto w-16 h-16 bg-linear-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 rounded-2xl flex items-center justify-center mb-4">
                  <Ticket className="h-8 w-8 text-amber-500" />
                </div>
                <h3 className="text-xl font-semibold text-foreground dark:text-white mb-2">
                  No promo codes found
                </h3>
                <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                  {searchTerm || statusFilter !== "all"
                    ? "Try adjusting your search or filters"
                    : "Create your first promo code to offer discounts to your customers"}
                </p>
                {!searchTerm && statusFilter === "all" && (
                  <Button
                    onClick={handleCreate}
                    className="bg-linear-to-r from-amber-500 to-orange-600 text-white"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Create Your First Code
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="overflow-hidden bg-card border-border dark:border-border shadow-sm">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-secondary/50 hover:bg-muted dark:hover:bg-accent/50">
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                        Code
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                        Discount
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                        Min. Purchase
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                        Usage
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                        Valid Until
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                        Status
                      </TableHead>
                      <TableHead className="text-right font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCodes.map((code, index) => (
                      <motion.tr
                        key={code.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className="border-t border-border dark:border-border hover:bg-muted dark:hover:bg-accent/30"
                      >
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-linear-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30">
                              <Ticket className="h-4 w-4 text-amber-500" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <code className="font-mono font-bold text-foreground dark:text-white bg-secondary px-2 py-0.5 rounded">
                                  {code.code}
                                </code>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-muted-foreground hover:text-amber-500"
                                  onClick={() => handleCopyCode(code.code)}
                                >
                                  <Copy className="h-3 w-3" />
                                </Button>
                              </div>
                              {code.description && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  {code.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-semibold">
                            {code.discount_type === "percentage"
                              ? `${code.discount_value}%`
                              : formatCurrency(code.discount_value)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {code.minimum_purchase
                            ? formatCurrency(code.minimum_purchase)
                            : "None"}
                        </TableCell>
                        <TableCell>
                          <span className="text-muted-foreground dark:text-muted-foreground">
                            {code.usage_count || 0}
                            {code.usage_limit && ` / ${code.usage_limit}`}
                          </span>
                        </TableCell>
                        <TableCell>{formatDate(code.valid_until)}</TableCell>
                        <TableCell>{getStatusBadge(code)}</TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleEdit(code)}
                              >
                                <Edit className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDeleteClick(code.id)}
                                className="text-destructive"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          )}
        </motion.div>

        {/* Dialog */}
        <DiscountCodeDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          discountCode={dialogCode}
          onSuccess={fetchDiscountCodes}
        />

        {/* Delete Confirmation */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Discount Code</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this discount code? This action
                cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </AdminLayout>
  );
};

export default AdminDiscountCodes;
