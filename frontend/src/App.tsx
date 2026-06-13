import React, { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import { useAppContext } from './context/AppContext';
import RoleBasedHomePage from './pages/RoleBasedHomePage';
import BookingPage from './pages/BookingPage';
import BookingsPage from './pages/BookingsPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import FavoritesPage from './pages/FavoritesPage';
import BusinessDashboardPage from './pages/BusinessDashboardPage';
import ManageServicesPage from './pages/ManageServicesPage';
import AddServicePage from './pages/AddServicePage';
import TeamMembersPage from './pages/TeamMembersPage';
import ScheduledShiftsPage from './pages/ScheduledShiftsPage';
import DetailPage from './pages/DetailPage';
import SearchPage from './pages/SearchPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AdminPage from './pages/AdminPage';
import AnalyticsDashboard from './pages/AnalyticsDashboard';
import UserInterestsPage from './pages/UserInterestsPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import SecureRoute from './components/SecureRoute';
import HelpPage from './pages/HelpPage';
import CreateBusinessPage from './pages/CreateBusinessPage';
import ActivityPage from './pages/ActivityPage';
import WalletPage from './pages/WalletPage';
import BusinessLayout from './layouts/BusinessLayout';

import BusinessesPage from './pages/BusinessesPage';
import BusinessDetailPage from './pages/BusinessDetailPage';

import BusinessSalesPage from './pages/BusinessSalesPage';
import BusinessPaymentsPage from './pages/BusinessPaymentsPage';
import BusinessClientsPage from './pages/BusinessClientsPage';
import BusinessSegmentsPage from './pages/BusinessSegmentsPage';
import BusinessLoyaltyPage from './pages/BusinessLoyaltyPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);
  return null;
}

function App() {
  const { darkMode } = useAppContext();

  return (
    <div
      className={`min-h-screen transition-colors ${
        darkMode ? 'bg-slate-950 text-white' : 'bg-[#f3fbf6] text-slate-900'
      }`}
    >
      <Navbar />
      <ScrollToTop />
      <main className="relative">
        <Routes>
          <Route path="/" element={<RoleBasedHomePage />} />
          <Route path="/services" element={<RoleBasedHomePage />} />
          <Route path="/dashboard" element={<RoleBasedHomePage />} />
          <Route path="/dashboard/services" element={<RoleBasedHomePage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/service/:category/:id" element={<DetailPage />} />
          <Route path="/booking/:id" element={<BookingPage />} />
          <Route path="/bookings" element={<BookingsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/interests" element={<UserInterestsPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/activity" element={<ActivityPage />} />
          <Route path="/wallet" element={<WalletPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          {/* Customer businesses flow */}
          <Route path="/businesses" element={<BusinessesPage />} />
          <Route path="/businesses/:id" element={<BusinessDetailPage />} />

          <Route
            path="/business"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <BusinessDashboardPage />
                </BusinessLayout>
              </SecureRoute>
            }
          />
          <Route
            path="/business/bookings"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <BusinessDashboardPage />
                </BusinessLayout>
              </SecureRoute>
            }
          />
          <Route
            path="/business/services"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <ManageServicesPage />
                </BusinessLayout>
              </SecureRoute>
            }
          />

          <Route
            path="/business/sales"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <BusinessSalesPage />
                </BusinessLayout>
              </SecureRoute>
            }
          />
          <Route
            path="/business/payments"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <BusinessPaymentsPage />
                </BusinessLayout>
              </SecureRoute>
            }
          />
          <Route
            path="/business/clients"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <BusinessClientsPage />
                </BusinessLayout>
              </SecureRoute>
            }
          />
          <Route
            path="/business/segments"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <BusinessSegmentsPage />
                </BusinessLayout>
              </SecureRoute>
            }
          />
          <Route
            path="/business/loyalty"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <BusinessLoyaltyPage />
                </BusinessLayout>
              </SecureRoute>
            }
          />

          <Route
            path="/business/team"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <TeamMembersPage />
                </BusinessLayout>
              </SecureRoute>
            }
          />

          <Route
            path="/business/shifts"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <ScheduledShiftsPage />
                </BusinessLayout>
              </SecureRoute>
            }
          />

          <Route path="/business/create" element={<CreateBusinessPage />} />
          <Route
            path="/business/add"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <AddServicePage />
                </BusinessLayout>
              </SecureRoute>
            }
          />
          <Route
            path="/business/services/edit/:id"
            element={
              <SecureRoute requiredRole="businessman" fallbackPath="/login">
                <BusinessLayout>
                  <AddServicePage />
                </BusinessLayout>
              </SecureRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <SecureRoute requiredRole="admin" fallbackPath="/unauthorized">
                <AdminPage />
              </SecureRoute>
            }
          />
          <Route
            path="/admin/support"
            element={
              <SecureRoute requiredRole="admin" fallbackPath="/unauthorized">
                <AdminPage />
              </SecureRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <SecureRoute requiredRole="admin" fallbackPath="/unauthorized">
                <AnalyticsDashboard />
              </SecureRoute>
            }
          />
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
