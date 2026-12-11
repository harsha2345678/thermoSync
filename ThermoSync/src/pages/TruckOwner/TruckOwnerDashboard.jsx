import React from 'react';
import { Link } from 'react-router-dom';
import { Truck, Inbox, Activity, IndianRupee, ArrowRight } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import TemperatureCard from '../../components/TemperatureCard';
import StatusBadge from '../../components/StatusBadge';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function TruckOwnerDashboard() {
  const { trucks, bookings } = useThermoSync();

  const pendingRequests = bookings.filter((b) => b.status === 'Pending');
  const activeDeliveries = bookings.filter((b) => b.status === 'In Transit');
  const totalRevenue = bookings
    .filter((b) => b.status !== 'Rejected')
    .reduce((acc, b) => acc + (b.totalCost || 0), 0);

  return (
    <DashboardLayout
      title="Fleet Operator Dashboard"
      subtitle="Manage refrigerated fleet utilization, incoming shipper requests, and active dispatches"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Registered Reefers"
          value={trucks.length}
          subtitle="Active cold-chain fleet"
          icon={Truck}
          accent="cyan"
        />
        <StatCard
          title="Pending Requests"
          value={pendingRequests.length}
          subtitle="Awaiting dispatch approval"
          icon={Inbox}
          accent="amber"
        />
        <StatCard
          title="Active Deliveries"
          value={activeDeliveries.length}
          subtitle="Currently on corridor"
          icon={Activity}
          accent="emerald"
        />
        <StatCard
          title="Projected Freight"
          value={`₹${totalRevenue.toLocaleString()}`}
          subtitle="Active & completed loads"
          icon={IndianRupee}
          accent="navy"
        />
      </div>

      {/* Fleet Telemetry Snapshot */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900">
            Reefer Chamber Health (Simulated Telemetry)
          </h2>
          <Link
            to="/owner/trucks"
            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 hover:text-cyan-700"
          >
            Manage Fleet <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {trucks.slice(0, 3).map((t) => (
            <TemperatureCard key={t.id} truck={t} />
          ))}
        </div>
      </div>

      {/* Dispatch Queue */}
      <div className="ts-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Incoming Booking Requests</h2>
          <Link to="/owner/requests" className="ts-btn-primary text-xs py-2 px-3.5">
            Review All Requests
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-5 py-3">Shipper</th>
                <th className="px-5 py-3">Cargo & Temp</th>
                <th className="px-5 py-3">Tariff</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.slice(0, 4).map((b) => (
                <tr key={b.id}>
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold">{b.id}</td>
                  <td className="px-5 py-3.5 font-medium text-slate-900">{b.customerName}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {b.cargoType} ({b.requiredTemp})
                  </td>
                  <td className="px-5 py-3.5 font-semibold">₹{b.totalCost?.toLocaleString()}</td>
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
