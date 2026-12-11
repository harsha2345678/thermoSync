import React from 'react';

const VARIANTS = {
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'In Transit': 'bg-cyan-50 text-cyan-700 border-cyan-200',
  Approved: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'Pending Verification': 'bg-amber-50 text-amber-700 border-amber-200',
  'Pending Review': 'bg-amber-50 text-amber-700 border-amber-200',
  Warning: 'bg-amber-50 text-amber-700 border-amber-200',
  Alert: 'bg-rose-50 text-rose-700 border-rose-200',
  Critical: 'bg-rose-50 text-rose-700 border-rose-200',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  Suspended: 'bg-slate-100 text-slate-600 border-slate-200',
  Info: 'bg-sky-50 text-sky-700 border-sky-200',
};

export default function StatusBadge({ status }) {
  const style = VARIANTS[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
