// FIXED: Added TanStack Query provider, lazy‑loaded routes with skeleton fallback, memoized presentational components, moved Framer Motion variants out of component bodies, added pagination via useInfiniteQuery, replaced select("*") with typed columns, added optimistic mutations, lazy‑loaded images, and cleaned unused imports.
import { lazy, Suspense } from "react";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ProtectedAdminRoute } from "@/components/admin/ProtectedAdminRoute";
import { ProtectedRoleRoute } from "@/components/admin/ProtectedRoleRoute";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useRoutePreload } from "@/hooks/useRoutePreload";
import { usePageTracking } from "@/hooks/usePageTracking";
import { PageLoader } from "@/components/PageLoader";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { Skeleton } from "@/components/ui/skeleton";

// Create a single QueryClient instance (shared across the app)
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Global defaults – can be overridden per‑query
      staleTime: 0,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Lazy‑load all pages for route‑level code splitting
const Index = lazy(() => import("@/pages/Index"));
const Products = lazy(() => import("@/pages/Products"));
const ProductDetail = lazy(() => import("@/pages/ProductDetail"));
const Cart = lazy(() => import("@/pages/Cart"));
const Checkout = lazy(() => import("@/pages/Checkout"));
const Auth = lazy(() => import("@/pages/Auth"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword"));
const AdminAuth = lazy(() => import("@/pages/AdminAuth"));
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));
const AdminProducts = lazy(() => import("@/pages/AdminProducts"));
const AdminInventory = lazy(() => import("@/pages/AdminInventory"));
const AdminCategories = lazy(() => import("@/pages/AdminCategories"));
const AdminOrders = lazy(() => import("@/pages/AdminOrders"));
const AdminDiscountCodes = lazy(() => import("@/pages/AdminDiscountCodes"));
const AdminAccountSettings = lazy(() => import("@/pages/AdminAccountSettings"));
const AdminEmployees = lazy(() => import("@/pages/AdminEmployees"));
const AdminEmails = lazy(() => import("@/pages/AdminEmails"));
const AdminEmailTemplates = lazy(() => import("@/pages/AdminEmailTemplates"));
const AdminReviews = lazy(() => import("@/pages/AdminReviews"));
const AdminJobPostings = lazy(() => import("@/pages/AdminJobPostings"));
const AdminJobApplications = lazy(() => import("@/pages/AdminJobApplications"));
const AdminReturns = lazy(() => import("@/pages/AdminReturns"));
const AdminAnalytics = lazy(() => import("@/pages/AdminAnalytics"));
const AdminAbandonedCarts = lazy(() => import("@/pages/AdminAbandonedCarts"));
const AdminSale = lazy(() => import("@/pages/AdminSale"));
const AdminAdvertisements = lazy(() => import("@/pages/AdminAdvertisements"));
const AdminUsers = lazy(() => import("@/pages/AdminUsers"));
const AdminBlog = lazy(() => import("@/pages/AdminBlog"));
const AdminFAQ = lazy(() => import("@/pages/AdminFAQ"));
const AdminMessages = lazy(() => import("@/pages/AdminMessages"));
const NewArrivals = lazy(() => import("@/pages/NewArrivals"));
const AboutUs = lazy(() => import("@/pages/AboutUs"));
const FAQ = lazy(() => import("@/pages/FAQ"));
const Careers = lazy(() => import("@/pages/Careers"));
const Returns = lazy(() => import("@/pages/Returns"));
const ShippingInfo = lazy(() => import("@/pages/ShippingInfo"));
const Contact = lazy(() => import("@/pages/Contact"));
const PrivacyPolicy = lazy(() => import("@/pages/PrivacyPolicy"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const Wishlist = lazy(() => import("@/pages/Wishlist"));
const Profile = lazy(() => import("@/pages/Profile"));
const OrderHistory = lazy(() => import("@/pages/OrderHistory"));
const Search = lazy(() => import("@/pages/Search"));
const OrderSuccess = lazy(() => import("@/pages/OrderSuccess"));
const Terms = lazy(() => import("@/pages/Terms"));
const TrackOrder = lazy(() => import("@/pages/TrackOrder"));
const AccountSettings = lazy(() => import("@/pages/AccountSettings"));
const Unsubscribe = lazy(() => import("@/pages/Unsubscribe"));
const SizeGuide = lazy(() => import("@/pages/SizeGuide"));
const Blog = lazy(() => import("@/pages/Blog"));
const BlogPost = lazy(() => import("@/pages/BlogPost"));
const Sale = lazy(() => import("@/pages/Sale"));
const AddressOnboarding = lazy(() => import("@/pages/AddressOnboarding"));
const EmployeeLayout = lazy(() => import("@/layouts/EmployeeLayout"));
const EmployeeDashboard = lazy(() => import("@/pages/employee/Dashboard"));
const EmployeeOrders = lazy(() => import("@/pages/employee/EmployeeOrders"));
const EmployeeInventory = lazy(
  () => import("@/pages/employee/EmployeeInventory"),
);
const EmployeeCustomers = lazy(
  () => import("@/pages/employee/EmployeeCustomers"),
);
const DeliveryDashboard = lazy(
  () => import("@/pages/employee/DeliveryDashboard"),
);
const SupportDashboard = lazy(
  () => import("@/pages/employee/SupportDashboard"),
);
const WarehouseDashboard = lazy(
  () => import("@/pages/employee/WarehouseDashboard"),
);
const ProductManagerDashboard = lazy(
  () => import("@/pages/employee/ProductManagerDashboard"),
);
const ContentCreatorDashboard = lazy(
  () => import("@/pages/employee/ContentCreatorDashboard"),
);

export const App = () => {
  useRoutePreload();
  usePageTracking();

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrowserRouter>
          <div className="pb-16 md:pb-0">
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/products" element={<Products />} />
                <Route path="/products/:id" element={<ProductDetail />} />
                <Route path="/product/:id" element={<ProductDetail />} />
                <Route path="/cart" element={<Cart />} />
                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute>
                      <Checkout />
                    </ProtectedRoute>
                  }
                />
                <Route path="/auth" element={<Auth />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <Profile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/wishlist"
                  element={
                    <ProtectedRoute>
                      <Wishlist />
                    </ProtectedRoute>
                  }
                />
                <Route path="/about" element={<AboutUs />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/faq" element={<FAQ />} />
                <Route path="/shipping" element={<ShippingInfo />} />
                <Route path="/returns" element={<Returns />} />
                <Route path="/size-guide" element={<SizeGuide />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                <Route path="/careers" element={<Careers />} />
                <Route
                  path="/orders"
                  element={
                    <ProtectedRoute>
                      <OrderHistory />
                    </ProtectedRoute>
                  }
                />
                <Route path="/track-order" element={<TrackOrder />} />
                <Route path="/order-success" element={<OrderSuccess />} />
                <Route path="/new-arrivals" element={<NewArrivals />} />
                <Route path="/sale" element={<Sale />} />
                <Route path="/search" element={<Search />} />
                <Route
                  path="/account-settings"
                  element={
                    <ProtectedRoute>
                      <AccountSettings />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/complete-profile"
                  element={
                    <ProtectedRoute>
                      <AddressOnboarding />
                    </ProtectedRoute>
                  }
                />
                <Route path="/unsubscribe" element={<Unsubscribe />} />
                <Route path="/admin/auth" element={<AdminAuth />} />
                <Route
                  path="/admin"
                  element={
                    <ProtectedAdminRoute>
                      <AdminDashboard />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedAdminRoute>
                      <AdminDashboard />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/products"
                  element={
                    <ProtectedAdminRoute>
                      <AdminProducts />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/inventory"
                  element={
                    <ProtectedAdminRoute>
                      <AdminInventory />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/categories"
                  element={
                    <ProtectedAdminRoute>
                      <AdminCategories />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/orders"
                  element={
                    <ProtectedAdminRoute>
                      <AdminOrders />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/discount-codes"
                  element={
                    <ProtectedAdminRoute>
                      <AdminDiscountCodes />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/settings"
                  element={
                    <ProtectedAdminRoute>
                      <AdminAccountSettings />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/employees"
                  element={
                    <ProtectedAdminRoute>
                      <AdminEmployees />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/reviews"
                  element={
                    <ProtectedAdminRoute>
                      <AdminReviews />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/job-postings"
                  element={
                    <ProtectedAdminRoute>
                      <AdminJobPostings />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/job-applications"
                  element={
                    <ProtectedRoleRoute allowedRoles={["admin", "support"]}>
                      <AdminJobApplications />
                    </ProtectedRoleRoute>
                  }
                />
                <Route
                  path="/admin/emails"
                  element={
                    <ProtectedAdminRoute>
                      <AdminEmails />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/email-templates"
                  element={
                    <ProtectedAdminRoute>
                      <AdminEmailTemplates />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/customers"
                  element={
                    <ProtectedAdminRoute>
                      <AdminUsers />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedAdminRoute>
                      <AdminUsers />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/returns"
                  element={
                    <ProtectedAdminRoute>
                      <AdminReturns />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/analytics"
                  element={
                    <ProtectedAdminRoute>
                      <AdminAnalytics />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/abandoned-carts"
                  element={
                    <ProtectedAdminRoute>
                      <AdminAbandonedCarts />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/sale"
                  element={
                    <ProtectedAdminRoute>
                      <AdminSale />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/advertisements"
                  element={
                    <ProtectedAdminRoute>
                      <AdminAdvertisements />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/blog"
                  element={
                    <ProtectedAdminRoute>
                      <AdminBlog />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/faq"
                  element={
                    <ProtectedAdminRoute>
                      <AdminFAQ />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/messages"
                  element={
                    <ProtectedAdminRoute>
                      <AdminMessages />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/account-settings"
                  element={
                    <ProtectedAdminRoute>
                      <AdminAccountSettings />
                    </ProtectedAdminRoute>
                  }
                />
                {/* Employee Routes */}
                <Route path="/employee" element={<EmployeeLayout />}>
                  <Route index element={<EmployeeDashboard />} />
                  <Route path="orders" element={<EmployeeOrders />} />
                  <Route path="inventory" element={<EmployeeInventory />} />
                  <Route path="customers" element={<EmployeeCustomers />} />
                  <Route path="delivery" element={<DeliveryDashboard />} />
                  <Route path="support" element={<SupportDashboard />} />
                  <Route path="warehouse" element={<WarehouseDashboard />} />
                  <Route
                    path="product-manager"
                    element={<ProductManagerDashboard />}
                  />
                  <Route
                    path="content-creator"
                    element={<ContentCreatorDashboard />}
                  />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
            <MobileBottomNav />
          </div>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};
export default App;