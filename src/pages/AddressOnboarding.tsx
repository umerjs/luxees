import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Input } from "@/shared/ui/input";
import { Button } from "@/shared/ui/button";
import { Label } from "@/shared/ui/label";
import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Loader2, MapPin, Home, Globe, Building2, Mail, ArrowRight, Sparkles } from "lucide-react";
import { supabase } from "@/shared/lib/supabase/client";
import { useAuth } from "@/app/providers/AuthContext";
import { invokeEdgeFunction } from "@/shared/lib/invokeEdgeFunction";
import { toast } from "sonner";
import { logger } from "@/shared/lib/logger";
import { z } from "zod";
import { logger } from "@/shared/lib/logger";

const addressSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  phone: z.string().optional(),
  addressLine1: z.string().min(5, "Street address is required"),
  addressLine2: z.string().optional(),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State/Province is required"),
  postalCode: z.string().min(3, "Postal code is required"),
  country: z.string().min(2, "Country is required"),
});

const countries = [
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "Germany",
  "France",
  "India",
  "Pakistan",
  "UAE",
  "Saudi Arabia",
  "Japan",
  "South Korea",
  "Singapore",
  "Malaysia",
  "Indonesia",
  "Philippines",
  "Thailand",
  "Vietnam",
  "Brazil",
  "Mexico",
  "Italy",
  "Spain",
  "Netherlands",
  "Belgium",
  "Sweden",
  "Norway",
  "Denmark",
  "Finland",
  "Ireland",
  "New Zealand",
  "South Africa",
  "Nigeria",
  "Kenya",
  "Egypt",
  "Morocco",
  "Turkey",
  "Poland",
  "Czech Republic",
  "Austria",
  "Switzerland",
  "Portugal",
  "Greece",
  "Russia",
  "Ukraine",
  "Argentina",
  "Chile",
  "Colombia",
  "Peru",
  "Bangladesh",
  "Sri Lanka",
];

export default function AddressOnboarding() {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { refreshGate } = useAuth();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [hasAddress, setHasAddress] = useState<boolean | null>(null);

  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
  });

  // Check if user already has an address
  useEffect(() => {
    const checkExistingAddress = async () => {
      if (!user?.id) return;

      const { data: addresses } = await supabase
        .from("customer_addresses")
        .select("id")
        .eq("user_id", user.id)
        .limit(1);

      if (addresses && addresses.length > 0) {
        setHasAddress(true);
        // User already has address, redirect to home
        navigate("/", { replace: true });
      } else {
        setHasAddress(false);
      }
    };

    if (isAuthenticated && user) {
      checkExistingAddress();
      
      // Pre-fill name from profile
      if (user.user_metadata?.full_name) {
        setFormData(prev => ({ ...prev, fullName: user.user_metadata.full_name }));
      }
      if (user.user_metadata?.phone) {
        setFormData(prev => ({ ...prev, phone: user.user_metadata.phone }));
      }
    }
  }, [user, isAuthenticated, navigate]);

  // Redirect if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate("/auth?tab=signup", { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate]);

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});

    // Validate
    const validation = addressSchema.safeParse(formData);
    if (!validation.success) {
      const fieldErrors: Record<string, string> = {};
      validation.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        fieldErrors[field] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    }

    if (!user?.id) {
      toast.error("Please sign in to continue");
      return;
    }

    setSaving(true);

    try {
      // Insert address
      const { error } = await supabase.from("customer_addresses").insert({
        user_id: user.id,
        full_name: formData.fullName,
        phone: formData.phone || null,
        address_line1: formData.addressLine1,
        address_line2: formData.addressLine2 || null,
        city: formData.city,
        state: formData.state,
        postal_code: formData.postalCode,
        country: formData.country,
        is_default: true,
        address_type: "shipping",
      });

      if (error) throw error;

      // Also update profile with address info
      await supabase
        .from("profiles")
        .update({
          full_name: formData.fullName,
          phone: formData.phone || null,
          address_line1: formData.addressLine1,
          address_line2: formData.addressLine2 || null,
          city: formData.city,
          state: formData.state,
          postal_code: formData.postalCode,
          country: formData.country,
        })
        .eq("id", user.id);

      await refreshGate();
      toast.success("Address saved successfully! Welcome to LUXEE!");
      navigate("/", { replace: true });
    } catch (error) {
      logger.error("Error saving address", error);
      toast.error("Failed to save address. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    if (!user?.id) {
      navigate("/auth", { replace: true });
      return;
    }

    try {
      const { error } = await supabase
        .from("profiles")
        .update({ skip_onboarding: true })
        .eq("id", user.id);

      if (error) throw error;

      await refreshGate();
      toast.info("You can add your address later in Account Settings");
      navigate("/", { replace: true });
    } catch {
      toast.error("Could not save your preference. Please try again.");
    }
  };

  if (isLoading || hasAddress === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-amber-50 via-orange-50/50 to-amber-100">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <>
      <Navigation />

      <main className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50/50 to-amber-100 relative overflow-hidden">
        {/* Decorative Orbs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div
            className="absolute top-20 left-10 w-72 h-72 bg-amber-400/20 rounded-full blur-3xl"
            animate={{ y: [0, -20, 0], scale: [1, 1.1, 1] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute bottom-32 right-16 w-96 h-96 bg-amber-400/20 rounded-full blur-3xl"
            animate={{ y: [0, 20, 0], scale: [1, 1.05, 1] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          />
        </div>

        <div className="relative z-10 py-12 px-4 min-h-[calc(100vh-80px)]">
          <div className="max-w-2xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="bg-card/80 backdrop-blur-sm rounded-3xl shadow-2xl p-8 border border-border/50"
            >
              {/* Header */}
              <div className="text-center mb-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", duration: 0.6 }}
                  className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-amber-500 to-amber-1000 rounded-full shadow-lg shadow-amber-500/30 mb-4"
                >
                  <MapPin className="h-10 w-10 text-white" />
                </motion.div>
                <h1 className="text-3xl font-display font-bold text-foreground mb-2">
                  Complete Your Profile
                </h1>
                <p className="text-muted-foreground">
                  Add your shipping address to enjoy a seamless shopping experience
                </p>
                <div className="flex items-center justify-center gap-2 mt-3 text-sm text-amber-600">
                  <Sparkles className="h-4 w-4" />
                  <span>Get faster checkout with saved addresses</span>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Full Name */}
                <div className="space-y-2">
                  <Label htmlFor="fullName" className="flex items-center gap-2 text-sm font-medium">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    Full Name *
                  </Label>
                  <Input
                    id="fullName"
                    value={formData.fullName}
                    onChange={(e) => handleChange("fullName", e.target.value)}
                    placeholder="John Doe"
                    className={errors.fullName ? "border-destructive" : ""}
                  />
                  {errors.fullName && (
                    <p className="text-sm text-destructive">{errors.fullName}</p>
                  )}
                </div>

                {/* Phone */}
                <div className="space-y-2">
                  <Label htmlFor="phone" className="flex items-center gap-2 text-sm font-medium">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    Phone Number (Optional)
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    placeholder="+1 234 567 8900"
                  />
                </div>

                {/* Country */}
                <div className="space-y-2">
                  <Label htmlFor="country" className="flex items-center gap-2 text-sm font-medium">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    Country *
                  </Label>
                  <Select
                    value={formData.country}
                    onValueChange={(value) => handleChange("country", value)}
                  >
                    <SelectTrigger className={errors.country ? "border-destructive" : ""}>
                      <SelectValue placeholder="Select your country" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {countries.sort().map((country) => (
                        <SelectItem key={country} value={country}>
                          {country}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.country && (
                    <p className="text-sm text-destructive">{errors.country}</p>
                  )}
                </div>

                {/* Address Line 1 */}
                <div className="space-y-2">
                  <Label htmlFor="addressLine1" className="flex items-center gap-2 text-sm font-medium">
                    <Home className="h-4 w-4 text-muted-foreground" />
                    Street Address *
                  </Label>
                  <Input
                    id="addressLine1"
                    value={formData.addressLine1}
                    onChange={(e) => handleChange("addressLine1", e.target.value)}
                    placeholder="123 Main Street, Apt 4B"
                    className={errors.addressLine1 ? "border-destructive" : ""}
                  />
                  {errors.addressLine1 && (
                    <p className="text-sm text-destructive">{errors.addressLine1}</p>
                  )}
                </div>

                {/* Address Line 2 */}
                <div className="space-y-2">
                  <Label htmlFor="addressLine2" className="text-sm font-medium text-muted-foreground">
                    Apartment, Suite, Area (Optional)
                  </Label>
                  <Input
                    id="addressLine2"
                    value={formData.addressLine2}
                    onChange={(e) => handleChange("addressLine2", e.target.value)}
                    placeholder="Building name, landmark, etc."
                  />
                </div>

                {/* City & State Row */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city" className="text-sm font-medium">
                      City *
                    </Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => handleChange("city", e.target.value)}
                      placeholder="New York"
                      className={errors.city ? "border-destructive" : ""}
                    />
                    {errors.city && (
                      <p className="text-sm text-destructive">{errors.city}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="state" className="text-sm font-medium">
                      State / Province *
                    </Label>
                    <Input
                      id="state"
                      value={formData.state}
                      onChange={(e) => handleChange("state", e.target.value)}
                      placeholder="NY"
                      className={errors.state ? "border-destructive" : ""}
                    />
                    {errors.state && (
                      <p className="text-sm text-destructive">{errors.state}</p>
                    )}
                  </div>
                </div>

                {/* Postal Code */}
                <div className="space-y-2">
                  <Label htmlFor="postalCode" className="text-sm font-medium">
                    Postal / ZIP Code *
                  </Label>
                  <Input
                    id="postalCode"
                    value={formData.postalCode}
                    onChange={(e) => handleChange("postalCode", e.target.value)}
                    placeholder="10001"
                    className={errors.postalCode ? "border-destructive" : ""}
                  />
                  {errors.postalCode && (
                    <p className="text-sm text-destructive">{errors.postalCode}</p>
                  )}
                </div>

                {/* Buttons */}
                <div className="flex flex-col gap-3 pt-4">
                  <Button
                    type="submit"
                    disabled={saving}
                    className="w-full h-12 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/30"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        Save & Continue
                        <ArrowRight className="ml-2 h-5 w-5" />
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleSkip}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Skip for now
                  </Button>
                </div>
              </form>
            </motion.div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
