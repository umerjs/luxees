import { useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { RealtimeChannel, RealtimePostgresChangesPayload } from "@supabase/supabase-js";

const STATUS_MESSAGES: Record<
  string,
  { title: string; message: (orderNumber: string) => string }
> = {
  paid: {
    title: "Payment Confirmed",
    message: (orderNumber) =>
      `Order ${orderNumber} has been paid successfully!`,
  },
  processing: {
    title: "Order Processing",
    message: (orderNumber) =>
      `Order ${orderNumber} is being prepared for shipment.`,
  },
  shipped: {
    title: "Order Shipped",
    message: (orderNumber) => `Order ${orderNumber} is on its way to you!`,
  },
  delivered: {
    title: "Order Delivered",
    message: (orderNumber) => `Order ${orderNumber} has been delivered. Enjoy!`,
  },
  cancelled: {
    title: "Order Cancelled",
    message: (orderNumber) => `Order ${orderNumber} has been cancelled.`,
  },
  refunded: {
    title: "Refund Processed",
    message: (orderNumber) =>
      `Refund for order ${orderNumber} has been processed.`,
  },
};

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!("Notification" in window)) {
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

const showBrowserNotification = (title: string, body: string) => {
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

    setTimeout(() => notification.close(), 5000);
  }
};

const showToastNotification = (status: string, orderNumber: string) => {
  const config = STATUS_MESSAGES[status];
  if (!config) {
    toast.info(`Order ${orderNumber} status updated to: ${status}`);
    return;
  }

  switch (status) {
    case "paid":
    case "delivered":
      toast.success(config.message(orderNumber), {
        description: config.title,
      });
      break;
    case "cancelled":
    case "refunded":
      toast.warning(config.message(orderNumber), {
        description: config.title,
      });
      break;
    default:
      toast.info(config.message(orderNumber), {
        description: config.title,
      });
  }
};

export function useOrderNotifications() {
  const { user, isAuthenticated } = useAuth();
  const channelsRef = useRef<RealtimeChannel[]>([]);
  const handleOrderUpdateRef = useRef<((payload: RealtimePostgresChangesPayload<any>) => void) | null>(null);
  const handleNotificationRef = useRef<((payload: RealtimePostgresChangesPayload<any>) => void) | null>(null);

  const handleOrderUpdate = useCallback((payload: RealtimePostgresChangesPayload<any>) => {
    const newOrder = payload.new as any;
    const oldOrder = payload.old as any;

    if (newOrder.status !== oldOrder?.status) {
      showToastNotification(newOrder.status, newOrder.order_number);
      const config = STATUS_MESSAGES[newOrder.status];
      if (config) {
        showBrowserNotification(config.title, config.message(newOrder.order_number));
      }
    }
  }, []);

  const handleNotification = useCallback((payload: RealtimePostgresChangesPayload<any>) => {
    const notification = payload.new as { title: string; message: string; type: string };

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

    showBrowserNotification(notification.title, notification.message);
  }, []);

  useEffect(() => {
    handleOrderUpdateRef.current = handleOrderUpdate;
  }, [handleOrderUpdate]);

  useEffect(() => {
    handleNotificationRef.current = handleNotification;
  }, [handleNotification]);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      return;
    }

    const orderChannel = supabase
      .channel(`orders:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          handleOrderUpdateRef.current?.(payload);
        }
      )
      .subscribe((status) => {
        console.log("Orders subscription status:", status);
      });

    const notificationChannel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          handleNotificationRef.current?.(payload);
        }
      )
      .subscribe((status) => {
        console.log("Notifications subscription status:", status);
      });

    channelsRef.current = [orderChannel, notificationChannel];

    return () => {
      channelsRef.current.forEach((channel) => {
        supabase.removeChannel(channel);
      });
      channelsRef.current = [];
    };
  }, [isAuthenticated, user?.id]);

  return {
    requestPermission: requestNotificationPermission,
  };
}
