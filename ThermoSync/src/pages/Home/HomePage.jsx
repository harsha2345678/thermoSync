import React from 'react';
import { Link } from 'react-router-dom';
import {
  Snowflake,
  Thermometer,
  ShieldCheck,
  Truck,
  Activity,
  ArrowRight,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import Navbar from '../../components/Navbar';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function HomePage() {
  const { trucks } = useThermoSync();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#0A192F] text-white py-20 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/15 border border-cyan-400/30 px-3.5 py-1.5 text-xs font-semibold text-cyan-300">
                <Snowflake className="h-3.5 w-3.5" />
                Smart Cold-Chain Intelligence & Reefer Fleet Aggregation
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
                Zero Thermal Excursions.{' '}
                <span className="text-cyan-400">Verified Reefer Capacity</span> On Demand.
              </h1>
              <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                ThermoSync connects pharmaceutical, dairy, and perishable cargo shippers with
                multi-zone refrigerated trucks—backed by continuous simulated telemetry, route
                visibility, and instant compliance alerts.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link to="/signup" className="ts-btn-primary px-6 py-3.5 text-base">
                  Book Refrigerated Fleet
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-6 py-3.5 text-base font-semibold text-white hover:bg-slate-800 transition"
                >
                  Launch Role Demo
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 max-w-lg">
                <div>
                  <p className="text-2xl font-bold text-white">-30°C to +25°C</p>
                  <p className="text-xs text-slate-400">Multi-Zone Precision</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-cyan-400">99.4%</p>
                  <p className="text-xs text-slate-400">Thermal SLA Compliance</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-white">24/7</p>
                  <p className="text-xs text-slate-400">Simulated Telemetry</p>
                </div>
              </div>
            </div>

            {/* Live Hero Telemetry Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-[#112240] border border-slate-700/80 p-6 shadow-2xl space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    Active Corridor Snapshot (Simulated)
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    System Online
                  </span>
                </div>

                <div className="space-y-3">
                  {trucks.slice(0, 3).map((truck) => (
                    <div
                      key={truck.id}
                      className="rounded-xl bg-[#0A192F] border border-slate-800 p-4 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-mono text-slate-400">{truck.id} • {truck.type}</p>
                        <p className="font-bold text-white text-sm mt-0.5">{truck.name}</p>
                        <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                          <MapPin className="h-3 w-3 text-cyan-400" />
                          {truck.location}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-lg font-bold text-cyan-400">
                          {truck.currentTemp > 0 ? `+${truck.currentTemp}°C` : `${truck.currentTemp}°C`}
                        </p>
                        <span className="text-[11px] text-slate-400">{truck.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Features */}
      <section id="features" className="py-20 bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-3xl font-extrabold text-slate-900">
              End-to-End Cold-Chain Visibility
            </h2>
            <p className="mt-3 text-slate-600">
              Built for shippers, reefer fleet operators, and compliance control towers.
            </p>
          </div>

          <div className="mt-12 grid md:grid-cols-3 gap-8">
            <div className="ts-card p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                <Thermometer className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Chamber Thermal Intelligence</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Monitor simulated chamber temperature and relative humidity with automated excursion
                warnings before cargo spoilage occurs.
              </p>
            </div>

            <div className="ts-card p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Truck className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Verified Reefer Aggregation</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Filter verified refrigerated vehicles by payload tonnage, thermal range (-30°C to
                +25°C), and corridor availability.
              </p>
            </div>

            <div className="ts-card p-6 space-y-3">
              <div className="h-11 w-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Role-Based Control Portals</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Dedicated operational workspaces for Shippers, Fleet Owners, and Platform Admins
                with real-time booking state synchronization.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-extrabold text-slate-900">How ThermoSync Operates</h2>
            <p className="mt-2 text-slate-600">
              Streamlined dispatch workflow from thermal specification to proof of delivery.
            </p>
          </div>

          <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Specify Cargo & Temp',
                desc: 'Select payload tonnage and required temperature band for pharma, dairy, or frozen goods.',
              },
              {
                step: '02',
                title: 'Match Verified Reefer',
                desc: 'Compare calibrated Thermo King & Carrier equipped trucks with transparent per-km rates.',
              },
              {
                step: '03',
                title: 'Fleet Dispatch Approval',
                desc: 'Truck owners review requests, pre-cool chambers, and accept load assignments.',
              },
              {
                step: '04',
                title: 'Live Corridor Telemetry',
                desc: 'Track simulated GPS transit progress and temperature stability until delivery completion.',
              },
            ].map((item) => (
              <div key={item.step} className="ts-card p-6">
                <span className="font-mono text-xs font-bold text-cyan-600">STEP {item.step}</span>
                <h3 className="mt-2 text-base font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section id="fleet-network" className="bg-[#0A192F] py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Ready to explore the interactive ThermoSync platform?
            </h2>
            <p className="mt-2 text-slate-300 text-sm sm:text-base">
              Test Customer booking flows, Fleet Owner dispatch consoles, or Admin governance tools
              instantly with 1-click demo access.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/login" className="ts-btn-primary px-6 py-3">
              Open Demo Console
            </Link>
            <Link
              to="/signup"
              className="rounded-lg border border-slate-700 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition"
            >
              Register Fleet / Shipper
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8 text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <Snowflake className="h-4 w-4 text-cyan-600" />
            ThermoSync Cold-Chain Intelligence Platform
          </div>
          <p>Frontend Interactive Prototype • GPS & Temperature telemetry values are simulated.</p>
        </div>
      </footer>
    </div>
  );
}
