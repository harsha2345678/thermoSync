import React from 'react';
import { Check, X } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function BookingRequestsPage() {
  const { bookings, updateBookingStatus } = useThermoSync();

  return (
    <DashboardLayout
      title="Shipper Booking Requests"
      subtitle="Review cargo thermal requirements and accept or decline dispatch requests"
    >
      <div className="ts-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Booking ID</th>
                <th className="px-5 py-3">Shipper</th>
                <th className="px-5 py-3">Cargo & Thermal Spec</th>
                <th className="px-5 py-3">Corridor</th>
                <th className="px-5 py-3">Tariff</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Dispatch Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold">{b.id}</td>
                  <td className="px-5 py-3.5 font-semibold text-slate-900">{b.customerName}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-800">{b.cargoType}</p>
                    <p className="text-xs text-cyan-700 font-mono">{b.requiredTemp}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {b.origin} → {b.destination}
                  </td>
                  <td className="px-5 py-3.5 font-bold text-slate-900">
                    ₹{b.totalCost?.toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {b.status === 'Pending' ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => updateBookingStatus(b.id, 'In Transit')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Check className="h-3.5 w-3.5" /> Accept & Dispatch
                        </button>
                        <button
                          onClick={() => updateBookingStatus(b.id, 'Rejected')}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <X className="h-3.5 w-3.5" /> Decline
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Processed</span>
                    )}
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
