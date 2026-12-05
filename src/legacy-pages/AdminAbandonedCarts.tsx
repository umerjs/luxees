"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminLayout from "@/app/layouts/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/shared/lib/supabase/client";
import { Skeleton } from "@/shared/ui/skeleton";
import { Button } from "@/shared/ui/button";
import { Mail, Clock, ShoppingCart, TrendingUp } from "lucide-react";
import { format } from "date-fns";
import { formatCurrency } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/ui/breadcrumb";

interface CartSnapshotItem {
  price: number;
  quantity: number;
  product_name?: string;
  size?: string;
  color?: string;
}

const AdminAbandonedCarts = () => {
  const router = useRouter();
  const navigate = (path: string) => router.push(path);
  // Fetch abandoned cart emails
  const { data: abandonedCarts, isLoading } = useQuery({
    queryKey: ["admin-abandoned-carts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("abandoned_cart_emails")
        .select("*")
        .order("email_sent_at", { ascending: false })
        .limit(200);

      if (error) throw error;

      const userIds = [
        ...new Set(data.map((cart) => cart.user_id).filter(Boolean)),
      ];
      let profileMap = new Map<
        string,
        { id: string; email: string; full_name: string | null }
      >();
      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, email, full_name")
          .in("id", userIds);
        profileMap = new Map(profiles?.map((p) => [p.id, p]) ?? []);
      }

      return data.map((cart) => ({
        ...cart,
        profile: cart.user_id ? profileMap.get(cart.user_id) : undefined,
      }));
    },
  });

  // Calculate statistics
  const stats = {
    totalEmails: abandonedCarts?.length || 0,
    last7Days:
      abandonedCarts?.filter((cart) => {
        const sentDate = new Date(cart.email_sent_at);
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        return sentDate >= sevenDaysAgo;
      }).length || 0,
    totalValue:
      abandonedCarts?.reduce((sum, cart) => {
        const items =
          (cart.cart_items_snapshot as Array<{
            price: number;
            quantity: number;
          }>) || [];
        return (
          sum +
          items.reduce(
            (itemSum, item) => itemSum + item.price * item.quantity,
            0,
          )
        );
      }, 0) || 0,
  };

  return (
    <AdminLayout>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/admin">Admin</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Abandoned Carts</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground">
              Abandoned Cart Recovery
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Track abandoned cart reminder emails
            </p>
          </div>
          <Button
            onClick={() => navigate("/admin/email-templates?search=abandoned")}
            className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
          >
            <Mail className="mr-2 h-4 w-4" />
            Edit Recovery Email
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Total Emails Sent
              </CardTitle>
              <Mail className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalEmails}</div>
              <p className="text-xs text-muted-foreground mt-1">All time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Last 7 Days</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.last7Days}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Recent emails
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Total Cart Value
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {formatCurrency(stats.totalValue)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                In abandoned carts
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Abandoned Carts List */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Abandoned Cart Emails</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-32 w-full" />
                ))}
              </div>
            ) : abandonedCarts && abandonedCarts.length > 0 ? (
              <div className="space-y-4">
                {abandonedCarts.map((cart) => {
                  const items =
                    (cart.cart_items_snapshot as unknown as CartSnapshotItem[]) ||
                    [];
                  const totalValue = items.reduce(
                    (sum, item) => sum + item.price * item.quantity,
                    0,
                  );

                  return (
                    <div
                      key={cart.id}
                      className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold">
                              {cart.profile?.full_name || "Customer"}
                            </h3>
                            <Badge variant="secondary">
                              <ShoppingCart className="h-3 w-3 mr-1" />
                              {items.length} items
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {cart.profile?.email}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-lg">
                            {formatCurrency(totalValue)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Cart Value
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2 mb-3">
                        <p className="text-sm font-medium">Cart Items:</p>
                        <div className="space-y-1">
                          {items.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex justify-between text-sm text-muted-foreground"
                            >
                              <span>
                                {item.product_name}
                                {item.size && ` (${item.size})`}
                                {item.color && ` - ${item.color}`}
                              </span>
                              <span>
                                {item.quantity} × {formatCurrency(item.price)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Mail className="h-4 w-4" />
                          <span>Email sent</span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {format(new Date(cart.email_sent_at), "PPp")}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No abandoned cart emails sent yet
              </p>
            )}
          </CardContent>
        </Card>
      </main>
    </AdminLayout>
  );
};

export default AdminAbandonedCarts;
