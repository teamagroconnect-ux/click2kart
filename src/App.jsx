import { Routes, Route, Navigate } from 'react-router-dom'
import Login from './pages/admin/Login.jsx'
import Dashboard from './pages/admin/Dashboard.jsx'
import Products from './pages/admin/Products.jsx'
import Brands from './pages/admin/Brands.jsx'
import Categories from './pages/admin/Categories.jsx'
import SubCategories from './pages/admin/SubCategories.jsx'
import Billing from './pages/admin/Billing.jsx'
import Orders from './pages/admin/Orders.jsx'
import PaymentVerification from './pages/admin/PaymentVerification.jsx'
import Coupons from './pages/admin/Coupons.jsx'
import Distributors from './pages/admin/Distributors.jsx'
import Settings from './pages/admin/Settings.jsx'
import Retailers from './pages/admin/Retailers.jsx'
import RetailerDetail from './pages/admin/RetailerDetail.jsx'
import CreditManagement from './pages/admin/CreditManagement.jsx'
import Customers from './pages/admin/Customers.jsx'
import CustomerDetail from './pages/admin/CustomerDetail.jsx'
import KycVerification from './pages/admin/KycVerification.jsx'
import AdminLayout from './components/AdminLayout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import InventoryPage from './pages/admin/InventoryPage.jsx'
import StaffManagement from './pages/admin/StaffManagement.jsx'
import Stores from './pages/admin/Stores.jsx'
import Offers from './pages/admin/Offers.jsx'
import OfflineRetailers from './pages/admin/OfflineRetailers.jsx'
import OfflineCustomers from './pages/admin/OfflineCustomers.jsx'
import SupportTickets from './pages/admin/SupportTickets.jsx'
import AdminExcel from './pages/admin/AdminExcel.jsx'
import Home from './pages/user/Home.jsx'
import Catalogue from './pages/user/Catalogue.jsx'
import BrandPage from './pages/user/BrandPage.jsx'
import UserBrands from './pages/user/Brands.jsx'
import UserCategories from './pages/user/Categories.jsx'
import ProductDetail from './pages/user/ProductDetail.jsx'
import Enquiry from './pages/user/Enquiry.jsx'
import DistributorLayout from './components/DistributorLayout.jsx'
import DistributorProtectedRoute from './components/DistributorProtectedRoute.jsx'
import UserLayout from './components/UserLayout.jsx'
import UserLogin from './pages/user/Login.jsx'
import UserSignup from './pages/user/Signup.jsx'
import ForgotPassword from './pages/user/ForgotPassword.jsx'
import ResetPassword from './pages/user/ResetPassword.jsx'
import OrderHistory from './pages/user/OrderHistory.jsx'
import Cart from './pages/user/Cart.jsx'
import Profile from './pages/user/Profile.jsx'
import VerifyKyc from './pages/user/VerifyKyc.jsx'
import ManualPayment from './pages/user/ManualPayment.jsx'
import OrderConfirmation from './pages/user/OrderConfirmation.jsx'
import PrivacyPolicy from './pages/user/PrivacyPolicy.jsx'
import TermsOfService from './pages/user/TermsOfService.jsx'
import DistributorLogin from './pages/distributor/Login.jsx'
import DistributorDashboard from './pages/distributor/Dashboard.jsx'
import DistributorLanding from './pages/distributor/Landing.jsx'
import DistributorOnboarding from './pages/distributor/Onboarding.jsx'
import DistributorProfile from './pages/distributor/Profile.jsx'
import DistributorCatalog from './pages/distributor/Catalog.jsx'
import DistributorCart from './pages/distributor/Cart.jsx'
import DistributorPurchaseOrders from './pages/distributor/PurchaseOrders.jsx'
import DistributorInventory from './pages/distributor/Inventory.jsx'
import DistributorRoutedOrders from './pages/distributor/RoutedOrders.jsx'
import DistributorMyRetailers from './pages/distributor/MyRetailers.jsx'
import DistributorWallet from './pages/distributor/Wallet.jsx'
import DistributorVerify from './pages/distributor/Verify.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/admin/login" element={<Login />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="products" element={<Products />} />
        <Route path="brands" element={<Brands />} />
        <Route path="categories" element={<Categories />} />
        <Route path="subcategories" element={<SubCategories />} />
        <Route path="billing" element={<Billing />} />
        <Route path="orders" element={<Orders />} />
        <Route path="payment-verification" element={<PaymentVerification />} />
        <Route path="coupons" element={<Coupons />} />
        <Route path="distributors" element={<Distributors />} />
        <Route path="retailers" element={<Retailers />} />
        <Route path="retailers/:id" element={<RetailerDetail />} />
        <Route path="kyc-verification" element={<KycVerification />} />
        <Route path="deletion-requests" element={<DeletionRequests />} />
        <Route path="credit-management" element={<CreditManagement />} />
        <Route path="customers" element={<Customers />} />
              <Route path="customers/:id" element={<CustomerDetail />} />
              <Route path="offline-customers" element={<OfflineCustomers />} />
              <Route path="settings" element={<Settings />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="staff" element={<StaffManagement />} />
        <Route path="stores" element={<Stores />} />
        <Route path="offers" element={<Offers />} />
        <Route path="offline-retailers" element={<OfflineRetailers />} />
        <Route path="support-tickets" element={<SupportTickets />} />
        <Route path="excel" element={<AdminExcel />} />
      </Route>

      <Route path="/" element={<UserLayout />}>
        <Route index element={<Home />} />
        <Route path="products" element={<Catalogue />} />
        <Route path="brands" element={<UserBrands />} />
        <Route path="categories" element={<UserCategories />} />
        <Route path="brand/:slug" element={<BrandPage />} />
        <Route path="products/:idOrSlug" element={<ProductDetail />} />
        <Route path="order" element={<Enquiry />} />
        <Route path="login" element={<UserLogin />} />
        <Route path="signup" element={<UserSignup />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route path="orders" element={<OrderHistory />} />
        <Route path="profile" element={<Profile />} />
        <Route path="verify-kyc" element={<VerifyKyc />} />
        <Route path="kyc" element={<VerifyKyc />} />
        <Route path="cart" element={<Cart />} />
        <Route path="manual-payment" element={<ManualPayment />} />
        <Route path="order-confirmation" element={<OrderConfirmation />} />
        <Route path="order-confirmation/:orderId" element={<OrderConfirmation />} />
        <Route path="order-success" element={<OrderConfirmation />} />
        <Route path="order-success/:orderId" element={<OrderConfirmation />} />
        <Route path="order-failed" element={<OrderConfirmation />} />
        <Route path="privacy-policy" element={<PrivacyPolicy />} />
        <Route path="terms-of-service" element={<TermsOfService />} />
      </Route>

      <Route path="/distributor" element={<DistributorLanding />} />
      <Route path="/distributor/login" element={<DistributorLogin />} />
      <Route path="/distributor/onboarding" element={<DistributorOnboarding />} />
      <Route path="/distributor/verify/:id" element={<DistributorVerify />} />
      <Route
        path="/distributor/dashboard"
        element={
          <DistributorProtectedRoute>
            <DistributorLayout />
          </DistributorProtectedRoute>
        }
      >
        <Route index element={<DistributorDashboard />} />
        <Route path="shop" element={<DistributorCatalog />} />
        <Route path="cart" element={<DistributorCart />} />
        <Route path="purchase-orders" element={<DistributorPurchaseOrders />} />
        <Route path="inventory" element={<DistributorInventory />} />
        <Route path="orders" element={<DistributorRoutedOrders />} />
        <Route path="wallet" element={<DistributorWallet />} />
        <Route path="my-retailers" element={<DistributorMyRetailers />} />
        <Route path="profile" element={<DistributorProfile />} />
      </Route>

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}
