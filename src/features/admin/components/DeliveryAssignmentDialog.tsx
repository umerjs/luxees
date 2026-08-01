import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Textarea } from "@/shared/ui/textarea";
import { Label } from "@/shared/ui/label";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { logger } from "@/shared/lib/logger";
import { Loader2, Truck, UserCheck } from "lucide-react";

interface DeliveryUser {
  user_id: string;
  profile: { full_name: string | null; email: string } | null;
}

interface DeliveryAssignmentDialogProps {
  orderId: string | null;
  orderNumber: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAssigned: () => void;
}

export function DeliveryAssignmentDialog({
  orderId,
  orderNumber,
  open,
  onOpenChange,
  onAssigned,
}: DeliveryAssignmentDialogProps) {
  const [deliveryUsers, setDeliveryUsers] = useState<DeliveryUser[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [currentAssignment, setCurrentAssignment] = useState<{
    delivery_user_id: string;
    status: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    const fetchData = async () => {
      setFetching(true);
      try {
        // Fetch delivery role users
        const { data: roles, error: rolesError } = await supabase
          .from("user_roles")
          .select("user_id")
          .eq("role", "delivery");

        if (rolesError) throw rolesError;

        if (roles && roles.length > 0) {
          const userIds = roles.map((r) => r.user_id);
          const { data: profiles } = await supabase
            .from("profiles")
            .select("id, full_name, email")
            .in("id", userIds);

          const mapped: DeliveryUser[] = roles.map((r) => ({
            user_id: r.user_id,
            profile: profiles?.find((p) => p.id === r.user_id) ?? null,
          }));
          setDeliveryUsers(mapped);
        } else {
          setDeliveryUsers([]);
        }

        // Check existing assignment
        if (orderId) {
          const { data: existing } = await supabase
            .from("delivery_assignments")
            .select("delivery_user_id, status")
            .eq("order_id", orderId)
            .maybeSingle();

          if (existing) {
            setCurrentAssignment(existing);
            setSelectedUserId(existing.delivery_user_id);
          } else {
            setCurrentAssignment(null);
            setSelectedUserId("");
          }
        }
      } catch (err) {
        logger.error("Error fetching delivery users", err);
      } finally {
        setFetching(false);
      }
    };
    fetchData();
  }, [open, orderId]);

  const handleAssign = async () => {
    if (!orderId || !selectedUserId) return;
    setLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (currentAssignment) {
        // Update existing assignment
        const { error } = await supabase
          .from("delivery_assignments")
          .update({
            delivery_user_id: selectedUserId,
            assigned_by: session?.user.id ?? null,
            notes: notes || null,
            updated_at: new Date().toISOString(),
          })
          .eq("order_id", orderId);
        if (error) throw error;
      } else {
        // Create new assignment
        const { error } = await supabase.from("delivery_assignments").insert({
          order_id: orderId,
          delivery_user_id: selectedUserId,
          assigned_by: session?.user.id ?? null,
          notes: notes || null,
        });
        if (error) throw error;
      }

      // Update order status to shipped if still processing/paid
      const { data: order } = await supabase
        .from("orders")
        .select("status")
        .eq("id", orderId)
        .maybeSingle();

      if (order && ["pending", "paid", "processing"].includes(order.status)) {
        // Phase 2: deduct reserved stock first; only ship if it succeeds
        const { data: stockResult, error: stockError } = await supabase.rpc(
          "ship_order_stock",
          { p_order_id: orderId },
        );
        if (stockError) throw stockError;
        if (!stockResult?.[0]?.success) {
          throw new Error(
            stockResult?.[0]?.error_message ?? "Insufficient stock",
          );
        }

        const { error: orderError } = await supabase
          .from("orders")
          .update({ status: "shipped", shipped_at: new Date().toISOString() })
          .eq("id", orderId);
        if (orderError) throw orderError;
      }

      toast.success(
        currentAssignment
          ? "Delivery reassigned successfully"
          : "Order assigned to delivery personnel",
      );
      onAssigned();
      onOpenChange(false);
      setNotes("");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Assignment failed";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-display font-bold">
            <Truck className="h-5 w-5 text-amber-600" />
            Assign Delivery
          </DialogTitle>
          <DialogDescription>
            {orderNumber
              ? `Assign order #${orderNumber} to a delivery person`
              : "Assign order to a delivery person"}
          </DialogDescription>
        </DialogHeader>

        {fetching ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-amber-600" />
          </div>
        ) : deliveryUsers.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <UserCheck className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium">No delivery personnel found</p>
            <p className="text-sm mt-1">
              Add users with the "delivery" role first.
            </p>
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            {currentAssignment && (
              <Badge
                variant="secondary"
                className="w-full justify-center py-2 text-xs"
              >
                Currently assigned · Status: {currentAssignment.status}
              </Badge>
            )}

            <div className="space-y-2">
              <Label className="font-bold text-xs uppercase tracking-widest text-muted-foreground">
                Delivery Person
              </Label>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger className="h-12 rounded-xl">
                  <SelectValue placeholder="Select delivery person" />
                </SelectTrigger>
                <SelectContent>
                  {deliveryUsers.map((u) => (
                    <SelectItem key={u.user_id} value={u.user_id}>
                      {u.profile?.full_name || u.profile?.email || u.user_id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="font-bold text-xs uppercase tracking-widest text-muted-foreground">
                Notes (optional)
              </Label>
              <Textarea
                placeholder="Special delivery instructions..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="rounded-xl resize-none"
                rows={3}
              />
            </div>

            <Button
              onClick={handleAssign}
              disabled={!selectedUserId || loading}
              className="w-full h-12 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Truck className="h-4 w-4 mr-2" />
              )}
              {currentAssignment ? "Reassign" : "Assign"} Delivery
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
