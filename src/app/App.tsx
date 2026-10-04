import { lazy, Suspense } from "react";
import { TooltipProvider } from "@/shared/ui/tooltip";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import ErrorBoundary from "@/app/providers/ErrorBoundary";
import { RouteGuard } from "@/app/router/RouteGuard";
import { useRoutePreload } from "@/shared/hooks/useRoutePreload";
import { usePageTracking } from "@/shared/hooks/usePageTracking";
import { PageLoader } from "@/app/components/PageLoader";
import { MobileBottomNav } from "@/app/components/MobileBottomNav";
import { ScrollToTop } from "@/app/components/ScrollToTop";

// Lazy‑load all pages for route‑level code splitting
const Index = lazy(
  () => import(/* webpackChunkName: "index" */ "@/legacy-pages/Index"),
);
const Products = lazy(
  () => import(/* webpackChunkName: "products" */ "@/legacy-pages/Products"),
);
const ProductDetail = lazy(
  () =>
    import(/* webpackChunkName: "product-detail" */ "@/legacy-pages/ProductDetail"),
);
const Cart = lazy(() => import(/* webpackChunkName: "cart" */ "@/legacy-pages/Cart"));
const CheckoutPage = lazy(
  () => import(/* webpackChunkName: "checkout-page" */ "@/legacy-pages/CheckoutPage"),
);
const Auth = lazy(() => import(/* webpackChunkName: "auth" */ "@/legacy-pages/Auth"));
const ForgotPassword = lazy(
  () =>
    import(/* webpackChunkName: "forgot-password" */ "@/legacy-pages/ForgotPassword"),
);
const AdminAuth = lazy(
  () => import(/* webpackChunkName: "admin-auth" */ "@/legacy-pages/AdminAuth"),
);
const AdminDashboard = lazy(
  () =>
    import(/* webpackChunkName: "admin-dashboard" */ "@/legacy-pages/AdminDashboard"),
);
const AdminProducts = lazy(
  () =>
    import(/* webpackChunkName: "admin-products" */ "@/legacy-pages/AdminProducts"),
);
const AdminInventory = lazy(
  () =>
    import(/* webpackChunkName: "admin-inventory" */ "@/legacy-pages/AdminInventory"),
);
const AdminCategories = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-categories" */ "@/legacy-pages/AdminCategories"
    ),
);
const AdminOrders = lazy(
  () => import(/* webpackChunkName: "admin-orders" */ "@/legacy-pages/AdminOrders"),
);
const AdminDiscountCodes = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-discount-codes" */ "@/legacy-pages/AdminDiscountCodes"
    ),
);
const AdminAccountSettings = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-account-settings" */ "@/legacy-pages/AdminAccountSettings"
    ),
);
const AdminEmployees = lazy(
  () =>
    import(/* webpackChunkName: "admin-employees" */ "@/legacy-pages/AdminEmployees"),
);
const AdminEmails = lazy(
  () => import(/* webpackChunkName: "admin-emails" */ "@/legacy-pages/AdminEmails"),
);
const AdminEmailTemplates = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-email-templates" */ "@/legacy-pages/AdminEmailTemplates"
    ),
);
const AdminReviews = lazy(
  () => import(/* webpackChunkName: "admin-reviews" */ "@/legacy-pages/AdminReviews"),
);
const AdminJobPostings = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-job-postings" */ "@/legacy-pages/AdminJobPostings"
    ),
);
const AdminJobApplications = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-job-applications" */ "@/legacy-pages/AdminJobApplications"
    ),
);
const AdminReturns = lazy(
  () => import(/* webpackChunkName: "admin-returns" */ "@/legacy-pages/AdminReturns"),
);
const AdminAnalytics = lazy(
  () =>
    import(/* webpackChunkName: "admin-analytics" */ "@/legacy-pages/AdminAnalytics"),
);
const AdminAbandonedCarts = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-abandoned-carts" */ "@/legacy-pages/AdminAbandonedCarts"
    ),
);
const AdminSale = lazy(
  () => import(/* webpackChunkName: "admin-sale" */ "@/legacy-pages/AdminSale"),
);
const AdminAdvertisements = lazy(
  () =>
    import(
      /* webpackChunkName: "admin-advertisements" */ "@/legacy-pages/AdminAdvertisements"
    ),
);
const AdminUsers = lazy(
  () => import(/* webpackChunkName: "admin-users" */ "@/legacy-pages/AdminUsers"),
);
const AdminBlog = lazy(
  () => import(/* webpackChunkName: "admin-blog" */ "@/legacy-pages/AdminBlog"),
);
const AdminFAQ = lazy(
  () => import(/* webpackChunkName: "admin-faq" */ "@/legacy-pages/AdminFAQ"),
);
const AdminMessages = lazy(
  () =>
    import(/* webpackChunkName: "admin-messages" */ "@/legacy-pages/AdminMessages"),
);
const NewArrivals = lazy(
  () => import(/* webpackChunkName: "new-arrivals" */ "@/legacy-pages/NewArrivals"),
);
const AboutUs = lazy(
  () => import(/* webpackChunkName: "about" */ "@/legacy-pages/AboutUs"),
);
const FAQ = lazy(() => import(/* webpackChunkName: "faq" */ "@/legacy-pages/FAQ"));
const Careers = lazy(
  () => import(/* webpackChunkName: "careers" */ "@/legacy-pages/Careers"),
);
const Returns = lazy(
  () => import(/* webpackChunkName: "returns" */ "@/legacy-pages/Returns"),
);
const ShippingInfo = lazy(
  () => import(/* webpackChunkName: "shipping-info" */ "@/legacy-pages/ShippingInfo"),
);
const Contact = lazy(
  () => import(/* webpackChunkName: "contact" */ "@/legacy-pages/Contact"),
);
const PrivacyPolicy = lazy(
  () =>
    import(/* webpackChunkName: "privacy-policy" */ "@/legacy-pages/PrivacyPolicy"),
);
const NotFound = lazy(
  () => import(/* webpackChunkName: "not-found" */ "@/legacy-pages/NotFound"),
);
const Wishlist = lazy(
  () => import(/* webpackChunkName: "wishlist" */ "@/legacy-pages/Wishlist"),
);
const Profile = lazy(
  () => import(/* webpackChunkName: "profile" */ "@/legacy-pages/Profile"),
);
const OrderHistory = lazy(
  () => import(/* webpackChunkName: "order-history" */ "@/legacy-pages/OrderHistory"),
);
const Search = lazy(
  () => import(/* webpackChunkName: "search" */ "@/legacy-pages/Search"),
);
const OrderSuccess = lazy(
  () => import(/* webpackChunkName: "order-success" */ "@/legacy-pages/OrderSuccess"),
);
const OrderConfirmationPage = lazy(
  () =>
    import(
      /* webpackChunkName: "order-confirmation" */ "@/legacy-pages/OrderConfirmationPage"
    ),
);
const Terms = lazy(
  () => import(/* webpackChunkName: "terms" */ "@/legacy-pages/Terms"),
);
const TrackOrder = lazy(
  () => import(/* webpackChunkName: "track-order" */ "@/legacy-pages/TrackOrder"),
);
const AccountSettings = lazy(
  () =>
    import(
      /* webpackChunkName: "account-settings" */ "@/legacy-pages/AccountSettings"
    ),
);
const Unsubscribe = lazy(
  () => import(/* webpackChunkName: "unsubscribe" */ "@/legacy-pages/Unsubscribe"),
);
const SizeGuide = lazy(
  () => import(/* webpackChunkName: "size-guide" */ "@/legacy-pages/SizeGuide"),
);
const Blog = lazy(() => import(/* webpackChunkName: "blog" */ "@/legacy-pages/Blog"));
const BlogPost = lazy(
  () => import(/* webpackChunkName: "blog-post" */ "@/legacy-pages/BlogPost"),
);
const Sale = lazy(() => import(/* webpackChunkName: "sale" */ "@/legacy-pages/Sale"));
const AddressOnboarding = lazy(
  () =>
    import(
      /* webpackChunkName: "address-onboarding" */ "@/legacy-pages/AddressOnboarding"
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
      /* webpackChunkName: "employee-dashboard" */ "@/legacy-pages/employee/Dashboard"
    ),
);
const EmployeeOrders = lazy(
  () =>
    import(
      /* webpackChunkName: "employee-orders" */ "@/legacy-pages/employee/EmployeeOrders"
    ),
);
const EmployeeInventory = lazy(
  () =>
    import(
      /* webpackChunkName: "employee-inventory" */ "@/legacy-pages/employee/EmployeeInventory"
    ),
);
const EmployeeCustomers = lazy(
  () =>
    import(
      /* webpackChunkName: "employee-customers" */ "@/legacy-pages/employee/EmployeeCustomers"
    ),
);
const DeliveryDashboard = lazy(
  () =>
    import(
      /* webpackChunkName: "delivery-dashboard" */ "@/legacy-pages/employee/DeliveryDashboard"
    ),
);
const SupportDashboard = lazy(
  () =>
    import(
      /* webpackChunkName: "support-dashboard" */ "@/legacy-pages/employee/SupportDashboard"
    ),
);
const WarehouseDashboard = lazy(
  () =>
    import(
      /* webpackChunkName: "warehouse-dashboard" */ "@/legacy-pages/employee/WarehouseDashboard"
    ),
);
const ProductManagerDashboard = lazy(
  () =>
    import(
      /* webpackChunkName: "product-manager-dashboard" */ "@/legacy-pages/employee/ProductManagerDashboard"
    ),
);
const ContentCreatorDashboard = lazy(
  () =>
    import(
      /* webpackChunkName: "content-creator-dashboard" */ "@/legacy-pages/employee/ContentCreatorDashboard"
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

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

const pageTransition = {
  type: "tween" as const,
  ease: "easeOut" as const,
  duration: 0.2,
};

const PageTransition = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    variants={pageVariants}
    initial="initial"
    animate="animate"
    exit="exit"
    transition={pageTransition}
  >
    {children}
  </motion.div>
);

function AppRoutes() {
  useRoutePreload();
  usePageTracking();
  const location = useLocation();

  return (
    <div className="pb-16 md:pb-0">
      <ScrollToTop />
      <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route
                path="/"
                element={
                  <PageTransition>
                    <Index />
                  </PageTransition>
                }
              />
              <Route
                path="/products"
                element={
                  <PageTransition>
                    <Products />
                  </PageTransition>
                }
              />
              <Route
                path="/products/:id"
                element={
                  <PageTransition>
                    <ProductDetail />
                  </PageTransition>
                }
              />
              <Route
                path="/product/:id"
                element={
                  <PageTransition>
                    <ProductDetail />
                  </PageTransition>
                }
              />
              <Route
                path="/cart"
                element={
                  <PageTransition>
                    <Cart />
                  </PageTransition>
                }
              />
              <Route
                path="/auth"
                element={
                  <PageTransition>
                    <Auth />
                  </PageTransition>
                }
              />
              <Route
                path="/forgot-password"
                element={
                  <PageTransition>
                    <ForgotPassword />
                  </PageTransition>
                }
              />
              <Route element={<RouteGuard />}>
                <Route
                  path="/checkout"
                  element={
                    <PageTransition>
                      <CheckoutPage />
                    </PageTransition>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <PageTransition>
                      <Profile />
                    </PageTransition>
                  }
                />
                <Route
                  path="/wishlist"
                  element={
                    <PageTransition>
                      <Wishlist />
                    </PageTransition>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <PageTransition>
                      <OrderHistory />
                    </PageTransition>
                  }
                />
                <Route
                  path="/account-settings"
                  element={
                    <PageTransition>
                      <AccountSettings />
                    </PageTransition>
                  }
                />
                <Route
                  path="/complete-profile"
                  element={
                    <PageTransition>
                      <AddressOnboarding />
                    </PageTransition>
                  }
                />
                <Route path="/employee" element={<EmployeeLayout />}>
                  <Route
                    index
                    element={
                      <PageTransition>
                        <EmployeeDashboard />
                      </PageTransition>
                    }
                  />
                  <Route
                    path="orders"
                    element={
                      <PageTransition>
                        <EmployeeOrders />
                      </PageTransition>
                    }
                  />
                  <Route
                    path="inventory"
                    element={
                      <PageTransition>
                        <EmployeeInventory />
                      </PageTransition>
                    }
                  />
                  <Route
                    path="customers"
                    element={
                      <PageTransition>
                        <EmployeeCustomers />
                      </PageTransition>
                    }
                  />
                  <Route
                    path="delivery"
                    element={
                      <PageTransition>
                        <DeliveryDashboard />
                      </PageTransition>
                    }
                  />
                  <Route
                    path="support"
                    element={
                      <PageTransition>
                        <SupportDashboard />
                      </PageTransition>
                    }
                  />
                  <Route
                    path="warehouse"
                    element={
                      <PageTransition>
                        <WarehouseDashboard />
                      </PageTransition>
                    }
                  />
                  <Route
                    path="product-manager"
                    element={
                      <PageTransition>
                        <ProductManagerDashboard />
                      </PageTransition>
                    }
                  />
                  <Route
                    path="content-creator"
                    element={
                      <PageTransition>
                        <ContentCreatorDashboard />
                      </PageTransition>
                    }
                  />
                </Route>
              </Route>
              <Route
                path="/about"
                element={
                  <PageTransition>
                    <AboutUs />
                  </PageTransition>
                }
              />
              <Route
                path="/contact"
                element={
                  <PageTransition>
                    <Contact />
                  </PageTransition>
                }
              />
              <Route
                path="/faq"
                element={
                  <PageTransition>
                    <FAQ />
                  </PageTransition>
                }
              />
              <Route
                path="/shipping"
                element={
                  <PageTransition>
                    <ShippingInfo />
                  </PageTransition>
                }
              />
              <Route
                path="/returns"
                element={
                  <PageTransition>
                    <Returns />
                  </PageTransition>
                }
              />
              <Route
                path="/size-guide"
                element={
                  <PageTransition>
                    <SizeGuide />
                  </PageTransition>
                }
              />
              <Route
                path="/privacy"
                element={
                  <PageTransition>
                    <PrivacyPolicy />
                  </PageTransition>
                }
              />
              <Route
                path="/terms"
                element={
                  <PageTransition>
                    <Terms />
                  </PageTransition>
                }
              />
              <Route
                path="/blog"
                element={
                  <PageTransition>
                    <Blog />
                  </PageTransition>
                }
              />
              <Route
                path="/blog/:slug"
                element={
                  <PageTransition>
                    <BlogPost />
                  </PageTransition>
                }
              />
              <Route
                path="/careers"
                element={
                  <PageTransition>
                    <Careers />
                  </PageTransition>
                }
              />
              <Route
                path="/track-order"
                element={
                  <PageTransition>
                    <TrackOrder />
                  </PageTransition>
                }
              />
              <Route
                path="/order-success"
                element={
                  <PageTransition>
                    <OrderSuccess />
                  </PageTransition>
                }
              />
              <Route
                path="/order-confirmation"
                element={
                  <PageTransition>
                    <OrderConfirmationPage />
                  </PageTransition>
                }
              />
              <Route
                path="/new-arrivals"
                element={
                  <PageTransition>
                    <NewArrivals />
                  </PageTransition>
                }
              />
              <Route
                path="/sale"
                element={
                  <PageTransition>
                    <Sale />
                  </PageTransition>
                }
              />
              <Route
                path="/search"
                element={
                  <PageTransition>
                    <Search />
                  </PageTransition>
                }
              />
              <Route
                path="/unsubscribe"
                element={
                  <PageTransition>
                    <Unsubscribe />
                  </PageTransition>
                }
              />
              <Route
                path="/admin/auth"
                element={
                  <PageTransition>
                    <AdminAuth />
                  </PageTransition>
                }
              />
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
              <Route
                path="*"
                element={
                  <PageTransition>
                    <NotFound />
                  </PageTransition>
                }
              />
            </Routes>
          </AnimatePresence>
        </Suspense>
      </ErrorBoundary>
      <MobileBottomNav />
    </div>
  );
}
export default App;
