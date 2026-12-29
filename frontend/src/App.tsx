import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LanguageProvider } from './contexts/LanguageContext';
import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import ComingSoonPage from './pages/ComingSoonPage';
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import AccountStatusPage from './pages/auth/AccountStatusPage';
import SellerLayout from './components/SellerLayout';
import MarketplacePage from './pages/MarketplacePage';
import ProductDetailPage from './pages/ProductDetailPage';
import SellerDashboardPage from './pages/seller/SellerDashboardPage';
import SellerProductsPage from './pages/seller/SellerProductsPage';
import ProductFormPage from './pages/seller/ProductFormPage';
import SellerOrdersPage from './pages/seller/SellerOrdersPage';
import CartPage from './pages/customer/CartPage';
import CheckoutPage from './pages/customer/CheckoutPage';
import PaymentPage from './pages/customer/PaymentPage';
import OrdersPage from './pages/customer/OrdersPage';
import CustomerDashboardPage from './pages/customer/CustomerDashboardPage';
import RepairRequestPage from './pages/customer/RepairRequestPage';
import RepairsPage from './pages/customer/RepairsPage';
import RepairShopsPage from './pages/RepairShopsPage';
import RepairerLayout from './components/RepairerLayout';
import RepairerDashboardPage from './pages/repairer/RepairerDashboardPage';
import RepairRequestsPage from './pages/repairer/RepairRequestsPage';
import RepairJobsPage from './pages/repairer/RepairJobsPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}

function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

function SellerPage({ children }: { children: ReactNode }) {
  return <ProtectedRoute roles={['SELLER']}><SellerLayout>{children}</SellerLayout></ProtectedRoute>;
}

function RepairerPage({ children }: { children: ReactNode }) {
  return <ProtectedRoute roles={['REPAIRER']}><RepairerLayout>{children}</RepairerLayout></ProtectedRoute>;
}

function CustomerPage({ children }: { children: ReactNode }) {
  return <ProtectedRoute roles={['CUSTOMER']}><PublicLayout>{children}</PublicLayout></ProtectedRoute>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollManager />
            <Routes>
              <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
              <Route path="/marketplace" element={<PublicLayout><MarketplacePage /></PublicLayout>} />
              <Route path="/product/:id" element={<PublicLayout><ProductDetailPage /></PublicLayout>} />

              <Route path="/repair-marketplace" element={<PublicLayout><RepairShopsPage /></PublicLayout>} />

              {/* Auth */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/account/status" element={<PublicLayout><AccountStatusPage /></PublicLayout>} />

              {/* Customer */}
              <Route path="/dashboard/customer" element={<CustomerPage><CustomerDashboardPage /></CustomerPage>} />
              <Route path="/repairs" element={<CustomerPage><RepairsPage /></CustomerPage>} />
              <Route path="/repairs/new" element={<CustomerPage><RepairRequestPage /></CustomerPage>} />
              <Route path="/cart" element={<CustomerPage><CartPage /></CustomerPage>} />
              <Route path="/checkout" element={<CustomerPage><CheckoutPage /></CustomerPage>} />
              <Route path="/payment/:checkoutId" element={<CustomerPage><PaymentPage /></CustomerPage>} />
              <Route path="/orders" element={<CustomerPage><OrdersPage /></CustomerPage>} />

              {/* Seller */}
              <Route path="/dashboard/seller/orders" element={<SellerPage><SellerOrdersPage /></SellerPage>} />
              <Route path="/dashboard/seller" element={<SellerPage><SellerDashboardPage /></SellerPage>} />
              <Route path="/dashboard/seller/products" element={<SellerPage><SellerProductsPage /></SellerPage>} />
              <Route path="/dashboard/seller/products/new" element={<SellerPage><ProductFormPage /></SellerPage>} />
              <Route path="/dashboard/seller/products/:id/edit" element={<SellerPage><ProductFormPage /></SellerPage>} />

              {/* Repairer */}
              <Route path="/dashboard/repairer" element={<RepairerPage><RepairerDashboardPage /></RepairerPage>} />
              <Route path="/dashboard/repairer/requests" element={<RepairerPage><RepairRequestsPage /></RepairerPage>} />
              <Route path="/dashboard/repairer/jobs" element={<RepairerPage><RepairJobsPage /></RepairerPage>} />

              {/* Admin portal: its own login path */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboardPage /></ProtectedRoute>} />

              {/* Pages below are built in later phases */}
              <Route path="*" element={<PublicLayout><ComingSoonPage /></PublicLayout>} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}
