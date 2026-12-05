"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import type { Database } from "@/shared/lib/supabase/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { Skeleton } from "@/shared/ui/skeleton";
import { Separator } from "@/shared/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { Textarea } from "@/shared/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/shared/ui/dialog";
import {
  MessageSquare,
  Search,
  Users,
  RefreshCw,
  CheckCircle2,
  Clock,
  XCircle,
  ShoppingBag,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import { SearchInput } from "@/shared/ui/SearchInput";
import { formatDistanceToNow, format } from "date-fns";
import { toast } from "sonner";
import { formatCurrency, getErrorMessage } from "@/shared/lib/utils";

interface ReturnRequest {
  id: string;
  order_id: string;
  user_id: string;
  reason: string;
  status: string;
  created_at: string | null;
  admin_notes: string | null;
}

interface CustomerProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  country: string | null;
  created_at: string;
}

interface CustomerOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  created_at: string;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; icon: React.ElementType; color: string }
> = {
  pending: {
    label: "Pending",
    icon: Clock,
    color: "bg-amber-500/10 text-amber-500",
  },
  approved: {
    label: "Approved",
    icon: CheckCircle2,
    color: "bg-emerald-500/10 text-emerald-500",
  },
  rejected: {
    label: "Rejected",
    icon: XCircle,
    color: "bg-rose-500/10 text-rose-500",
  },
};

const SupportDashboard = () => {
  const [tickets, setTickets] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("all");
  const [ticketSearch, setTicketSearch] = useState("");

  const [userSearch, setUserSearch] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [foundCustomer, setFoundCustomer] = useState<CustomerProfile | null>(
    null,
  );
  const [customerOrders, setCustomerOrders] = useState<CustomerOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [resolveDialog, setResolveDialog] = useState<{
    ticketId: string;
    newStatus: string;
  } | null>(null);
  const [resolveNotes, setResolveNotes] = useState("");

  const fetchTickets = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("return_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;
      setTickets(data || []);
    } catch (error) {
      toast.error("Failed to load return requests: " + getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTickets();

    const channel = supabase
      .channel("support_updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "return_requests" },
        fetchTickets,
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchTickets]);

  const handleLookupUser = async () => {
    const q = userSearch.trim();
    if (!q) return;
    setLookupLoading(true);
    setFoundCustomer(null);
    setCustomerOrders([]);

    try {
      const isEmail = q.includes("@");
      const query = supabase
        .from("profiles")
        .select("id, full_name, email, phone, city, country, created_at")
        .limit(1);

      if (isEmail) {
        query.ilike("email", `%${q}%`);
      } else {
        query.ilike("phone", `%${q}%`);
      }

      const { data, error } = await query.maybeSingle();
      if (error) throw error;
      if (!data) {
        toast.error("No customer found with that email or phone");
        return;
      }

      setFoundCustomer(data as CustomerProfile);
      setLoadingOrders(true);

      const { data: orders, error: ordersError } = await supabase
        .from("orders")
        .select("id, order_number, status, total_amount, created_at")
        .eq("user_id", data.id)
        .order("created_at", { ascending: false })
        .limit(5);

      if (!ordersError) setCustomerOrders(orders || []);
    } catch {
      toast.error("Lookup failed. Try again.");
    } finally {
      setLookupLoading(false);
      setLoadingOrders(false);
    }
  };

  const handleUpdateTicket = async (
    ticketId: string,
    newStatus: string,
    adminNotes?: string,
  ) => {
    try {
      const updateData: Database["public"]["Tables"]["return_requests"]["Update"] =
        { status: newStatus, admin_notes: adminNotes || null };
      if (
        newStatus === "resolved" ||
        newStatus === "approved" ||
        newStatus === "rejected"
      ) {
        (updateData as Record<string, unknown>).resolved_at =
          new Date().toISOString();
      }
      const { error } = await supabase
        .from("return_requests")
        .update(updateData)
        .eq("id", ticketId);

      if (error) throw error;
      toast.success(`Request ${newStatus}`);
      fetchTickets();
    } catch (error) {
      toast.error("Failed to update: " + getErrorMessage(error));
    }
  };

  const handleResolveConfirm = () => {
    if (!resolveDialog) return;
    handleUpdateTicket(
      resolveDialog.ticketId,
      resolveDialog.newStatus,
      resolveNotes,
    );
    setResolveDialog(null);
    setResolveNotes("");
  };

  const openResolveDialog = (ticketId: string, newStatus: string) => {
    setResolveDialog({ ticketId, newStatus });
    setResolveNotes("");
  };

  const pendingCount = tickets.filter((t) => t.status === "pending").length;
  const approvedCount = tickets.filter((t) => t.status === "approved").length;
  const rejectedCount = tickets.filter((t) => t.status === "rejected").length;

  const filteredTickets = tickets.filter((ticket) => {
    const matchesTab = activeTab === "all" || ticket.status === activeTab;
    const matchesSearch =
      !ticketSearch ||
      ticket.id.toLowerCase().includes(ticketSearch.toLowerCase()) ||
      ticket.reason.toLowerCase().includes(ticketSearch.toLowerCase());
    return matchesTab && matchesSearch;
  });

  if (loading) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-9 w-64" />
        <div className="grid lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">Customer Support</h1>
          <p className="text-muted-foreground mt-1">
            Handle return requests and customer lookups
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={fetchTickets}
          className="rounded-xl"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card
          className={`cursor-pointer transition-all ${activeTab === "pending" ? "ring-2 ring-amber-500" : ""}`}
          onClick={() => setActiveTab("pending")}
        >
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 rounded-lg">
              <Clock className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-amber-700">
                {pendingCount}
              </p>
              <p className="text-xs text-muted-foreground">Pending</p>
            </div>
          </CardContent>
        </Card>
        <Card
          className={`cursor-pointer transition-all ${activeTab === "approved" ? "ring-2 ring-emerald-500" : ""}`}
          onClick={() => setActiveTab("approved")}
        >
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-lg">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-700">
                {approvedCount}
              </p>
              <p className="text-xs text-muted-foreground">Approved</p>
            </div>
          </CardContent>
        </Card>
        <Card
          className={`cursor-pointer transition-all ${activeTab === "rejected" ? "ring-2 ring-rose-500" : ""}`}
          onClick={() => setActiveTab("rejected")}
        >
          <CardContent className="p-5 flex items-center gap-3">
            <div className="p-2 bg-rose-500/10 rounded-lg">
              <XCircle className="h-5 w-5 text-rose-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-rose-700">
                {rejectedCount}
              </p>
              <p className="text-xs text-muted-foreground">Rejected</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Return Requests */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList>
                <TabsTrigger value="all">All ({tickets.length})</TabsTrigger>
                <TabsTrigger value="pending">
                  Pending ({pendingCount})
                </TabsTrigger>
                <TabsTrigger value="approved">Approved</TabsTrigger>
                <TabsTrigger value="rejected">Rejected</TabsTrigger>
              </TabsList>
            </Tabs>
            <SearchInput
              placeholder="Search by reason or ID..."
              value={ticketSearch}
              onChange={(e) => setTicketSearch(e.target.value)}
              onClear={() => setTicketSearch("")}
              containerClassName="w-full sm:w-56"
            />
          </div>

          <Card>
            <CardContent className="p-0">
              <div className="divide-y">
                {filteredTickets.length > 0 ? (
                  filteredTickets.map((ticket) => {
                    const cfg =
                      STATUS_CONFIG[ticket.status] ?? STATUS_CONFIG.pending;
                    const Icon = cfg.icon;
                    return (
                      <div
                        key={ticket.id}
                        className="p-4 hover:bg-muted/30 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`p-2 rounded-lg shrink-0 ${cfg.color}`}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-sm">
                                  Return Request
                                </p>
                                <span className="text-xs text-muted-foreground">
                                  #{ticket.id.substring(0, 8)}
                                </span>
                              </div>
                              <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">
                                {ticket.reason}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {formatDistanceToNow(
                                  new Date(ticket.created_at || new Date()),
                                  {
                                    addSuffix: true,
                                  },
                                )}
                              </p>
                            </div>
                          </div>
                          {ticket.status === "pending" && (
                            <div className="flex gap-2 shrink-0">
                              <Button
                                size="sm"
                                className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 px-3"
                                onClick={() =>
                                  openResolveDialog(ticket.id, "approved")
                                }
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 px-3 text-rose-500 border-rose-500/20 hover:bg-rose-500/10"
                                onClick={() =>
                                  openResolveDialog(ticket.id, "rejected")
                                }
                              >
                                Reject
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-16 text-muted-foreground">
                    <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-20" />
                    <p className="font-medium">No requests found</p>
                    <p className="text-sm mt-1">
                      {ticketSearch
                        ? "Try a different search term"
                        : "Nothing in this category yet"}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Customer Lookup */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4 text-amber-600" />
                Customer Lookup
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <SearchInput
                placeholder="Email or phone number..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                onClear={() => {
                  setUserSearch("");
                  setFoundCustomer(null);
                  setCustomerOrders([]);
                }}
              />
              <Button
                className="w-full bg-amber-600 hover:bg-amber-700 text-white"
                onClick={handleLookupUser}
                disabled={lookupLoading || !userSearch.trim()}
              >
                {lookupLoading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Looking up...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Search className="h-4 w-4" />
                    Find Customer
                  </span>
                )}
              </Button>

              {foundCustomer && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <div className="h-9 w-9 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-500 font-bold text-sm">
                        {(
                          foundCustomer.full_name?.[0] ||
                          foundCustomer.email?.[0] ||
                          "?"
                        ).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">
                          {foundCustomer.full_name || "Unknown Name"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Member since{" "}
                          {format(
                            new Date(foundCustomer.created_at),
                            "MMM yyyy",
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-sm">
                      {foundCustomer.email && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Mail className="h-3.5 w-3.5" />
                          <span className="truncate">
                            {foundCustomer.email}
                          </span>
                        </div>
                      )}
                      {foundCustomer.phone && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="h-3.5 w-3.5" />
                          <span>{foundCustomer.phone}</span>
                        </div>
                      )}
                      {(foundCustomer.city || foundCustomer.country) && (
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5" />
                          <span>
                            {[foundCustomer.city, foundCustomer.country]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                        </div>
                      )}
                    </div>

                    <Separator />
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                      <ShoppingBag className="h-3.5 w-3.5" /> Recent Orders
                    </p>

                    {loadingOrders ? (
                      <div className="space-y-2">
                        {[1, 2].map((i) => (
                          <Skeleton key={i} className="h-12 rounded-lg" />
                        ))}
                      </div>
                    ) : customerOrders.length > 0 ? (
                      <div className="space-y-2">
                        {customerOrders.map((order) => (
                          <div
                            key={order.id}
                            className="flex justify-between items-center p-2.5 bg-muted/40 rounded-lg text-xs"
                          >
                            <div>
                              <p className="font-medium">
                                {order.order_number}
                              </p>
                              <p className="text-muted-foreground">
                                {format(
                                  new Date(order.created_at),
                                  "MMM dd, yyyy",
                                )}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-bold">
                                {formatCurrency(order.total_amount)}
                              </p>
                              <Badge
                                variant="outline"
                                className="text-[10px] capitalize px-1.5 py-0"
                              >
                                {order.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground text-center py-3">
                        No orders found
                      </p>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      {/* Resolve Dialog */}
      <Dialog
        open={!!resolveDialog}
        onOpenChange={() => setResolveDialog(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {resolveDialog?.newStatus === "approved"
                ? "Approve Request"
                : "Reject Request"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground">
              Add notes about this decision (optional):
            </p>
            <Textarea
              placeholder="Enter admin notes..."
              value={resolveNotes}
              onChange={(e) => setResolveNotes(e.target.value)}
              rows={4}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResolveDialog(null)}>
              Cancel
            </Button>
            <Button
              className={
                resolveDialog?.newStatus === "approved"
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-rose-600 hover:bg-rose-700"
              }
              onClick={handleResolveConfirm}
            >
              Confirm{" "}
              {resolveDialog?.newStatus === "approved" ? "Approve" : "Reject"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SupportDashboard;
