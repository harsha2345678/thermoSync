import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Snowflake,
  LayoutDashboard,
  Search,
  Navigation,
  ClipboardList,
  Truck,
  Inbox,
  Activity,
  Users,
  ShieldAlert,
  LogOut,
  X,
  RotateCcw,
} from 'lucide-react';
import { useThermoSync } from '../hooks/useThermoSync';

const ROLE_MENUS = {
  customer: [
    { label: 'Dashboard', to: '/customer', icon: LayoutDashboard, end: true },
    { label: 'Find Trucks', to: '/customer/find-trucks', icon: Search },
    { label: 'Live Tracking', to: '/customer/tracking', icon: Navigation },
    { label: 'My Bookings', to: '/customer/bookings', icon: ClipboardList },
  ],
  owner: [
    { label: 'Fleet Overview', to: '/owner', icon: LayoutDashboard, end: true },
    { label: 'My Trucks', to: '/owner/trucks', icon: Truck },
    { label: 'Booking Requests', to: '/owner/requests', icon: Inbox },
    { label: 'Active Deliveries', to: '/owner/deliveries', icon: Activity },
  ],
  admin: [
    { label: 'Control Tower', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Users & Verification', to: '/admin/management', icon: Users },
    { label: 'Bookings & Alerts', to: '/admin/monitoring', icon: ShieldAlert },
  ],
};

export default function Sidebar({ mobileOpen, onClose }) {
  const { currentUser, logout, refreshData } = useThermoSync();
  const navigate = useNavigate();

  const role = currentUser?.role || 'customer';
  const links = ROLE_MENUS[role] || ROLE_MENUS.customer;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#0A192F] text-slate-200 transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <NavLink to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/20 border border-cyan-400/30">
              <Snowflake className="h-4 w-4 text-cyan-400" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-white">
              Thermo<span className="text-cyan-400">Sync</span>
            </span>
          </NavLink>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Role Pill */}
        <div className="px-5 py-3 border-b border-slate-800/80">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace Portal
          </p>
          <p className="mt-0.5 text-sm font-bold text-cyan-400 capitalize">
            {role === 'owner' ? 'Truck Owner' : role} Console
          </p>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
          {links.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                      : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        {/* Demo Controls & User Footer */}
        <div className="border-t border-slate-800 p-4 space-y-3">
          <button
            onClick={() => refreshData()}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/60 px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 transition"
          >
            <RotateCcw className="h-3.5 w-3.5 text-cyan-400" />
            Sync Live Data
          </button>

          <div className="rounded-xl bg-slate-900 p-3 border border-slate-800">
            <p className="text-xs font-semibold text-white truncate">
              {currentUser?.name || 'Demo User'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {currentUser?.company || currentUser?.email}
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
