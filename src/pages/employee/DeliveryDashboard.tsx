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
    XCircle,
    Package,
    Search,
    ChevronRight
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const DeliveryDashboard = () => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState("active");
    const [loading, setLoading] = useState(true);

    // Mock data for now - will be replaced by real DB fetch later
    const [deliveries, setDeliveries] = useState([
        {
            id: "ORD-7829",
            customer: "Sarah Johnson",
            address: "456 Oak Avenue, New York, NY 10001",
            phone: "+1 (555) 123-4567",
            status: "out_for_delivery",
            time_slot: "10:00 AM - 12:00 PM",
            packages: 2,
            instructions: "Leave at front desk"
        },
        {
            id: "ORD-9921",
            customer: "Michael Chen",
            address: "789 Pine Lane, Brooklyn, NY 11201",
            phone: "+1 (555) 987-6543",
            status: "pending",
            time_slot: "2:00 PM - 4:00 PM",
            packages: 1,
            instructions: "Ring doorbell twice"
        },
        {
            id: "ORD-1120",
            customer: "Emily Davis",
            address: "321 Elm St, Queens, NY 11375",
            phone: "+1 (555) 456-7890",
            status: "delivered",
            time_slot: "Completed at 9:15 AM",
            packages: 3,
            instructions: null
        }
    ]);

    useEffect(() => {
        // Simulate API call
        setTimeout(() => setLoading(false), 1000);
    }, []);

    const handleStatusUpdate = (id: string, newStatus: string) => {
        toast.success(`Order ${id} marked as ${newStatus.replace('_', ' ')}`);
        setDeliveries(prev => prev.map(d =>
            d.id === id ? { ...d, status: newStatus } : d
        ));
    };

    const openMap = (address: string) => {
        window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, '_blank');
    };

    const callCustomer = (phone: string) => {
        window.location.href = `tel:${phone}`;
    };

    if (loading) {
        return <div className="p-8 text-center">Loading route...</div>;
    }

    const activeDeliveries = deliveries.filter(d => d.status !== 'delivered' && d.status !== 'failed');
    const completedDeliveries = deliveries.filter(d => d.status === 'delivered' || d.status === 'failed');

    const DeliveryCard = ({ delivery }: { delivery: any }) => (
        <Card className="mb-4 overflow-hidden border-l-4 border-l-primary">
            <CardContent className="p-5">
                <div className="flex justify-between items-start mb-3">
                    <div>
                        <div className="flex items-center gap-2">
                            <h3 className="font-bold text-lg">{delivery.id}</h3>
                            <Badge variant={delivery.status === 'out_for_delivery' ? 'default' : 'secondary'} className="capitalize">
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
                        <Button className="w-full bg-green-600 hover:bg-green-700" onClick={() => handleStatusUpdate(delivery.id, 'delivered')}>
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
                    <h1 className="text-xl font-bold">My Route</h1>
                    <Badge variant="outline" className="text-sm py-1">
                        {activeDeliveries.length} Remaining
                    </Badge>
                </div>

                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input placeholder="Search order # or address..." className="pl-9 bg-gray-50" />
                </div>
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
                                <p>All active deliveries completed!</p>
                            </div>
                        )}
                    </TabsContent>

                    <TabsContent value="completed" className="space-y-4">
                        {completedDeliveries.map(d => <DeliveryCard key={d.id} delivery={d} />)}
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    );
};

export default DeliveryDashboard;
