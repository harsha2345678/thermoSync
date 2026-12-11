import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Snowflake, Eye, EyeOff, AlertCircle, ShieldCheck, Truck, Package } from 'lucide-react';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function LoginPage() {
  const [email, setEmail] = useState('customer@thermosync.demo');
  const [password, setPassword] = useState('Demo@1234');
  const [role, setRole] = useState('customer');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useThermoSync();
  const navigate = useNavigate();

  const routeByRole = (selectedRole) => {
    if (selectedRole === 'admin') navigate('/admin');
    else if (selectedRole === 'owner') navigate('/owner');
    else navigate('/customer');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    try {
      setSubmitting(true);
      const user = await login(email.trim(), password);
      routeByRole(user.role);
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (demoRole, demoEmail) => {
    setError('');
    const demoPass = demoRole === 'admin' ? 'Admin@1234' : 'Demo@1234';
    try {
      setSubmitting(true);
      const user = await login(demoEmail, demoPass);
      routeByRole(user.role);
    } catch (err) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center bg-[#0A192F] px-4 py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 border border-cyan-400/30">
            <Snowflake className="h-6 w-6 text-cyan-400" />
          </div>
          <span className="text-2xl font-extrabold text-white">
            Thermo<span className="text-cyan-400">Sync</span>
          </span>
        </Link>
        <h2 className="mt-4 text-2xl font-bold text-white">Sign in to Cold-Chain Console</h2>
        <p className="mt-1 text-xs text-slate-400">
          Frontend Interactive Demo — Select a role or use instant 1-click demo credentials
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-2xl bg-white p-6 sm:p-8 shadow-xl">
          {/* Quick 1-Click Role Demo Buttons */}
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              Instant Demo Access
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemo('customer', 'customer@thermosync.demo')}
                className="flex flex-col items-center gap-1 rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-slate-700 hover:border-cyan-500 hover:bg-cyan-50/50 transition"
              >
                <Package className="h-4 w-4 text-cyan-600" />
                Customer
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('owner', 'owner@thermosync.demo')}
                className="flex flex-col items-center gap-1 rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-slate-700 hover:border-cyan-500 hover:bg-cyan-50/50 transition"
              >
                <Truck className="h-4 w-4 text-emerald-600" />
                Truck Owner
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('admin', 'admin@thermosync.demo')}
                className="flex flex-col items-center gap-1 rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-slate-700 hover:border-cyan-500 hover:bg-cyan-50/50 transition"
              >
                <ShieldCheck className="h-4 w-4 text-amber-600" />
                Admin
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Portal Role</label>
              <select
                value={role}
                onChange={(e) => {
                  const r = e.target.value;
                  setRole(r);
                  setEmail(`${r}@thermosync.demo`);
                }}
                className="ts-input"
              >
                <option value="customer">Customer (Cargo Shipper)</option>
                <option value="owner">Truck Owner (Reefer Operator)</option>
                <option value="admin">Platform Administrator</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="ts-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter demo password"
                  className="ts-input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="ts-btn-primary w-full py-2.5 disabled:opacity-60">
              {submitting ? 'Signing In...' : 'Sign In to Workspace'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-600">
            Need a shipper or fleet operator account?{' '}
            <Link to="/signup" className="font-semibold text-cyan-600 hover:text-cyan-700">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
