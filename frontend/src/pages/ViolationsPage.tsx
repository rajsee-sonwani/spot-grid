import { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, Clock, MapPin, Search } from 'lucide-react';
import { demoEngine } from '../services/DemoEngine';
import type { AIViolation } from '../types';

export default function ViolationsPage() {
  const [violations, setViolations] = useState<AIViolation[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const unsubscribe = demoEngine.subscribe((_, __, vios) => {
      if (vios) setViolations(vios);
    });
    return () => unsubscribe();
  }, []);

  const filtered = violations.filter(v => 
    v.vehiclePlate.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    v.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 max-w-7xl mx-auto font-sans bg-slate-50 min-h-screen">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-800 mb-2">Smart Curb Management</h1>
          <p className="text-slate-500">AI-powered illegal parking and obstruction detection</p>
        </div>
        
        <div className="relative w-64">
          <Search className="w-5 h-5 absolute left-3 top-2.5 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search plate, city, violation..." 
            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Time</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Location</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Violation Type</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Vehicle Plate</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">AI Confidence</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.map((vio) => (
              <tr key={vio.id} className="hover:bg-slate-50 transition-colors animate-in fade-in">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Clock className="w-4 h-4 text-slate-400" />
                    {new Date(vio.timestamp).toLocaleTimeString()}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-col">
                    <span className="font-semibold text-slate-700">{vio.location}</span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {vio.city}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    <AlertTriangle className="w-3 h-3" />
                    {vio.type.replace('_', ' ')}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-1 rounded border border-slate-200">
                    {vio.vehiclePlate}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <div className="w-full bg-slate-200 rounded-full h-2 max-w-[100px]">
                      <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${vio.confidence}%` }}></div>
                    </div>
                    <span className="text-xs font-bold text-slate-600">{vio.confidence}%</span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex gap-2">
                    <button className="px-3 py-1.5 bg-blue-50 text-blue-600 font-semibold text-xs rounded border border-blue-100 hover:bg-blue-100">Issue E-Challan</button>
                    <button className="px-3 py-1.5 bg-slate-50 text-slate-600 font-semibold text-xs rounded border border-slate-200 hover:bg-slate-100">Dismiss</button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    <CheckCircle className="w-12 h-12 text-emerald-500" />
                    <p className="font-bold text-slate-800 text-lg">✓ No active violations.</p>
                    <p className="text-sm text-slate-500 font-semibold bg-slate-100 px-3 py-1 rounded-full border border-slate-200 mt-2">Source: Spot Grid Vision V1</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
