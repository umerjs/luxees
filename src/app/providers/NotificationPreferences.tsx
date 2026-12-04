"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Switch } from "@/shared/ui/switch";
import { Label } from "@/shared/ui/label";
import { Button } from "@/shared/ui/button";
import { toast } from "sonner";
import {
  Bell,
  Mail,
  Package,
  Truck,
  CheckCircle,
  BellRing,
  Settings2,
  Sparkles,
  Loader2,
  Monitor,
} from "lucide-react";
import { Spinner } from "@/shared/ui/loading";
import { Separator } from "@/shared/ui/separator";
import { requestNotificationPermission } from "@/features/orders/hooks/useOrderNotifications";

interface NotificationPrefs {
  id: string;
  user_id: string;
  order_confirmation: boolean;
  order_shipped: boolean;
  order_delivered: boolean;
  marketing_emails: boolean;
}

export const NotificationPreferences = () => {
  const queryClient = useQueryClient();
  const [preferences, setPreferences] = useState<Partial<NotificationPrefs>>({
    order_confirmation: true,
    order_shipped: true,
    order_delivered: true,
    marketing_emails: true,
  });
  const [browserNotificationsEnabled, setBrowserNotificationsEnabled] =
    useState(
      typeof Notification !== "undefined" &&
        Notification.permission === "granted",
    );

  // Fetch current preferences
  const { data: fetchedPrefs, isLoading } = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("notification_preferences")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error && error.code !== "PGRST116") throw error;

      if (!data) {
        const { data: newPrefs, error: insertError } = await supabase
          .from("notification_preferences")
          .insert({
            user_id: user.id,
            order_confirmation: true,
            order_shipped: true,
            order_delivered: true,
            marketing_emails: true,
          })
          .select()
          .single();

        if (insertError) throw insertError;
        return newPrefs;
      }

      return data;
    },
  });

  // Sync fetched preferences into local form state without calling setState inside queryFn
  useEffect(() => {
    if (fetchedPrefs) {
      setPreferences(fetchedPrefs);
    }
  }, [fetchedPrefs]);

  // Update preferences mutation
  const updateMutation = useMutation({
    mutationFn: async (newPrefs: Partial<NotificationPrefs>) => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("notification_preferences")
        .update(newPrefs)
        .eq("user_id", user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notification-preferences"] });
      toast.success("Preferences updated successfully");
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Failed to update preferences",
      );
    },
  });

  const handleToggle = (key: keyof NotificationPrefs, value: boolean) => {
    setPreferences((prev) => ({ ...prev, [key]: value }));
  };

  const handleBrowserNotificationToggle = async (enabled: boolean) => {
    if (enabled) {
      const granted = await requestNotificationPermission();
      setBrowserNotificationsEnabled(granted);
      if (granted) {
        toast.success(
          "Browser notifications enabled! You'll receive real-time updates.",
        );
      } else {
        toast.error(
          "Permission denied. Please enable notifications in your browser settings.",
        );
      }
    } else {
      toast.info(
        "Browser notifications disabled. You'll still receive email updates.",
      );
      setBrowserNotificationsEnabled(false);
    }
  };

  const handleSave = () => {
    updateMutation.mutate(preferences);
  };

  if (isLoading) {
    return (
      <Card className="border-border dark:border-border shadow-sm bg-background/50 backdrop-blur-sm rounded-2xl">
        <CardContent className="h-40 flex items-center justify-center">
          <Spinner />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/80 dark:bg-background/60 backdrop-blur-2xl border-border shadow-2xl shadow-amber-500/5 rounded-3xl overflow-hidden">
      <CardHeader className="border-b border-border dark:border-border pb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center text-amber-600">
            <BellRing className="h-6 w-6" />
          </div>
          <div>
            <CardTitle className="text-xl font-display font-bold text-foreground">
              Communication Preferences
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              Control how we keep you updated
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-8 space-y-8">
        {/* Order Updates */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-foreground uppercase tracking-tight">
                Order Lifecycle
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                Real-time alerts for your purchases
              </p>
            </div>
            <div className="px-3 py-1 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full text-[10px] font-bold uppercase tracking-widest border border-amber-100 dark:border-amber-800">
              Transactional
            </div>
          </div>

          <div className="grid gap-4">
            <PreferenceItem
              id="order-confirmation"
              icon={<Mail className="h-4 w-4" />}
              label="Order Confirmation"
              description="Immediate receipt of your order placement"
              checked={preferences.order_confirmation || false}
              onCheckedChange={(checked) =>
                handleToggle("order_confirmation", checked)
              }
            />
            <PreferenceItem
              id="order-shipped"
              icon={<Truck className="h-4 w-4" />}
              label="Shipping Updates"
              description="Live tracking details when your order leaves"
              checked={preferences.order_shipped || false}
              onCheckedChange={(checked) =>
                handleToggle("order_shipped", checked)
              }
            />
            <PreferenceItem
              id="order-delivered"
              icon={<CheckCircle className="h-4 w-4" />}
              label="Delivery Confirmation"
              description="Final notification once your style arrives"
              checked={preferences.order_delivered || false}
              onCheckedChange={(checked) =>
                handleToggle("order_delivered", checked)
              }
            />
          </div>
        </div>

        <Separator className="bg-secondary" />

        {/* Browser Notifications */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-foreground uppercase tracking-tight">
                Desktop Alerts
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                Real-time browser notifications
              </p>
            </div>
            <div className="px-3 py-1 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full text-[10px] font-bold uppercase tracking-widest border border-amber-100 dark:border-amber-800">
              Browser
            </div>
          </div>

          <PreferenceItem
            id="browser-notifications"
            icon={<Monitor className="h-4 w-4" />}
            label="Browser Notifications"
            description="Get instant desktop alerts for order updates"
            checked={browserNotificationsEnabled}
            onCheckedChange={handleBrowserNotificationToggle}
          />
        </div>

        <Separator className="bg-secondary" />

        {/* Marketing */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-foreground uppercase tracking-tight">
                Inspiration & Offers
              </h4>
              <p className="text-xs text-muted-foreground mt-1">
                Updates on sales and new collections
              </p>
            </div>
            <div className="px-3 py-1 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-full text-[10px] font-bold uppercase tracking-widest border border-amber-100 dark:border-amber-800">
              Optional
            </div>
          </div>

          <PreferenceItem
            id="marketing-emails"
            icon={<Sparkles className="h-4 w-4" />}
            label="Promotional Content"
            description="Excluisve sales, early access, and style news"
            checked={preferences.marketing_emails || false}
            onCheckedChange={(checked) =>
              handleToggle("marketing_emails", checked)
            }
          />
        </div>

        <div className="pt-4">
          <Button
            onClick={handleSave}
            disabled={updateMutation.isPending}
            className="w-full h-12 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/20 transition-all active:scale-95"
          >
            {updateMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Syncing Preferences...
              </>
            ) : (
              <>
                <Settings2 className="mr-2 h-4 w-4" />
                Save Preferences
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

interface PreferenceItemProps {
  id: string;
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

const PreferenceItem = ({
  id,
  icon,
  label,
  description,
  checked,
  onCheckedChange,
}: PreferenceItemProps) => (
  <div className="flex items-center justify-between p-4 bg-muted/50 dark:bg-card/30 rounded-2xl border border-border dark:border-border group hover:border-amber-100 dark:hover:border-amber-900/50 transition-all duration-300">
    <div className="flex items-center gap-4">
      <div
        className={`p-2.5 rounded-xl transition-colors ${checked ? "bg-background text-amber-600 shadow-sm border border-border dark:border-border" : "bg-secondary text-muted-foreground"}`}
      >
        {icon}
      </div>
      <div>
        <Label
          htmlFor={id}
          className="text-sm font-bold text-foreground cursor-pointer group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors"
        >
          {label}
        </Label>
        <p className="text-[11px] text-muted-foreground font-medium">
          {description}
        </p>
      </div>
    </div>
    <Switch
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      className="data-[state=checked]:bg-amber-600"
    />
  </div>
);
