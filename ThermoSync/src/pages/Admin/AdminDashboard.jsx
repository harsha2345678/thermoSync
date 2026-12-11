import React from 'react';
import { Users, Truck, ShieldAlert, ClipboardCheck } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import TrackingMap from '../../components/TrackingMap';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function AdminDashboard() {
  const { users, trucks, bookings, alerts, resolveAlert } = useThermoSync();

  const unresolvedAlerts = alerts.filter((a) => !a.resolved);

  return (
    <DashboardLayout
      title="Platform Control Tower"
      subtitle="Global cold-chain compliance, fleet verification queue, and thermal alert governance"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Registered Accounts"
          value={users.length}
          subtitle="Shippers, owners & admins"
          icon={Users}
          accent="cyan"
        />
        <StatCard
          title="Total Reefer Fleet"
          value={trucks.length}
          subtitle={`${trucks.filter((t) => !t.verified).length} pending verification`}
          icon={Truck}
          accent="emerald"
        />
        <StatCard
          title="Total Shipments"
          value={bookings.length}
          subtitle="Across all corridors"
          icon={ClipboardCheck}
          accent="navy"
        />
        <StatCard
          title="Active Thermal Alerts"
          value={unresolvedAlerts.length}
          subtitle="Simulated excursion events"
          icon={ShieldAlert}
          accent="rose"
        />
      </div>

      <TrackingMap trucks={trucks} />

      {/* Active Alerts Feed */}
      <div className="ts-card p-5 space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Thermal & Door-Seal Excursion Alerts (Simulated)
        </h2>
        <div className="space-y-3">
          {alerts.map((alert) => (
            <div
              key={alert.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 bg-slate-50/50"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <StatusBadge status={alert.resolved ? 'Delivered' : alert.severity} />
                  <span className="font-mono text-xs font-semibold text-slate-700">
                    {alert.truckId} • {alert.truckName}
                  </span>
                  <span className="text-xs text-slate-400">{alert.timestamp}</span>
                </div>
                <p className="text-sm font-medium text-slate-800">{alert.message}</p>
              </div>

              {!alert.resolved ? (
                <button
                  onClick={() => resolveAlert(alert.id)}
                  className="ts-btn-secondary text-xs py-1.5 px-3 shrink-0"
                >
                  Acknowledge & Resolve
                </button>
              ) : (
                <span className="text-xs font-semibold text-emerald-600 shrink-0">Resolved</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
