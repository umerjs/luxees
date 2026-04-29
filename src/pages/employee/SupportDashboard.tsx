import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare } from "lucide-react";
import { SearchInput } from "@/components/ui/SearchInput";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";

interface ReturnRequest {
    id: string;
    order_id: string;
    user_id: string;
    reason: string;
    status: string;
    created_at: string | null;
    admin_notes: string | null;
}

const SupportDashboard = () => {
    const [tickets, setTickets] = useState<ReturnRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        open: 0,
        avgResponse: "4m 30s",
        satisfaction: "4.8/5"
    });
    const [ticketSearch, setTicketSearch] = useState("");
    const [userSearch, setUserSearch] = useState("");

    const fetchTickets = async () => {
        try {
            // Use return_requests as a proxy for support tickets
            const { data, error } = await supabase
                .from('return_requests')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setTickets(data || []);

            setStats(prev => ({
                ...prev,
                open: (data || []).filter(t => t.status === 'pending').length
            }));
        } catch (error) {
            console.error("Error fetching tickets:", getErrorMessage(error));
            toast.error("Failed to load support requests");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTickets();

        const channel = supabase
            .channel('support_updates')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'return_requests' }, () => fetchTickets())
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return 'secondary';
            case 'approved': return 'default';
            case 'rejected': return 'destructive';
            default: return 'outline';
        }
    };

    const [activeTab, setActiveTab] = useState("all");

    const filteredTickets = tickets.filter(ticket => {
        if (activeTab === 'all') return true;
        if (activeTab === 'pending') return ticket.status === 'pending';
        return ticket.status === activeTab;
    });

    if (loading) {
        return <div className="p-8 text-center">Loading support dashboard...</div>;
    }

    return (
        <div className="p-8 max-w-7xl mx-auto">
            <h1 className="text-3xl font-bold mb-8">Customer Support</h1>

            <div className="grid lg:grid-cols-3 gap-8">
                {/* Operations Panel */}
                <div className="lg:col-span-2 space-y-8">
                    <Card>
                        <CardHeader className="pb-3">
                            <div className="flex justify-between items-center">
                                <CardTitle>Return Requests</CardTitle>
                                <SearchInput
                                    placeholder="Search requests..."
                                    className="h-9"
                                    containerClassName="w-[300px]"
                                    value={ticketSearch}
                                    onChange={(e) => setTicketSearch(e.target.value)}
                                    onClear={() => setTicketSearch("")}
                                />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <Tabs defaultValue="all" value={activeTab} onValueChange={setActiveTab} className="w-full">
                                <TabsList className="mb-4">
                                    <TabsTrigger value="all">All</TabsTrigger>
                                    <TabsTrigger value="pending">Pending</TabsTrigger>
                                    <TabsTrigger value="approved">Approved</TabsTrigger>
                                    <TabsTrigger value="rejected">Rejected</TabsTrigger>
                                </TabsList>
                                <div className="space-y-1">
                                    {filteredTickets.length > 0 ? (
                                        filteredTickets.map((ticket) => (
                                            <div key={ticket.id} className="flex items-start gap-4 p-4 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-gray-100">
                                                <div className="h-10 w-10 mt-1 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                                    R
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-start">
                                                        <h4 className="font-semibold text-gray-900 truncate">Return Request</h4>
                                                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                                                            {formatDistanceToNow(new Date(ticket.created_at || new Date()), { addSuffix: true })}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-gray-500 mt-1">
                                                        #{ticket.id.substring(0, 8)} • Reason: {ticket.reason}
                                                    </p>
                                                    <div className="flex gap-2 mt-2">
                                                        <Badge variant={getStatusColor(ticket.status)} className="text-xs font-normal capitalize">
                                                            {ticket.status}
                                                        </Badge>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="text-center py-12 text-muted-foreground bg-gray-50 rounded-xl border border-dashed">
                                            <MessageSquare className="h-12 w-12 mx-auto mb-3 opacity-20" />
                                            <p>No requests found</p>
                                        </div>
                                    )}
                                </div>
                            </Tabs>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Sidebar */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Quick Stats</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-muted-foreground">Pending Requests</span>
                                <span className="font-bold text-xl">{stats.open}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-muted-foreground">Avg. Response Time</span>
                                <span className="font-bold text-xl text-green-600">{stats.avgResponse}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-muted-foreground">Satisfaction Rate</span>
                                <span className="font-bold text-xl text-blue-600">{stats.satisfaction}</span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Look up User</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <SearchInput
                                placeholder="Email or Phone..."
                                value={userSearch}
                                onChange={(e) => setUserSearch(e.target.value)}
                                onClear={() => setUserSearch("")}
                            />
                            <p className="text-xs text-muted-foreground text-center">
                                Find customer to view history & orders
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default SupportDashboard;
