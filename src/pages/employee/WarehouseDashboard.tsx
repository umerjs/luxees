import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
    Package,
    Search,
    Barcode,
    ArrowRight,
    ClipboardList,
    AlertTriangle,
    History
} from "lucide-react";
import { toast } from "sonner";

const WarehouseDashboard = () => {
    // Basic implementation for now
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
                                <h3 className="text-3xl font-bold text-blue-900">24</h3>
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
                                <h3 className="text-3xl font-bold text-amber-900">7</h3>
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
                                <h3 className="text-3xl font-bold text-green-900">156</h3>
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
                            <Badge>High Priority</Badge>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {[1, 2, 3, 4, 5].map((i) => (
                                <div key={i} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer group">
                                    <div className="flex items-center gap-4">
                                        <div className="h-10 w-10 bg-gray-100 rounded-full flex items-center justify-center font-bold text-gray-500">
                                            #{i}
                                        </div>
                                        <div>
                                            <p className="font-semibold">Order #{9000 + i}</p>
                                            <p className="text-sm text-muted-foreground">{i + 1} items • Express Shipping</p>
                                        </div>
                                    </div>
                                    <Button size="sm" variant="ghost" className="group-hover:translate-x-1 transition-transform">
                                        Pack <ArrowRight className="ml-2 h-4 w-4" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Inventory Search */}
                <Card className="h-full">
                    <CardHeader>
                        <CardTitle>Inventory Lookup</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex gap-2 mb-6">
                            <Input placeholder="Search SKU, Name or Barcode..." />
                            <Button>
                                <Search className="h-4 w-4" />
                            </Button>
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
