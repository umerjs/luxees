import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { CreditCard, Wallet, CheckCircle } from "lucide-react";

/**
 * Payment Settings Component
 * 
 * Note: This uses Stripe integration configured via environment variables.
 * Payment method configuration is handled through Lovable Cloud secrets.
 */
export function PaymentSettings() {
  // Stripe is configured via environment secrets
  const stripeEnabled = true; // Always available via Lovable Cloud

  return (
    <div className="space-y-6">
      {/* Stripe Card */}
      <Card className="border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <CardHeader className="bg-slate-50 dark:bg-slate-800/50 pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-3 text-lg">
              <CreditCard className="h-5 w-5 text-indigo-500" />
              Stripe Payments
            </CardTitle>
            <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
              <CheckCircle className="h-3 w-3 mr-1" />
              Connected
            </Badge>
          </div>
          <CardDescription>
            Accept credit cards, debit cards, and other payment methods
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
              <div className="flex items-center gap-3">
                <CreditCard className="h-5 w-5 text-slate-500" />
                <div>
                  <p className="font-medium">Credit/Debit Cards</p>
                  <p className="text-sm text-muted-foreground">Visa, Mastercard, Amex</p>
                </div>
              </div>
              <Switch checked={stripeEnabled} disabled />
            </div>

            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <p className="text-sm text-blue-700 dark:text-blue-300">
                <strong>Note:</strong> Stripe is configured via Lovable Cloud. 
                API keys are securely stored as environment secrets.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cash on Delivery Card */}
      <Card className="border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <CardHeader className="bg-slate-50 dark:bg-slate-800/50 pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-3 text-lg">
              <Wallet className="h-5 w-5 text-emerald-500" />
              Cash on Delivery
            </CardTitle>
            <div className="flex items-center gap-3">
              <Label htmlFor="cod-enable" className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Available
              </Label>
              <Switch id="cod-enable" checked={true} disabled />
            </div>
          </div>
          <CardDescription>
            Allow customers to pay when they receive their order
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">
            Cash on delivery is available for all domestic orders. 
            No additional configuration required.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
