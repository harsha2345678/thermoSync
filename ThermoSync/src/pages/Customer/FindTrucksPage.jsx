import React, { useState } from 'react';
import { Search, Thermometer, Truck, Star, CheckCircle2, MapPin } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import { useThermoSync } from '../../hooks/useThermoSync';

export default function FindTrucksPage() {
  const { trucks, createBooking } = useThermoSync();

  const [searchTerm, setSearchTerm] = useState('');
  const [tempFilter, setTempFilter] = useState('all');
  const [minCapacity, setMinCapacity] = useState('');
  const [selectedTruck, setSelectedTruck] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Booking form state
  const [cargoType, setCargoType] = useState('Pharmaceuticals');
  const [weightTons, setWeightTons] = useState('5');
  const [origin, setOrigin] = useState('Chennai Port Cold Hub');
  const [destination, setDestination] = useState('Bengaluru Biotech Park');
  const [distanceKm, setDistanceKm] = useState('350');
  const [pickupDate, setPickupDate] = useState('2026-12-12');

  const filteredTrucks = trucks.filter((t) => {
    const matchesQuery =
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCap = !minCapacity || t.capacityTons >= Number(minCapacity);

    if (tempFilter === 'deep-freeze') return matchesQuery && matchesCap && t.minTemp <= -20;
    if (tempFilter === 'chiller') return matchesQuery && matchesCap && t.maxTemp >= 2 && t.minTemp >= -5;
    return matchesQuery && matchesCap;
  });

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!selectedTruck) return;
    setBookingError('');
    const dist = Number(distanceKm) || 100;
    try {
      setSubmitting(true);
      const created = await createBooking({
        truckId: selectedTruck.id,
        truckName: selectedTruck.name,
        ownerName: selectedTruck.ownerName,
        cargoType,
        weightTons: Number(weightTons),
        requiredTemp: `${selectedTruck.minTemp}°C to ${selectedTruck.maxTemp}°C`,
        origin,
        destination,
        distanceKm: dist,
        totalCost: dist * selectedTruck.ratePerKm,
        pickupDate,
        currentTemp: selectedTruck.currentTemp,
      });
      setSelectedTruck(null);
      setBookingSuccess(`Booking ${created.code || created.id} submitted for ${created.truckName}!`);
      setTimeout(() => setBookingSuccess(''), 5000);
    } catch (err) {
      setBookingError(err.message || 'Could not create booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Find Verified Reefer Trucks"
      subtitle="Filter calibrated cold-chain vehicles by thermal band, payload capacity, and hub location"
    >
      {bookingSuccess && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          {bookingSuccess}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="ts-card p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by truck model, hub city, or reefer type..."
            className="ts-input pl-10"
          />
        </div>

        <select
          value={tempFilter}
          onChange={(e) => setTempFilter(e.target.value)}
          className="ts-input sm:w-56"
        >
          <option value="all">All Temperature Bands</option>
          <option value="deep-freeze">Deep Freeze (≤ -20°C)</option>
          <option value="chiller">Pharma / Chiller (-5°C to +15°C)</option>
        </select>

        <input
          type="number"
          min="0"
          step="1"
          value={minCapacity}
          onChange={(e) => setMinCapacity(e.target.value)}
          placeholder="Min Tons"
          className="ts-input sm:w-32"
        />
      </div>

      {/* Truck Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredTrucks.map((truck) => (
          <div key={truck.id} className="ts-card p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-xs text-slate-500">{truck.id} • {truck.plate}</span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">{truck.name}</h3>
                  <p className="text-xs text-slate-500">{truck.type}</p>
                </div>
                <StatusBadge status={truck.status} />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Thermometer className="h-3.5 w-3.5 text-cyan-600" /> Temp Band
                  </span>
                  <p className="mt-1 font-mono font-bold text-slate-900">
                    {truck.minTemp}°C to +{truck.maxTemp}°C
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100">
                  <span className="text-slate-500 flex items-center gap-1">
                    <Truck className="h-3.5 w-3.5 text-cyan-600" /> Payload
                  </span>
                  <p className="mt-1 font-bold text-slate-900">{truck.capacityTons} Tons</p>
                </div>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  Current Hub: <strong className="text-slate-800">{truck.location}</strong>
                </p>
                <p className="flex items-center gap-1.5">
                  <Star className="h-3.5 w-3.5 text-amber-500" />
                  {truck.rating} ({truck.tripsCompleted} verified trips) • {truck.ownerName}
                </p>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400">Tariff Rate</p>
                <p className="text-base font-bold text-slate-900">₹{truck.ratePerKm}/km</p>
              </div>
              <button
                onClick={() => setSelectedTruck(truck)}
                className="ts-btn-primary text-xs py-2 px-4"
              >
                Book Reefer
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Booking Modal */}
      <Modal
        isOpen={!!selectedTruck}
        onClose={() => setSelectedTruck(null)}
        title={`Book ${selectedTruck?.name || 'Reefer'}`}
        subtitle={`${selectedTruck?.reeferUnit} • Range ${selectedTruck?.minTemp}°C to +${selectedTruck?.maxTemp}°C`}
      >
        <form onSubmit={handleConfirmBooking} className="space-y-4">
          {bookingError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">
              {bookingError}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Cargo Type</label>
            <input
              type="text"
              value={cargoType}
              onChange={(e) => setCargoType(e.target.value)}
              required
              className="ts-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Weight (Tons, max {selectedTruck?.capacityTons}T)
              </label>
              <input
                type="number"
                min="0.5"
                max={selectedTruck?.capacityTons || 25}
                step="0.5"
                value={weightTons}
                onChange={(e) => setWeightTons(e.target.value)}
                required
                className="ts-input"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pickup Date</label>
              <input
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                required
                className="ts-input"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Origin Terminal</label>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              required
              className="ts-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Destination Hub</label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              required
              className="ts-input"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Estimated Distance (km)
            </label>
            <input
              type="number"
              min="10"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              required
              className="ts-input"
            />
          </div>

          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 flex items-center justify-between text-sm">
            <span className="text-slate-600">Estimated Freight Total:</span>
            <span className="font-bold text-slate-900">
              ₹{((Number(distanceKm) || 0) * (selectedTruck?.ratePerKm || 0)).toLocaleString()}
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSelectedTruck(null)}
              className="ts-btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="ts-btn-primary disabled:opacity-60">
              {submitting ? 'Submitting...' : 'Confirm Booking Request'}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
