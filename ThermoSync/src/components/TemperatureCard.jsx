import React from 'react';
import { Thermometer, Droplets, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function TemperatureCard({ truck }) {
  const isExcursion = truck.currentTemp > truck.maxTemp || truck.currentTemp < truck.minTemp || truck.status === 'Alert';

  return (
    <div
      className={`ts-card p-4 border-l-4 ${
        isExcursion ? 'border-l-rose-500 bg-rose-50/20' : 'border-l-cyan-500'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="font-mono text-xs font-semibold text-slate-500">{truck.id}</span>
          <h4 className="font-bold text-slate-900 text-sm">{truck.name}</h4>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
          Simulated Sensor
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Thermometer className="h-3.5 w-3.5 text-cyan-600" />
            Chamber Temp
          </div>
          <p
            className={`mt-1 font-mono text-lg font-bold ${
              isExcursion ? 'text-rose-600' : 'text-slate-900'
            }`}
          >
            {truck.currentTemp > 0 ? `+${truck.currentTemp}°C` : `${truck.currentTemp}°C`}
          </p>
          <p className="text-[11px] text-slate-400">
            Range: {truck.minTemp}°C to {truck.maxTemp}°C
          </p>
        </div>

        <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Droplets className="h-3.5 w-3.5 text-sky-600" />
            Humidity
          </div>
          <p className="mt-1 font-mono text-lg font-bold text-slate-900">{truck.humidity}%</p>
          <p className="text-[11px] text-slate-400">Set: {truck.targetTemp}°C</p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs">
        {isExcursion ? (
          <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
            <AlertTriangle className="h-3.5 w-3.5" /> Thermal Threshold Breach
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
            <CheckCircle2 className="h-3.5 w-3.5" /> Cold-Chain Stable
          </span>
        )}
        <span className="text-slate-400 truncate max-w-[140px]">{truck.location}</span>
      </div>
    </div>
  );
}
