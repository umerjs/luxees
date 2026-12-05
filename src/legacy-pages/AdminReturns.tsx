"use client";

import { useState } from "react";
import AdminLayout from "@/app/layouts/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabaseExtended as supabase } from "@/shared/lib/supabase/client";
import { Skeleton } from "@/shared/ui/skeleton";
import { Badge } from "@/shared/ui/badge";
import { format } from "date-fns";
import { formatCurrency } from "@/shared/lib/utils";
import { Eye, Check, X, RefreshCw } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Textarea } from "@/shared/ui/textarea";
import { toast } from "sonner";
import { logger } from "@/shared/lib/logger";

import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui/breadcrumb";
import Link from "next/link";
import type { Database } from "@/shared/lib/supabase/types";

type ReturnWithDetails =
  Database["public"]["Tables"]["return_requests"]["Row"] & {
    return_items?: Array<{
      id: string;
      quantity: number;
      order_items?: { product_name: string; price: number } | null;
    }>;
    order?: {
      order_number: string;
      total_amount: number;
      user_id: string;
      profile: { id: string; email: string; full_name: string } | null;
    };
  };

const AdminReturns = () => {
  const [selectedReturn, setSelectedReturn] =
    useState<ReturnWithDetails | null>(null);
  const [returnDialogOpen, setReturnDialogOpen] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const queryClient = useQueryClient();

  // Fetch all return requests
  const { data: returns, isLoading } = useQuery({
    queryKey: ["admin-returns"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("return_requests")
        .select(
          `
          *,
          return_items (
            id,
            quantity,
            order_items (
              product_name,
              price
            )
          ),
          orders!return_requests_order_id_fkey (
            order_number,
            total_amount,
            user_id
          )
        `,
        )
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;

      const userIds = [
        ...new Set(data.map((r) => r.orders?.user_id).filter(Boolean)),
      ];
      let profileMap = new Map();
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, email, full_name")
          .in("id", userIds);
        profileMap = new Map(profiles?.map((p) => [p.id, p]) ?? []);
      }

      return data.map((r) => ({
        ...r,
        order: {
          ...r.orders,
          profile: profileMap.get(r.orders?.user_id) ?? null,
        },
        orders: undefined,
      }));
    },
  });

  // Update return status mutation
  const updateReturnMutation = useMutation({
    mutationFn: async ({
      returnId,
      status,
      notes,
      refund,
      orderId,
    }: {
      returnId: string;
      status: string;
      notes: string;
      refund: string;
      orderId: string;
    }) => {
      const updateData: Database["public"]["Tables"]["return_requests"]["Update"] =
        {
          status,
          admin_notes: notes,
          updated_at: new Date().toISOString(),
        };

      if (refund) {
        updateData.refund_amount = parseFloat(refund);
      }

      const { error } = await supabase
        .from("return_requests")
        .update(updateData)
        .eq("id", returnId);

      if (error) throw error;

      // Trigger email notification if status is approved or rejected
      if (status === "approved" || status === "rejected") {
        const type =
          status === "approved" ? "return_approved" : "return_rejected";
        try {
          await supabase.functions.invoke("send-order-confirmation", {
            body: {
              type,
              order_id: orderId,
              adminNotes: notes,
            },
          });
        } catch {
          logger.warn("Failed to send return notification email");
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-returns"] });
      toast.success("Return request updated successfully");
      setReturnDialogOpen(false);
      setAdminNotes("");
      setRefundAmount("");
    },
    onError: (error) => {
      logger.error("Error updating return", error);
      toast.error("Failed to update return request");
    },
  });

  // Complete return and restock mutation
  const completeReturnMutation = useMutation({
    mutationFn: async ({
      returnId,
      orderId,
      refundAmount: refund,
    }: {
      returnId: string;
      orderId: string;
      refundAmount?: string;
    }) => {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Not authenticated");

      // Update refund amount separately
      if (refund) {
        const { error: refundError } = await supabase
          .from("return_requests")
          .update({ refund_amount: parseFloat(refund) })
          .eq("id", returnId);
        if (refundError) throw refundError;
      }

      // Atomically complete return and restock inventory
      const { error: rpcError } = await supabase.rpc(
        "complete_return_and_restock",
        {
          p_return_id: returnId,
          p_admin_id: userData.user.id,
        },
      );
      if (rpcError) throw rpcError;

      // Trigger completion email
      await supabase.functions.invoke("send-order-confirmation", {
        body: {
          type: "return_completed",
          order_id: orderId,
          refundAmount: refund ? formatCurrency(parseFloat(refund)) : undefined,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-returns"] });
      toast.success("Return completed successfully");
      setReturnDialogOpen(false);
    },
    onError: (error) => {
      logger.error("Error completing return", error);
      toast.error("Failed to complete return");
    },
  });

  const handleViewReturn = (returnRequest: ReturnWithDetails) => {
    setSelectedReturn(returnRequest);
    setAdminNotes(returnRequest.admin_notes || "");
    setRefundAmount(returnRequest.refund_amount?.toString() || "");
    setReturnDialogOpen(true);
  };

  const handleApprove = () => {
    if (!selectedReturn) return;
    updateReturnMutation.mutate({
      returnId: selectedReturn.id,
      status: "approved",
      notes: adminNotes,
      refund: refundAmount,
      orderId: selectedReturn.order_id,
    });
  };

  const handleReject = () => {
    if (!selectedReturn) return;
    updateReturnMutation.mutate({
      returnId: selectedReturn.id,
      status: "rejected",
      notes: adminNotes,
      refund: "",
      orderId: selectedReturn.order_id,
    });
  };

  const handleComplete = () => {
    if (!selectedReturn) return;
    completeReturnMutation.mutate({
      returnId: selectedReturn.id,
      orderId: selectedReturn.order_id,
      refundAmount: refundAmount,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-500 hover:bg-yellow-600";
      case "approved":
        return "bg-green-500 hover:bg-green-600";
      case "rejected":
        return "bg-red-500 hover:bg-red-600";
      case "completed":
        return "bg-blue-500 hover:bg-blue-600";
      default:
        return "bg-muted hover:bg-muted";
    }
  };

  // Filter returns by status
  const filteredReturns = returns?.filter((ret) => {
    if (statusFilter === "all") return true;
    return ret.status === statusFilter;
  });

  const statusCounts = {
    all: returns?.length || 0,
    pending: returns?.filter((r) => r.status === "pending").length || 0,
    approved: returns?.filter((r) => r.status === "approved").length || 0,
    rejected: returns?.filter((r) => r.status === "rejected").length || 0,
    completed: returns?.filter((r) => r.status === "completed").length || 0,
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
              <BreadcrumbPage>Returns</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="mb-8">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
            Returns Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review and process customer return requests
          </p>
        </div>

        <Tabs
          value={statusFilter}
          onValueChange={setStatusFilter}
          className="mb-8"
        >
          <TabsList>
            <TabsTrigger value="all">All ({statusCounts.all})</TabsTrigger>
            <TabsTrigger value="pending">
              Pending ({statusCounts.pending})
            </TabsTrigger>
            <TabsTrigger value="approved">
              Approved ({statusCounts.approved})
            </TabsTrigger>
            <TabsTrigger value="rejected">
              Rejected ({statusCounts.rejected})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completed ({statusCounts.completed})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Card>
          <CardHeader>
            <CardTitle>Return Requests</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full" />
                ))}
              </div>
            ) : filteredReturns && filteredReturns.length > 0 ? (
              <div className="space-y-4">
                {filteredReturns.map((returnRequest) => (
                  <div
                    key={returnRequest.id}
                    className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold">
                            Order #{returnRequest.order?.order_number}
                          </h3>
                          <Badge
                            className={getStatusColor(returnRequest.status)}
                          >
                            {returnRequest.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Customer:{" "}
                          {returnRequest.order?.profile?.full_name || "N/A"} (
                          {returnRequest.order?.profile?.email})
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewReturn(returnRequest)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        Review
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <p className="text-sm font-medium">Reason:</p>
                        <p className="text-sm text-muted-foreground">
                          {returnRequest.reason}
                        </p>
                      </div>

                      <div>
                        <p className="text-sm font-medium">Items:</p>
                        <div className="text-sm text-muted-foreground">
                          {returnRequest.return_items?.map(
                            (item: {
                              id: string;
                              quantity: number;
                              order_items?: {
                                product_name: string;
                                price: number;
                              } | null;
                            }) => (
                              <div key={item.id}>
                                {item.order_items?.product_name} (Qty:{" "}
                                {item.quantity})
                              </div>
                            ),
                          )}
                        </div>
                      </div>

                      <div className="flex justify-between items-center pt-2 border-t">
                        <p className="text-sm text-muted-foreground">
                          Requested:{" "}
                          {format(
                            new Date(returnRequest.created_at || ""),
                            "PPp",
                          )}
                        </p>
                        {returnRequest.refund_amount && (
                          <p className="font-semibold">
                            Refund:{" "}
                            {formatCurrency(returnRequest.refund_amount)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No return requests found
              </p>
            )}
          </CardContent>
        </Card>

        {/* Return Details Dialog */}
        <Dialog open={returnDialogOpen} onOpenChange={setReturnDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Review Return Request</DialogTitle>
            </DialogHeader>

            {selectedReturn && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Order Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Order Number
                      </p>
                      <p className="font-medium">
                        #{selectedReturn.order?.order_number}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Customer</p>
                      <p className="font-medium">
                        {selectedReturn.order?.profile?.full_name || "N/A"}
                      </p>
                      <p className="text-sm">
                        {selectedReturn.order?.profile?.email}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Order Total
                      </p>
                      <p className="font-medium">
                        {formatCurrency(
                          selectedReturn.order?.total_amount || 0,
                        )}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Return Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">Status</p>
                      <Badge className={getStatusColor(selectedReturn.status)}>
                        {selectedReturn.status}
                      </Badge>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Reason</p>
                      <p className="font-medium">{selectedReturn.reason}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Items to Return
                      </p>
                      <div className="space-y-2 mt-2">
                        {selectedReturn.return_items?.map((item) => (
                          <div
                            key={item.id}
                            className="flex justify-between p-2 bg-muted rounded"
                          >
                            <span>{item.order_items?.product_name}</span>
                            <span>Qty: {item.quantity}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Requested Date
                      </p>
                      <p className="font-medium">
                        {format(
                          new Date(selectedReturn.created_at ?? ""),
                          "PPp",
                        )}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Refund Amount
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="Enter refund amount"
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(e.target.value)}
                      className="w-full px-3 py-2 border rounded-md"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">
                      Admin Notes
                    </label>
                    <Textarea
                      placeholder="Add notes about this return..."
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      rows={4}
                    />
                  </div>

                  {selectedReturn.status === "pending" && (
                    <div className="flex gap-3">
                      <Button
                        className="flex-1"
                        variant="default"
                        onClick={handleApprove}
                        disabled={updateReturnMutation.isPending}
                      >
                        <Check className="h-4 w-4 mr-2" />
                        Approve Return
                      </Button>
                      <Button
                        className="flex-1"
                        variant="destructive"
                        onClick={handleReject}
                        disabled={updateReturnMutation.isPending}
                      >
                        <X className="h-4 w-4 mr-2" />
                        Reject Return
                      </Button>
                    </div>
                  )}

                  {selectedReturn.status === "approved" && (
                    <Button
                      className="w-full"
                      variant="default"
                      onClick={handleComplete}
                      disabled={completeReturnMutation.isPending}
                    >
                      <RefreshCw
                        className={`h-4 w-4 mr-2 ${completeReturnMutation.isPending ? "animate-spin" : ""}`}
                      />
                      Complete Return & Restock
                    </Button>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminReturns;
