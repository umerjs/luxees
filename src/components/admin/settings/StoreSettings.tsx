import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Store, Save } from "lucide-react";

interface StoreSettingsData {
    id?: string;
    store_name: string;
    store_email: string;
    currency: string;
    tax_rate: number;
}

export function StoreSettings() {
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [settings, setSettings] = useState<StoreSettingsData>({
        store_name: "Luxee Store",
        store_email: "",
        currency: "PKR",
        tax_rate: 0,
    });

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("store_settings")
                .select("*")
                .maybeSingle();

            if (error) throw error;

            if (data) {
                setSettings(data);
            }
        } catch (error) {
            console.error("Error fetching store settings:", error);
            // Don't show error toast on first load if table is empty/missing to avoid admin confusion
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);

            const { parse } = await import("postcss");
            // check if row exists
            const { data: existing } = await supabase.from("store_settings").select("id").maybeSingle();

            let error;
            if (existing) {
                const { error: updateError } = await supabase
                    .from("store_settings")
                    .update({
                        store_name: settings.store_name,
                        store_email: settings.store_email,
                        currency: settings.currency,
                        tax_rate: settings.tax_rate,
                        updated_at: new Date().toISOString(),
                    })
                    .eq("id", existing.id);
                error = updateError;
            } else {
                const { error: insertError } = await supabase
                    .from("store_settings")
                    .insert([{
                        store_name: settings.store_name,
                        store_email: settings.store_email,
                        currency: settings.currency,
                        tax_rate: settings.tax_rate,
                    }]);
                error = insertError;
            }

            if (error) throw error;

            toast.success("Store settings updated successfully");
        } catch (error) {
            console.error("Error saving store settings:", error);
            toast.error("Failed to update store settings");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="p-4">Loading settings...</div>;
    }

    return (
        <Card className="border-slate-200 dark:border-slate-700 shadow-sm">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Store className="h-5 w-5 text-indigo-500" />
                    General Store Settings
                </CardTitle>
                <CardDescription>
                    Manage your store's basic information and regional preferences
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="storeName">Store Name</Label>
                        <Input
                            id="storeName"
                            value={settings.store_name}
                            onChange={(e) => setSettings({ ...settings, store_name: e.target.value })}
                            placeholder="e.g. Luxee Store"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="storeEmail">Support Email</Label>
                        <Input
                            id="storeEmail"
                            type="email"
                            value={settings.store_email}
                            onChange={(e) => setSettings({ ...settings, store_email: e.target.value })}
                            placeholder="support@example.com"
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="currency">Currency</Label>
                        <Select
                            value={settings.currency}
                            onValueChange={(value) => setSettings({ ...settings, currency: value })}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select currency" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="PKR">Pakistani Rupee (PKR)</SelectItem>
                                <SelectItem value="USD">US Dollar (USD)</SelectItem>
                                <SelectItem value="EUR">Euro (EUR)</SelectItem>
                                <SelectItem value="GBP">British Pound (GBP)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="taxRate">Tax Rate (%)</Label>
                        <Input
                            id="taxRate"
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={settings.tax_rate}
                            onChange={(e) => setSettings({ ...settings, tax_rate: parseFloat(e.target.value) || 0 })}
                        />
                    </div>
                </div>

                <div className="flex justify-end pt-4">
                    <Button onClick={handleSave} disabled={saving} className="bg-indigo-600 hover:bg-indigo-700">
                        {saving ? "Saving..." : (
                            <>
                                <Save className="mr-2 h-4 w-4" />
                                Save Changes
                            </>
                        )}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
