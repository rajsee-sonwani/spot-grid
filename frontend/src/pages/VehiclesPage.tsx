import React, { useState, useEffect } from 'react';
import { Car, Plus, Trash2, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { getVehicles, saveVehicles } from '../services/UserStorage';
import type { Vehicle } from '../types';
import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';

export default function VehiclesPage() {
  const { user, isAuthenticated } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newVehicle, setNewVehicle] = useState<Partial<Vehicle>>({
    plate: '',
    type: 'SEDAN',
    brand: '',
    model: '',
    color: '',
    fuelType: 'PETROL',
  });

  useEffect(() => {
    if (isAuthenticated) {
      setVehicles(getVehicles());
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVehicle.plate || !newVehicle.brand || !newVehicle.model) return;

    const vehicle: Vehicle = {
      id: 'v_' + Date.now(),
      userId: user!.id,
      plate: newVehicle.plate.toUpperCase(),
      type: newVehicle.type as any,
      brand: newVehicle.brand,
      model: newVehicle.model,
      color: newVehicle.color || 'Unknown',
      fuelType: newVehicle.fuelType as any,
      isPrimary: vehicles.length === 0, // First vehicle is primary by default
    };

    const updated = [...vehicles, vehicle];
    setVehicles(updated);
    saveVehicles(updated);
    setIsAdding(false);
    setNewVehicle({ plate: '', type: 'SEDAN', brand: '', model: '', color: '', fuelType: 'PETROL' });
  };

  const setPrimary = (id: string) => {
    const updated = vehicles.map(v => ({ ...v, isPrimary: v.id === id }));
    setVehicles(updated);
    saveVehicles(updated);
  };

  const removeVehicle = (id: string) => {
    if (window.confirm('Remove this vehicle?')) {
      const updated = vehicles.filter(v => v.id !== id);
      if (updated.length > 0 && !updated.find(v => v.isPrimary)) {
        updated[0].isPrimary = true;
      }
      setVehicles(updated);
      saveVehicles(updated);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
              <Car className="w-6 h-6 text-blue-500" /> My Vehicles
            </h1>
            <p className="text-slate-400 text-sm">Manage your vehicles for automatic ANPR access and personalized parking.</p>
          </div>
          <button 
            onClick={() => setIsAdding(!isAdding)}
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-lg transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Vehicle
          </button>
        </div>

        {/* DEMO ANPR Integration Banner */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 mb-8 flex items-start gap-4">
          <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0 border border-emerald-500/20 mt-1">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h4 className="text-white font-bold text-sm mb-1">Smart Access (ANPR) is Active</h4>
            <p className="text-xs text-slate-400 leading-relaxed max-w-2xl">
              Your registered vehicles will automatically open boom barriers at compatible Spot Grid facilities. Cameras read your number plate for seamless entry and exit. Payments are processed automatically based on your saved methods.
            </p>
          </div>
        </div>

        {isAdding && (
          <form onSubmit={handleAdd} className="bg-slate-900 border border-slate-700 rounded-xl p-6 mb-8 shadow-xl animate-in fade-in slide-in-from-top-4 duration-300">
            <h3 className="text-white font-bold mb-4">Add New Vehicle</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Number Plate</label>
                <input required value={newVehicle.plate} onChange={e => setNewVehicle({...newVehicle, plate: e.target.value})} placeholder="MH 01 AB 1234" className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-2 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Brand</label>
                <input required value={newVehicle.brand} onChange={e => setNewVehicle({...newVehicle, brand: e.target.value})} placeholder="e.g. Tata, Honda" className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-2 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Model</label>
                <input required value={newVehicle.model} onChange={e => setNewVehicle({...newVehicle, model: e.target.value})} placeholder="e.g. Nexon, City" className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-2 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Type</label>
                <select value={newVehicle.type} onChange={e => setNewVehicle({...newVehicle, type: e.target.value as any})} className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-2 focus:border-blue-500 outline-none">
                  <option value="SEDAN">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="HATCHBACK">Hatchback</option>
                  <option value="BIKE">Two-Wheeler</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Fuel Type</label>
                <select value={newVehicle.fuelType} onChange={e => setNewVehicle({...newVehicle, fuelType: e.target.value as any})} className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-2 focus:border-blue-500 outline-none">
                  <option value="PETROL">Petrol</option>
                  <option value="DIESEL">Diesel</option>
                  <option value="EV">Electric (EV)</option>
                  <option value="CNG">CNG</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Color</label>
                <input value={newVehicle.color} onChange={e => setNewVehicle({...newVehicle, color: e.target.value})} placeholder="e.g. White" className="w-full bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-2 focus:border-blue-500 outline-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-slate-800">
              <button type="button" onClick={() => setIsAdding(false)} className="text-slate-400 hover:text-white px-4 py-2 text-sm font-bold">Cancel</button>
              <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-lg">Save Vehicle</button>
            </div>
          </form>
        )}

        {/* Vehicles List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vehicles.map(v => (
            <div key={v.id} className={`bg-slate-900 border rounded-xl p-5 relative overflow-hidden transition-all ${v.isPrimary ? 'border-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.15)]' : 'border-slate-800'}`}>
              {v.isPrimary && (
                <div className="absolute top-0 right-0 bg-blue-600 text-[9px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">
                  Primary
                </div>
              )}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xl font-black text-white tracking-widest bg-slate-950 px-3 py-1 rounded-md border border-slate-800 inline-block mb-3 shadow-inner">
                    {v.plate}
                  </h3>
                  <p className="text-slate-300 font-bold">{v.brand} {v.model}</p>
                  <p className="text-xs text-slate-500 mt-1">{v.color} • {v.type} • {v.fuelType}</p>
                </div>
                <div className="flex gap-2 opacity-50 hover:opacity-100 transition-opacity">
                  <button onClick={() => removeVehicle(v.id)} className="p-1.5 hover:bg-rose-500/20 rounded text-rose-500"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              
              {!v.isPrimary && (
                <div className="mt-4 pt-4 border-t border-slate-800">
                  <button onClick={() => setPrimary(v.id)} className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Set as Primary
                  </button>
                </div>
              )}
            </div>
          ))}
          {vehicles.length === 0 && !isAdding && (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-slate-800 rounded-2xl">
              <Car className="w-12 h-12 text-slate-700 mx-auto mb-3" />
              <p className="text-slate-400">No vehicles added yet.</p>
              <button onClick={() => setIsAdding(true)} className="text-blue-400 font-bold mt-2 text-sm">Add your first vehicle</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
