import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function MyBookingsPage() {
  const { bookings, cancelBooking } = useThermoSync();
  const [statusFilter, setStatusFilter] = useState('All');
  const [detailBooking, setDetailBooking] = useState(null);
  const [actionError, setActionError] = useState('');

  const filtered =
    statusFilter === 'All' ? bookings : bookings.filter((b) => b.status === statusFilter);

  const handleCancel = async (bookingId) => {
    setActionError('');
    try {
      await cancelBooking(bookingId);
    } catch (err) {
      setActionError(err.message || 'Could not cancel booking.');
    }
  };

  return (
    <DashboardLayout
      title="My Cold-Chain Bookings"
      subtitle="Track shipment manifests, thermal requirements, and delivery statuses"
    >
      {actionError && (
        <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">
          {actionError}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {['All', 'Pending', 'Accepted', 'In Transit', 'Delivered', 'Rejected', 'Cancelled'].map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition border ${
              statusFilter === tab
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="ts-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Booking ID</th>
                <th className="px-5 py-3">Cargo</th>
                <th className="px-5 py-3">Route</th>
                <th className="px-5 py-3">Reefer Truck</th>
                <th className="px-5 py-3">Cost</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold">{b.id}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{b.cargoType}</p>
                    <p className="text-xs text-slate-500">{b.weightTons}T • {b.requiredTemp}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {b.origin} → {b.destination}
                  </td>
                  <td className="px-5 py-3.5 text-xs font-medium">{b.truckName}</td>
                  <td className="px-5 py-3.5 font-semibold text-slate-900">
                    ₹{b.totalCost?.toLocaleString()}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      {(b.status === 'Pending' || b.status === 'Accepted') && (
                        <button
                          onClick={() => handleCancel(b.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        onClick={() => setDetailBooking(b)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" /> View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={!!detailBooking}
        onClose={() => setDetailBooking(null)}
        title={`Manifest ${detailBooking?.id}`}
        subtitle={`Pickup Date: ${detailBooking?.pickupDate} • ETA: ${detailBooking?.eta}`}
      >
        {detailBooking && (
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Cargo Description</span>
              <span className="font-semibold text-slate-900">{detailBooking.cargoType}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Thermal Specification</span>
              <span className="font-mono font-semibold text-cyan-700">
                {detailBooking.requiredTemp}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Assigned Fleet</span>
              <span className="font-semibold text-slate-900">
                {detailBooking.truckName} ({detailBooking.ownerName})
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Corridor</span>
              <span className="font-medium text-slate-800 text-right">
                {detailBooking.origin} → {detailBooking.destination} ({detailBooking.distanceKm} km)
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Status</span>
              <StatusBadge status={detailBooking.status} />
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
