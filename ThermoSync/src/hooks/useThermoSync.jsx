import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, getAuthToken, setAuthToken } from '../services/api';

const ThermoSyncContext = createContext(null);

const USER_STORAGE_KEY = 'thermosync_user_v1';

const mapUser = (u) =>
  u
    ? {
        id: u.id,
        name: u.full_name,
        full_name: u.full_name,
        company: u.company,
        email: u.email,
        phone: u.phone,
        role: u.role,
        status: u.account_status,
        createdAt: u.created_at,
      }
    : null;

const mapTruck = (t) => ({
  id: t.id,
  code: t.truck_code,
  name: t.truck_name,
  plate: t.registration_number,
  ownerId: t.owner_id,
  ownerName: t.owner_name,
  type: t.truck_type,
  reeferUnit: t.reefer_unit,
  capacityTons: t.capacity,
  minTemp: t.minimum_temperature,
  maxTemp: t.maximum_temperature,
  currentTemp: t.current_temperature,
  targetTemp: t.target_temperature,
  humidity: t.humidity,
  ratePerKm: t.rate_per_km,
  location: t.location,
  destination: t.destination,
  status: t.availability_status,
  verificationStatus: t.verification_status,
  verified: t.verification_status === 'Verified',
  rejectionReason: t.rejection_reason,
  rating: t.rating,
  tripsCompleted: t.trips_completed,
  coords: {
    lat: t.current_latitude,
    lng: t.current_longitude,
    progress: t.route_progress,
  },
});

const mapBooking = (b) => ({
  id: b.id,
  code: b.booking_code,
  customerId: b.customer_id,
  customerName: b.customer_name,
  truckId: b.truck_id,
  truckCode: b.truck_code,
  truckName: b.truck_name,
  ownerId: b.owner_id,
  ownerName: b.owner_name,
  cargoType: b.cargo_type,
  weightTons: b.cargo_weight,
  requiredTemp: b.required_temperature,
  origin: b.pickup_location,
  destination: b.destination,
  distanceKm: b.distance_km,
  totalCost: b.total_cost,
  pickupDate: b.pickup_date,
  status: b.booking_status,
  currentTemp: b.current_temperature,
  progress: b.progress_percent,
  eta: b.eta,
  deliveryId: b.delivery_id,
});

const mapAlert = (a) => ({
  id: a.id,
  code: a.alert_code,
  deliveryId: a.delivery_id,
  bookingId: a.booking_id,
  bookingCode: a.booking_code,
  truckId: a.truck_id,
  truckCode: a.truck_code,
  truckName: a.truck_name || 'Fleet Unit',
  alertType: a.alert_type,
  message: a.message,
  severity: a.severity,
  isRead: a.is_read,
  resolved: a.is_resolved,
  timestamp: new Date(a.created_at).toLocaleString(),
});

export function ThermoSyncProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem(USER_STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  });
  const [trucks, setTrucks] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [users, setUsers] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [dashboardStats, setDashboardStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshData = useCallback(async (userOverride = null) => {
    const activeUser = userOverride || currentUser;
    const token = getAuthToken();
    if (!activeUser || !token) return;

    try {
      if (activeUser.role === 'admin') {
        const [uList, tList, bList, aList, dList, stats] = await Promise.all([
          api.getAdminUsers(),
          api.getAdminTrucks(),
          api.getAdminBookings(),
          api.getAdminAlerts(),
          api.getDeliveries(),
          api.getAdminDashboard(),
        ]);
        setUsers(uList.map(mapUser));
        setTrucks(tList.map(mapTruck));
        setBookings(bList.map(mapBooking));
        setAlerts(aList.map(mapAlert));
        setDeliveries(dList);
        setDashboardStats(stats);
      } else if (activeUser.role === 'owner') {
        const [tList, bList, aList, dList, stats] = await Promise.all([
          api.getTrucks({ mine_only: true }),
          api.getBookings(),
          api.getAlerts(),
          api.getDeliveries(),
          api.getOwnerDashboard(),
        ]);
        setTrucks(tList.map(mapTruck));
        setBookings(bList.map(mapBooking));
        setAlerts(aList.map(mapAlert));
        setDeliveries(dList);
        setDashboardStats(stats);
      } else {
        const [tList, bList, aList, dList, stats] = await Promise.all([
          api.getTrucks(),
          api.getBookings(),
          api.getAlerts(),
          api.getDeliveries(),
          api.getCustomerDashboard(),
        ]);
        setTrucks(tList.map(mapTruck));
        setBookings(bList.map(mapBooking));
        setAlerts(aList.map(mapAlert));
        setDeliveries(dList);
        setDashboardStats(stats);
      }
    } catch (err) {
      if (err.status === 401) {
        setAuthToken(null);
        localStorage.removeItem(USER_STORAGE_KEY);
        setCurrentUser(null);
      } else {
        setError(err.message || 'Failed to sync with ThermoSync API');
      }
    }
  }, [currentUser]);

  // Verify existing session on mount
  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setCurrentUser(null);
      localStorage.removeItem(USER_STORAGE_KEY);
      return;
    }
    api
      .me()
      .then((u) => {
        const mapped = mapUser(u);
        setCurrentUser(mapped);
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(mapped));
        refreshData(mapped);
      })
      .catch(() => {
        setAuthToken(null);
        localStorage.removeItem(USER_STORAGE_KEY);
        setCurrentUser(null);
      });
  }, []);

  // Poll simulated telemetry & operational updates every 6 seconds
  useEffect(() => {
    if (!currentUser || !getAuthToken()) return;
    refreshData(currentUser);
    const interval = setInterval(() => {
      refreshData(currentUser);
    }, 6000);
    return () => clearInterval(interval);
  }, [currentUser?.id, currentUser?.role]);

  const login = async (email, password) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.login(email, password);
      setAuthToken(res.access_token);
      const mapped = mapUser(res.user);
      setCurrentUser(mapped);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(mapped));
      await refreshData(mapped);
      return mapped;
    } finally {
      setLoading(false);
    }
  };

  const registerUser = async (payload) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.register({
        full_name: payload.name,
        company: payload.company,
        email: payload.email,
        password: payload.password,
        phone: payload.phone || null,
        role: payload.role,
        fleet_size: payload.fleetSize || null,
        cargo_focus: payload.cargoFocus || null,
      });
      setAuthToken(res.access_token);
      const mapped = mapUser(res.user);
      setCurrentUser(mapped);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(mapped));
      await refreshData(mapped);
      return mapped;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (getAuthToken()) await api.logout();
    } catch {
      // ignore logout error
    } finally {
      setAuthToken(null);
      localStorage.removeItem(USER_STORAGE_KEY);
      setCurrentUser(null);
      setTrucks([]);
      setBookings([]);
      setAlerts([]);
      setUsers([]);
      setDeliveries([]);
      setDashboardStats(null);
    }
  };

  const createBooking = async (bookingData) => {
    const created = await api.createBooking({
      truck_id: bookingData.truckId,
      pickup_location: bookingData.origin,
      destination: bookingData.destination,
      cargo_type: bookingData.cargoType,
      cargo_weight: Number(bookingData.weightTons),
      required_temperature: bookingData.requiredTemp,
      distance_km: Number(bookingData.distanceKm),
      pickup_date: bookingData.pickupDate,
    });
    await refreshData();
    return mapBooking(created);
  };

  const updateBookingStatus = async (bookingId, status) => {
    await api.updateBookingStatus(bookingId, status);
    await refreshData();
  };

  const cancelBooking = async (bookingId) => {
    await api.cancelBooking(bookingId);
    await refreshData();
  };

  const addOrUpdateTruck = async (truckPayload) => {
    const body = {
      truck_name: truckPayload.name,
      registration_number: truckPayload.plate,
      truck_type: truckPayload.type || 'Multi-Temp Semi Reefer',
      reefer_unit: truckPayload.reeferUnit || 'Thermo King SLXi-400',
      capacity: Number(truckPayload.capacityTons),
      minimum_temperature: Number(truckPayload.minTemp),
      maximum_temperature: Number(truckPayload.maxTemp),
      current_temperature:
        truckPayload.currentTemp !== undefined ? Number(truckPayload.currentTemp) : undefined,
      target_temperature:
        truckPayload.targetTemp !== undefined ? Number(truckPayload.targetTemp) : undefined,
      rate_per_km: Number(truckPayload.ratePerKm),
      location: truckPayload.location,
      destination: truckPayload.destination || 'Bengaluru Cold Park, KA',
    };

    if (truckPayload.id) {
      await api.updateTruck(truckPayload.id, body);
    } else {
      await api.createTruck(body);
    }
    await refreshData();
  };

  const updateTruckAvailability = async (truckId, availabilityStatus) => {
    await api.updateTruckAvailability(truckId, availabilityStatus);
    await refreshData();
  };

  const verifyTruck = async (truckId, approved = true, reason = null) => {
    const status = approved ? 'Verified' : reason ? 'Rejected' : 'Suspended';
    await api.verifyTruck(truckId, status, reason);
    await refreshData();
  };

  const toggleUserStatus = async (userId) => {
    const target = users.find((u) => u.id === userId);
    const nextStatus = target?.status === 'Active' ? 'Suspended' : 'Active';
    await api.updateUserStatus(userId, nextStatus);
    await refreshData();
  };

  const markAlertRead = async (alertId) => {
    await api.markAlertRead(alertId);
    await refreshData();
  };

  const resolveAlert = async (alertId) => {
    await api.resolveAlert(alertId);
    await refreshData();
  };

  return (
    <ThermoSyncContext.Provider
      value={{
        currentUser,
        trucks,
        bookings,
        alerts,
        users,
        deliveries,
        dashboardStats,
        loading,
        error,
        setError,
        refreshData,
        login,
        registerUser,
        logout,
        createBooking,
        updateBookingStatus,
        cancelBooking,
        addOrUpdateTruck,
        updateTruckAvailability,
        verifyTruck,
        toggleUserStatus,
        markAlertRead,
        resolveAlert,
      }}
    >
      {children}
    </ThermoSyncContext.Provider>
  );
}

export const useThermoSync = () => useContext(ThermoSyncContext);
