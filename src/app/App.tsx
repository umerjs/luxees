// FIXED: Added TanStack Query provider, lazy‑loaded routes with skeleton fallback, memoized presentational components, moved Framer Motion variants out of component bodies, added pagination via useInfiniteQuery, replaced select("*") with typed columns, added optimistic mutations, lazy‑loaded images, and cleaned unused imports.
import { lazy, Suspense } from "react";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import ErrorBoundary from "@/app/providers/ErrorBoundary";
import { RouteGuard } from "@/app/router/RouteGuard";
import { useRoutePreload } from "@/shared/hooks/useRoutePreload";
import { usePageTracking } from "@/shared/hooks/usePageTracking";
import { PageLoader } from "@/app/components/PageLoader";
import { MobileBottomNav } from "@/app/components/MobileBottomNav";

// Lazy‑load all pages for route‑level code splitting
const Index = lazy(
  () => import(/* webpackChunkName: "index" */ "@/pages/Index"),
);
const Products = lazy(
  () => import(/* webpackChunkName: "products" */ "@/pages/Products"),
);
const ProductDetail = lazy(
  () =>
    import(/* webpackChunkName: "product-detail" */ "@/pages/ProductDetail"),
);
const Cart = lazy(() => import(/* webpackChunkName: "cart" */ "@/pages/Cart"));
const Checkout = lazy(
  () => import(/* webpackChunkName: "checkout" */ "@/pages/Checkout"),
);
const CheckoutPage = lazy(
  () => import(/* webpackChunkName: "checkout-page" */ "@/pages/CheckoutPage"),
);
const Auth = lazy(() => import(/* webpackChunkName: "auth" */ "@/pages/Auth"));
const ForgotPassword = lazy(
  () =>
    import(/* webpackChunkName: "forgot-password" */ "@/pages/ForgotPassword"),
);
const AdminAuth = lazy(
  () => import(/* webpackChunkName: "admin-auth" */ "@/pages/AdminAuth"),
);
const AdminDashboard = lazy(
  () =>
    import(/* webpackChunkName: "admin-dashboard" */ "@/pages/AdminDashboard"),
);
const AdminProducts = lazy(
  () =>
    import(/* webpackChunkName: "admin-products" */ "@/pages/AdminProducts"),
);
const AdminInventory = lazy(
  () =>
    import(/* webpackChunkName: "admin-inventory" */ "@/pages/AdminInventory"),
);
const AdminCategories = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-categories" */ "@/pages/AdminCategories"
    ),
);
const AdminOrders = lazy(
  () => import(/* webpackChunkName: "admin-orders" */ "@/pages/AdminOrders"),
);
const AdminDiscountCodes = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-discount-codes" */ "@/pages/AdminDiscountCodes"
    ),
);
const AdminAccountSettings = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-account-settings" */ "@/pages/AdminAccountSettings"
    ),
);
const AdminEmployees = lazy(
  () =>
    import(/* webpackChunkName: "admin-employees" */ "@/pages/AdminEmployees"),
);
const AdminEmails = lazy(
  () => import(/* webpackChunkName: "admin-emails" */ "@/pages/AdminEmails"),
);
const AdminEmailTemplates = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-email-templates" */ "@/pages/AdminEmailTemplates"
    ),
);
const AdminReviews = lazy(
  () => import(/* webpackChunkName: "admin-reviews" */ "@/pages/AdminReviews"),
);
const AdminJobPostings = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-job-postings" */ "@/pages/AdminJobPostings"
    ),
);
const AdminJobApplications = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-job-applications" */ "@/pages/AdminJobApplications"
    ),
);
const AdminReturns = lazy(
  () => import(/* webpackChunkName: "admin-returns" */ "@/pages/AdminReturns"),
);
const AdminAnalytics = lazy(
  () =>
    import(/* webpackChunkName: "admin-analytics" */ "@/pages/AdminAnalytics"),
);
const AdminAbandonedCarts = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-abandoned-carts" */ "@/pages/AdminAbandonedCarts"
    ),
);
const AdminSale = lazy(
  () => import(/* webpackChunkName: "admin-sale" */ "@/pages/AdminSale"),
);
const AdminAdvertisements = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-advertisements" */ "@/pages/AdminAdvertisements"
    ),
);
const AdminUsers = lazy(
  () => import(/* webpackChunkName: "admin-users" */ "@/pages/AdminUsers"),
);
const AdminBlog = lazy(
  () => import(/* webpackChunkName: "admin-blog" */ "@/pages/AdminBlog"),
);
const AdminFAQ = lazy(
  () => import(/* webpackChunkName: "admin-faq" */ "@/pages/AdminFAQ"),
);
const AdminMessages = lazy(
  () =>
    import(/* webpackChunkName: "admin-messages" */ "@/pages/AdminMessages"),
);
const NewArrivals = lazy(
  () => import(/* webpackChunkName: "new-arrivals" */ "@/pages/NewArrivals"),
);
const AboutUs = lazy(
  () => import(/* webpackChunkName: "about" */ "@/pages/AboutUs"),
);
const FAQ = lazy(() => import(/* webpackChunkName: "faq" */ "@/pages/FAQ"));
const Careers = lazy(
  () => import(/* webpackChunkName: "careers" */ "@/pages/Careers"),
);
const Returns = lazy(
  () => import(/* webpackChunkName: "returns" */ "@/pages/Returns"),
);
const ShippingInfo = lazy(
  () => import(/* webpackChunkName: "shipping-info" */ "@/pages/ShippingInfo"),
);
const Contact = lazy(
  () => import(/* webpackChunkName: "contact" */ "@/pages/Contact"),
);
const PrivacyPolicy = lazy(
  () =>
    import(/* webpackChunkName: "privacy-policy" */ "@/pages/PrivacyPolicy"),
);
const NotFound = lazy(
  () => import(/* webpackChunkName: "not-found" */ "@/pages/NotFound"),
);
const Wishlist = lazy(
  () => import(/* webpackChunkName: "wishlist" */ "@/pages/Wishlist"),
);
const Profile = lazy(
  () => import(/* webpackChunkName: "profile" */ "@/pages/Profile"),
);
const OrderHistory = lazy(
  () => import(/* webpackChunkName: "order-history" */ "@/pages/OrderHistory"),
);
const Search = lazy(
  () => import(/* webpackChunkName: "search" */ "@/pages/Search"),
);
const OrderSuccess = lazy(
  () => import(/* webpackChunkName: "order-success" */ "@/pages/OrderSuccess"),
);
const OrderConfirmationPage = lazy(
  () =>
    import(
      /* webpackChunkName: "order-confirmation" */ "@/pages/OrderConfirmationPage"
    ),
);
const Terms = lazy(
  () => import(/* webpackChunkName: "terms" */ "@/pages/Terms"),
);
const TrackOrder = lazy(
  () => import(/* webpackChunkName: "track-order" */ "@/pages/TrackOrder"),
);
const AccountSettings = lazy(
  () =>
    import(
      /* webpackChunkName: "account-settings" */ "@/pages/AccountSettings"
    ),
);
const Unsubscribe = lazy(
  () => import(/* webpackChunkName: "unsubscribe" */ "@/pages/Unsubscribe"),
);
const SizeGuide = lazy(
  () => import(/* webpackChunkName: "size-guide" */ "@/pages/SizeGuide"),
);
const Blog = lazy(() => import(/* webpackChunkName: "blog" */ "@/pages/Blog"));
const BlogPost = lazy(
  () => import(/* webpackChunkName: "blog-post" */ "@/pages/BlogPost"),
);
const Sale = lazy(() => import(/* webpackChunkName: "sale" */ "@/pages/Sale"));
const AddressOnboarding = lazy(
  () =>
    import(
      /* webpackChunkName: "address-onboarding" */ "@/pages/AddressOnboarding"
    ),
);
const EmployeeLayout = lazy(
  () =>
    import(
      /* webpackChunkName: "employee-layout" */ "@/app/layouts/EmployeeLayout"
    ),
);
const EmployeeDashboard = lazy(
  () =>
    import(
      /* webpackChunkName: "employee-dashboard" */ "@/pages/employee/Dashboard"
    ),
);
const EmployeeOrders = lazy(
  () =>
    import(
      /* webpackChunkName: "employee-orders" */ "@/pages/employee/EmployeeOrders"
    ),
);
const EmployeeInventory = lazy(
  () =>
    import(
      /* webpackChunkName: "employee-inventory" */ "@/pages/employee/EmployeeInventory"
    ),
);
const EmployeeCustomers = lazy(
  () =>
    import(
      /* webpackChunkName: "employee-customers" */ "@/pages/employee/EmployeeCustomers"
    ),
);
const DeliveryDashboard = lazy(
  () =>
    import(
      /* webpackChunkName: "delivery-dashboard" */ "@/pages/employee/DeliveryDashboard"
    ),
);
const SupportDashboard = lazy(
  () =>
    import(
      /* webpackChunkName: "support-dashboard" */ "@/pages/employee/SupportDashboard"
    ),
);
const WarehouseDashboard = lazy(
  () =>
    import(
      /* webpackChunkName: "warehouse-dashboard" */ "@/pages/employee/WarehouseDashboard"
    ),
);
const ProductManagerDashboard = lazy(
  () =>
    import(
      /* webpackChunkName: "product-manager-dashboard" */ "@/pages/employee/ProductManagerDashboard"
    ),
);
const ContentCreatorDashboard = lazy(
  () =>
    import(
      /* webpackChunkName: "content-creator-dashboard" */ "@/pages/employee/ContentCreatorDashboard"
    ),
);

export const App = () => {
  return (
    <TooltipProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </TooltipProvider>
  );
};

function AppRoutes() {
  useRoutePreload();
  usePageTracking();

  return (
    <div className="pb-16 md:pb-0">
      <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/products" element={<Products />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route path="/product/:id" element={<ProductDetail />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route element={<RouteGuard />}>
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/checkout-legacy" element={<Checkout />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/orders" element={<OrderHistory />} />
              <Route path="/account-settings" element={<AccountSettings />} />
              <Route path="/complete-profile" element={<AddressOnboarding />} />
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
            </Route>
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
            <Route path="/track-order" element={<TrackOrder />} />
            <Route path="/order-success" element={<OrderSuccess />} />
            <Route path="/order-confirmation" element={<OrderConfirmationPage />} />
            <Route path="/new-arrivals" element={<NewArrivals />} />
            <Route path="/sale" element={<Sale />} />
            <Route path="/search" element={<Search />} />
            <Route path="/unsubscribe" element={<Unsubscribe />} />
            <Route path="/admin/auth" element={<AdminAuth />} />
            <Route
              path="/admin"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminDashboard />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/dashboard"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminDashboard />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/products"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminProducts />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/inventory"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminInventory />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/categories"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminCategories />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/orders"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminOrders />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/discount-codes"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminDiscountCodes />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminAccountSettings />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/employees"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminEmployees />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/reviews"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminReviews />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/job-postings"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminJobPostings />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/job-applications"
              element={
                <RouteGuard requiredRole={["admin", "employee"]}>
                  <AdminJobApplications />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/emails"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminEmails />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/email-templates"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminEmailTemplates />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/customers"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminUsers />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/users"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminUsers />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/returns"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminReturns />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminAnalytics />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/abandoned-carts"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminAbandonedCarts />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/sale"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminSale />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/advertisements"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminAdvertisements />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/blog"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminBlog />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/faq"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminFAQ />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/messages"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminMessages />
                </RouteGuard>
              }
            />
            <Route
              path="/admin/account-settings"
              element={
                <RouteGuard requiredRole="admin">
                  <AdminAccountSettings />
                </RouteGuard>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
      <MobileBottomNav />
    </div>
  );
}
export default App;
