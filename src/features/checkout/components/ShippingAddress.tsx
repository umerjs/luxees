import { UseFormRegister, FieldErrors } from "react-hook-form";
import { Label } from "@/shared/ui/label";
import { Input } from "@/shared/ui/input";
import { AlertCircle, Loader2, UserCheck, MapPin } from "lucide-react";
import { CheckoutFormData } from "@/shared/lib/validation/checkout";
import { motion, AnimatePresence } from "framer-motion";
import { SavedAddressSelector } from "./SavedAddressSelector";
import type { CustomerAddress } from "@/features/checkout/hooks/useCheckout";
import karachiAreas from "@/data/karachi-areas.json";
import { useState, useMemo } from "react";
import { Button } from "@/shared/ui/button";
import { Alert, AlertDescription } from "@/shared/ui/alert";

interface ShippingAddressProps {
  register: UseFormRegister<CheckoutFormData>;
  errors: FieldErrors<CheckoutFormData>;
  savedAddresses?: CustomerAddress[];
  selectedAddressId?: string | null;
  onSelectAddress?: (id: string | null) => void;
  profileLoading?: boolean;
  detectedArea?: string | null;
  isOutsideKarachi?: boolean;
  onUseCurrentLocation?: () => void;
  hasGeolocation?: boolean;
}

export const ShippingAddress = ({
  register,
  errors,
  savedAddresses = [],
  selectedAddressId,
  onSelectAddress,
  profileLoading = false,
  detectedArea,
  isOutsideKarachi = false,
  onUseCurrentLocation,
  hasGeolocation = false,
}: ShippingAddressProps) => {
  const inputClasses =
    "h-12 bg-background border-border focus:ring-2 focus:ring-primary/20 transition-all rounded-xl";
  const labelClasses =
    "text-xs font-bold text-muted-foreground uppercase tracking-widest pl-1";
  const [areaSearch, setAreaSearch] = useState("");

  const allAreas = useMemo(() => {
    return [
      ...karachiAreas.central,
      ...karachiAreas.east,
      ...karachiAreas.south,
      ...karachiAreas.dha,
      ...karachiAreas.korangi,
      ...karachiAreas.malir,
      ...karachiAreas.west,
      ...karachiAreas.keamari,
      ...karachiAreas.industrial,
      ...karachiAreas.housingSocieties,
    ].sort();
  }, []);

  const filteredAreas = useMemo(() => {
    if (!areaSearch) return allAreas;
    const search = areaSearch.toLowerCase();
    return allAreas.filter((area) => area.toLowerCase().includes(search));
  }, [areaSearch, allAreas]);

  if (profileLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3 py-8 justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="text-sm font-medium text-muted-foreground">
            Loading your shipping details...
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {isOutsideKarachi && (
        <Alert className="border-destructive/50 bg-destructive/10">
          <AlertCircle className="h-4 w-4 text-destructive" />
          <AlertDescription className="text-sm font-semibold text-destructive">
            We currently only deliver within Karachi. Your detected location is
            outside our delivery zone. Please ensure you're placing an order for
            a Karachi address.
          </AlertDescription>
        </Alert>
      )}

      {hasGeolocation && !isOutsideKarachi && onUseCurrentLocation && (
        <Button
          type="button"
          variant="outline"
          onClick={onUseCurrentLocation}
          className="w-full h-12 border-primary/30 hover:bg-primary/10 text-primary font-semibold rounded-xl"
        >
          <MapPin className="h-4 w-4 mr-2" />
            Use my current location for delivery
        </Button>
      )}

      <AnimatePresence>
        {savedAddresses.length >= 2 && onSelectAddress && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <SavedAddressSelector
              addresses={savedAddresses}
              selectedId={selectedAddressId ?? null}
              onSelect={onSelectAddress}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {selectedAddressId && savedAddresses.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 overflow-hidden"
          >
            <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              Auto-filled from your saved address — feel free to edit any field
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {detectedArea && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary/10 border border-primary/30 overflow-hidden"
        >
          <MapPin className="h-4 w-4 text-primary shrink-0" />
          <span className="text-xs font-semibold text-primary">
            Auto-filled from your location. You can change this.
          </span>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-3">
          <Label htmlFor="firstName" className={labelClasses}>
            First Name
          </Label>
          <Input
            id="firstName"
            placeholder="Umer"
            {...register("firstName")}
            className={
              errors.firstName
                ? `${inputClasses} border-rose-500`
                : inputClasses
            }
          />
          {errors.firstName && (
            <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.firstName.message}
            </p>
          )}
        </div>

        <div className="space-y-3">
          <Label htmlFor="lastName" className={labelClasses}>
            Last Name
          </Label>
          <Input
            id="lastName"
            placeholder="Memon"
            {...register("lastName")}
            className={
              errors.lastName ? `${inputClasses} border-rose-500` : inputClasses
            }
          />
          {errors.lastName && (
            <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.lastName.message}
            </p>
          )}
        </div>

        <div className="md:col-span-2 space-y-3">
          <Label className={labelClasses}>Country</Label>
          <p className="h-12 flex items-center px-4 bg-muted border border-border rounded-xl font-semibold text-foreground">
            Pakistan
          </p>
        </div>

        <div className="space-y-3">
          <Label className={labelClasses}>State</Label>
          <p className="h-12 flex items-center px-4 bg-muted border border-border rounded-xl font-semibold text-foreground">
            Sindh
          </p>
        </div>

        <div className="space-y-3">
          <Label className={labelClasses}>City</Label>
          <p className="h-12 flex items-center px-4 bg-muted border border-border rounded-xl font-semibold text-foreground">
            Karachi
          </p>
        </div>

        <div className="md:col-span-2 space-y-3">
          <Label htmlFor="area" className={labelClasses}>
            Area
          </Label>
          <div className="relative">
            <input
              type="text"
              list="karachi-areas"
              placeholder="Search and select area..."
              id="area"
              {...register("area")}
              onChange={(e) => {
                register("area").onChange(e);
                setAreaSearch(e.target.value);
              }}
              className={
                errors.area ? `${inputClasses} border-rose-500` : inputClasses
              }
            />
            <datalist id="karachi-areas">
              {filteredAreas.map((area) => (
                <option key={area} value={area} />
              ))}
            </datalist>
          </div>
          {errors.area && (
            <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.area.message}
            </p>
          )}
        </div>

        <div className="md:col-span-2 space-y-3">
          <Label htmlFor="address" className={labelClasses}>
            Street Address
          </Label>
          <Input
            id="address"
            placeholder="House #123, Street #1, Phase 6, DHA"
            {...register("address")}
            className={
              errors.address ? `${inputClasses} border-rose-500` : inputClasses
            }
          />
          {errors.address && (
            <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.address.message}
            </p>
          )}
        </div>

        <div className="md:col-span-2 space-y-3">
          <Label htmlFor="apartment" className={labelClasses}>
            Apartment/Floor
          </Label>
          <Input
            id="apartment"
            placeholder="Apt 4B, Floor 2"
            {...register("apartment")}
            className={
              errors.apartment
                ? `${inputClasses} border-rose-500`
                : inputClasses
            }
          />
          {errors.apartment && (
            <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.apartment.message}
            </p>
          )}
        </div>

        <div className="md:col-span-2 space-y-3">
          <Label htmlFor="zip" className={labelClasses}>
            Postal Code
          </Label>
          <Input
            id="zip"
            placeholder="75500"
            {...register("zip")}
            className={
              errors.zip ? `${inputClasses} border-rose-500` : inputClasses
            }
          />
          {errors.zip && (
            <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-1 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {errors.zip.message}
            </p>
          )}
        </div>

        <div className="md:col-span-2 space-y-3">
          <Label htmlFor="deliveryNotes" className={labelClasses}>
            Special Instructions (Optional)
          </Label>
          <Input
            id="deliveryNotes"
            placeholder="Near landmark, leave at gate, etc."
            {...register("deliveryNotes")}
            className={inputClasses}
          />
        </div>
      </div>
    </div>
  );
};
