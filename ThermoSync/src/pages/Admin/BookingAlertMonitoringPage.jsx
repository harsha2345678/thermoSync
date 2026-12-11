import React from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function BookingAlertMonitoringPage() {
  const { bookings, alerts, resolveAlert } = useThermoSync();

  return (
    <DashboardLayout
      title="Global Booking & Excursion Monitoring"
      subtitle="Platform-wide shipment audit trail and simulated temperature breach resolution"
    >
      {/* Alerts Section */}
      <div className="ts-card p-5 space-y-3">
        <h2 className="text-base font-bold text-slate-900">Excursion Log (Simulated Telemetry)</h2>
        {alerts.map((a) => (
          <div
            key={a.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <StatusBadge status={a.resolved ? 'Delivered' : a.severity} />
                <span className="font-mono text-xs font-semibold">{a.id} • {a.truckName}</span>
              </div>
              <p className="text-sm text-slate-800 mt-1">{a.message}</p>
            </div>
            {!a.resolved && (
              <button
                onClick={() => resolveAlert(a.id)}
                className="ts-btn-primary text-xs py-1.5 px-3 shrink-0"
              >
                Resolve Alert
              </button>
            )}
          </div>
        ))}
      </div>

      {/* All Bookings Table */}
      <div className="ts-card overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">All Cold-Chain Shipments</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Booking ID</th>
                <th className="px-5 py-3">Shipper</th>
                <th className="px-5 py-3">Fleet Operator</th>
                <th className="px-5 py-3">Cargo</th>
                <th className="px-5 py-3">Corridor</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold">{b.id}</td>
                  <td className="px-5 py-3.5 font-medium text-slate-900">{b.customerName}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">{b.ownerName}</td>
                  <td className="px-5 py-3.5 text-xs">{b.cargoType}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {b.origin} → {b.destination}
                  </td>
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
