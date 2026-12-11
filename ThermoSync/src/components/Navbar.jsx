import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Snowflake, Menu, X, ArrowRight, LayoutDashboard } from 'lucide-react';
import { useThermoSync } from '../hooks/useThermoSync';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currentUser } = useThermoSync();
  const navigate = useNavigate();

  const dashboardPath =
    currentUser?.role === 'admin'
      ? '/admin'
      : currentUser?.role === 'owner'
      ? '/owner'
      : '/customer';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800 bg-[#0A192F]/95 backdrop-blur-md text-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 border border-cyan-400/30">
            <Snowflake className="h-5 w-5 text-cyan-400" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Thermo<span className="text-cyan-400">Sync</span>
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
          <a href="#features" className="hover:text-cyan-400 transition">
            Intelligence
          </a>
          <a href="#how-it-works" className="hover:text-cyan-400 transition">
            How It Works
          </a>
          <a href="#fleet-network" className="hover:text-cyan-400 transition">
            Reefer Network
          </a>
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {currentUser ? (
            <button
              onClick={() => navigate(dashboardPath)}
              className="ts-btn-primary"
            >
              <LayoutDashboard className="h-4 w-4" />
              Go to Dashboard
            </button>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-200 hover:text-white transition"
              >
                Sign In
              </Link>
              <Link to="/signup" className="ts-btn-primary">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden rounded-lg p-2 text-slate-300 hover:bg-slate-800"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-[#0A192F] px-4 py-4 space-y-3">
          <a
            href="#features"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-slate-300 hover:text-cyan-400"
          >
            Intelligence
          </a>
          <a
            href="#how-it-works"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-slate-300 hover:text-cyan-400"
          >
            How It Works
          </a>
          <a
            href="#fleet-network"
            onClick={() => setMobileOpen(false)}
            className="block py-2 text-sm text-slate-300 hover:text-cyan-400"
          >
            Reefer Network
          </a>
          <div className="pt-2 flex flex-col gap-2">
            {currentUser ? (
              <button
                onClick={() => {
                  setMobileOpen(false);
                  navigate(dashboardPath);
                }}
                className="ts-btn-primary w-full"
              >
                Go to Dashboard
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full rounded-lg border border-slate-700 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="ts-btn-primary w-full"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
