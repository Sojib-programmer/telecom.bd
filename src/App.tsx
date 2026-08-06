import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";

import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Catalog from "./pages/Catalog";
import Blog from "./pages/Blog";
import BlogPost from "./pages/BlogPost";
import About from "./pages/About";
import PolicyPage from "./pages/PolicyPage";

import NotFound from "./pages/NotFound";
import DashboardRouter from "./pages/DashboardRouter";

import NewRequest from "./pages/buyer/NewRequest";
import BuyerHome from "./pages/buyer/BuyerHome";
import BuyerRequests from "./pages/buyer/BuyerRequests";
import RequestDetail from "./pages/buyer/RequestDetail";
import BuyerOrders from "./pages/buyer/BuyerOrders";
import OrderDetail from "./pages/buyer/OrderDetail";
import Shop from "./pages/shop/Shop";
import ProductDetail from "./pages/shop/ProductDetail";
import Cart from "./pages/shop/Cart";
import Checkout from "./pages/shop/Checkout";
import MyOrders from "./pages/account/MyOrders";
import MyOrderDetail from "./pages/account/OrderDetail";

import SupplierHome from "./pages/supplier/SupplierHome";
import SupplierOnboarding from "./pages/supplier/SupplierOnboarding";
import SupplierRequests from "./pages/supplier/SupplierRequests";
import SupplierRequestDetail from "./pages/supplier/SupplierRequestDetail";
import SupplierOrders from "./pages/supplier/SupplierOrders";
import SupplierProfile from "./pages/supplier/SupplierProfile";
import SellerProducts from "./pages/seller/SellerProducts";
import SellerProductForm from "./pages/seller/SellerProductForm";
import SellerImport from "./pages/seller/SellerImport";
import SellerOrders from "./pages/seller/SellerOrders";

import AdminHome from "./pages/admin/AdminHome";
import AdminSuppliers from "./pages/admin/AdminSuppliers";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminCommission from "./pages/admin/AdminCommission";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminProducts from "./pages/admin/AdminProducts";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/about" element={<About />} />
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
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<ProtectedRoute><Checkout /></ProtectedRoute>} />
            <Route path="/account/orders" element={<ProtectedRoute><MyOrders /></ProtectedRoute>} />
            <Route path="/account/orders/:id" element={<ProtectedRoute><MyOrderDetail /></ProtectedRoute>} />

            <Route path="/dashboard" element={<ProtectedRoute><DashboardRouter /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><DashboardRouter /></ProtectedRoute>} />

            {/* Buyer */}
            <Route path="/request/new" element={<ProtectedRoute><NewRequest /></ProtectedRoute>} />
            <Route path="/buyer" element={<ProtectedRoute><BuyerHome /></ProtectedRoute>} />
            <Route path="/buyer/requests" element={<ProtectedRoute><BuyerRequests /></ProtectedRoute>} />
            <Route path="/buyer/requests/:id" element={<ProtectedRoute><RequestDetail /></ProtectedRoute>} />
            <Route path="/buyer/orders" element={<ProtectedRoute><BuyerOrders /></ProtectedRoute>} />
            <Route path="/buyer/orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />

            {/* Supplier */}
            <Route path="/supplier/onboarding" element={<ProtectedRoute><SupplierOnboarding /></ProtectedRoute>} />
            <Route path="/supplier" element={<ProtectedRoute><SupplierHome /></ProtectedRoute>} />
            <Route path="/supplier/requests" element={<ProtectedRoute><SupplierRequests /></ProtectedRoute>} />
            <Route path="/supplier/requests/:id" element={<ProtectedRoute><SupplierRequestDetail /></ProtectedRoute>} />
            <Route path="/supplier/orders" element={<ProtectedRoute><SupplierOrders /></ProtectedRoute>} />
            <Route path="/supplier/profile" element={<ProtectedRoute><SupplierProfile /></ProtectedRoute>} />
            {/* Seller (marketplace) */}
            <Route path="/seller/products" element={<ProtectedRoute><SellerProducts /></ProtectedRoute>} />
            <Route path="/seller/products/new" element={<ProtectedRoute><SellerProductForm /></ProtectedRoute>} />
            <Route path="/seller/products/import" element={<ProtectedRoute><SellerImport /></ProtectedRoute>} />
            <Route path="/seller/products/:id/edit" element={<ProtectedRoute><SellerProductForm /></ProtectedRoute>} />
            <Route path="/seller/orders" element={<ProtectedRoute><SellerOrders /></ProtectedRoute>} />


            {/* Admin */}
            <Route path="/admin" element={<ProtectedRoute requireRole="admin"><AdminHome /></ProtectedRoute>} />
            <Route path="/admin/suppliers" element={<ProtectedRoute requireRole="admin"><AdminSuppliers /></ProtectedRoute>} />
            <Route path="/admin/products" element={<ProtectedRoute requireRole="admin"><AdminProducts /></ProtectedRoute>} />
            <Route path="/admin/orders" element={<ProtectedRoute requireRole="admin"><AdminOrders /></ProtectedRoute>} />
            <Route path="/admin/commission" element={<ProtectedRoute requireRole="admin"><AdminCommission /></ProtectedRoute>} />
            <Route path="/admin/analytics" element={<ProtectedRoute requireRole="admin"><AdminAnalytics /></ProtectedRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
