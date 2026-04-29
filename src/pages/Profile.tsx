import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  Loader2,
  User,
  Package,
  MapPin,
  Edit2,
  Check,
  X,
  Settings,
  Shield,
  LogOut,
  Mail,
  Phone,
  Home,
  Calendar,
  ArrowRight,
  ChevronRight,
  ShoppingBag,
} from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { formatCurrency, getErrorMessage } from "@/lib/utils";

interface ProfileData {
  full_name?: string | null;
  phone?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
}

interface Order {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  created_at: string;
  order_items: Array<{
    id: string;
    product_name: string;
    quantity: number;
    price: number;
  }>;
}

export default function Profile() {
  const [user, setUser] = useState<import("@supabase/supabase-js").User | null>(null);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingSection, setEditingSection] = useState<
    "profile" | "address" | null
  >(null);

  const navigate = useNavigate();
  const { signOut } = useAuth();

  useEffect(() => {
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkAuth = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      navigate("/auth");
      return;
    }

    setUser(session.user);
    await Promise.all([
      fetchProfile(session.user.id),
      fetchOrders(session.user.id),
    ]);
    setLoading(false);
  };

  const fetchProfile = async (userId: string) => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (error && error.code === "PGRST116") {
      setTimeout(() => fetchProfile(userId), 500);
    } else if (error) {
      console.error("Error fetching profile:", error);
      toast.error("Failed to load profile details");
    } else {
      setProfile(data);
    }
  };

  const fetchOrders = async (userId: string) => {
    const { data, error } = await supabase
      .from("orders")
      .select(
        `
        id,
        order_number,
        status,
        total_amount,
        created_at,
        order_items (
          id,
          product_name,
          quantity,
          price
        )
      `,
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching orders:", error);
    } else {
      setOrders(data || []);
    }
  };

  const updateProfile = async (updates: Partial<ProfileData>) => {
    if (!user?.id) {
      toast.error("Session expired. Please sign in again.");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", user.id);

      if (error) throw error;

      // If updating address fields, also sync with customer_addresses
      const addressFields = [
        "address_line1",
        "address_line2",
        "city",
        "state",
        "postal_code",
        "country",
        "phone",
        "full_name",
      ];
      const hasAddressUpdates = Object.keys(updates).some((key) =>
        addressFields.includes(key),
      );

      if (hasAddressUpdates) {
        const { data: existingAddresses, error: fetchError } = await supabase
          .from("customer_addresses")
          .select("id")
          .eq("user_id", user.id)
          .eq("is_default", true);

        if (fetchError) throw fetchError;

        if (existingAddresses && existingAddresses.length > 0) {
          const { error: updateError } = await supabase
            .from("customer_addresses")
            .update({
              full_name: updates.full_name ?? profile?.full_name ?? "",
              phone: updates.phone ?? profile?.phone ?? null,
              address_line1:
                updates.address_line1 ?? profile?.address_line1 ?? "",
              address_line2:
                updates.address_line2 ?? profile?.address_line2 ?? null,
              city: updates.city ?? profile?.city ?? "",
              state: updates.state ?? profile?.state ?? "",
              postal_code: updates.postal_code ?? profile?.postal_code ?? "",
              country: updates.country ?? profile?.country ?? "Pakistan",
            })
            .eq("id", existingAddresses[0].id);

          if (updateError) throw updateError;
        } else {
          const { error: insertError } = await supabase
            .from("customer_addresses")
            .insert({
              user_id: user.id,
              full_name: updates.full_name ?? profile?.full_name ?? "",
              phone: updates.phone ?? profile?.phone ?? null,
              address_line1:
                updates.address_line1 ?? profile?.address_line1 ?? "",
              address_line2:
                updates.address_line2 ?? profile?.address_line2 ?? null,
              city: updates.city ?? profile?.city ?? "",
              state: updates.state ?? profile?.state ?? "",
              postal_code: updates.postal_code ?? profile?.postal_code ?? "",
              country: updates.country ?? profile?.country ?? "Pakistan",
              is_default: true,
              address_type: "shipping",
            });

          if (insertError) throw insertError;
        }
      }

      setProfile((prev) => ({ ...prev, ...updates }) as ProfileData);
      toast.success("Profile updated successfully");
      setEditingSection(null);
      return true;
    } catch (error) {
      console.error("Error updating profile:", error);
      toast.error(getErrorMessage(error, "Failed to save changes"));
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await updateProfile({
      full_name: formData.get("full_name") as string,
      phone: formData.get("phone") as string,
    });
  };

  const handleAddressSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    await updateProfile({
      address_line1: formData.get("address_line1") as string,
      address_line2: formData.get("address_line2") as string,
      city: formData.get("city") as string,
      state: formData.get("state") as string,
      postal_code: formData.get("postal_code") as string,
      country: (formData.get("country") as string) || "Pakistan",
    });
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: "bg-slate-100 text-slate-700 border-slate-200",
      processing: "bg-amber-50 text-amber-700 border-amber-100",
      shipped: "bg-blue-50 text-blue-700 border-blue-100",
      delivered: "bg-emerald-50 text-emerald-700 border-emerald-100",
      cancelled: "bg-red-50 text-red-700 border-red-100",
    };
    return colors[status] || "bg-slate-100 text-slate-700 border-slate-200";
  };

  const formatDate = (dateString: string) => {
    return format(new Date(dateString), "dd MMM yyyy, hh:mm a");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-600 to-slate-800 animate-pulse" />
            <Loader2 className="h-8 w-8 animate-spin text-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-slate-500 font-medium">Loading your profile...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      {/* Floating Decorative Orbs */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <motion.div
          className="absolute top-20 right-10 w-72 h-72 bg-amber-400/10 rounded-full blur-3xl dark:bg-amber-600/5"
          animate={{ y: [0, -20, 0], scale: [1, 1.1, 1] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-32 left-10 w-96 h-96 bg-slate-400/10 rounded-full blur-3xl dark:bg-slate-700/5"
          animate={{ y: [0, 20, 0], scale: [1, 1.05, 1] }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 1,
          }}
        />
      </div>

      <Navigation />

      <main className="flex-1 container mx-auto px-4 py-8 md:py-12 relative z-10">
        <div className="max-w-5xl mx-auto">
          {/* Profile Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-2xl rounded-3xl p-6 md:p-8 shadow-2xl shadow-amber-500/5 border border-slate-200 dark:border-slate-800">
              <div className="flex flex-col md:flex-row items-center gap-6">
                {/* Avatar */}
                <div className="relative group">
                  <div className="w-24 h-24 md:w-28 md:h-28 rounded-3xl bg-gradient-to-br from-amber-600 to-slate-800 flex items-center justify-center shadow-xl shadow-amber-500/20 group-hover:scale-105 transition-transform duration-300">
                    <User className="h-12 w-12 md:h-14 md:w-14 text-white" />
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-emerald-500 rounded-xl border-4 border-white dark:border-slate-900 flex items-center justify-center shadow-lg">
                    <Check className="h-4 w-4 text-white" />
                  </div>
                </div>

                {/* User Info */}
                <div className="flex-1 text-center md:text-left">
                  <h1 className="text-2xl md:text-3xl font-display font-bold text-slate-900 dark:text-white mb-1">
                    {profile?.full_name || "Welcome!"}
                  </h1>
                  <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 mt-2">
                    <p className="text-sm text-slate-500 flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg">
                      <Mail className="h-3.5 w-3.5 text-amber-600" />
                      {user?.email}
                    </p>
                    {profile?.phone && (
                      <p className="text-sm text-slate-500 flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg">
                        <Phone className="h-3.5 w-3.5 text-amber-600" />
                        {profile.phone}
                      </p>
                    )}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/account-settings")}
                    className="h-10 rounded-xl border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold transition-all"
                  >
                    <Settings className="h-4 w-4 mr-2 text-amber-600" />
                    Settings
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSignOut}
                    className="h-10 rounded-xl border-slate-200 dark:border-slate-800 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 hover:border-red-200 font-semibold transition-all"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Tabs */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-3 mb-8 h-12 p-1 bg-slate-100/80 dark:bg-slate-800/50 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
                <TabsTrigger
                  value="overview"
                  className="flex items-center gap-2 py-2 rounded-xl data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400 data-[state=active]:shadow-md transition-all font-semibold text-slate-500"
                >
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">My Profile</span>
                </TabsTrigger>
                <TabsTrigger
                  value="orders"
                  className="flex items-center gap-2 py-2 rounded-xl data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400 data-[state=active]:shadow-md transition-all font-semibold text-slate-500"
                >
                  <Package className="h-4 w-4" />
                  <span className="hidden sm:inline">My Orders</span>
                  {orders.length > 0 && (
                    <span className="ml-1 bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full text-[10px] font-bold">
                      {orders.length}
                    </span>
                  )}
                </TabsTrigger>
                <TabsTrigger
                  value="addresses"
                  className="flex items-center gap-2 py-2 rounded-xl data-[state=active]:bg-white dark:data-[state=active]:bg-slate-700 data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400 data-[state=active]:shadow-md transition-all font-semibold text-slate-500"
                >
                  <MapPin className="h-4 w-4" />
                  <span className="hidden sm:inline">Address</span>
                </TabsTrigger>
              </TabsList>

              {/* PROFILE TAB */}
              <TabsContent value="overview" className="mt-0 outline-none">
                <Card className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-2xl border-slate-200 dark:border-slate-800 shadow-2xl shadow-amber-500/5 rounded-3xl overflow-hidden">
                  <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-6">
                    <div>
                      <CardTitle className="text-xl font-display font-bold text-slate-900 dark:text-white">
                        Personal Information
                      </CardTitle>
                      <CardDescription className="text-slate-500">
                        Manage your account identity
                      </CardDescription>
                    </div>
                    {editingSection !== "profile" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingSection("profile")}
                        className="h-10 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-950/20 text-amber-600 dark:text-amber-400 font-semibold"
                      >
                        <Edit2 className="h-4 w-4 mr-2" />
                        Edit Profile
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="pt-8">
                    {editingSection === "profile" ? (
                      <form
                        onSubmit={handleProfileSubmit}
                        className="space-y-6"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label
                              htmlFor="full_name"
                              className="text-sm font-semibold text-slate-700 dark:text-slate-300 pl-1"
                            >
                              Full Name
                            </Label>
                            <Input
                              id="full_name"
                              name="full_name"
                              defaultValue={profile?.full_name || ""}
                              placeholder="Your Name"
                              required
                              className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label
                              htmlFor="phone"
                              className="text-sm font-semibold text-slate-700 dark:text-slate-300 pl-1"
                            >
                              Phone Number
                            </Label>
                            <Input
                              id="phone"
                              name="phone"
                              type="tel"
                              defaultValue={profile?.phone || ""}
                              placeholder="+92 300 0000000"
                              required
                              className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium"
                            />
                          </div>
                        </div>
                        <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 pt-6">
                          <Button
                            type="submit"
                            disabled={saving}
                            className="bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/20 transition-all active:scale-95"
                          >
                            {saving ? (
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                              <Check className="h-4 w-4 mr-2" />
                            )}
                            {saving ? "Saving Changes..." : "Save Profile"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setEditingSection(null)}
                            disabled={saving}
                            className="rounded-xl font-semibold text-slate-500"
                          >
                            Cancel
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-slate-50/50 dark:bg-slate-800/30 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 group hover:border-amber-200 dark:hover:border-amber-900/50 transition-colors">
                          <Label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest pl-1">
                            Email Address
                          </Label>
                          <p className="font-bold text-lg mt-1.5 text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            <Mail className="h-4 w-4 text-amber-500" />
                            {user?.email}
                          </p>
                        </div>
                        <div className="bg-slate-50/50 dark:bg-slate-800/30 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 group hover:border-amber-200 dark:hover:border-amber-900/50 transition-colors">
                          <Label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest pl-1">
                            Full Name
                          </Label>
                          <p className="font-bold text-lg mt-1.5 text-slate-900 dark:text-slate-100 flex items-center gap-2 text-amber-600 dark:text-amber-400">
                            {profile?.full_name || "Not set"}
                          </p>
                        </div>
                        <div className="bg-slate-50/50 dark:bg-slate-800/30 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 group hover:border-amber-200 dark:hover:border-amber-900/50 transition-colors">
                          <Label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest pl-1">
                            Phone Number
                          </Label>
                          <p className="font-bold text-lg mt-1.5 text-slate-900 dark:text-slate-100">
                            {profile?.phone || "Not set"}
                          </p>
                        </div>
                        <div className="bg-slate-50/50 dark:bg-slate-800/30 p-5 rounded-2xl border border-slate-100 dark:border-slate-800 group hover:border-amber-200 dark:hover:border-amber-900/50 transition-colors">
                          <Label className="text-slate-400 text-[10px] uppercase font-bold tracking-widest pl-1">
                            Member Since
                          </Label>
                          <p className="font-bold text-lg mt-1.5 text-slate-900 dark:text-slate-100 flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-amber-500" />
                            {user?.created_at
                              ? format(new Date(user.created_at), "MMM yyyy")
                              : "—"}
                          </p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Security Quick Link */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="mt-6"
                >
                  <Link to="/account-settings">
                    <Card className="bg-gradient-to-r from-amber-500/5 to-slate-500/5 dark:from-amber-900/10 dark:to-slate-900/10 border-slate-200/50 dark:border-slate-800/50 hover:border-amber-400/50 dark:hover:border-amber-500/50 transition-all cursor-pointer group">
                      <CardContent className="flex items-center justify-between p-6">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20 group-hover:scale-110 transition-transform">
                            <Shield className="h-6 w-6 text-white" />
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">
                              Security Settings
                            </p>
                            <p className="text-sm text-slate-500">
                              Enable 2FA and update password
                            </p>
                          </div>
                        </div>
                        <div className="h-10 w-10 rounded-full border border-slate-200 dark:border-slate-800 flex items-center justify-center group-hover:bg-amber-600 group-hover:border-amber-600 group-hover:text-white transition-all">
                          <ChevronRight className="h-5 w-5" />
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              </TabsContent>

              {/* ORDERS TAB */}
              <TabsContent value="orders" className="mt-0 outline-none">
                <Card className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-2xl border-slate-200 dark:border-slate-800 shadow-2xl shadow-amber-500/5 rounded-3xl overflow-hidden">
                  <CardHeader className="border-b border-slate-100 dark:border-slate-800 pb-6">
                    <CardTitle className="text-xl font-display font-bold text-slate-900 dark:text-white">
                      Order History
                    </CardTitle>
                    <CardDescription className="text-slate-500">
                      Track and manage your style journey
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-8">
                    {orders.length === 0 ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="text-center py-16"
                      >
                        <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-6">
                          <ShoppingBag className="h-10 w-10 text-slate-400" />
                        </div>
                        <h3 className="text-2xl font-display font-bold text-slate-900 dark:text-white mb-2">
                          Your Wardrobe is Empty
                        </h3>
                        <p className="text-slate-500 mb-8 max-w-sm mx-auto">
                          Discover our latest collections and find your next
                          favorite piece.
                        </p>
                        <Button
                          onClick={() => navigate("/")}
                          className="h-12 px-8 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/20 active:scale-95 transition-all"
                        >
                          Start Shopping
                          <ArrowRight className="ml-2 h-5 w-5" />
                        </Button>
                      </motion.div>
                    ) : (
                      <div className="space-y-4">
                        {orders.map((order, index) => (
                          <motion.div
                            key={order.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="group border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 rounded-2xl p-6 hover:bg-white dark:hover:bg-slate-800 hover:shadow-xl transition-all duration-300 border-l-4 border-l-transparent hover:border-l-amber-600"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-4">
                              <div className="flex items-center gap-4">
                                <div className="h-14 w-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm">
                                  <span className="text-xs font-bold text-amber-600">
                                    #{order.order_number.slice(-4)}
                                  </span>
                                </div>
                                <div>
                                  <p className="font-bold text-slate-900 dark:text-white">
                                    Order {order.order_number}
                                  </p>
                                  <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5 font-medium">
                                    <Calendar className="h-3.5 w-3.5" />
                                    {formatDate(order.created_at)}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest border ${getStatusColor(order.status)}`}
                              >
                                {order.status}
                              </span>
                            </div>

                            <div className="space-y-3 mb-6 bg-white/60 dark:bg-slate-950/40 rounded-2xl p-5 border border-slate-100/50 dark:border-slate-800/50">
                              {(order.order_items || []).map((item) => (
                                <div
                                  key={item.id}
                                  className="flex justify-between text-sm items-center"
                                >
                                  <div className="flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                    <span className="text-slate-700 dark:text-slate-300 font-medium">
                                      {item.product_name}
                                    </span>
                                  </div>
                                  <div className="text-right">
                                    <span className="text-slate-400 mr-2 text-xs">
                                      x{item.quantity}
                                    </span>
                                    <span className="font-bold text-slate-900 dark:text-white">
                                      {formatCurrency(
                                        Number(item.price) * item.quantity,
                                      )}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                              <div>
                                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-widest">
                                  Grand Total
                                </span>
                                <p className="font-display font-bold text-2xl text-slate-900 dark:text-white">
                                  {formatCurrency(Number(order.total_amount))}
                                </p>
                              </div>
                              <Button
                                variant="outline"
                                className="h-10 rounded-xl border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-amber-600 font-semibold transition-all shadow-sm"
                                asChild
                              >
                                <Link
                                  to={`/track-order?order=${order.order_number}`}
                                >
                                  Track Order
                                  <ChevronRight className="ml-1.5 h-4 w-4" />
                                </Link>
                              </Button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* ADDRESS TAB */}
              <TabsContent value="addresses" className="mt-0 outline-none">
                <Card className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-2xl border-slate-200 dark:border-slate-800 shadow-2xl shadow-amber-500/5 rounded-3xl overflow-hidden">
                  <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-6">
                    <div>
                      <CardTitle className="text-xl font-display font-bold text-slate-900 dark:text-white">
                        Delivery Address
                      </CardTitle>
                      <CardDescription className="text-slate-500">
                        Your primary shipping destination
                      </CardDescription>
                    </div>
                    {editingSection !== "address" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingSection("address")}
                        className="h-10 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-950/20 text-amber-600 dark:text-amber-400 font-semibold"
                      >
                        <Edit2 className="h-4 w-4 mr-2" />
                        {profile?.address_line1
                          ? "Modify Address"
                          : "Add New Address"}
                      </Button>
                    )}
                  </CardHeader>
                  <CardContent className="pt-8">
                    {editingSection === "address" ? (
                      <form
                        onSubmit={handleAddressSubmit}
                        className="space-y-6"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div className="space-y-2 md:col-span-2">
                            <Label
                              htmlFor="address_line1"
                              className="text-sm font-semibold text-slate-700 dark:text-slate-300 pl-1"
                            >
                              Street Address
                            </Label>
                            <Input
                              id="address_line1"
                              name="address_line1"
                              defaultValue={profile?.address_line1 || ""}
                              placeholder="House 123, Street 45"
                              required
                              className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium"
                            />
                          </div>
                          <div className="space-y-2 md:col-span-2">
                            <Label
                              htmlFor="address_line2"
                              className="text-sm font-semibold text-slate-700 dark:text-slate-300 pl-1"
                            >
                              Apartment, Suite, Unit
                            </Label>
                            <Input
                              id="address_line2"
                              name="address_line2"
                              defaultValue={profile?.address_line2 || ""}
                              placeholder="Apt 4B, Floor 2"
                              className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label
                              htmlFor="city"
                              className="text-sm font-semibold text-slate-700 dark:text-slate-300 pl-1"
                            >
                              City
                            </Label>
                            <Input
                              id="city"
                              name="city"
                              defaultValue={profile?.city || ""}
                              placeholder="Lahore"
                              required
                              className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label
                              htmlFor="state"
                              className="text-sm font-semibold text-slate-700 dark:text-slate-300 pl-1"
                            >
                              State / Province
                            </Label>
                            <Input
                              id="state"
                              name="state"
                              defaultValue={profile?.state || ""}
                              placeholder="Punjab"
                              required
                              className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4 md:col-span-2">
                            <div className="space-y-2">
                              <Label
                                htmlFor="postal_code"
                                className="text-sm font-semibold text-slate-700 dark:text-slate-300 pl-1"
                              >
                                Postal Code
                              </Label>
                              <Input
                                id="postal_code"
                                name="postal_code"
                                defaultValue={profile?.postal_code || ""}
                                placeholder="54000"
                                className="h-12 bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all font-medium"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label
                                htmlFor="country"
                                className="text-sm font-semibold text-slate-700 dark:text-slate-300 pl-1"
                              >
                                Country
                              </Label>
                              <Input
                                id="country"
                                name="country"
                                defaultValue={profile?.country || "Pakistan"}
                                disabled
                                className="h-12 bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700 rounded-xl font-bold text-slate-500"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 pt-6">
                          <Button
                            type="submit"
                            disabled={saving}
                            className="bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/20 transition-all active:scale-95"
                          >
                            {saving ? (
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            ) : (
                              <Check className="h-4 w-4 mr-2" />
                            )}
                            {saving
                              ? "Saving Address..."
                              : "Save Address Details"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setEditingSection(null)}
                            disabled={saving}
                            className="rounded-xl font-semibold text-slate-500"
                          >
                            Cancel
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <div className="bg-slate-50/50 dark:bg-slate-800/30 p-8 rounded-3xl border border-slate-100 dark:border-slate-800 relative group">
                        {profile?.address_line1 ? (
                          <div className="flex flex-col md:flex-row md:items-start gap-8">
                            <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-sm">
                              <Home className="h-8 w-8 text-amber-600" />
                            </div>
                            <div className="space-y-4 flex-1">
                              <div>
                                <h4 className="font-bold text-xl text-slate-900 dark:text-white uppercase tracking-tight">
                                  {profile.full_name || "Your Address"}
                                </h4>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 rounded-full text-[10px] font-bold mt-1 shadow-sm uppercase border border-emerald-200 dark:border-emerald-800">
                                  Default Destination
                                </span>
                              </div>
                              <div className="space-y-1 text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                                <p className="text-slate-900 dark:text-slate-200 text-lg">
                                  {profile.address_line1}
                                </p>
                                {profile.address_line2 && (
                                  <p className="text-base">
                                    {profile.address_line2}
                                  </p>
                                )}
                                <p className="text-base">
                                  {profile.city}, {profile.state}{" "}
                                  {profile.postal_code}
                                </p>
                                <p className="text-base font-bold text-amber-600 dark:text-amber-400 mt-2">
                                  {profile.country || "Pakistan"}
                                </p>
                              </div>
                              {profile.phone && (
                                <div className="pt-4 flex items-center gap-3">
                                  <div className="h-10 w-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center text-amber-600">
                                    <Phone className="h-5 w-5" />
                                  </div>
                                  <p className="font-bold text-slate-700 dark:text-slate-300">
                                    {profile.phone}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="text-center py-12">
                            <div className="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-3xl flex items-center justify-center mx-auto mb-6">
                              <MapPin className="h-10 w-10 text-slate-400" />
                            </div>
                            <h3 className="text-2xl font-display font-bold text-slate-900 dark:text-white mb-2">
                              No Shipping Route Saved
                            </h3>
                            <p className="text-slate-500 text-base mb-8 max-w-sm mx-auto">
                              Add your delivery details now for a seamless
                              one-click checkout experience.
                            </p>
                            <Button
                              onClick={() => setEditingSection("address")}
                              className="h-12 px-8 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-xl shadow-lg shadow-amber-500/20 active:scale-95 transition-all"
                            >
                              Add New Address
                            </Button>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </motion.div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
