import React, { useState, useEffect } from 'react';
import DashboardLayout from '../../layouts/DashboardLayout';
import TrackingMap from '../../components/TrackingMap';
import TemperatureCard from '../../components/TemperatureCard';
import { useThermoSync } from '../../hooks/useThermoSync';
import { api } from '../../services/api';

export default function LiveTrackingPage() {
  const { trucks, deliveries } = useThermoSync();
  const [selectedTruckId, setSelectedTruckId] = useState(trucks[0]?.id || null);
  const [tempHistory, setTempHistory] = useState([]);

  useEffect(() => {
    if (!selectedTruckId && trucks.length > 0) {
      const inTransit = trucks.find((t) => t.status === 'In Transit' || t.status === 'Alert');
      setSelectedTruckId((inTransit || trucks[0]).id);
    }
  }, [trucks, selectedTruckId]);

  const activeDelivery = deliveries.find((d) => d.truck_id === selectedTruckId);

  useEffect(() => {
    if (!activeDelivery) {
      setTempHistory([]);
      return;
    }
    api
      .getDeliveryTemperature(activeDelivery.id)
      .then((res) => setTempHistory(res.readings || []))
      .catch(() => setTempHistory([]));
  }, [activeDelivery?.id, trucks]);

  return (
    <DashboardLayout
      title="Live GPS & Chamber Telemetry"
      subtitle="Simulated route progress and real-time thermal telemetry across active reefers"
    >
      <TrackingMap
        trucks={trucks}
        selectedTruckId={selectedTruckId}
        onSelectTruck={setSelectedTruckId}
      />

      {tempHistory.length > 0 && (
        <div className="ts-card p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-slate-900">
              Recent Temperature History — {activeDelivery?.booking_code} (DEMO / SIMULATED Sensor)
            </h3>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-cyan-50 border border-cyan-200 px-2.5 py-0.5 text-xs font-semibold text-cyan-800">
                Cold-Chain Health Score: {activeDelivery?.health_score ?? 100}/100 ({activeDelivery?.health_status || 'NORMAL'})
              </span>
              <span className="text-xs text-slate-500">{tempHistory.length} readings</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {tempHistory.slice(-10).map((r) => (
              <div
                key={r.id}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-mono ${
                  r.is_violation
                    ? 'border-rose-200 bg-rose-50 text-rose-700'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {r.temperature > 0 ? `+${r.temperature}°C` : `${r.temperature}°C`}
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-base font-bold text-slate-900 mb-3">
          All Monitored Reefer Chambers (Simulated Sensors)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {trucks.map((truck) => (
            <TemperatureCard key={truck.id} truck={truck} />
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
