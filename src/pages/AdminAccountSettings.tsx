import AdminLayout from "@/layouts/AdminLayout";
import { EmailTwoFactorSetup } from "@/components/EmailTwoFactorSetup";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, Shield, Store, Truck, CreditCard, Users, Construction } from "lucide-react";
import { StoreSettings } from "@/components/admin/settings/StoreSettings";
import { PaymentSettings } from "@/components/admin/settings/PaymentSettings";
import { ShippingSettings } from "@/components/admin/settings/ShippingSettings";

export default function AdminAccountSettings() {
  return (
    <AdminLayout>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent flex items-center gap-3">
            <Settings className="h-8 w-8 text-primary" />
            Store Settings
          </h1>
          <p className="text-muted-foreground mt-2">Manage your store configuration, shipping, payments, and security.</p>
        </div>

        <Tabs defaultValue="store" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-5 h-auto p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <TabsTrigger value="store" className="flex items-center gap-2 py-3 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 shadow-sm">
              <Store className="h-4 w-4" />
              <span className="hidden sm:inline">General</span>
            </TabsTrigger>
            <TabsTrigger value="shipping" className="flex items-center gap-2 py-3 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 shadow-sm">
              <Truck className="h-4 w-4" />
              <span className="hidden sm:inline">Shipping</span>
            </TabsTrigger>
            <TabsTrigger value="payments" className="flex items-center gap-2 py-3 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 shadow-sm">
              <CreditCard className="h-4 w-4" />
              <span className="hidden sm:inline">Payments</span>
            </TabsTrigger>
            <TabsTrigger value="team" className="flex items-center gap-2 py-3 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 shadow-sm">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Team</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2 py-3 data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 shadow-sm">
              <Shield className="h-4 w-4" />
              <span className="hidden sm:inline">Security</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="store" className="space-y-4 animate-in fade-in-50 duration-300">
            <StoreSettings />
          </TabsContent>

          <TabsContent value="shipping" className="space-y-4 animate-in fade-in-50 duration-300">
            <ShippingSettings />
          </TabsContent>

          <TabsContent value="payments" className="space-y-4 animate-in fade-in-50 duration-300">
            <PaymentSettings />
          </TabsContent>

          <TabsContent value="team" className="space-y-4 animate-in fade-in-50 duration-300">
            <Card className="border-dashed border-2">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center space-y-4">
                <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-full">
                  <Users className="h-8 w-8 text-slate-400" />
                </div>
                <div className="max-w-md space-y-2">
                  <h3 className="text-lg font-semibold">Manage Team Members</h3>
                  <p className="text-muted-foreground">User and role management is available in the Customers section.</p>
                  <a href="/admin/customers" className="inline-flex items-center justify-center px-4 py-2 mt-4 text-sm font-medium text-white transition-colors bg-primary rounded-md hover:bg-primary/90">
                    Go to Users
                  </a>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-4 animate-in fade-in-50 duration-300">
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
