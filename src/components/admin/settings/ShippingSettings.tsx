import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Truck, Plus, Trash2, MapPin } from "lucide-react";

interface ShippingZone {
    id: string;
    name: string;
    countries: string[];
    base_price: number;
    weight_price: number;
}

export function ShippingSettings() {
    const [loading, setLoading] = useState(false);
    const [zones, setZones] = useState<ShippingZone[]>([]);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingZone, setEditingZone] = useState<Partial<ShippingZone>>({
        name: "",
        countries: [],
        base_price: 0,
        weight_price: 0
    });

    useEffect(() => {
        fetchZones();
    }, []);

    const fetchZones = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from("shipping_zones")
                .select("*")
                .order("name");

            if (error) throw error;
            setZones(data || []);
        } catch (error) {
            console.error("Error fetching shipping zones:", error);
            toast.error("Failed to load shipping zones");
        } finally {
            setLoading(false);
        }
    };

    const handleSaveZone = async () => {
        try {
            if (!editingZone.name) {
                toast.error("Zone name is required");
                return;
            }

            if (editingZone.id) {
                const { error } = await supabase
                    .from("shipping_zones")
                    .update(editingZone)
                    .eq("id", editingZone.id);
                if (error) throw error;
                toast.success("Zone updated");
            } else {
                const { error } = await supabase
                    .from("shipping_zones")
                    .insert([editingZone as any]);
                if (error) throw error;
                toast.success("Zone created");
            }

            setDialogOpen(false);
            fetchZones();
            setEditingZone({ name: "", countries: [], base_price: 0, weight_price: 0 });
        } catch (error) {
            console.error("Error saving zone:", error);
            toast.error("Failed to save zone");
        }
    };

    const handleDeleteZone = async (id: string) => {
        if (!confirm("Are you sure you want to delete this zone?")) return;

        try {
            const { error } = await supabase.from("shipping_zones").delete().eq("id", id);
            if (error) throw error;
            toast.success("Zone deleted");
            fetchZones();
        } catch (error) {
            toast.error("Failed to delete zone");
        }
    };

    if (loading) return <div>Loading zones...</div>;

    return (
        <Card className="border-slate-200 dark:border-slate-700 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle className="flex items-center gap-2">
                        <Truck className="h-5 w-5 text-indigo-500" />
                        Shipping Zones
                    </CardTitle>
                    <CardDescription>
                        Configure shipping rates for different regions
                    </CardDescription>
                </div>
                <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                    <DialogTrigger asChild>
                        <Button onClick={() => setEditingZone({ name: "", countries: [], base_price: 0, weight_price: 0 })}>
                            <Plus className="h-4 w-4 mr-2" />
                            Add Zone
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{editingZone.id ? "Edit Zone" : "New Shipping Zone"}</DialogTitle>
                            <DialogDescription>Define rates and regions for this zone.</DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="space-y-2">
                                <Label>Zone Name</Label>
                                <Input
                                    value={editingZone.name || ""}
                                    onChange={(e) => setEditingZone({ ...editingZone, name: e.target.value })}
                                    placeholder="e.g. Domestic, International"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Base Price</Label>
                                    <Input
                                        type="number"
                                        value={editingZone.base_price || 0}
                                        onChange={(e) => setEditingZone({ ...editingZone, base_price: Number(e.target.value) })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Price per kg (Optional)</Label>
                                    <Input
                                        type="number"
                                        value={editingZone.weight_price || 0}
                                        onChange={(e) => setEditingZone({ ...editingZone, weight_price: Number(e.target.value) })}
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Countries (Comma separated codes)</Label>
                                <Input
                                    value={(editingZone.countries || []).join(", ")}
                                    onChange={(e) => setEditingZone({ ...editingZone, countries: e.target.value.split(",").map(s => s.trim()).filter(Boolean) })}
                                    placeholder="PK, US, UK"
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                            <Button onClick={handleSaveZone}>Save Zone</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    {zones.map((zone) => (
                        <div key={zone.id} className="flex items-center justify-between p-4 border rounded-lg bg-slate-50 dark:bg-slate-800/50">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <h4 className="font-semibold text-sm">{zone.name}</h4>
                                    <Badge variant="secondary" className="text-xs">
                                        Base: {zone.base_price}
                                    </Badge>
                                </div>
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <MapPin className="h-3 w-3" />
                                    {zone.countries && zone.countries.length > 0 ? zone.countries.join(", ") : "All other regions"}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="ghost" size="icon" onClick={() => { setEditingZone(zone); setDialogOpen(true); }}>
                                    <Plus className="h-4 w-4 rotate-45" /> {/* Edit icon hack or use Edit */}
                                </Button>
                                <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => handleDeleteZone(zone.id)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                    {zones.length === 0 && (
                        <div className="text-center py-6 text-slate-400">
                            No shipping zones defined.
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
