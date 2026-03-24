import { useEffect, useState, useRef } from 'react';
import { useOrderNotifications, requestNotificationPermission } from '@/hooks/useOrderNotifications';
import { useAuth } from '@/contexts/AuthContext';
import { Bell, BellOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  // Initialize the order notifications hook
  useOrderNotifications();

  return <>{children}</>;
}

export function NotificationPermissionBanner() {
  const { isAuthenticated } = useAuth();
  const [showBanner, setShowBanner] = useState(false);
  const [permissionState, setPermissionState] = useState<NotificationPermission | null>(null);

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (!isAuthenticated) {
      // Small delay to avoid synchronous state setting in effect rule
      const timer = setTimeout(() => {
        if (showBanner) setShowBanner(false);
      }, 0);
      return () => clearTimeout(timer);
    }

    // Check if we should show the banner
    if ('Notification' in window) {
      const currentPermission = Notification.permission;
      if (permissionState !== currentPermission) {
        const timer = setTimeout(() => {
          setPermissionState(currentPermission);
        }, 0);
        return () => clearTimeout(timer);
      }

      // Show banner if permission is default (not yet asked) and user hasn't dismissed OR already granted in our app
      const dismissed = localStorage.getItem('notification-banner-dismissed');
      const previouslyGranted = localStorage.getItem('notification-permission-granted');
      const shownThisSession = sessionStorage.getItem('notification-banner-shown');

      if (currentPermission === 'default' && !dismissed && !previouslyGranted && !shownThisSession) {
        // Delay showing the banner
        const timer = setTimeout(() => {
          setShowBanner(true);
          sessionStorage.setItem('notification-banner-shown', 'true');
          // Automatically mark it as dismissed so it doesn't bother the user on future visits
          localStorage.setItem('notification-banner-dismissed', 'true');
        }, 3000);
        return () => clearTimeout(timer);
      }
    }
  }, [isAuthenticated, permissionState, showBanner]);

  const handleEnable = async () => {
    const granted = await requestNotificationPermission();
    if (granted) {
      setShowBanner(false);
      setPermissionState('granted');
      localStorage.setItem('notification-permission-granted', 'true');
    } else {
      setPermissionState('denied');
      // If denied, we should also probably stop asking
      localStorage.setItem('notification-banner-dismissed', 'true');
    }
  };

  const handleDismiss = () => {
    setShowBanner(false);
    localStorage.setItem('notification-banner-dismissed', 'true');
  };

  if (!showBanner || permissionState === 'granted') {
    return null;
  }

  return (
    <AnimatePresence>
      {showBanner && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50 max-w-md w-full mx-4"
        >
          <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl border border-amber-200/50 p-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-500 rounded-full flex items-center justify-center">
                  <Bell className="h-5 w-5 text-white" />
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
                    className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-xs h-8"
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
