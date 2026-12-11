import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useThermoSync } from '../hooks/useThermoSync';
import HomePage from '../pages/Home/HomePage';
import LoginPage from '../pages/Auth/LoginPage';
import SignupPage from '../pages/Auth/SignupPage';
import CustomerDashboard from '../pages/Customer/CustomerDashboard';
import FindTrucksPage from '../pages/Customer/FindTrucksPage';
import LiveTrackingPage from '../pages/Customer/LiveTrackingPage';
import MyBookingsPage from '../pages/Customer/MyBookingsPage';
import TruckOwnerDashboard from '../pages/TruckOwner/TruckOwnerDashboard';
import MyTrucksPage from '../pages/TruckOwner/MyTrucksPage';
import BookingRequestsPage from '../pages/TruckOwner/BookingRequestsPage';
import ActiveDeliveriesPage from '../pages/TruckOwner/ActiveDeliveriesPage';
import AdminDashboard from '../pages/Admin/AdminDashboard';
import UserTruckManagementPage from '../pages/Admin/UserTruckManagementPage';
import BookingAlertMonitoringPage from '../pages/Admin/BookingAlertMonitoringPage';

function ProtectedRoute({ allowedRoles, children }) {
  const { currentUser } = useThermoSync();
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    const fallback =
      currentUser.role === 'admin'
        ? '/admin'
        : currentUser.role === 'owner'
        ? '/owner'
        : '/customer';
    return <Navigate to={fallback} replace />;
  }
  return children;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      {/* Customer Module */}
      <Route path="/customer" element={<ProtectedRoute allowedRoles={['customer', 'admin']}><CustomerDashboard /></ProtectedRoute>} />
      <Route path="/customer/find-trucks" element={<ProtectedRoute allowedRoles={['customer', 'admin']}><FindTrucksPage /></ProtectedRoute>} />
      <Route path="/customer/tracking" element={<ProtectedRoute allowedRoles={['customer', 'admin']}><LiveTrackingPage /></ProtectedRoute>} />
      <Route path="/customer/bookings" element={<ProtectedRoute allowedRoles={['customer', 'admin']}><MyBookingsPage /></ProtectedRoute>} />

      {/* Truck Owner Module */}
      <Route path="/owner" element={<ProtectedRoute allowedRoles={['owner', 'admin']}><TruckOwnerDashboard /></ProtectedRoute>} />
      <Route path="/owner/trucks" element={<ProtectedRoute allowedRoles={['owner', 'admin']}><MyTrucksPage /></ProtectedRoute>} />
      <Route path="/owner/requests" element={<ProtectedRoute allowedRoles={['owner', 'admin']}><BookingRequestsPage /></ProtectedRoute>} />
      <Route path="/owner/deliveries" element={<ProtectedRoute allowedRoles={['owner', 'admin']}><ActiveDeliveriesPage /></ProtectedRoute>} />

      {/* Admin Module */}
      <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/management" element={<ProtectedRoute allowedRoles={['admin']}><UserTruckManagementPage /></ProtectedRoute>} />
      <Route path="/admin/monitoring" element={<ProtectedRoute allowedRoles={['admin']}><BookingAlertMonitoringPage /></ProtectedRoute>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
