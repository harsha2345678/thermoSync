import React from 'react';
import { CheckCircle2, Thermometer } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function ActiveDeliveriesPage() {
  const { bookings, updateBookingStatus } = useThermoSync();
  const active = bookings.filter((b) => b.status === 'In Transit' || b.status === 'Delivered');

  return (
    <DashboardLayout
      title="Active Cold-Chain Deliveries"
      subtitle="Update transit milestones and confirm cold-chain proof of delivery"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {active.map((b) => (
          <div key={b.id} className="ts-card p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <span className="font-mono text-xs text-slate-500">{b.id} • {b.truckName}</span>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">{b.cargoType}</h3>
                <p className="text-xs text-slate-500">Shipper: {b.customerName}</p>
              </div>
              <StatusBadge status={b.status} />
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Corridor</span>
                <span className="font-semibold text-slate-800">
                  {b.origin} → {b.destination}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Simulated Chamber Temp</span>
                <span className="font-mono font-bold text-cyan-700 flex items-center gap-1">
                  <Thermometer className="h-3.5 w-3.5" /> {b.currentTemp}°C (Target: {b.requiredTemp})
                </span>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-500">Route Progress (Simulated)</span>
                  <span className="font-semibold">{b.progress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-cyan-600 transition-all"
                    style={{ width: `${b.progress}%` }}
                  />
                </div>
              </div>
            </div>

            {b.status === 'In Transit' && (
              <div className="flex justify-end">
                <button
                  onClick={() => updateBookingStatus(b.id, 'Delivered')}
                  className="ts-btn-primary text-xs"
                >
                  <CheckCircle2 className="h-4 w-4" /> Mark Shipment Delivered
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </DashboardLayout>
  );
}
