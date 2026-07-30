import { Routes, Route, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import TopBar from './components/TopBar';
import PageTransition from './components/motion/PageTransition';
import ScrollToTop from './components/ScrollToTop';
import OfflineBanner from './components/OfflineBanner';
import Home from './pages/Home';
import SignIn from './pages/SignIn';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import PendingApproval from './pages/PendingApproval';
import ProtectedRoute from './components/ProtectedRoute';
import Services from './pages/Services';
import ServiceDetails from './pages/ServiceDetails';
import BookingAddress from './pages/BookingAddress';
import BookingSchedule from './pages/BookingSchedule';
import BookingGarment from './pages/BookingGarment';
import BookingReview from './pages/BookingReview';
import Checkout from './pages/Checkout';
import OrderConfirmed from './pages/OrderConfirmed';
import OrderReview from './pages/OrderReview';
import Orders from './pages/Orders';
import OrderDetail from './pages/OrderDetail';
import Subscriptions from './pages/Subscriptions';
import TopTailors from './pages/TopTailors';
import Reviews from './pages/Reviews';
import AIAssist from './pages/AIAssist';
import Help from './pages/Help';
import JoinTailor from './pages/JoinTailor';
import JoinDelivery from './pages/JoinDelivery';
import Admin from './pages/Admin';
import AdminAnalytics from './pages/AdminAnalytics';

function AnimatedLayout() {
  return (
    <PageTransition>
      <Outlet />
    </PageTransition>
  );
}

function App() {
  const location = useLocation();
  return (
    <>
      <ScrollToTop />
      <OfflineBanner />
      <TopBar />
      <AnimatePresence mode="wait" initial={false}>
        <Routes location={location} key={location.pathname}>
          <Route element={<AnimatedLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/pending-approval" element={<ProtectedRoute><PendingApproval /></ProtectedRoute>} />
            <Route path="/services" element={<Services />} />
            <Route path="/booking/service/:slug" element={<ServiceDetails />} />
            <Route path="/booking/address" element={<BookingAddress />} />
            <Route path="/booking/schedule" element={<BookingSchedule />} />
            <Route path="/booking/garment" element={<BookingGarment />} />
            <Route path="/booking/review" element={<BookingReview />} />
            <Route path="/booking/payment" element={<Checkout />} />
            <Route path="/booking/confirmed/:orderId" element={<OrderConfirmed />} />
            <Route path="/orders" element={<ProtectedRoute><Orders /></ProtectedRoute>} />
            <Route path="/orders/:orderId" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
            <Route path="/orders/:orderId/review" element={<ProtectedRoute><OrderReview /></ProtectedRoute>} />
            <Route path="/subscriptions" element={<Subscriptions />} />
            <Route path="/top-tailors" element={<TopTailors />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="/ai" element={<AIAssist />} />
            <Route path="/help" element={<Help />} />
            <Route path="/join/tailor" element={<JoinTailor />} />
            <Route path="/join/delivery" element={<JoinDelivery />} />
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin', 'city_manager']}><Admin /></ProtectedRoute>} />
            <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['admin', 'city_manager']}><AdminAnalytics /></ProtectedRoute>} />
          </Route>
        </Routes>
      </AnimatePresence>
      <footer style={{ textAlign: 'center', padding: 26, fontSize: 12, color: 'var(--muted)' }}>
        Stitchera — Kanpur pilot · built from the approved workflow spec
      </footer>
    </>
  );
}

export default App;
