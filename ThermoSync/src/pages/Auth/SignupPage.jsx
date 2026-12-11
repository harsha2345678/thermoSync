import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Snowflake, Eye, EyeOff, AlertCircle, Package, Truck } from 'lucide-react';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function SignupPage() {
  const [role, setRole] = useState('customer');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [fleetSize, setFleetSize] = useState('1-5');
  const [cargoFocus, setCargoFocus] = useState('Pharmaceuticals');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { registerUser } = useThermoSync();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !company.trim()) {
      setError('Full name and organization name are required.');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid business email.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      setSubmitting(true);
      const user = await registerUser({ name, company, email, password, role, fleetSize, cargoFocus });
      navigate(user.role === 'owner' ? '/owner' : '/customer');
    } catch (err) {
      setError(err.message || 'Registration failed.');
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
        <h2 className="mt-4 text-2xl font-bold text-white">Create Your Cold-Chain Account</h2>
        <p className="mt-1 text-xs text-slate-400">
          Join as a Cargo Shipper or Refrigerated Fleet Operator
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="rounded-2xl bg-white p-6 sm:p-8 shadow-xl">
          {/* Dynamic Role Toggle */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              type="button"
              onClick={() => setRole('customer')}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition ${
                role === 'customer'
                  ? 'border-cyan-600 bg-cyan-50 text-cyan-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Package className="h-4 w-4" />
              Customer / Shipper
            </button>
            <button
              type="button"
              onClick={() => setRole('owner')}
              className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-bold transition ${
                role === 'owner'
                  ? 'border-cyan-600 bg-cyan-50 text-cyan-800'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Truck className="h-4 w-4" />
              Truck Owner
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Priya Menon"
                className="ts-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {role === 'owner' ? 'Fleet Company Name' : 'Shipper Organization'}
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder={role === 'owner' ? 'e.g., Southern Reefer Lines' : 'e.g., BioVax Pharma'}
                className="ts-input"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@company.com"
                className="ts-input"
              />
            </div>

            {/* Dynamic Field Based on Role */}
            {role === 'owner' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Active Reefer Fleet Size
                </label>
                <select
                  value={fleetSize}
                  onChange={(e) => setFleetSize(e.target.value)}
                  className="ts-input"
                >
                  <option value="1-5">1 – 5 Refrigerated Trucks</option>
                  <option value="6-20">6 – 20 Refrigerated Trucks</option>
                  <option value="20+">20+ Enterprise Fleet</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Cold-Chain Cargo
                </label>
                <select
                  value={cargoFocus}
                  onChange={(e) => setCargoFocus(e.target.value)}
                  className="ts-input"
                >
                  <option value="Pharmaceuticals">Pharmaceuticals & Biologics (2°C to 8°C)</option>
                  <option value="Frozen Foods">Deep-Frozen Seafood & Meat (-25°C to -18°C)</option>
                  <option value="Dairy & Produce">Fresh Dairy & Horticulture (0°C to 10°C)</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="ts-input pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="ts-btn-primary w-full py-2.5 disabled:opacity-60">
              {submitting ? 'Creating Account...' : `Create ${role === 'owner' ? 'Fleet Owner' : 'Customer'} Account`}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-cyan-600 hover:text-cyan-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
