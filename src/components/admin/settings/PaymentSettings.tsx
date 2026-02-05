import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { CreditCard, Save, Wallet } from "lucide-react";

interface PaymentMethod {
    id: string;
    name: string;
    enabled: boolean;
    config: Record<string, any>;
}

export function PaymentSettings() {
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState<string | null>(null);
    const [methods, setMethods] = useState<PaymentMethod[]>([]);

    useEffect(() => {
        fetchMethods();
    }, []);

    const fetchMethods = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("payment_methods")
                .select("*")
                .order("name");

            if (error) throw error;
            setMethods((data || []).map(item => ({
                ...item,
                config: item.config as Record<string, any>
            })));
        } catch (error) {
            console.error("Error fetching payment methods:", error);
            toast.error("Failed to load payment methods");
        } finally {
            setLoading(false);
        }
    };

    const updateMethod = async (id: string, updates: Partial<PaymentMethod>) => {
        try {
            const { error } = await supabase
                .from("payment_methods")
                .update(updates)
                .eq("id", id);

            if (error) throw error;

            setMethods(methods.map(m => m.id === id ? { ...m, ...updates } : m));
            toast.success("Payment method updated");
        } catch (error) {
            toast.error("Failed to update payment method");
        }
    };

    const handleConfigChange = (id: string, key: string, value: string | number) => {
        const method = methods.find(m => m.id === id);
        if (!method) return;

        setMethods(methods.map(m =>
            m.id === id ? { ...m, config: { ...m.config, [key]: value } } : m
        ));
    };

    const saveConfig = async (id: string) => {
        const method = methods.find(m => m.id === id);
        if (!method) return;

        setSaving(id);
        try {
            await updateMethod(id, { config: method.config });
        } finally {
            setSaving(null);
        }
    };

    if (loading) {
        return <div className="p-4">Loading payments...</div>;
    }

    return (
        <div className="space-y-6">
            {methods.map((method) => (
                <Card key={method.id} className="border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                    <CardHeader className="bg-slate-50 dark:bg-slate-800/50 pb-4">
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-3 text-lg">
                                {method.name === "Stripe" ? (
                                    <CreditCard className="h-5 w-5 text-indigo-500" />
                                ) : (
                                    <Wallet className="h-5 w-5 text-emerald-500" />
                                )}
                                {method.name}
                            </CardTitle>
                            <div className="flex items-center gap-3">
                                <Label htmlFor={`enable-${method.id}`} className="text-sm font-medium text-slate-600 dark:text-slate-400">
                                    {method.enabled ? "Enabled" : "Disabled"}
                                </Label>
                                <Switch
                                    id={`enable-${method.id}`}
                                    checked={method.enabled}
                                    onCheckedChange={(checked) => updateMethod(method.id, { enabled: checked })}
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-6">
                        {method.name === "Stripe" && (
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Publishable Key</Label>
                                        <Input
                                            type="text"
                                            value={method.config.publishable_key || ""}
                                            onChange={(e) => handleConfigChange(method.id, "publishable_key", e.target.value)}
                                            placeholder="pk_test_..."
                                            className="font-mono text-sm"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Secret Key</Label>
                                        <Input
                                            type="password"
                                            value={method.config.secret_key || ""}
                                            onChange={(e) => handleConfigChange(method.id, "secret_key", e.target.value)}
                                            placeholder="sk_test_..."
                                            className="font-mono text-sm"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        {method.name === "Cash on Delivery" && (
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Additional Fee (Optional)</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        value={method.config.additional_fee || 0}
                                        onChange={(e) => handleConfigChange(method.id, "additional_fee", Number(e.target.value))}
                                        placeholder="0"
                                        className="max-w-xs"
                                    />
                                    <p className="text-sm text-muted-foreground">Extra charge for COD orders</p>
                                </div>
                            </div>
                        )}

                        <div className="flex justify-end mt-4">
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => saveConfig(method.id)}
                                disabled={saving === method.id}
                            >
                                {saving === method.id ? "Saving..." : "Save Configuration"}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            ))}

            {methods.length === 0 && (
                <div className="text-center py-8 text-slate-400">
                    No payment methods found. Please check database migration.
                </div>
            )}
        </div>
    );
}
