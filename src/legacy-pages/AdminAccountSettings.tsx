"use client";

import Link from "next/link";
import AdminLayout from "@/app/layouts/AdminLayout";
import { RouteGuard } from "@/app/router/RouteGuard";
import { EmailTwoFactorSetup } from "@/features/auth/components/EmailTwoFactorSetup";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import {
  Settings,
  Shield,
  Store,
  Truck,
  CreditCard,
  Users,
  Construction,
} from "lucide-react";
import { StoreSettings } from "@/features/admin/components/settings/StoreSettings";
import { PaymentSettings } from "@/features/admin/components/settings/PaymentSettings";
import { ShippingSettings } from "@/features/admin/components/settings/ShippingSettings";

function AdminAccountSettingsPage() {
  return (
    <AdminLayout>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold bg-linear-to-r from-primary to-accent bg-clip-text text-transparent flex items-center gap-3">
            <Settings className="h-8 w-8 text-primary" />
            Store Settings
          </h1>
          <p className="text-muted-foreground mt-2">
            Manage your store configuration, shipping, payments, and security.
          </p>
        </div>

        <Tabs defaultValue="store" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5 h-auto p-1 bg-secondary rounded-lg">
            <TabsTrigger
              value="store"
              className="flex items-center gap-2 py-3 data-[state=active]:bg-white dark:data-[state=active]:bg-muted shadow-sm"
            >
              <Store className="h-4 w-4" />
              <span className="hidden sm:inline">General</span>
            </TabsTrigger>
            <TabsTrigger
              value="shipping"
              className="flex items-center gap-2 py-3 data-[state=active]:bg-white dark:data-[state=active]:bg-muted shadow-sm"
            >
              <Truck className="h-4 w-4" />
              <span className="hidden sm:inline">Shipping</span>
            </TabsTrigger>
            <TabsTrigger
              value="payments"
              className="flex items-center gap-2 py-3 data-[state=active]:bg-white dark:data-[state=active]:bg-muted shadow-sm"
            >
              <CreditCard className="h-4 w-4" />
              <span className="hidden sm:inline">Payments</span>
            </TabsTrigger>
            <TabsTrigger
              value="team"
              className="flex items-center gap-2 py-3 data-[state=active]:bg-white dark:data-[state=active]:bg-muted shadow-sm"
            >
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Team</span>
            </TabsTrigger>
            <TabsTrigger
              value="security"
              className="flex items-center gap-2 py-3 data-[state=active]:bg-white dark:data-[state=active]:bg-muted shadow-sm"
            >
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Security</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent
            value="store"
            className="space-y-4 animate-in fade-in-50 duration-300"
          >
            <StoreSettings />
          </TabsContent>

          <TabsContent
            value="shipping"
            className="space-y-4 animate-in fade-in-50 duration-300"
          >
            <ShippingSettings />
          </TabsContent>

          <TabsContent
            value="payments"
            className="space-y-4 animate-in fade-in-50 duration-300"
          >
            <PaymentSettings />
          </TabsContent>

          <TabsContent
            value="team"
            className="space-y-4 animate-in fade-in-50 duration-300"
          >
            <Card className="border-dashed border-2">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
                <div className="p-3 bg-secondary rounded-full">
                  <Users className="h-8 w-8 text-muted-foreground" />
                </div>
                <div className="max-w-md space-y-2">
                  <h3 className="text-lg font-semibold">Manage Team Members</h3>
                  <p className="text-muted-foreground">
                    User and role management is available in the Customers
                    section.
                  </p>
                  <Link
                    href="/admin/customers"
                    className="inline-flex items-center justify-center px-4 py-2 mt-4 text-sm font-medium text-white transition-colors bg-primary rounded-md hover:bg-primary/90"
                  >
                    Go to Users
                  </Link>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent
            value="security"
            className="space-y-4 animate-in fade-in-50 duration-300"
          >
            <Card className="border-primary/20 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Two-Factor Authentication
                </CardTitle>
                <CardDescription>
                  Add an extra layer of security to your admin account
                </CardDescription>
              </CardHeader>
              <CardContent>
                <EmailTwoFactorSetup />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </AdminLayout>
  );
}

export default function AdminAccountSettings() {
  return (
    <RouteGuard requiredRole="admin">
      <AdminAccountSettingsPage />
    </RouteGuard>
  );
}
