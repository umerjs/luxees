import { useState, useCallback } from "react";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/app/providers/AuthContext";
import { logger } from "@/shared/lib/logger";
import { findReturnOrder, submitReturnRequest as createReturnRequest } from "../../../../lib/returns/data";

export interface ReturnRequestData {
  orderNumber: string;
  email: string;
  reason: string;
  description?: string;
  items: {
    order_item_id: string;
    quantity: number;
  }[];
}

export const useReturns = () => {
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  const findOrderByCredentials = useCallback(
    async (orderNumber: string, email: string) => {
      try {
        setLoading(true);
        const order = await findReturnOrder(supabase, orderNumber, email);
        if (!order) {
          toast.error("Order not found or email mismatch");
          return null;
        }

        // Eligibility check: 30 days
        const createdAt = new Date(order.created_at);
        const diffDays = Math.ceil(
          (new Date().getTime() - createdAt.getTime()) / (1000 * 3600 * 24),
        );

        if (diffDays > 30) {
          toast.error("This order is past the 30-day return window");
          return null;
        }

        return order;
      } catch (error) {
        logger.error("Error finding order:", error);
        toast.error("Failed to find order");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const submitReturnRequest = useCallback(async (data: ReturnRequestData) => {
    try {
      setLoading(true);

      await createReturnRequest(supabase, data);

      toast.success("Return request submitted successfully!");
      return true;
    } catch (error: unknown) {
      logger.error("Error submitting return:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to submit return request",
      );
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    findOrderByCredentials,
    submitReturnRequest,
  };
};
