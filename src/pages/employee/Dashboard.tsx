import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Truck,
    Package,
    MessageSquare,
    Clock,
    CheckCircle,
    AlertCircle,
    BarChart3,
    MapPin,
    Box
} from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";

const EmployeeDashboard = () => {
    const { user } = useAuth();
    const [role, setRole] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        pendingTasks: 0,
        completedToday: 0,
        activeTime: "0h 0m"
    });

    useEffect(() => {
        const fetchEmployeeData = async () => {
            if (!user) return;

            try {
                const { data: roleData } = await supabase
                    .from("user_roles")
                    .select("role")
                    .eq("user_id", user.id)
                    .single();

                if (roleData) {
                    setRole(roleData.role);

                    // Fetch role-specific stats
                    if (roleData.role === 'delivery') {
                        setStats({ pendingTasks: 5, completedToday: 2, activeTime: "3h 15m" });
                    } else if (roleData.role === 'warehouse') {
                        setStats({ pendingTasks: 12, completedToday: 45, activeTime: "4h 0m" });
                    } else if (roleData.role === 'support') {
                        // Check active tickets
                        const { count } = await supabase
                            .from('support_tickets')
                            .select('*', { count: 'exact', head: true })
                            .eq('status', 'open');
                        setStats({ pendingTasks: count || 0, completedToday: 8, activeTime: "5h 20m" });
                    }
                }
            } catch (error) {
                console.error("Error loading dashboard", error);
            } finally {
                setLoading(false);
            }
        };

        fetchEmployeeData();
    }, [user]);

    const QuickActionCard = ({ icon: Icon, title, description, to, color }: any) => (
        <Link to={to} className="block group">
            <Card className="h-full transition-all hover:shadow-md hover:border-primary/50 cursor-pointer">
                <CardContent className="p-6 flex items-start gap-4">
                    <div className={`p-3 rounded-xl ${color} bg-opacity-10 text-white`}>
                        {/* The icon specific color logic helps visual distinction */}
                        <Icon className={`h-6 w-6 ${color.replace('bg-', 'text-')}`} />
                    </div>
                    <div>
                        <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">{title}</h3>
                        <p className="text-sm text-muted-foreground mt-1">{description}</p>
                    </div>
                </CardContent>
            </Card>
        </Link>
    );

    if (loading) {
        return <div className="p-8">Loading dashboard...</div>;
    }

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return "Good Morning";
        if (hour < 18) return "Good Afternoon";
        return "Good Evening";
    };

    return (
        <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8">
            {/* Welcome Section */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        {getGreeting()}, {user?.email?.split('@')[0]}
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        {format(new Date(), "EEEE, MMMM do, yyyy")} • <span className="capitalize font-medium text-primary">{role}</span>
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" className="gap-2">
                        <Clock className="h-4 w-4" />
                        Clock In
                    </Button>
                </div>
            </div>

            {/* Stats Grid - Adaptive based on role */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Pending Tasks</p>
                                <h3 className="text-2xl font-bold mt-2">{stats.pendingTasks}</h3>
                            </div>
                            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                                <AlertCircle className="h-5 w-5" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Completed Today</p>
                                <h3 className="text-2xl font-bold mt-2">{stats.completedToday}</h3>
                            </div>
                            <div className="p-2 bg-green-50 text-green-600 rounded-lg">
                                <CheckCircle className="h-5 w-5" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Active Time</p>
                                <h3 className="text-2xl font-bold mt-2">{stats.activeTime}</h3>
                            </div>
                            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                                <Clock className="h-5 w-5" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
                {role === 'delivery' && (
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex justify-between items-start">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">Efficiency</p>
                                    <h3 className="text-2xl font-bold mt-2">94%</h3>
                                </div>
                                <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                                    <BarChart3 className="h-5 w-5" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* Quick Actions Grid */}
            <div>
                <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
                <div className="grid md:grid-cols-3 gap-6">
                    {role === 'delivery' && (
                        <>
                            <QuickActionCard
                                icon={MapPin}
                                title="Start Route"
                                description="View your optimized delivery route for today"
                                to="/employee/delivery"
                                color="bg-blue-500"
                            />
                            <QuickActionCard
                                icon={CheckCircle}
                                title="Mark Delivered"
                                description="Quickly update status of your current drop-off"
                                to="/employee/delivery/scan"
                                color="bg-green-500"
                            />
                        </>
                    )}

                    {role === 'warehouse' && (
                        <>
                            <QuickActionCard
                                icon={Box}
                                title="Pack Orders"
                                description="View orders ready for packing and shipping"
                                to="/employee/warehouse/packing"
                                color="bg-orange-500"
                            />
                            <QuickActionCard
                                icon={Package}
                                title="Inventory Check"
                                description="Scan items to verify stock levels"
                                to="/employee/warehouse/inventory"
                                color="bg-indigo-500"
                            />
                        </>
                    )}

                    {role === 'support' && (
                        <>
                            <QuickActionCard
                                icon={MessageSquare}
                                title="Active Tickets"
                                description="View customer inquiries requiring attention"
                                to="/employee/support"
                                color="bg-pink-500"
                            />
                            <QuickActionCard
                                icon={AlertCircle}
                                title="Process Returns"
                                description="Handle return requests and refunds"
                                to="/employee/support/returns"
                                color="bg-red-500"
                            />
                        </>
                    )}

                    <QuickActionCard
                        icon={MessageSquare}
                        title="Internal Chat"
                        description="Contact supervisor or other team members"
                        to="/employee/chat"
                        color="bg-gray-500"
                    />
                </div>
            </div>

            {/* Recent Activity / Notifications */}
            <div className="grid md:grid-cols-2 gap-8">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Recent Notifications</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="flex gap-4 items-start pb-4 border-b last:border-0 last:pb-0">
                                    <div className="h-2 w-2 mt-2 rounded-full bg-blue-500 flex-shrink-0" />
                                    <div>
                                        <p className="font-medium text-sm">New Policy Update</p>
                                        <p className="text-sm text-muted-foreground mt-0.5">Please review the new safety guidelines for delivery.</p>
                                        <p className="text-xs text-muted-foreground mt-1">2 hours ago</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {role === 'delivery' && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Today's Route</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-6 relative">
                                <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-gray-200" />
                                {[
                                    { status: 'completed', addr: '123 Main St', time: '9:30 AM' },
                                    { status: 'current', addr: '456 Oak Ave', time: '10:15 AM' },
                                    { status: 'pending', addr: '789 Pine Ln', time: '10:45 AM' },
                                ].map((stop, i) => (
                                    <div key={i} className="flex gap-4 items-center relative z-10">
                                        <div className={`h-6 w-6 rounded-full border-2 flex items-center justify-center bg-white ${stop.status === 'completed' ? 'border-green-500 text-green-500' :
                                            stop.status === 'current' ? 'border-blue-500 animate-pulse' : 'border-gray-300'
                                            }`}>
                                            {stop.status === 'completed' && <CheckCircle className="h-3 w-3" />}
                                            {stop.status === 'current' && <div className="h-2 w-2 rounded-full bg-blue-500" />}
                                        </div>
                                        <div>
                                            <p className={`font-medium text-sm ${stop.status === 'completed' ? 'text-muted-foreground line-through' : ''}`}>
                                                {stop.addr}
                                            </p>
                                            <p className="text-xs text-muted-foreground">{stop.time}</p>
                                        </div>
                                        {stop.status === 'current' && (
                                            <Badge className="ml-auto" variant="secondary">Next</Badge>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
};

export default EmployeeDashboard;
