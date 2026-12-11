import React from 'react';
import { CheckCircle2, Ban } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function UserTruckManagementPage() {
  const { users, trucks, verifyTruck, toggleUserStatus } = useThermoSync();

  return (
    <DashboardLayout
      title="User & Reefer Fleet Verification"
      subtitle="Approve refrigerated vehicle calibration certificates and manage platform accounts"
    >
      {/* Truck Verification Table */}
      <div className="ts-card overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Reefer Fleet Compliance Queue</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Unit ID</th>
                <th className="px-5 py-3">Truck & Reefer Unit</th>
                <th className="px-5 py-3">Operator</th>
                <th className="px-5 py-3">Thermal Band</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {trucks.map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-3.5 font-mono text-xs font-semibold">{t.id}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.plate} • {t.reeferUnit}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-700">{t.ownerName}</td>
                  <td className="px-5 py-3.5 font-mono text-xs">
                    {t.minTemp}°C to +{t.maxTemp}°C
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={t.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        onClick={() => verifyTruck(t.id, true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        onClick={() => {
                          const reason = window.prompt('Enter rejection/suspension reason (optional for suspend, required for reject):', 'Calibration certificate expired');
                          if (reason !== null) {
                            verifyTruck(t.id, false, reason.trim() || 'Suspended by admin');
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Ban className="h-3.5 w-3.5" /> Reject / Suspend
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Directory Table */}
      <div className="ts-card overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">Platform Accounts Directory</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Organization</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Access Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-700">{u.company}</td>
                  <td className="px-5 py-3.5 text-xs font-semibold uppercase text-slate-600">
                    {u.role}
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => toggleUserStatus(u.id)}
                      className="ts-btn-secondary text-xs py-1.5 px-3"
                    >
                      {u.status === 'Active' ? 'Suspend Account' : 'Activate Account'}
                    </button>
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
