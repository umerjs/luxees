import { Banknote, CheckCircle2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Alert, AlertDescription } from "@/shared/ui/alert";

interface PaymentMethodProps {
  method: "cod";
  onSelect: (method: "cod") => void;
  processing: boolean;
  onPlaceOrder: () => void;
  isCartEmpty: boolean;
  hasShippingMethod: boolean;
}

export const PaymentMethod = ({
  method,
  onSelect,
  processing,
  onPlaceOrder,
  isCartEmpty,
  hasShippingMethod,
}: PaymentMethodProps) => (
  <div className="space-y-6">
    <button
      type="button"
      onClick={() => onSelect("cod")}
      aria-pressed={method === "cod"}
      className="relative flex w-full flex-col items-start rounded-2xl border-2 border-primary bg-primary/5 p-6 text-left"
    >
      <div className="mb-4 flex w-full items-center justify-between">
        <div className="rounded-xl bg-primary p-3 text-primary-foreground">
          <Banknote className="h-6 w-6" aria-hidden="true" />
        </div>
        <CheckCircle2 className="h-6 w-6 text-primary" aria-hidden="true" />
      </div>
      <h3 className="mb-1 text-lg font-bold">Cash on Delivery</h3>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Pay securely upon arrival.
      </p>
    </button>

    <Alert className="rounded-2xl border border-emerald-100 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/20">
      <CheckCircle2
        className="h-5 w-5 text-emerald-600 dark:text-emerald-400"
        aria-hidden="true"
      />
      <AlertDescription className="ml-3 font-medium text-emerald-800 dark:text-emerald-200">
        Hand over the exact amount to the delivery partner upon receiving your
        package.
      </AlertDescription>
    </Alert>

    {!hasShippingMethod && (
      <p className="text-sm font-medium text-primary">
        Shipping methods are unavailable. Please try again later.
      </p>
    )}
    <Button
      type="button"
      onClick={onPlaceOrder}
      disabled={processing || isCartEmpty || !hasShippingMethod}
      aria-busy={processing}
      className="h-16 w-full rounded-2xl bg-primary text-lg font-bold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-60"
      size="lg"
    >
      {processing ? "Securing order…" : "Place order (COD)"}
    </Button>
  </div>
);
