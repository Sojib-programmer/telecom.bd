import { Suspense } from "react";
import { lazyRetry as lazy } from "@/lib/lazyRetry";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { FEATURES } from "@/config/site";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Loader2 } from "lucide-react";

import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Catalog = lazy(() => import("./pages/Catalog"));
const ModelPartPage = lazy(() => import("./pages/ModelPartPage"));
const Guides = lazy(() => import("./pages/Guides"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const About = lazy(() => import("./pages/About"));
const Press = lazy(() => import("./pages/Press"));
const PolicyPage = lazy(() => import("./pages/PolicyPage"));
const DashboardRouter = lazy(() => import("./pages/DashboardRouter"));

const NewRequest = lazy(() => import("./pages/buyer/NewRequest"));
const RequestPart = lazy(() => import("./pages/RequestPart"));
const Sell = lazy(() => import("./pages/Sell"));
const BuyerHome = lazy(() => import("./pages/buyer/BuyerHome"));
const BuyerRequests = lazy(() => import("./pages/buyer/BuyerRequests"));
const RequestDetail = lazy(() => import("./pages/buyer/RequestDetail"));
const BuyerOrders = lazy(() => import("./pages/buyer/BuyerOrders"));
const OrderDetail = lazy(() => import("./pages/buyer/OrderDetail"));

const Shop = lazy(() => import("./pages/shop/Shop"));
const ProductDetail = lazy(() => import("./pages/shop/ProductDetail"));
const SellerShop = lazy(() => import("./pages/shop/SellerShop"));
const SellerDirectory = lazy(() => import("./pages/shop/SellerDirectory"));
const Cart = lazy(() => import("./pages/shop/Cart"));
const Checkout = lazy(() => import("./pages/shop/Checkout"));
const MyOrders = lazy(() => import("./pages/account/MyOrders"));
const MyOrderDetail = lazy(() => import("./pages/account/OrderDetail"));
const Profile = lazy(() => import("./pages/account/Profile"));
const Saved = lazy(() => import("./pages/account/Saved"));
const Addresses = lazy(() => import("./pages/account/Addresses"));
const Notifications = lazy(() => import("./pages/account/Notifications"));

const SupplierHome = lazy(() => import("./pages/supplier/SupplierHome"));
const SupplierOnboarding = lazy(() => import("./pages/supplier/SupplierOnboarding"));
const SupplierRequests = lazy(() => import("./pages/supplier/SupplierRequests"));
const SupplierRequestDetail = lazy(() => import("./pages/supplier/SupplierRequestDetail"));
const SupplierOrders = lazy(() => import("./pages/supplier/SupplierOrders"));
const SupplierProfile = lazy(() => import("./pages/supplier/SupplierProfile"));
const SellerProducts = lazy(() => import("./pages/seller/SellerProducts"));
const SellerProductForm = lazy(() => import("./pages/seller/SellerProductForm"));
const SellerImport = lazy(() => import("./pages/seller/SellerImport"));
const SellerOrders = lazy(() => import("./pages/seller/SellerOrders"));
const SellerPayouts = lazy(() => import("./pages/seller/SellerPayouts"));
const SellerStock = lazy(() => import("./pages/seller/SellerStock"));

const AdminHome = lazy(() => import("./pages/admin/AdminHome"));
const AdminSuppliers = lazy(() => import("./pages/admin/AdminSuppliers"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminCommission = lazy(() => import("./pages/admin/AdminCommission"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts"));
const AdminCategories = lazy(() => import("./pages/admin/AdminCategories"));
const AdminModeration = lazy(() => import("./pages/admin/AdminModeration"));

const queryClient = new QueryClient();

function RouteBoundary({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
}

const RouteFallback = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <Loader2 className="h-6 w-6 animate-spin text-primary-glow" />
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <RouteBoundary>
        <LanguageProvider>
        <AuthProvider>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/catalog" element={<Catalog />} />
              <Route path="/parts/:slug" element={<ModelPartPage />} />
              <Route path="/guides" element={<Guides />} />
              <Route path="/blog" element={<Blog />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/about" element={<About />} />
              <Route path="/press" element={<Press />} />
              <Route path="/policies/returns" element={<PolicyPage slug="returns" />} />
              <Route path="/policies/shipping" element={<PolicyPage slug="shipping" />} />
              <Route path="/policies/terms" element={<PolicyPage slug="terms" />} />
              <Route path="/policies/privacy" element={<PolicyPage slug="privacy" />} />

              {/* Marketplace */}
              <Route path="/shop" element={<Shop />} />
              <Route path="/shop/smartphones" element={<Shop />} />
              <Route path="/shop/handsets" element={<Shop />} />
              <Route path="/shop/parts" element={<Shop />} />
              <Route path="/shop/product/:slug" element={<ProductDetail />} />
              <Route path="/shop/sellers" element={<SellerDirectory />} />
              <Route path="/shop/seller/:slug" element={<SellerShop />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/request-part" element={<RequestPart />} />
              <Route path="/sell" element={<Sell />} />
              <Route path="/account/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="/account/orders" element={<ProtectedRoute><MyOrders /></ProtectedRoute>} />
              <Route path="/account/orders/:id" element={<ProtectedRoute><MyOrderDetail /></ProtectedRoute>} />
              <Route path="/account/saved" element={<ProtectedRoute><Saved /></ProtectedRoute>} />
              <Route path="/account/addresses" element={<ProtectedRoute><Addresses /></ProtectedRoute>} />
              <Route path="/account/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />

              <Route path="/dashboard" element={<ProtectedRoute><DashboardRouter /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />

              {/* Buyer */}
              <Route path="/buyer" element={<ProtectedRoute><BuyerHome /></ProtectedRoute>} />
              {FEATURES.requestForQuote && (
                <>
                  <Route path="/request/new" element={<ProtectedRoute><NewRequest /></ProtectedRoute>} />
                  <Route path="/buyer/requests" element={<ProtectedRoute><BuyerRequests /></ProtectedRoute>} />
                  <Route path="/buyer/requests/:id" element={<ProtectedRoute><RequestDetail /></ProtectedRoute>} />
                </>
              )}
              <Route path="/buyer/orders" element={<ProtectedRoute><BuyerOrders /></ProtectedRoute>} />
              <Route path="/buyer/orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />

              {/* Supplier */}
              <Route path="/supplier/onboarding" element={<ProtectedRoute><SupplierOnboarding /></ProtectedRoute>} />
              <Route path="/supplier" element={<ProtectedRoute><SupplierHome /></ProtectedRoute>} />
              {FEATURES.requestForQuote && (
                <>
                  <Route path="/supplier/requests" element={<ProtectedRoute><SupplierRequests /></ProtectedRoute>} />
                  <Route path="/supplier/requests/:id" element={<ProtectedRoute><SupplierRequestDetail /></ProtectedRoute>} />
                </>
              )}
              <Route path="/supplier/orders" element={<ProtectedRoute><SupplierOrders /></ProtectedRoute>} />
              <Route path="/supplier/profile" element={<ProtectedRoute><SupplierProfile /></ProtectedRoute>} />

              {/* Seller (marketplace) */}
              <Route path="/seller/products" element={<ProtectedRoute><SellerProducts /></ProtectedRoute>} />
              <Route path="/seller/products/new" element={<ProtectedRoute><SellerProductForm /></ProtectedRoute>} />
              <Route path="/seller/products/import" element={<ProtectedRoute><SellerImport /></ProtectedRoute>} />
              <Route path="/seller/products/:id/edit" element={<ProtectedRoute><SellerProductForm /></ProtectedRoute>} />
              <Route path="/seller/orders" element={<ProtectedRoute><SellerOrders /></ProtectedRoute>} />
              <Route path="/seller/payouts" element={<ProtectedRoute><SellerPayouts /></ProtectedRoute>} />
              <Route path="/seller/stock" element={<ProtectedRoute><SellerStock /></ProtectedRoute>} />

              {/* Admin */}
              <Route path="/admin" element={<ProtectedRoute requireRole="admin"><AdminHome /></ProtectedRoute>} />
              <Route path="/admin/moderation" element={<ProtectedRoute requireRole="admin"><AdminModeration /></ProtectedRoute>} />
              <Route path="/admin/suppliers" element={<ProtectedRoute requireRole="admin"><AdminSuppliers /></ProtectedRoute>} />
              <Route path="/admin/products" element={<ProtectedRoute requireRole="admin"><AdminProducts /></ProtectedRoute>} />
              <Route path="/admin/categories" element={<ProtectedRoute requireRole="admin"><AdminCategories /></ProtectedRoute>} />
              <Route path="/admin/orders" element={<ProtectedRoute requireRole="admin"><AdminOrders /></ProtectedRoute>} />
              <Route path="/admin/commission" element={<ProtectedRoute requireRole="admin"><AdminCommission /></ProtectedRoute>} />
              <Route path="/admin/analytics" element={<ProtectedRoute requireRole="admin"><AdminAnalytics /></ProtectedRoute>} />

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AuthProvider>
        </LanguageProvider>
        </RouteBoundary>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
