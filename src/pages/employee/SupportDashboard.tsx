import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageSquare, Phone, User, Search, Clock, CheckCircle } from "lucide-react";

const SupportDashboard = () => {
    return (
        <div className="p-8 max-w-7xl mx-auto">
            <h1 className="text-3xl font-bold mb-8">Customer Support</h1>

            <div className="grid lg:grid-cols-3 gap-8">
                {/* Operations Panel */}
                <div className="lg:col-span-2 space-y-8">
                    <Card>
                        <CardHeader className="pb-3">
                            <div className="flex justify-between items-center">
                                <CardTitle>Active Tickets</CardTitle>
                                <div className="flex w-[300px] gap-2">
                                    <Input placeholder="Search tickets..." className="h-9" />
                                    <Button size="sm" variant="outline">
                                        <Search className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <Tabs defaultValue="all" className="w-full">
                                <TabsList className="mb-4">
                                    <TabsTrigger value="all">All</TabsTrigger>
                                    <TabsTrigger value="urgent">Urgent</TabsTrigger>
                                    <TabsTrigger value="returns">Returns</TabsTrigger>
                                    <TabsTrigger value="inquiries">Inquiries</TabsTrigger>
                                </TabsList>
                                <div className="space-y-1">
                                    {[
                                        { id: "T-102", user: "Alice M.", subject: "Where is my order?", status: "open", priority: "high", time: "10m ago" },
                                        { id: "T-101", user: "Bob D.", subject: "Return request for Order #8821", status: "open", priority: "medium", time: "1h ago" },
                                        { id: "T-099", user: "Charlie", subject: "Product sizing question", status: "pending", priority: "low", time: "2h ago" },
                                    ].map((ticket) => (
                                        <div key={ticket.id} className="flex items-start gap-4 p-4 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-gray-100">
                                            <div className="h-10 w-10 mt-1 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                                {ticket.user.charAt(0)}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-start">
                                                    <h4 className="font-semibold text-gray-900 truncate">{ticket.subject}</h4>
                                                    <span className="text-xs text-muted-foreground whitespace-nowrap">{ticket.time}</span>
                                                </div>
                                                <p className="text-sm text-gray-500 mt-1">
                                                    #{ticket.id} • {ticket.user}
                                                </p>
                                                <div className="flex gap-2 mt-2">
                                                    <Badge variant={ticket.priority === 'high' ? 'destructive' : 'secondary'} className="text-xs font-normal">
                                                        {ticket.priority}
                                                    </Badge>
                                                    <Badge variant="outline" className="text-xs font-normal">
                                                        {ticket.status}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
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
                                <span className="text-sm text-muted-foreground">Open Tickets</span>
                                <span className="font-bold text-xl">12</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-muted-foreground">Avg. Response Time</span>
                                <span className="font-bold text-xl text-green-600">4m 30s</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-muted-foreground">Satisfaction Rate</span>
                                <span className="font-bold text-xl text-blue-600">4.8/5</span>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Look up User</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex gap-2">
                                <Input placeholder="Email or Phone..." />
                                <Button size="icon">
                                    <Search className="h-4 w-4" />
                                </Button>
                            </div>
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
