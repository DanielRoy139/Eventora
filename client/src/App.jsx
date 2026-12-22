import { Navigate, Routes, Route } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import DashboardLayout from './layouts/DashboardLayout'
import Home from './pages/Home'
import Venues from './pages/Venues'
import VenueDetail from './pages/VenueDetail'
import Compare from './pages/Compare'
import BudgetPlanner from './pages/BudgetPlanner'
import PackageBuilder from './pages/PackageBuilder'
import CateringCompare from './pages/CateringCompare'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import CustomerDashboard from './pages/dashboard/CustomerDashboard'
import BusinessDashboard from './pages/dashboard/BusinessDashboard'
import AdminDashboard from './pages/dashboard/AdminDashboard'
import AdminVenues from './pages/dashboard/AdminVenues'
import Profile from './pages/dashboard/Profile'
import MyBookings from './pages/dashboard/MyBookings'
import WishlistPage from './pages/dashboard/WishlistPage'
import NotificationsPage from './pages/dashboard/NotificationsPage'
import BusinessListings from './pages/dashboard/BusinessListings'
import BusinessAddonServices from './pages/dashboard/BusinessAddonServices'
import BusinessCatering from './pages/dashboard/BusinessCatering'
import BusinessBookings from './pages/dashboard/BusinessBookings'
import BusinessAvailability from './pages/dashboard/BusinessAvailability'
import AdminVerifiedBusinesses from './pages/dashboard/AdminVerifiedBusinesses'
import AdminPendingVerifications from './pages/dashboard/AdminPendingVerifications'
import AdminBookings from './pages/dashboard/AdminBookings'
import AdminDecoration from './pages/dashboard/AdminDecoration'
import AdminUsers from './pages/dashboard/AdminUsers'
import Catering from './pages/Catering'
import Decoration from './pages/Decoration'
import SiteNotifications from './pages/SiteNotifications'
import SiteWishlist from './pages/SiteWishlist'
import SettingsPage from './pages/dashboard/SettingsPage'
import MessagesPage from './pages/dashboard/MessagesPage'
import NotFound from './pages/NotFound'
import ScrollReveal from './components/ScrollReveal'

export default function App() {
  return (
    <>
      <ScrollReveal />
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Home />} />
          <Route path="venues" element={<Venues />} />
          <Route path="venues/:id" element={<VenueDetail />} />
          <Route path="compare" element={<Compare />} />
          <Route path="budget-planner" element={<BudgetPlanner />} />
          <Route path="package-builder" element={<PackageBuilder />} />
          <Route path="catering" element={<Catering />} />
          <Route path="catering/compare" element={<CateringCompare />} />
          <Route path="decoration" element={<Decoration />} />
          <Route path="notifications" element={<SiteNotifications />} />
          <Route path="wishlist" element={<SiteWishlist />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
        </Route>

        <Route path="dashboard" element={<DashboardLayout role="customer" />}>
          <Route index element={<CustomerDashboard />} />
          <Route path="bookings" element={<MyBookings />} />
          <Route path="wishlist" element={<WishlistPage />} />
          <Route path="notifications" element={<NotificationsPage title="My Notifications" subtitle="Booking updates and alerts" />} />
          <Route path="messages" element={<MessagesPage title="Messages" subtitle="Chat with venues and Eventora support" />} />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<SettingsPage role="customer" />} />
        </Route>

        <Route path="business" element={<DashboardLayout role="business" />}>
          <Route index element={<BusinessDashboard />} />
          <Route path="listings" element={<BusinessListings />} />
          <Route path="add-ons" element={<BusinessAddonServices />} />
          <Route path="catering" element={<BusinessCatering />} />
          <Route path="availability" element={<BusinessAvailability />} />
          <Route path="bookings" element={<BusinessBookings />} />
          <Route path="notifications" element={<NotificationsPage title="Business Notifications" subtitle="Booking requests and verification updates" />} />
          <Route path="messages" element={<MessagesPage title="Messages" subtitle="Reply to customers and contact Eventora admin" />} />
          <Route path="analytics" element={<Navigate to="/business" replace />} />
          <Route path="settings" element={<SettingsPage role="business" />} />
        </Route>

        <Route path="admin" element={<DashboardLayout role="admin" />}>
          <Route index element={<AdminDashboard />} />
          <Route path="venues" element={<AdminVenues />} />
          <Route path="decoration" element={<AdminDecoration />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="users/:roleKey" element={<AdminUsers />} />
          <Route path="verification" element={<Navigate to="/admin/pending-verifications" replace />} />
          <Route path="pending-verifications" element={<AdminPendingVerifications />} />
          <Route path="verified-businesses" element={<AdminVerifiedBusinesses />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="notifications" element={<NotificationsPage title="Admin Notifications" subtitle="Platform alerts and verification activity" />} />
          <Route path="messages" element={<MessagesPage title="Messages" subtitle="Chat with customers and business owners" />} />
          <Route path="reports" element={<AdminDashboard />} />
          <Route path="settings" element={<SettingsPage role="admin" />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}
