import { useState, useEffect } from 'react';
import { demoEngine } from '../services/DemoEngine';
import type { ParkingLot, ParkingSlot } from '../types';
import { Wrench, CheckCircle, XCircle, Users, AlertTriangle } from 'lucide-react';
import DataBadge from '../components/DataBadge';

export default function OperatorDashboard() {
  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [selectedLot, setSelectedLot] = useState<ParkingLot | null>(null);

  useEffect(() => {
    const unsubscribe = demoEngine.subscribe((updatedLots) => {
      setLots([...updatedLots]);
      setSelectedLot(prev => {
        if (!prev) return null;
        const up = updatedLots.find(l => l.id === prev.id);
        return up ? { ...up } : prev;
      });
    });
    return () => unsubscribe();
  }, []);

  const handleStatusChange = (slotId: string, newStatus: ParkingSlot['status']) => {
    if (selectedLot) {
      demoEngine.forceSlotStatus(selectedLot.id, slotId, newStatus);
    }
  };

  return (
    <div className="flex-1 bg-slate-950 font-sans flex flex-col md:flex-row overflow-hidden text-slate-50">
      {/* Sidebar */}
      <div className="w-full md:w-80 bg-slate-900 flex flex-col border-r border-slate-800 shrink-0">
        <div className="p-6 border-b border-slate-800">
          <h1 className="text-xl font-bold flex items-center mb-1">
            <Users className="w-6 h-6 mr-2 text-amber-500" /> Operator Portal
          </h1>
          <p className="text-slate-400 text-xs">Manage physical infrastructure</p>
        </div>
        <div className="p-4 flex-1 overflow-y-auto space-y-2 custom-scrollbar">
          {lots.map(lot => (
            <button 
              key={lot.id} 
              onClick={() => setSelectedLot(lot)}
              className={`w-full text-left p-4 rounded-xl transition-all border ${selectedLot?.id === lot.id ? 'bg-slate-800 border-amber-500/50 shadow-sm' : 'bg-slate-950 border-slate-800 hover:border-slate-700'}`}
            >
              <div className="font-bold text-sm text-white mb-2">{lot.name}</div>
              <div className="flex justify-between text-[10px] font-bold tracking-wider uppercase text-slate-500">
                <span>Slots: <span className="text-slate-300">{lot.totalSlots}</span></span>
                <span>Avail: <span className="text-emerald-400">{lot.availableSlots}</span></span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 md:p-8 overflow-y-auto custom-scrollbar">
        {!selectedLot ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500">
            <Users className="w-16 h-16 mb-4 opacity-20" />
            <p>Select a parking facility from the sidebar to manage slots.</p>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto">
            <header className="mb-8 flex justify-between items-end">
              <div>
                <h2 className="text-3xl font-black text-white mb-2">{selectedLot.name}</h2>
                <p className="text-slate-400">Manual Slot Management & Hardware Override</p>
              </div>
              <DataBadge type="OPERATOR" className="px-3 py-1.5" />
            </header>

            <div className="bg-slate-900 rounded-2xl shadow-sm border border-slate-800 p-6 md:p-8">
              <div className="flex flex-wrap gap-4 mb-6 pb-6 border-b border-slate-800">
                <div className="flex items-center text-xs font-bold uppercase tracking-wider text-slate-400"><div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mr-2 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></div> Available ({selectedLot.availableSlots})</div>
                <div className="flex items-center text-xs font-bold uppercase tracking-wider text-slate-400"><div className="w-2.5 h-2.5 rounded-full bg-slate-600 mr-2"></div> Occupied ({selectedLot.occupiedSlots})</div>
                <div className="flex items-center text-xs font-bold uppercase tracking-wider text-slate-400"><div className="w-2.5 h-2.5 rounded-full bg-blue-500 mr-2 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div> Reserved ({selectedLot.slots.filter(s => s.status === 'RESERVED').length})</div>
                <div className="flex items-center text-xs font-bold uppercase tracking-wider text-slate-400"><div className="w-2.5 h-2.5 rounded-full bg-rose-500 mr-2 shadow-[0_0_8px_rgba(244,63,94,0.5)]"></div> Maintenance</div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4">
                {selectedLot.slots.slice(0, 48).map(slot => (
                  <div key={slot.id} className={`border rounded-xl overflow-hidden flex flex-col transition-all ${
                    slot.status === 'AVAILABLE' ? 'border-emerald-900/50 bg-emerald-950/20' :
                    slot.status === 'OCCUPIED' ? 'border-slate-700 bg-slate-800/50' :
                    slot.status === 'RESERVED' ? 'border-blue-900/50 bg-blue-950/20' :
                    'border-rose-900/50 bg-rose-950/20'
                  }`}>
                    <div className="p-3 text-center text-sm font-bold border-b border-slate-800/50 text-white">
                      {slot.number}
                    </div>
                    <div className="p-2 grid grid-cols-2 gap-1 bg-slate-950/50">
                      <button 
                        title="Set Available"
                        onClick={() => handleStatusChange(slot.id, 'AVAILABLE')}
                        className={`p-1.5 rounded flex justify-center items-center ${slot.status === 'AVAILABLE' ? 'bg-emerald-600 text-white' : 'text-slate-500 hover:bg-slate-800 hover:text-emerald-400'}`}
                      ><CheckCircle className="w-3.5 h-3.5"/></button>
                      <button 
                        title="Set Occupied"
                        onClick={() => handleStatusChange(slot.id, 'OCCUPIED')}
                        className={`p-1.5 rounded flex justify-center items-center ${slot.status === 'OCCUPIED' ? 'bg-slate-600 text-white' : 'text-slate-500 hover:bg-slate-800 hover:text-white'}`}
                      ><XCircle className="w-3.5 h-3.5"/></button>
                      <button 
                        title="Set Maintenance"
                        onClick={() => handleStatusChange(slot.id, 'MAINTENANCE')}
                        className={`p-1.5 rounded flex justify-center items-center col-span-2 ${slot.status === 'MAINTENANCE' ? 'bg-rose-600 text-white' : 'text-slate-500 hover:bg-slate-800 hover:text-rose-400'}`}
                      ><Wrench className="w-3.5 h-3.5"/></button>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-8 p-4 bg-amber-950/30 border border-amber-900/50 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                <p className="text-xs text-amber-200/70 leading-relaxed font-medium">
                  <strong>SYSTEM OVERRIDE ACTIVE:</strong> Changes made here bypass the AI Vision system and instantly reflect in the Consumer App and Authority Dashboard via the global DemoEngine state manager. Use only when AI sensors are down or for manual physical blocking.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
