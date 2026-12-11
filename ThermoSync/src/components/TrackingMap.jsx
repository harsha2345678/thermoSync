import React from 'react';
import { Navigation, MapPin, Radio } from 'lucide-react';

export default function TrackingMap({ trucks, selectedTruckId, onSelectTruck }) {
  const activeTruck =
    trucks.find((t) => t.id === selectedTruckId) ||
    trucks.find((t) => t.status === 'In Transit' || t.status === 'Alert') ||
    trucks[0];

  const progress = activeTruck?.coords?.progress ?? 50;

  return (
    <div className="ts-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-900 px-5 py-3.5 text-white">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 text-cyan-400 animate-pulse" />
          <h3 className="text-sm font-semibold">Live Reefer Corridor Telemetry</h3>
        </div>
        <span className="rounded-full bg-cyan-500/20 border border-cyan-400/30 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
          Simulated GPS Feed
        </span>
      </div>

      {/* Simulated Vector Map Canvas */}
      <div className="relative h-72 w-full bg-[#0A192F] overflow-hidden p-6 flex flex-col justify-between">
        {/* Subtle Grid Overlay */}
        <svg className="absolute inset-0 h-full w-full opacity-15" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#38BDF8" strokeWidth="0.75" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>

        {/* Simulated Route Path */}
        <div className="relative z-10 flex items-center justify-between text-xs text-slate-300">
          <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-700 px-3 py-1.5 rounded-lg">
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            <span>Origin: {activeTruck?.location}</span>
          </div>
          <div className="flex items-center gap-1.5 bg-slate-900/80 border border-slate-700 px-3 py-1.5 rounded-lg">
            <MapPin className="h-3.5 w-3.5 text-cyan-400" />
            <span>Dest: {activeTruck?.destination}</span>
          </div>
        </div>

        {/* Route Line & Moving Truck Marker */}
        <div className="relative z-10 my-auto px-6">
          <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-700"
              style={{ width: `${Math.max(12, progress)}%` }}
            />
          </div>
          <div
            className="mt-3 inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-lg transition-all duration-700"
            style={{ marginLeft: `calc(${Math.min(75, Math.max(5, progress - 10))}%)` }}
          >
            <Navigation className="h-3.5 w-3.5 rotate-45" />
            {activeTruck?.id} ({activeTruck?.currentTemp}°C)
          </div>
        </div>

        {/* Bottom Telemetry Strip */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900/90 border border-slate-800 px-4 py-2.5 text-xs text-slate-300">
          <span>
            Active Unit: <strong className="text-white">{activeTruck?.name}</strong> ({activeTruck?.plate})
          </span>
          <span className="font-mono text-cyan-400">
            LAT {activeTruck?.coords?.lat}° N | LNG {activeTruck?.coords?.lng}° E (Simulated)
          </span>
          <span>Route Progress: {progress}%</span>
        </div>
      </div>

      {/* Fleet Selector Pills */}
      <div className="flex flex-wrap gap-2 bg-slate-50 px-5 py-3 border-t border-slate-200">
        {trucks.map((t) => (
          <button
            key={t.id}
            onClick={() => onSelectTruck && onSelectTruck(t.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition border ${
              activeTruck?.id === t.id
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:border-cyan-400'
            }`}
          >
            {t.id} • {t.currentTemp}°C
          </button>
        ))}
      </div>
    </div>
  );
}
