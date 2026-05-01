import { useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { RealtimeChannel, RealtimePostgresChangesPayload } from "@supabase/supabase-js";

interface OrderUpdate {
  id: string;
  order_number: string;
  status: string;
  tracking_number?: string;
}

const STATUS_MESSAGES: Record<
  string,
  { title: string; message: (orderNumber: string) => string; icon: string }
> = {
  paid: {
    title: "💳 Payment Confirmed",
    message: (orderNumber) =>
      `Order ${orderNumber} has been paid successfully!`,
    icon: "✅",
  },
  processing: {
    title: "📦 Order Processing",
    message: (orderNumber) =>
      `Order ${orderNumber} is being prepared for shipment.`,
    icon: "🔄",
  },
  shipped: {
    title: "🚚 Order Shipped",
    message: (orderNumber) => `Order ${orderNumber} is on its way to you!`,
    icon: "📬",
  },
  delivered: {
    title: "🎉 Order Delivered",
    message: (orderNumber) => `Order ${orderNumber} has been delivered. Enjoy!`,
    icon: "🎁",
  },
  cancelled: {
    title: "❌ Order Cancelled",
    message: (orderNumber) => `Order ${orderNumber} has been cancelled.`,
    icon: "🚫",
  },
  refunded: {
    title: "💰 Refund Processed",
    message: (orderNumber) =>
      `Refund for order ${orderNumber} has been processed.`,
    icon: "💵",
  },
};

// Request browser notification permission
export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!("Notification" in window)) {
    console.log("Browser does not support notifications");
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  }

  return false;
};

// Show browser notification
const showBrowserNotification = (
  title: string,
  body: string,
  icon?: string,
) => {
  if (Notification.permission === "granted") {
    const notification = new Notification(title, {
      body,
      icon: "/favicon.ico",
      badge: "/favicon.ico",
      tag: "order-update",
      requireInteraction: false,
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };

    // Auto close after 5 seconds
    setTimeout(() => notification.close(), 5000);
  }
};

// Show toast notification
const showToastNotification = (status: string, orderNumber: string) => {
  const config = STATUS_MESSAGES[status];
  if (!config) {
    toast.info(`Order ${orderNumber} status updated to: ${status}`);
    return;
  }

  const toastConfig = {
    duration: 5000,
    position: "top-right" as const,
  };

  switch (status) {
    case "paid":
    case "delivered":
      toast.success(config.message(orderNumber), {
        ...toastConfig,
        description: config.title,
      });
      break;
    case "cancelled":
    case "refunded":
      toast.warning(config.message(orderNumber), {
        ...toastConfig,
        description: config.title,
      });
      break;
    default:
      toast.info(config.message(orderNumber), {
        ...toastConfig,
        description: config.title,
      });
  }
};

export function useOrderNotifications() {
  const { user, isAuthenticated } = useAuth();
  const channelRef = useRef<RealtimeChannel | null>(null);
  const notificationsChannelRef = useRef<RealtimeChannel | null>(null);
  const permissionRequestedRef = useRef(
    sessionStorage.getItem("notification-permission-requested") === "true",
  );

  const handleOrderUpdate = useCallback((payload: RealtimePostgresChangesPayload<OrderUpdate>) => {
    const newOrder = payload.new as OrderUpdate;
    const oldOrder = payload.old as Partial<OrderUpdate> | undefined;

    // Only notify if status changed
    if (newOrder.status !== oldOrder?.status) {
      const config = STATUS_MESSAGES[newOrder.status];

      // Show toast notification
      showToastNotification(newOrder.status, newOrder.order_number);

      // Show browser notification if permitted
      if (config) {
        showBrowserNotification(
          config.title,
          config.message(newOrder.order_number),
        );
      }

      console.log("Order status updated:", {
        orderNumber: newOrder.order_number,
        oldStatus: oldOrder?.status,
        newStatus: newOrder.status,
      });
    }
  }, []);

  const handleNotification = useCallback((payload: RealtimePostgresChangesPayload<{
      title: string;
      message: string;
      type: string;
    }>) => {
    const notification = payload.new as { title: string; message: string; type: string };

    // Show toast for new notifications
    switch (notification.type) {
      case "payment_failed":
        toast.error(notification.message, {
          description: notification.title,
          duration: 8000,
        });
        break;
      case "dispute_created":
        toast.warning(notification.message, {
          description: notification.title,
          duration: 8000,
        });
        break;
      default:
        toast.info(notification.message, {
          description: notification.title,
          duration: 5000,
        });
    }

    // Show browser notification
    showBrowserNotification(notification.title, notification.message);
  }, []);

  // Request notification permission only once per session
  // DISABLED: Users should opt-in through notification preferences instead
  // useEffect(() => {
  //   if (!permissionRequestedRef.current && isAuthenticated) {
  //     permissionRequestedRef.current = true;
  //     sessionStorage.setItem("notification-permission-requested", "true");
  //     requestNotificationPermission();
  //   }
  // }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      return;
    }

    // Subscribe to order updates for this user
    channelRef.current = supabase
      .channel(`orders:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `user_id=eq.${user.id}`,
        },
        handleOrderUpdate,
      )
      .subscribe((status) => {
        console.log("Orders subscription status:", status);
      });

    // Subscribe to notifications for this user
    notificationsChannelRef.current = supabase
      .channel(`notifications:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        handleNotification,
      )
      .subscribe((status) => {
        console.log("Notifications subscription status:", status);
      });

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
      if (notificationsChannelRef.current) {
        supabase.removeChannel(notificationsChannelRef.current);
      }
    };
  }, [isAuthenticated, user?.id, handleOrderUpdate, handleNotification]);

  return {
    requestPermission: requestNotificationPermission,
  };
}
