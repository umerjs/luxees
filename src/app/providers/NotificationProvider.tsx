import { useEffect, useRef } from "react";
import { useOrderNotifications, requestNotificationPermission } from "@/features/orders/hooks/useOrderNotifications";
import { useAuth } from "@/app/providers/AuthContext";
import { Bell, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { motion, AnimatePresence } from "framer-motion";

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  useOrderNotifications();

  return <>{children}</>;
}

function isNotificationPermission(value: unknown): value is NotificationPermission {
  return value === "granted" || value === "denied" || value === "default";
}

export function NotificationPermissionBanner() {
  const { isAuthenticated } = useAuth();
  const showBannerRef = useRef(false);
  const permissionStateRef = useRef<NotificationPermission | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      showBannerRef.current = false;
      return;
    }

    if (!("Notification" in window)) return;

    const currentPermission = Notification.permission;
    if (currentPermission === permissionStateRef.current) return;
    permissionStateRef.current = currentPermission;

    const dismissed = localStorage.getItem("notification-banner-dismissed");
    const previouslyGranted = localStorage.getItem("notification-permission-granted");
    const shownThisSession = sessionStorage.getItem("notification-banner-shown");

    if (currentPermission === "default" && !dismissed && !previouslyGranted && !shownThisSession) {
      const timer = setTimeout(() => {
        showBannerRef.current = true;
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated]);

  const handleEnable = async () => {
    const granted = await requestNotificationPermission();
    if (granted) {
      showBannerRef.current = false;
      permissionStateRef.current = "granted";
      localStorage.setItem("notification-permission-granted", "true");
    } else {
      permissionStateRef.current = "denied";
      localStorage.setItem("notification-banner-dismissed", "true");
    }
  };

  const handleDismiss = () => {
    showBannerRef.current = false;
    localStorage.setItem("notification-banner-dismissed", "true");
  };

  return (
    <AnimatePresence>
      {showBannerRef.current && (
        <motion.div
          key="notification-banner"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md w-full mx-4"
        >
          <div className="bg-card/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-primary/20 p-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                  <Bell className="h-5 w-5 text-primary-foreground" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-foreground text-sm">
                  Enable Order Notifications
                </h4>
                <p className="text-xs text-muted-foreground mt-1">
                  Get instant updates when your order status changes - payment confirmed, shipped, delivered!
                </p>
                <div className="flex gap-2 mt-3">
                  <Button
                    size="sm"
                    onClick={handleEnable}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs h-8"
                  >
                    <Bell className="h-3 w-3 mr-1" />
                    Enable
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleDismiss}
                    className="text-muted-foreground text-xs h-8"
                  >
                    Not now
                  </Button>
                </div>
              </div>
              <button
                onClick={handleDismiss}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
