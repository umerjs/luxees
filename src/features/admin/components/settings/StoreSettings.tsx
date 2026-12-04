import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Label } from "@/shared/ui/label";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { supabase } from "@/shared/lib/supabase/client";
import { toast } from "sonner";
import { logger } from "@/shared/lib/logger";
import { Store, Save } from "lucide-react";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";

interface TaxRate {
  id: string;
  name: string;
  rate: number;
  country: string;
  state: string | null;
  active: boolean | null;
}

export function StoreSettings() {
  const { refreshSettings } = useStoreSettings();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [newTaxRate, setNewTaxRate] = useState({
    name: "",
    rate: 0,
    country: "US",
    state: "",
  });

  const [storeInfo, setStoreInfo] = useState({
    store_name: "Luxee Store",
    support_email: "support@luxee.com",
    currency: "PKR",
    footer_description: "",
    social_facebook: "",
    social_instagram: "",
    social_whatsapp: "",
    social_x: "",
    store_phone: "",
    store_address: "",
  });

  useEffect(() => {
    fetchTaxRates();
    fetchStoreSettings();
  }, []);

  const fetchStoreSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("store_settings")
        .select("key, value");

      if (error) throw error;

      if (data) {
        const settings = data.reduce((acc: any, item: any) => {
          acc[item.key] = item.value;
          return acc;
        }, {});

        setStoreInfo({
          store_name: settings.store_name || "Luxee Store",
          support_email: settings.support_email || "support@luxee.com",
          currency: settings.currency || "PKR",
          footer_description: settings.footer_description || "",
          social_facebook: settings.social_facebook || "",
          social_instagram: settings.social_instagram || "",
          social_whatsapp: settings.social_whatsapp || "",
          social_x: settings.social_x || "",
          store_phone: settings.store_phone || "",
          store_address: settings.store_address || "",
        });
      }
    } catch (error) {
      logger.error("Error fetching store settings", error);
    }
  };

  const handleUpdateStoreInfo = async () => {
    try {
      setSaving(true);

      const updates = [
        { key: "store_name", value: storeInfo.store_name },
        { key: "support_email", value: storeInfo.support_email },
        { key: "currency", value: storeInfo.currency },
        { key: "footer_description", value: storeInfo.footer_description },
        { key: "social_facebook", value: storeInfo.social_facebook },
        { key: "social_instagram", value: storeInfo.social_instagram },
        { key: "social_whatsapp", value: storeInfo.social_whatsapp },
        { key: "social_x", value: storeInfo.social_x },
        { key: "store_phone", value: storeInfo.store_phone },
        { key: "store_address", value: storeInfo.store_address },
      ];

      const { error } = await supabase
        .from("store_settings")
        .upsert(updates, { onConflict: "key" });

      if (error) throw error;

      await refreshSettings();
      toast.success("Store settings updated successfully");
    } catch (error) {
      logger.error("Error updating store settings", error);
      toast.error("Failed to update store settings");
    } finally {
      setSaving(false);
    }
  };

  const fetchTaxRates = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("tax_rates")
        .select("*")
        .order("country");

      if (error) throw error;
      setTaxRates(data || []);
    } catch (error) {
      logger.error("Error fetching tax rates", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTaxRate = async () => {
    if (!newTaxRate.name || newTaxRate.rate <= 0) {
      toast.error("Please enter a valid tax name and rate");
      return;
    }

    try {
      setSaving(true);
      const { error } = await supabase.from("tax_rates").insert([
        {
          name: newTaxRate.name,
          rate: newTaxRate.rate,
          country: newTaxRate.country,
          state: newTaxRate.state || null,
          active: true,
        },
      ]);

      if (error) throw error;

      toast.success("Tax rate added successfully");
      setNewTaxRate({ name: "", rate: 0, country: "US", state: "" });
      fetchTaxRates();
    } catch (error) {
      logger.error("Error adding tax rate", error);
      toast.error("Failed to add tax rate");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTaxRate = async (id: string) => {
    try {
      const { error } = await supabase.from("tax_rates").delete().eq("id", id);
      if (error) throw error;
      toast.success("Tax rate deleted");
      fetchTaxRates();
    } catch (error) {
      toast.error("Failed to delete tax rate");
    }
  };

  if (loading) {
    return <div className="p-4">Loading settings...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Store Info Card */}
      <Card className="border-border dark:border-border shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Store className="h-5 w-5 text-amber-500" />
            Store Information
          </CardTitle>
          <CardDescription>
            Basic store information and branding
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="storeName">Store Name</Label>
              <div className="flex gap-2">
                <Input
                  id="storeName"
                  value={storeInfo.store_name}
                  onChange={(e) =>
                    setStoreInfo({ ...storeInfo, store_name: e.target.value })
                  }
                  className="bg-background"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="storeEmail">Support Email</Label>
              <Input
                id="storeEmail"
                type="email"
                value={storeInfo.support_email}
                onChange={(e) =>
                  setStoreInfo({ ...storeInfo, support_email: e.target.value })
                }
                className="bg-background"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="storePhone">Phone Number</Label>
              <Input
                id="storePhone"
                value={storeInfo.store_phone}
                onChange={(e) =>
                  setStoreInfo({ ...storeInfo, store_phone: e.target.value })
                }
                placeholder="+92 XXX XXXXXXX"
                className="bg-background"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="storeAddress">Store Address</Label>
              <Input
                id="storeAddress"
                value={storeInfo.store_address}
                onChange={(e) =>
                  setStoreInfo({ ...storeInfo, store_address: e.target.value })
                }
                placeholder="123 Fashion Ave, Lahore, Pakistan"
                className="bg-background"
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="footerDesc">Footer/About Description</Label>
              <textarea
                id="footerDesc"
                rows={3}
                value={storeInfo.footer_description}
                onChange={(e) =>
                  setStoreInfo({
                    ...storeInfo,
                    footer_description: e.target.value,
                  })
                }
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Brief description of your store for the footer..."
              />
            </div>

            <div className="md:col-span-2 mt-4">
              <h3 className="text-sm font-semibold mb-4 border-b pb-2">
                Social Media Links
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="fb">Facebook URL</Label>
                  <Input
                    id="fb"
                    value={storeInfo.social_facebook}
                    onChange={(e) =>
                      setStoreInfo({
                        ...storeInfo,
                        social_facebook: e.target.value,
                      })
                    }
                    placeholder="https://facebook.com/..."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ig">Instagram URL</Label>
                  <Input
                    id="ig"
                    value={storeInfo.social_instagram}
                    onChange={(e) =>
                      setStoreInfo({
                        ...storeInfo,
                        social_instagram: e.target.value,
                      })
                    }
                    placeholder="https://instagram.com/..."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tw">X (Twitter) URL</Label>
                  <Input
                    id="tw"
                    value={storeInfo.social_x}
                    onChange={(e) =>
                      setStoreInfo({ ...storeInfo, social_x: e.target.value })
                    }
                    placeholder="https://x.com/..."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="wa">WhatsApp Link</Label>
                  <Input
                    id="wa"
                    value={storeInfo.social_whatsapp}
                    onChange={(e) =>
                      setStoreInfo({
                        ...storeInfo,
                        social_whatsapp: e.target.value,
                      })
                    }
                    placeholder="https://wa.me/..."
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t">
            <Button onClick={handleUpdateStoreInfo} disabled={saving}>
              {saving ? (
                "Saving..."
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Store Settings
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tax Rates Card */}
      <Card className="border-border dark:border-border shadow-sm">
        <CardHeader>
          <CardTitle>Tax Configuration</CardTitle>
          <CardDescription>
            Manage tax rates for different regions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Existing Tax Rates */}
          {taxRates.length > 0 && (
            <div className="space-y-2">
              <Label>Current Tax Rates</Label>
              <div className="space-y-2">
                {taxRates.map((rate) => (
                  <div
                    key={rate.id}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div>
                      <span className="font-medium">{rate.name}</span>
                      <span className="text-muted-foreground ml-2">
                        ({rate.country}
                        {rate.state ? `, ${rate.state}` : ""})
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-semibold">{rate.rate}%</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-500 hover:text-red-600"
                        onClick={() => handleDeleteTaxRate(rate.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Add New Tax Rate */}
          <div className="border-t pt-4">
            <Label className="mb-3 block">Add New Tax Rate</Label>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="taxName" className="text-xs">
                  Name
                </Label>
                <Input
                  id="taxName"
                  value={newTaxRate.name}
                  onChange={(e) =>
                    setNewTaxRate({ ...newTaxRate, name: e.target.value })
                  }
                  placeholder="e.g. Sales Tax"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="taxRate" className="text-xs">
                  Rate (%)
                </Label>
                <Input
                  id="taxRate"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={newTaxRate.rate}
                  onChange={(e) =>
                    setNewTaxRate({
                      ...newTaxRate,
                      rate: parseFloat(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="taxCountry" className="text-xs">
                  Country
                </Label>
                <Input
                  id="taxCountry"
                  value={newTaxRate.country}
                  onChange={(e) =>
                    setNewTaxRate({ ...newTaxRate, country: e.target.value })
                  }
                  placeholder="US"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="taxState" className="text-xs">
                  State (Optional)
                </Label>
                <Input
                  id="taxState"
                  value={newTaxRate.state}
                  onChange={(e) =>
                    setNewTaxRate({ ...newTaxRate, state: e.target.value })
                  }
                  placeholder="CA"
                />
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button onClick={handleAddTaxRate} disabled={saving}>
                {saving ? (
                  "Adding..."
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Add Tax Rate
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
