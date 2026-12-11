import React, { useState } from 'react';
import { Plus, Edit2, Thermometer, Truck } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function MyTrucksPage() {
  const { trucks, addOrUpdateTruck, updateTruckAvailability } = useThermoSync();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTruck, setEditingTruck] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    plate: '',
    type: 'Multi-Temp Semi Reefer',
    capacityTons: 16,
    minTemp: -20,
    maxTemp: 8,
    currentTemp: -18,
    targetTemp: -18,
    ratePerKm: 45,
    location: 'Chennai Hub, TN',
    destination: 'Bengaluru Cold Park, KA',
    reeferUnit: 'Thermo King SLXi-400',
  });

  const openAddModal = () => {
    setEditingTruck(null);
    setForm({
      name: '',
      plate: '',
      type: 'Multi-Temp Semi Reefer',
      capacityTons: 16,
      minTemp: -20,
      maxTemp: 8,
      currentTemp: -18,
      targetTemp: -18,
      ratePerKm: 45,
      location: 'Chennai Hub, TN',
      destination: 'Bengaluru Cold Park, KA',
      reeferUnit: 'Thermo King SLXi-400',
    });
    setModalOpen(true);
  };

  const openEditModal = (truck) => {
    setEditingTruck(truck);
    setForm({ ...truck });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setFormError('');
    try {
      setSaving(true);
      await addOrUpdateTruck({
        ...form,
        id: editingTruck?.id,
        capacityTons: Number(form.capacityTons),
        minTemp: Number(form.minTemp),
        maxTemp: Number(form.maxTemp),
        currentTemp: Number(form.currentTemp),
        targetTemp: Number(form.targetTemp),
        ratePerKm: Number(form.ratePerKm),
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message || 'Could not save truck.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="My Refrigerated Fleet"
      subtitle="Add new reefer vehicles, configure thermal bands, and manage rate cards"
    >
      <div className="flex justify-end">
        <button onClick={openAddModal} className="ts-btn-primary">
          <Plus className="h-4 w-4" /> Add Reefer Truck
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {trucks.map((truck) => (
          <div key={truck.id} className="ts-card p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-slate-500">{truck.id} • {truck.plate}</span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">{truck.name}</h3>
                  <p className="text-xs text-slate-500">{truck.reeferUnit}</p>
                </div>
                <StatusBadge status={truck.status} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Thermometer className="h-3.5 w-3.5 text-cyan-600" /> Range
                  </span>
                  <p className="mt-1 font-mono font-bold text-slate-900">
                    {truck.minTemp}°C to +{truck.maxTemp}°C
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5 text-cyan-600" /> Capacity
                  </span>
                  <p className="mt-1 font-bold text-slate-900">{truck.capacityTons} Tons</p>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-slate-900">₹{truck.ratePerKm}/km</span>
              <div className="flex items-center gap-2">
                {truck.verified && truck.status !== 'In Transit' && (
                  <select
                    value={truck.status}
                    onChange={(e) => updateTruckAvailability(truck.id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700"
                    aria-label="Availability Status"
                  >
                    <option value="Available">Available</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                )}
                <button
                  onClick={() => openEditModal(truck)}
                  className="ts-btn-secondary text-xs py-1.5 px-3"
                >
                  <Edit2 className="h-3.5 w-3.5" /> Edit Specs
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTruck ? `Edit ${editingTruck.name}` : 'Register New Reefer Truck'}
        subtitle="New vehicles enter Pending Verification until approved by platform ops"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Truck Model</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., FrostKing 600"
                className="ts-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">License Plate</label>
              <input
                type="text"
                required
                value={form.plate}
                onChange={(e) => setForm({ ...form, plate: e.target.value })}
                placeholder="TN-01-CD-9090"
                className="ts-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Payload (Tons)</label>
              <input
                type="number"
                required
                value={form.capacityTons}
                onChange={(e) => setForm({ ...form, capacityTons: e.target.value })}
                className="ts-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Rate (₹/km)</label>
              <input
                type="number"
                required
                value={form.ratePerKm}
                onChange={(e) => setForm({ ...form, ratePerKm: e.target.value })}
                className="ts-input"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Min Temp (°C)</label>
              <input
                type="number"
                required
                value={form.minTemp}
                onChange={(e) => setForm({ ...form, minTemp: e.target.value })}
                className="ts-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Max Temp (°C)</label>
              <input
                type="number"
                required
                value={form.maxTemp}
                onChange={(e) => setForm({ ...form, maxTemp: e.target.value })}
                className="ts-input"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Reefer Unit Make</label>
            <input
              type="text"
              required
              value={form.reeferUnit}
              onChange={(e) => setForm({ ...form, reeferUnit: e.target.value })}
              className="ts-input"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Base Hub Location</label>
            <input
              type="text"
              required
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              className="ts-input"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="ts-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="ts-btn-primary disabled:opacity-60">
              {saving ? 'Saving...' : 'Save Reefer Vehicle'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
