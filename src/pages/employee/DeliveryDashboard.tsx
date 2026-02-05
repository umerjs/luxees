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
    ChevronRight,
    MessageCircle
} from "lucide-react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { OrderChat } from "@/components/chat/OrderChat";
import { toast } from "sonner";
import { format } from "date-fns";

const DeliveryDashboard = () => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState("active");
    const [loading, setLoading] = useState(true);
    const [deliveries, setDeliveries] = useState<any[]>([]);
    const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});

    const fetchDeliveries = async () => {
        if (!user?.id) return;

        try {
            const { data, error }: { data: any, error: any } = await supabase
                .from('order_assignments')
                .select(`
                    id,
                    status,
                    notes,
                    assigned_at,
                    orders (
                        id,
                        order_number,
                        shipping_address_line1,
                        shipping_city,
                        shipping_state,
                        notes,
                        profiles (
                            full_name,
                            phone
                        )
                    )
                `)
                .eq('employee_id', user.id)
                .order('assigned_at', { ascending: false }) as any;

            if (error) throw error;

            // Fetch unread chat counts for these orders
            const orderIds = data.map((a: any) => a.orders?.id).filter(Boolean);
            if (orderIds.length > 0) {
                const { data: unreadData, error: unreadError } = await supabase
                    .from('order_chat_messages' as any)
                    .select('order_id, is_read, sender_id')
                    .in('order_id', orderIds)
                    .eq('is_read', false)
                    .neq('sender_id', user.id);

                if (!unreadError && unreadData) {
                    const counts: Record<string, number> = {};
                    unreadData.forEach((msg: any) => {
                        counts[msg.order_id] = (counts[msg.order_id] || 0) + 1;
                    });
                    setUnreadCounts(counts);
                }
            }

            // Transform data to match UI expectations
            const transformed = data.map((assignment: any) => ({
                assignment_id: assignment.id,
                id: assignment.orders?.order_number || assignment.id,
                customer: assignment.orders?.profiles?.full_name || "Customer",
                address: `${assignment.orders?.shipping_address_line1 || ""}, ${assignment.orders?.shipping_city || ""}, ${assignment.orders?.shipping_state || ""}`,
                phone: assignment.orders?.profiles?.phone || "",
                status: assignment.status,
                time_slot: assignment.assigned_at ? format(new Date(assignment.assigned_at), 'MMM dd, h:mm a') : "As soon as possible",
                packages: 1, // Defaulting to 1 for now or we could count order_items
                instructions: assignment.notes || assignment.orders?.notes || "",
                order_id: assignment.orders?.id
            }));

            setDeliveries(transformed);
        } catch (error: any) {
            console.error("Error fetching deliveries:", error.message);
            toast.error("Failed to load your route");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDeliveries();

        // Realtime subscription
        if (!user?.id) return;

        const channel = supabase
            .channel(`delivery_updates_${user.id}`)
            .on('postgres_changes', {
                event: '*',
                schema: 'public',
                table: 'order_assignments',
                filter: `employee_id=eq.${user.id}`
            }, () => {
                fetchDeliveries();
            })
            .on('postgres_changes', {
                event: 'INSERT',
                schema: 'public',
                table: 'order_chat_messages' as any,
            }, (payload) => {
                // Check if this message is for one of our orders and not from us
                const orderId = payload.new.order_id;
                if (payload.new.sender_id !== user.id) {
                    setUnreadCounts(prev => ({
                        ...prev,
                        [orderId]: (prev[orderId] || 0) + 1
                    }));
                }
            })
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user?.id]);

    const handleStatusUpdate = async (assignmentId: string, newStatus: string) => {
        try {
            const { error } = await (supabase
                .from('order_assignments') as any)
                .update({
                    status: newStatus,
                    completed_at: newStatus === 'delivered' ? new Date().toISOString() : null
                })
                .eq('id', assignmentId);

            if (error) throw error;

            toast.success(`Order marked as ${newStatus.replace('_', ' ')}`);
            // Local state update is handled by realtime subscription, 
            // but we can update it manually for faster feedback if desired.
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
        return <div className="p-8 text-center">Loading route...</div>;
    }

    const activeDeliveries = deliveries.filter(d => d.status !== 'delivered' && d.status !== 'failed');
    const completedDeliveries = deliveries.filter(d => d.status === 'delivered' || d.status === 'failed');

    const DeliveryCard = ({ delivery }: { delivery: any }) => (
        <Card className="mb-4 overflow-hidden border-l-4 border-l-primary">
            <CardContent className="p-5">
                <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-lg">{delivery.id}</h3>
                            <Badge variant={delivery.status === 'out_for_delivery' ? 'default' : 'secondary'} className="capitalize">
                                {delivery.status.replace(/_/g, ' ')}
                            </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{delivery.time_slot}</p>
                    </div>
                    <div className="flex gap-2">
                        <Dialog onOpenChange={(open) => {
                            if (!open) {
                                // Clear unread count when closing chat (assumed read)
                                setUnreadCounts(prev => ({ ...prev, [delivery.order_id]: 0 }));
                            }
                        }}>
                            <DialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="relative text-amber-600 hover:text-amber-700 hover:bg-amber-50">
                                    <MessageCircle className="h-5 w-5" />
                                    {unreadCounts[delivery.order_id] > 0 && (
                                        <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white border-2 border-white animate-pulse">
                                            {unreadCounts[delivery.order_id]}
                                        </span>
                                    )}
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="p-0 border-none bg-transparent max-w-sm">
                                <OrderChat
                                    orderId={delivery.order_id}
                                    currentUserId={user?.id || ""}
                                    role="employee"
                                />
                            </DialogContent>
                        </Dialog>
                        <Button variant="ghost" size="icon" onClick={() => openMap(delivery.address)}>
                            <Navigation className="h-5 w-5 text-blue-600" />
                        </Button>
                    </div>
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
                        <Button className="w-full bg-green-600 hover:bg-green-700" onClick={() => handleStatusUpdate(delivery.assignment_id, 'delivered')}>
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
