import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    MapPin,
    Navigation,
    Phone,
    CheckCircle,
    Package,
} from "lucide-react";
import { SearchInput } from "@/components/ui/SearchInput";
import { toast } from "sonner";
import { format } from "date-fns";

interface Delivery {
    id: string;
    order_number: string;
    customer: string;
    address: string;
    phone: string;
    status: string;
    time_slot: string;
    packages: number;
    instructions: string;
    order_id: string;
}

const DeliveryDashboard = () => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState("active");
    const [loading, setLoading] = useState(true);
    const [deliveries, setDeliveries] = useState<Delivery[]>([]);
    const [searchQuery, setSearchQuery] = useState("");

    const fetchDeliveries = async () => {
        if (!user?.id) return;

        try {
            // Fetch orders assigned to this delivery person (shipped status)
            const { data, error } = await supabase
                .from('orders')
                .select(`
                    id,
                    order_number,
                    status,
                    shipping_address_line1,
                    shipping_city,
                    shipping_state,
                    notes,
                    created_at,
                    profiles:user_id (
                        full_name,
                        phone
                    )
                `)
                .in('status', ['shipped', 'out_for_delivery', 'delivered'])
                .order('created_at', { ascending: false })
                .limit(50);

            if (error) throw error;

            const transformed: Delivery[] = (data || []).map((order: any) => ({
                id: order.id,
                order_number: order.order_number,
                customer: order.profiles?.full_name || "Customer",
                address: `${order.shipping_address_line1 || ""}, ${order.shipping_city || ""}, ${order.shipping_state || ""}`,
                phone: order.profiles?.phone || "",
                status: order.status,
                time_slot: format(new Date(order.created_at), 'MMM dd, h:mm a'),
                packages: 1,
                instructions: order.notes || "",
                order_id: order.id
            }));

            setDeliveries(transformed);
        } catch (error: any) {
            console.error("Error fetching deliveries:", error.message);
            toast.error("Failed to load deliveries");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDeliveries();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.id]);

    const handleStatusUpdate = async (orderId: string, newStatus: string) => {
        try {
            const updateData: any = { status: newStatus };
            if (newStatus === 'delivered') {
                updateData.delivered_at = new Date().toISOString();
            }

            const { error } = await supabase
                .from('orders')
                .update(updateData)
                .eq('id', orderId);

            if (error) throw error;

            toast.success(`Order marked as ${newStatus.replace('_', ' ')}`);
            fetchDeliveries();
        } catch (error: any) {
            toast.error("Failed to update status: " + error.message);
        }
    };

    const openMap = (address: string) => {
        window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, '_blank');
    };

    const callCustomer = (phone: string) => {
        window.location.href = `tel:${phone}`;
    };

    if (loading) {
        return <div className="p-8 text-center">Loading deliveries...</div>;
    }

    const activeDeliveries = deliveries.filter(d => d.status !== 'delivered');
    const completedDeliveries = deliveries.filter(d => d.status === 'delivered');

    const DeliveryCard = ({ delivery }: { delivery: Delivery }) => (
        <Card className="mb-4 overflow-hidden border-l-4 border-l-primary">
            <CardContent className="p-5">
                <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-lg">{delivery.order_number}</h3>
                            <Badge variant={delivery.status === 'shipped' ? 'default' : 'secondary'} className="capitalize">
                                {delivery.status.replace(/_/g, ' ')}
                            </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{delivery.time_slot}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => openMap(delivery.address)}>
                        <Navigation className="h-5 w-5 text-blue-600" />
                    </Button>
                </div>

                <div className="space-y-3 mb-4">
                    <div className="flex items-start gap-3">
                        <MapPin className="h-5 w-5 text-gray-400 mt-0.5 shrink-0" />
                        <p className="font-medium text-gray-800">{delivery.address}</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Package className="h-5 w-5 text-gray-400" />
                        <p className="text-sm text-gray-600">{delivery.packages} Package(s)</p>
                    </div>
                    {delivery.instructions && (
                        <div className="bg-amber-50 p-3 rounded-lg text-sm text-amber-800 border border-amber-100">
                            <span className="font-semibold">Note:</span> {delivery.instructions}
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t">
                    <Button variant="outline" className="w-full" onClick={() => callCustomer(delivery.phone)}>
                        <Phone className="h-4 w-4 mr-2" />
                        Call
                    </Button>
                    {delivery.status !== 'delivered' ? (
                        <Button className="w-full bg-green-600 hover:bg-green-700" onClick={() => handleStatusUpdate(delivery.order_id, 'delivered')}>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            Delivered
                        </Button>
                    ) : (
                        <Button variant="secondary" className="w-full" disabled>
                            Completed
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );

    return (
        <div className="max-w-md mx-auto min-h-screen bg-gray-50 pb-20">
            <div className="bg-white p-4 sticky top-0 z-10 shadow-sm border-b">
                <div className="flex justify-between items-center mb-4">
                    <h1 className="text-xl font-bold">My Deliveries</h1>
                    <Badge variant="outline" className="text-sm py-1">
                        {activeDeliveries.length} Remaining
                    </Badge>
                </div>

                <SearchInput
                    placeholder="Search order # or address..."
                    className="pl-9 bg-gray-50"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onClear={() => setSearchQuery("")}
                />
            </div>

            <div className="p-4">
                <Tabs defaultValue="active" value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-2 mb-6">
                        <TabsTrigger value="active">Active</TabsTrigger>
                        <TabsTrigger value="completed">Completed</TabsTrigger>
                    </TabsList>

                    <TabsContent value="active" className="space-y-4">
                        {activeDeliveries.length > 0 ? (
                            activeDeliveries.map(d => <DeliveryCard key={d.id} delivery={d} />)
                        ) : (
                            <div className="text-center py-12 text-muted-foreground">
                                <CheckCircle className="h-12 w-12 mx-auto mb-3 text-green-500" />
                                <p>No active deliveries!</p>
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="completed" className="space-y-4">
                        {completedDeliveries.length > 0 ? (
                            completedDeliveries.map(d => <DeliveryCard key={d.id} delivery={d} />)
                        ) : (
                            <div className="text-center py-12 text-muted-foreground">
                                <p>No completed deliveries yet</p>
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
};

export default DeliveryDashboard;
