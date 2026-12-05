import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { Badge } from "@/shared/ui/badge";
import { CreditCard, Wallet, CheckCircle, Loader2 } from "lucide-react";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { logger } from "@/shared/lib/logger";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";

export function PaymentSettings() {
  const { refreshSettings } = useStoreSettings();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    stripe_enabled: true,
    cod_enabled: true,
  });

  useEffect(() => {
    fetchPaymentSettings();
  }, []);

  const fetchPaymentSettings = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("store_settings")
        .select("key, value")
        .in("key", ["stripe_enabled", "cod_enabled"]);

      if (error) throw error;

      if (data) {
        const mapped = data.reduce((acc: any, item: any) => {
          acc[item.key] = item.value === "true";
          return acc;
        }, {});

        setSettings({
          stripe_enabled: mapped.stripe_enabled || false,
          cod_enabled: mapped.cod_enabled !== false,
        });
      }
    } catch (err) {
      logger.error("Error fetching payment settings:", err);
    } finally {
      setLoading(false);
    }
  };

  const toggleSetting = async (
    key: "stripe_enabled" | "cod_enabled",
    value: boolean,
  ) => {
    try {
      setSaving(true);

      // Attempt to update first
      const { data, error: updateError } = await supabase
        .from("store_settings")
        .update({ value: String(value) })
        .eq("key", key)
        .select();

      // If update fails or no rows updated, try to insert
      if (updateError || !data || data.length === 0) {
        logger.info("Update failed or no rows, attempting insert for:", key);
        const { error: insertError } = await supabase
          .from("store_settings")
          .upsert({ key, value: String(value) }, { onConflict: "key" });

        if (insertError) {
          logger.error("Upsert error:", insertError);
          throw insertError;
        }
      }

      setSettings((prev) => ({ ...prev, [key]: value }));
      await refreshSettings();
      toast.success(`${key.replace("_", " ")} updated`);
    } catch (err) {
      logger.error("Error updating payment setting:", err);
      toast.error("Failed to update setting");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stripe Card */}
      <Card className="border-border dark:border-border shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/50 pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-3 text-lg">
              <CreditCard className="h-5 w-5 text-amber-500" />
              Stripe Payments
            </CardTitle>
            <div className="flex items-center gap-3">
              <Label
                htmlFor="stripe-enable"
                className="text-sm font-medium text-muted-foreground dark:text-muted-foreground"
              >
                {settings.stripe_enabled ? "Active" : "Disabled"}
              </Label>
              <Switch
                id="stripe-enable"
                checked={settings.stripe_enabled}
                onCheckedChange={(val) => toggleSetting("stripe_enabled", val)}
                disabled={saving}
              />
            </div>
          </div>
          <CardDescription>
            Accept credit cards, debit cards, and other payment methods
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-3">
                <CreditCard className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">Credit/Debit Cards</p>
                  <p className="text-sm text-muted-foreground">
                    Visa, Mastercard, Amex
                  </p>
                </div>
              </div>
              <Badge
                className={
                  settings.stripe_enabled
                    ? "bg-green-500/10 text-green-500"
                    : "bg-secondary text-muted-foreground"
                }
              >
                {settings.stripe_enabled ? "Connected" : "Offline"}
              </Badge>
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-blue-700 dark:text-blue-300">
                <strong>Note:</strong> Card checkout via Stripe requires{" "}
                <code className="font-mono text-xs">STRIPE_SECRET_KEY</code>{" "}
                configured in your Supabase Edge Function secrets.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cash on Delivery Card */}
      <Card className="border-border dark:border-border shadow-sm overflow-hidden">
        <CardHeader className="bg-muted/50 pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-3 text-lg">
              <Wallet className="h-5 w-5 text-emerald-500" />
              Cash on Delivery
            </CardTitle>
            <div className="flex items-center gap-3">
              <Label
                htmlFor="cod-enable"
                className="text-sm font-medium text-muted-foreground dark:text-muted-foreground"
              >
                {settings.cod_enabled ? "Available" : "Unavailable"}
              </Label>
              <Switch
                id="cod-enable"
                checked={settings.cod_enabled}
                onCheckedChange={(val) => toggleSetting("cod_enabled", val)}
                disabled={saving}
              />
            </div>
          </div>
          <CardDescription>
            Allow customers to pay when they receive their order
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">
            Cash on delivery is available for all domestic orders. No additional
            configuration required.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
