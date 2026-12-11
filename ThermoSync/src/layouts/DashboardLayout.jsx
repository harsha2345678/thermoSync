import React, { useState } from 'react';
import { Menu, Bell, ShieldCheck } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import { useThermoSync } from '../hooks/useThermoSync';

export default function DashboardLayout({ title, subtitle, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { alerts, markAlertRead } = useThermoSync();
  const unreadAlerts = alerts.filter((a) => !a.isRead && !a.resolved).length;

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
              aria-label="Open Sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="truncate">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">{title}</h1>
              {subtitle && <p className="text-xs text-slate-500 truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-cyan-50 border border-cyan-200 px-3 py-1 text-xs font-medium text-cyan-800">
              <ShieldCheck className="h-3.5 w-3.5 text-cyan-600" />
              Simulated Telemetry Mode
            </span>
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadAlerts > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {unreadAlerts}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                    <span className="text-xs font-bold text-slate-900">Notifications & Alerts</span>
                    <span className="text-[11px] text-slate-500">{unreadAlerts} unread</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {alerts.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">No alerts right now.</p>
                    ) : (
                      alerts.slice(0, 8).map((a) => (
                        <div key={a.id} className={`p-3 text-xs ${a.isRead ? 'bg-white' : 'bg-cyan-50/40'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-800">{a.truckName}</span>
                            <span className="text-[10px] text-slate-400">{a.severity}</span>
                          </div>
                          <p className="mt-1 text-slate-600">{a.message}</p>
                          <div className="mt-1.5 flex items-center justify-between">
                            <span className="text-[10px] text-slate-400">{a.timestamp}</span>
                            {!a.isRead && (
                              <button
                                type="button"
                                onClick={() => markAlertRead(a.id)}
                                className="text-[11px] font-semibold text-cyan-600 hover:text-cyan-700"
                              >
                                Mark as Read
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
}
