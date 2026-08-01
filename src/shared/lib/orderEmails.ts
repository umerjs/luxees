import { supabase } from "@/shared/lib/supabase/client";

export interface OrderEmailResult {
  sent: boolean;
  skipped?: boolean;
  error?: string | null;
}

/**
 * Sends a transactional order status email via the send-order-confirmation
 * edge function. Only "shipped" and "delivered" map to customer emails;
 * all other transitions are ignored (returned as skipped).
 */
export async function sendOrderStatusEmail(
  orderId: string,
  status: string,
  trackingNumber?: string,
  trackingUrl?: string,
): Promise<OrderEmailResult> {
  if (status !== "shipped" && status !== "delivered") {
    return { sent: false, skipped: true, error: null };
  }

  const body: Record<string, unknown> = {
    type: status,
    order_id: orderId,
  };

  if (status === "shipped") {
    if (trackingNumber) body.tracking_number = trackingNumber;
    if (trackingUrl) body.tracking_url = trackingUrl;
  }

  try {
    const { data, error } = await supabase.functions.invoke(
      "send-order-confirmation",
      { body },
    );

    if (error) {
      const detail =
        (data as { error?: string } | null)?.error ||
        error.message ||
        "Unknown error";
      return { sent: false, error: detail };
    }

    return {
      sent: true,
      skipped: (data as { skipped?: boolean } | null)?.skipped === true,
      error: null,
    };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
