import { useState } from "react";
import { ProtectedAdminRoute } from "@/components/admin/ProtectedAdminRoute";
import AdminLayout from "@/layouts/AdminLayout";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Mail, Phone, MapPin, ShoppingBag, Eye, Heart, ShoppingCart, UserCheck, Search } from "lucide-react";
import { SearchInput } from "@/components/ui/SearchInput";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Link } from "react-router-dom";
import { DateRange } from "react-day-picker";
import { addDays, isSameDay } from "date-fns";
import { Calendar as CalendarIcon, Filter, DollarSign, Calendar as CalIcon } from "lucide-react";
import { cn, formatCurrency } from "@/lib/utils";
import { Calendar } from "@/components/ui/calendar";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import { toast } from "sonner";

const AdminUsers = () => {
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [userDialogOpen, setUserDialogOpen] = useState(false);
    const [date, setDate] = useState<DateRange | undefined>(undefined);

    // Fetch all users/profiles
    const { data: users, isLoading } = useQuery({
        queryKey: ["admin-users"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("profiles")
                .select("*")
                .order("created_at", { ascending: false });

            if (error) throw error;
            return data;
        },
    });

    // Fetch all orders for aggregation
    const { data: allOrders } = useQuery({
        queryKey: ["admin-all-orders-aggregation"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("orders")
                .select("user_id, total_amount");
            if (error) throw error;
            return data;
        },
    });

    const userStatsMap = (allOrders || []).reduce((acc, order) => {
        if (!order.user_id) return acc;
        if (!acc[order.user_id]) {
            acc[order.user_id] = { totalSpent: 0, orderCount: 0 };
        }
        acc[order.user_id].totalSpent += Number(order.total_amount || 0);
        acc[order.user_id].orderCount += 1;
        return acc;
    }, {} as Record<string, { totalSpent: number; orderCount: number }>);

    // Fetch user orders
    const { data: userOrders } = useQuery({
        queryKey: ["user-orders", selectedUser?.id],
        queryFn: async () => {
            if (!selectedUser?.id) return [];
            const { data, error } = await supabase
                .from("orders")
                .select(`
          *,
          order_items (
            id,
            product_name,
            quantity,
            price
          )
        `)
                .eq("user_id", selectedUser.id)
                .order("created_at", { ascending: false });

            if (error) throw error;
            return data;
        },
        enabled: !!selectedUser?.id,
    });

    // Fetch user cart
    const { data: userCart } = useQuery({
        queryKey: ["user-cart", selectedUser?.id],
        queryFn: async () => {
            if (!selectedUser?.id) return [];
            const { data, error } = await supabase
                .from("cart_items")
                .select(`
          *,
          products (
            name,
            price,
            image_url
          )
        `)
                .eq("user_id", selectedUser.id);

            if (error) throw error;
            return data;
        },
        enabled: !!selectedUser?.id && userDialogOpen,
    });

    // Fetch user wishlist (favorites)
    const { data: userWishlist } = useQuery({
        queryKey: ["user-wishlist", selectedUser?.id],
        queryFn: async () => {
            if (!selectedUser?.id) return [];

            // 1. Fetch favorites
            const { data: favorites, error: favError } = await supabase
                .from("favorites")
                .select("*")
                .eq("user_id", selectedUser.id);

            if (favError) throw favError;
            if (!favorites || favorites.length === 0) return [];

            // 2. Fetch related products
            const productIds = favorites
                .map(f => f.product_id)
                .filter(id => id !== null);

            if (productIds.length === 0) return favorites;

            const { data: products, error: prodError } = await supabase
                .from("products")
                .select("name, price, image_url, id")
                .in("id", productIds);

            if (prodError) throw prodError;

            // 3. Merge data
            const productsMap = (products || []).reduce((acc, p) => {
                acc[p.id] = p;
                return acc;
            }, {} as Record<string, any>);

            return favorites.map(fav => ({
                ...fav,
                products: fav.product_id ? productsMap[fav.product_id] : null
            }));
        },
        enabled: !!selectedUser?.id && userDialogOpen,
    });

    // Filter users
    const filteredUsers = users?.filter((user) => {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
            user.email?.toLowerCase().includes(query) ||
            user.full_name?.toLowerCase().includes(query);

        let matchesDate = true;
        if (date?.from) {
            const joinDate = new Date(user.created_at);
            if (date.to) {
                matchesDate = joinDate >= date.from && joinDate <= addDays(date.to, 1);
            } else {
                matchesDate = isSameDay(joinDate, date.from);
            }
        }

        return matchesSearch && matchesDate;
    });

    const handleViewUser = (user: any) => {
        setSelectedUser(user);
        setUserDialogOpen(true);
    };

    const calculateUserStats = (orders: any[]) => {
        if (!orders || orders.length === 0) return { totalOrders: 0, totalSpent: 0, avgOrderValue: 0 };
        const totalOrders = orders.length;
        const totalSpent = orders.reduce((sum, order) => sum + (order.total_amount || 0), 0);
        const avgOrderValue = totalSpent / totalOrders;
        return { totalOrders, totalSpent, avgOrderValue };
    };

    return (
        <ProtectedAdminRoute>
            <AdminLayout>
                <div className="container mx-auto px-4 py-8">
                    <Breadcrumb className="mb-6">
                        <BreadcrumbList>
                            <BreadcrumbItem>
                                <BreadcrumbLink asChild>
                                    <Link to="/admin">Admin</Link>
                                </BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator />
                            <BreadcrumbItem>
                                <BreadcrumbPage>Users</BreadcrumbPage>
                            </BreadcrumbItem>
                        </BreadcrumbList>
                    </Breadcrumb>

                    <div className="mb-8">
                        <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
                            <UserCheck className="h-8 w-8 text-primary" />
                            User Management
                        </h1>
                        <p className="text-muted-foreground">Manage users, view their history, and monitor cart/wishlist activity</p>
                    </div>

                    <Card className="mb-8 border-primary/10 shadow-sm">
                        <CardHeader>
                            <CardTitle className="text-xl">Search Users</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-col md:flex-row gap-4">
                                <SearchInput
                                    placeholder="Search by name or email..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    onClear={() => setSearchQuery("")}
                                    containerClassName="flex-grow"
                                />

                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant="outline"
                                            className={cn(
                                                "h-11 rounded-xl border-dashed flex gap-2 items-center",
                                                !date && "text-muted-foreground"
                                            )}
                                        >
                                            <CalIcon className="h-4 w-4" />
                                            {date?.from ? (
                                                date.to ? (
                                                    <>{format(date.from, "LLL dd, y")} - {format(date.to, "LLL dd, y")}</>
                                                ) : (
                                                    format(date.from, "LLL dd, y")
                                                )
                                            ) : (
                                                <span>Filter by Join Date</span>
                                            )}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0 rounded-2xl" align="end">
                                        <Calendar
                                            initialFocus
                                            mode="range"
                                            selected={date}
                                            onSelect={setDate}
                                            numberOfMonths={2}
                                        />
                                    </PopoverContent>
                                </Popover>

                                {date && (
                                    <Button
                                        variant="ghost"
                                        onClick={() => setDate(undefined)}
                                        className="h-11 rounded-xl text-muted-foreground"
                                    >
                                        Clear
                                    </Button>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-primary/10 shadow-md">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle>All Users ({filteredUsers?.length || 0})</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {isLoading ? (
                                <div className="space-y-4">
                                    {Array.from({ length: 5 }).map((_, i) => (
                                        <Skeleton key={i} className="h-24 w-full rounded-xl" />
                                    ))}
                                </div>
                            ) : filteredUsers && filteredUsers.length > 0 ? (
                                <div className="space-y-4">
                                    {filteredUsers.map((user) => (
                                        <div
                                            key={user.id}
                                            className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 border rounded-2xl hover:bg-muted/30 transition-all group"
                                        >
                                            <div className="flex-grow mb-4 sm:mb-0">
                                                <div className="flex items-center gap-3 mb-1">
                                                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                                        {(user.full_name || user.email || "?")[0].toUpperCase()}
                                                    </div>
                                                    <h3 className="font-bold text-lg">
                                                        {user.full_name || "No Name Provided"}
                                                    </h3>
                                                </div>
                                                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground ml-12">
                                                    <div className="flex items-center gap-1.5">
                                                        <Mail className="h-3.5 w-3.5" />
                                                        <span>{user.email}</span>
                                                    </div>
                                                    {user.phone && (
                                                        <div className="flex items-center gap-1.5">
                                                            <Phone className="h-3.5 w-3.5" />
                                                            <span>{user.phone}</span>
                                                        </div>
                                                    )}
                                                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium">
                                                        <DollarSign className="h-3 w-3" />
                                                        <span>Spent: {formatCurrency(userStatsMap[user.id]?.totalSpent || 0)}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5 text-muted-foreground/70">
                                                        <CalIcon className="h-3.5 w-3.5" />
                                                        <span>Joined {format(new Date(user.created_at), "MMM yyyy")}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <Button
                                                variant="outline"
                                                className="rounded-xl px-6 group-hover:bg-primary group-hover:text-primary-foreground transition-all"
                                                onClick={() => handleViewUser(user)}
                                            >
                                                <Eye className="h-4 w-4 mr-2" />
                                                View Profile
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 text-muted-foreground">
                                    <Search className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                    <p>No users matched your search criteria</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* User Details Dialog */}
                    <Dialog open={userDialogOpen} onOpenChange={setUserDialogOpen}>
                        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl p-0 overflow-hidden border-none shadow-2xl">
                            <div className="bg-gradient-to-r from-primary/10 to-accent/10 px-8 py-6 border-b">
                                <DialogHeader>
                                    <DialogTitle className="text-2xl font-bold flex items-center gap-3">
                                        <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xl">
                                            {selectedUser ? (selectedUser.full_name || selectedUser.email)[0].toUpperCase() : ""}
                                        </div>
                                        {selectedUser?.full_name || "User Details"}
                                    </DialogTitle>
                                </DialogHeader>
                            </div>

                            <div className="p-8">
                                {selectedUser && (
                                    <Tabs defaultValue="overview" className="w-full">
                                        <TabsList className="grid w-full grid-cols-4 mb-8 bg-muted/50 p-1 rounded-2xl h-12">
                                            <TabsTrigger value="overview" className="rounded-xl">Overview</TabsTrigger>
                                            <TabsTrigger value="orders" className="rounded-xl">Orders</TabsTrigger>
                                            <TabsTrigger value="cart" className="rounded-xl">Cart</TabsTrigger>
                                            <TabsTrigger value="wishlist" className="rounded-xl">Wishlist</TabsTrigger>
                                        </TabsList>

                                        <TabsContent value="overview" className="space-y-6">
                                            <div className="grid md:grid-cols-2 gap-6">
                                                <Card className="border-primary/10 shadow-sm rounded-2xl">
                                                    <CardHeader className="pb-3">
                                                        <CardTitle className="text-lg flex items-center gap-2">
                                                            <Mail className="h-4 w-4" /> Contact Information
                                                        </CardTitle>
                                                    </CardHeader>
                                                    <CardContent className="space-y-4">
                                                        <div>
                                                            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Email Address</p>
                                                            <p className="font-medium text-foreground">{selectedUser.email}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Phone Number</p>
                                                            <p className="font-medium text-foreground">{selectedUser.phone || "Not provided"}</p>
                                                        </div>
                                                        <div>
                                                            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Member Since</p>
                                                            <p className="font-medium text-foreground">
                                                                {format(new Date(selectedUser.created_at), "PPP")}
                                                            </p>
                                                        </div>
                                                    </CardContent>
                                                </Card>

                                                <Card className="border-primary/10 shadow-sm rounded-2xl">
                                                    <CardHeader className="pb-3">
                                                        <CardTitle className="text-lg flex items-center gap-2">
                                                            <MapPin className="h-4 w-4" /> Primary Address
                                                        </CardTitle>
                                                    </CardHeader>
                                                    <CardContent className="space-y-1">
                                                        {selectedUser.address_line1 ? (
                                                            <>
                                                                <p className="font-medium">{selectedUser.address_line1}</p>
                                                                {selectedUser.address_line2 && <p className="text-muted-foreground">{selectedUser.address_line2}</p>}
                                                                <p className="text-muted-foreground">
                                                                    {selectedUser.city}, {selectedUser.state} {selectedUser.postal_code}
                                                                </p>
                                                                <p className="text-muted-foreground">{selectedUser.country}</p>
                                                            </>
                                                        ) : (
                                                            <p className="text-muted-foreground italic">No address on file</p>
                                                        )}
                                                    </CardContent>
                                                </Card>
                                            </div>

                                            <Card className="bg-primary/5 border-primary/10 shadow-none rounded-2xl">
                                                <CardHeader className="pb-3">
                                                    <CardTitle className="text-lg">Shopping Statistics</CardTitle>
                                                </CardHeader>
                                                <CardContent>
                                                    {userOrders && (() => {
                                                        const stats = calculateUserStats(userOrders);
                                                        return (
                                                            <div className="grid grid-cols-3 gap-6">
                                                                <div className="bg-white/50 backdrop-blur-sm p-4 rounded-xl border border-primary/10">
                                                                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold mb-1">Total Orders</p>
                                                                    <p className="text-3xl font-black text-primary">{stats.totalOrders}</p>
                                                                </div>
                                                                <div className="bg-white/50 backdrop-blur-sm p-4 rounded-xl border border-primary/10">
                                                                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold mb-1">Total Lifetime Spent</p>
                                                                    <p className="text-3xl font-black text-primary">{formatCurrency(stats.totalSpent)}</p>
                                                                </div>
                                                                <div className="bg-white/50 backdrop-blur-sm p-4 rounded-xl border border-primary/10">
                                                                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-bold mb-1">Average Order</p>
                                                                    <p className="text-3xl font-black text-primary">{formatCurrency(stats.avgOrderValue)}</p>
                                                                </div>
                                                            </div>
                                                        );
                                                    })()}
                                                </CardContent>
                                            </Card>
                                        </TabsContent>

                                        <TabsContent value="orders" className="space-y-4">
                                            {userOrders && userOrders.length > 0 ? (
                                                userOrders.map((order) => (
                                                    <Card key={order.id} className="rounded-2xl border-primary/5 hover:border-primary/20 transition-all shadow-sm">
                                                        <CardContent className="pt-6">
                                                            <div className="flex justify-between items-start mb-6">
                                                                <div>
                                                                    <div className="flex items-center gap-2 mb-1">
                                                                        <span className="font-black text-lg">Order #{order.order_number}</span>
                                                                        <Badge variant="outline" className="capitalize rounded-full bg-primary/5 text-primary border-primary/10">
                                                                            {order.status}
                                                                        </Badge>
                                                                    </div>
                                                                    <p className="text-sm text-muted-foreground">
                                                                        Purchased on {format(new Date(order.created_at), "PPP")}
                                                                    </p>
                                                                </div>
                                                                <div className="text-right">
                                                                    <p className="text-xs text-muted-foreground uppercase font-bold">Total Amount</p>
                                                                    <p className="text-xl font-black text-primary">{formatCurrency(order.total_amount || 0)}</p>
                                                                </div>
                                                            </div>

                                                            <div className="space-y-3 bg-muted/30 p-4 rounded-xl mb-4">
                                                                {order.order_items?.map((item: any) => (
                                                                    <div key={item.id} className="flex justify-between text-sm items-center">
                                                                        <span className="font-medium text-foreground/80">
                                                                            {item.product_name} <span className="text-muted-foreground font-normal ml-2">x{item.quantity}</span>
                                                                        </span>
                                                                        <span className="font-semibold">{formatCurrency(item.price * item.quantity)}</span>
                                                                    </div>
                                                                ))}
                                                            </div>

                                                            <div className="flex justify-end pt-2">
                                                                <Button variant="ghost" size="sm" asChild className="rounded-lg text-xs font-bold hover:bg-primary/5 text-primary">
                                                                    <Link to={`/admin/orders?search=${order.order_number}`}>Manage Order</Link>
                                                                </Button>
                                                            </div>
                                                        </CardContent>
                                                    </Card>
                                                ))
                                            ) : (
                                                <div className="text-center py-20 bg-muted/20 rounded-3xl border border-dashed">
                                                    <ShoppingBag className="h-12 w-12 mx-auto mb-4 opacity-10" />
                                                    <p className="text-muted-foreground">No orders found for this user</p>
                                                </div>
                                            )}
                                        </TabsContent>

                                        <TabsContent value="cart" className="space-y-4">
                                            <Card className="rounded-2xl border-primary/10 shadow-sm overflow-hidden">
                                                <CardHeader className="bg-primary/5 pb-4">
                                                    <CardTitle className="text-lg flex items-center gap-2">
                                                        <ShoppingCart className="h-4 w-4" /> Active Shopping Cart
                                                    </CardTitle>
                                                </CardHeader>
                                                <CardContent className="p-0">
                                                    {userCart && userCart.length > 0 ? (
                                                        <div className="divide-y">
                                                            {userCart.map((item: any) => (
                                                                <div key={item.id} className="flex items-center gap-4 p-4 hover:bg-muted/30 transition-colors">
                                                                    <div className="h-16 w-16 rounded-xl bg-muted overflow-hidden flex-shrink-0 border shadow-sm">
                                                                        {item.products?.image_url && (
                                                                            <img src={item.products.image_url} alt="" className="h-full w-full object-cover" />
                                                                        )}
                                                                    </div>
                                                                    <div className="flex-grow">
                                                                        <p className="font-bold text-foreground">{item.products?.name || "Unknown Product"}</p>
                                                                        <p className="text-xs text-muted-foreground">Quantity: {item.quantity}</p>
                                                                    </div>
                                                                    <div className="text-right">
                                                                        <p className="font-black text-primary">{formatCurrency(item.products?.price * item.quantity)}</p>
                                                                        <p className="text-[10px] text-muted-foreground">{formatCurrency(item.products?.price || 0)} each</p>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                            <div className="p-4 bg-muted/50 flex justify-between items-center">
                                                                <span className="text-sm font-bold text-muted-foreground uppercase">Estimated Total</span>
                                                                <span className="text-xl font-black text-primary">
                                                                    {formatCurrency(userCart.reduce((sum: number, item: any) => sum + (item.products?.price * item.quantity), 0))}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="text-center py-20">
                                                            <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-10" />
                                                            <p className="text-muted-foreground">The user's cart is currently empty</p>
                                                        </div>
                                                    )}
                                                </CardContent>
                                            </Card>
                                        </TabsContent>

                                        <TabsContent value="wishlist" className="space-y-4">
                                            <Card className="rounded-2xl border-primary/10 shadow-sm overflow-hidden">
                                                <CardHeader className="bg-primary/5 pb-4">
                                                    <CardTitle className="text-lg flex items-center gap-2">
                                                        <Heart className="h-4 w-4" /> Items in Wishlist
                                                    </CardTitle>
                                                </CardHeader>
                                                <CardContent className="p-0">
                                                    {userWishlist && userWishlist.length > 0 ? (
                                                        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:gap-px bg-border">
                                                            {userWishlist.map((item: any) => (
                                                                <div key={item.id} className="flex items-center gap-4 p-4 bg-white hover:bg-muted/30 transition-colors">
                                                                    <div className="h-14 w-14 rounded-xl bg-muted overflow-hidden flex-shrink-0 border shadow-sm">
                                                                        {item.products?.image_url && (
                                                                            <img src={item.products.image_url} alt="" className="h-full w-full object-cover" />
                                                                        )}
                                                                    </div>
                                                                    <div className="flex-grow">
                                                                        <p className="font-bold text-sm text-foreground line-clamp-1">{item.products?.name || "Unknown Product"}</p>
                                                                        <p className="font-black text-primary">{formatCurrency(item.products?.price || 0)}</p>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <div className="text-center py-20">
                                                            <Heart className="h-12 w-12 mx-auto mb-4 opacity-10" />
                                                            <p className="text-muted-foreground">The user's wishlist is currently empty</p>
                                                        </div>
                                                    )}
                                                </CardContent>
                                            </Card>
                                        </TabsContent>
                                    </Tabs>
                                )}
                            </div>

                            <div className="bg-muted/30 px-8 py-5 flex justify-end items-center gap-3 border-t">
                                <Button variant="outline" className="rounded-xl font-bold" onClick={() => setUserDialogOpen(false)}>
                                    Close Details
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            </AdminLayout>
        </ProtectedAdminRoute>
    );
};

export default AdminUsers;
