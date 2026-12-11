import React from 'react';
import { Link } from 'react-router-dom';
import { Package, Thermometer, AlertTriangle, CheckCircle2, ArrowRight } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import TemperatureCard from '../../components/TemperatureCard';
import StatusBadge from '../../components/StatusBadge';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function CustomerDashboard() {
  const { bookings, trucks, alerts, dashboardStats } = useThermoSync();

  const activeBookings = bookings.filter((b) => b.status === 'In Transit' || b.status === 'Pending' || b.status === 'Accepted');
  const activeAlerts = alerts.filter((a) => !a.resolved);
  const avgTemp = dashboardStats?.avg_chamber_temp ?? (
    trucks.length > 0
      ? (trucks.reduce((s, t) => s + (t.currentTemp || 0), 0) / trucks.length).toFixed(1)
      : '0.0'
  );

  return (
    <DashboardLayout
      title="Shipper Cold-Chain Overview"
      subtitle="Monitor active refrigerated shipments, thermal compliance, and reefer capacity"
    >
      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Shipments"
          value={activeBookings.length}
          subtitle="In transit & scheduled"
          icon={Package}
          accent="cyan"
        />
        <StatCard
          title="Verified Reefers"
          value={trucks.filter((t) => t.verified).length}
          subtitle="Available across hubs"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Thermal Excursions"
          value={activeAlerts.length}
          subtitle="Simulated threshold alerts"
          icon={AlertTriangle}
          accent="rose"
        />
        <StatCard
          title="Avg Chamber Temp"
          value={`${avgTemp}°C`}
          subtitle="Simulated fleet mean"
          icon={Thermometer}
          accent="navy"
        />
      </div>

      {/* Temperature Monitoring Grid */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900">
            Live Chamber Telemetry (Simulated Sensors)
          </h2>
          <Link
            to="/customer/tracking"
            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 hover:text-cyan-700"
          >
            Open Full GPS Map <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {trucks.slice(0, 3).map((truck) => (
            <TemperatureCard key={truck.id} truck={truck} />
          ))}
        </div>
      </div>

      {/* Recent Shipments Table */}
      <div className="ts-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Recent Cold-Chain Bookings</h2>
          <Link to="/customer/find-trucks" className="ts-btn-primary text-xs py-2 px-3.5">
            + Book Reefer Truck
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Booking ID</th>
                <th className="px-5 py-3">Cargo & Temp</th>
                <th className="px-5 py-3">Route</th>
                <th className="px-5 py-3">Assigned Reefer</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-900">
                    {b.id}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{b.cargoType}</p>
                    <p className="text-xs text-slate-500">Req: {b.requiredTemp}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {b.origin} → {b.destination}
                  </td>
                  <td className="px-5 py-3.5 text-xs font-medium text-slate-800">{b.truckName}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
