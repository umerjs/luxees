import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import {
    Package,
    Barcode,
    ArrowRight,
    ClipboardList,
    AlertTriangle,
    History,
    CheckCircle
} from "lucide-react";
import { SearchInput } from "@/components/ui/SearchInput";
import { format } from "date-fns";
import { formatCurrency, getErrorMessage } from "@/lib/utils";
import { toast } from "sonner";

const WarehouseDashboard = () => {
    interface PendingOrder {
      id: string;
      order_number?: string | null;
      created_at: string;
      total_amount: number;
      notes?: string | null;
    }
    const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([]);
    const [lowStockCount, setLowStockCount] = useState(0);
    const [shippedToday, setShippedToday] = useState(0);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");

    const fetchData = async () => {
        try {
            // 1. Fetch Pending Orders (Paid but not yet shipped)
            // Note: We might want to filter out orders that are already assigned to a courier
            const { data: orders, error: ordersError } = await supabase
                .from('orders')
                .select('*')
                .in('status', ['paid', 'processing'])
                .order('created_at', { ascending: true });

            if (ordersError) throw ordersError;
            setPendingOrders(orders || []);

            // 2. Fetch Low Stock Count
            const { count: lowStock, error: stockError } = await supabase
                .from('products')
                .select('*', { count: 'exact', head: true })
                .lt('stock', 10);

            if (stockError) throw stockError;
            setLowStockCount(lowStock || 0);

            // 3. Fetch Shipped Today
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const { count: shipped, error: shippedError } = await supabase
                .from('orders')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'shipped')
                .gte('updated_at', today.toISOString());

            if (shippedError) throw shippedError;
            setShippedToday(shipped || 0);

        } catch (error) {
            console.error("Error fetching warehouse data:", getErrorMessage(error));
            toast.error("Failed to load warehouse data");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();

        // Realtime subscriptions
        const ordersChannel = supabase
            .channel('warehouse_orders')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => fetchData())
            .subscribe();

        const productsChannel = supabase
            .channel('warehouse_products')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, () => fetchData())
            .subscribe();

        return () => {
            supabase.removeChannel(ordersChannel);
            supabase.removeChannel(productsChannel);
        };
    }, []);

    const handlePackOrder = (orderId: string) => {
        toast.info(`Preparing Packing Station for Order #${orderId.substring(0, 8)}`);
        // Future: Open packing interface or print label
    };

    if (loading) {
        return <div className="p-8 text-center">Initializing warehouse terminal...</div>;
    }

    return (
        <div className="p-8 max-w-7xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold">Warehouse Operations</h1>
                    <p className="text-muted-foreground mt-1">Manage inventory, packing, and returns</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" className="gap-2">
                        <History className="h-4 w-4" />
                        Log
                    </Button>
                    <Button className="gap-2">
                        <Barcode className="h-4 w-4" />
                        Scan Item
                    </Button>
                </div>
            </div>

            <div className="grid md:grid-cols-3 gap-6 mb-8">
                <Card className="bg-blue-50 border-blue-100">
                    <CardContent className="p-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-blue-100 text-blue-600 rounded-lg">
                                <ClipboardList className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-blue-600">Pending Orders</p>
                                <h3 className="text-3xl font-bold text-blue-900">{pendingOrders.length}</h3>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-amber-50 border-amber-100">
                    <CardContent className="p-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-amber-100 text-amber-600 rounded-lg">
                                <AlertTriangle className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-amber-600">Low Stock Items</p>
                                <h3 className="text-3xl font-bold text-amber-900">{lowStockCount}</h3>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-green-50 border-green-100">
                    <CardContent className="p-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 bg-green-100 text-green-600 rounded-lg">
                                <Package className="h-6 w-6" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-green-600">Shipped Today</p>
                                <h3 className="text-3xl font-bold text-green-900">{shippedToday}</h3>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
                {/* Packing Queue */}
                <Card className="h-full">
                    <CardHeader>
                        <CardTitle className="flex justify-between items-center">
                            <span>Packing Queue</span>
                            <Badge variant={pendingOrders.length > 5 ? "destructive" : "default"}>
                                {pendingOrders.length > 0 ? "Active" : "Clear"}
                            </Badge>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {pendingOrders.length > 0 ? (
                                pendingOrders.map((order) => (
                                    <div key={order.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group">
                                        <div className="flex items-center gap-4">
                                            <div className="h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-500">
                                                #{order.order_number?.split('-')[1]?.substring(0, 2) || "!!"}
                                            </div>
                                            <div>
                                                <p className="font-semibold">{order.order_number || `Order #${order.id.substring(0, 8)}`}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    {format(new Date(order.created_at), 'MMM dd, h:mm a')} • {formatCurrency(order.total_amount)}
                                                </p>
                                                {order.notes && (
                                                    <p className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded mt-1 border border-amber-100 italic">
                                                        Note: {order.notes}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                        <Button size="sm" variant="ghost" className="group-hover:translate-x-1 transition-transform" onClick={() => handlePackOrder(order.id)}>
                                            Pack <ArrowRight className="ml-2 h-4 w-4" />
                                        </Button>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-12 text-muted-foreground bg-gray-50 rounded-xl border border-dashed">
                                    <CheckCircle className="h-12 w-12 mx-auto mb-3 text-green-500 opacity-50" />
                                    <p>No orders pending for packing</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Inventory Search */}
                <Card className="h-full">
                    <CardHeader>
                        <CardTitle>Inventory Lookup</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="mb-6">
                            <SearchInput
                                placeholder="Search SKU, Name or Barcode..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onClear={() => setSearchQuery("")}
                            />
                        </div>

                        <div className="text-center py-12 text-muted-foreground border-2 border-dashed rounded-xl">
                            <Barcode className="h-12 w-12 mx-auto mb-3 opacity-20" />
                            <p>Scan barcode or search to view item details</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default WarehouseDashboard;
