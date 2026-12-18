import { useState, useEffect, useMemo } from 'react';
import { demoEngine } from '../services/DemoEngine';
import { citiesData } from '../data/citiesData';
import type { CityName, ParkingLot } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  Area, Line, ComposedChart
} from 'recharts';
import { Car, MapPin, Zap, Activity, ChevronDown, CheckCircle2, Building2, AlertTriangle, Video, DollarSign, Clock, LayoutDashboard } from 'lucide-react';
import DataBadge from '../components/DataBadge';
import { MapContainer, TileLayer, Popup, CircleMarker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { calculateConsensus, seedDemoCommunityReports, getCommunityReports } from '../services/CommunityStorage';

export default function CityDashboard() {
  const [activeCity, setActiveCity] = useState<CityName | 'INDIA'>('Vadodara');
  const [selectedFacility, setSelectedFacility] = useState<ParkingLot | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());
  const [lots, setLots] = useState<ParkingLot[]>([]);

  useEffect(() => {
    seedDemoCommunityReports();
    const timer = setInterval(() => setCurrentTime(new Date().toLocaleTimeString()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const unsubscribe = demoEngine.subscribe((newLots) => {
      setLots(newLots);
      if (selectedFacility) {
        const updated = newLots.find(l => l.id === selectedFacility.id);
        if (updated) setSelectedFacility(updated);
      }
    });
    return () => unsubscribe();
  }, [selectedFacility]);

  const filteredLots = useMemo(() => {
    const baseLots = activeCity === 'INDIA' ? lots : lots.filter(l => l.city === activeCity);
    return baseLots.map(lot => ({
      ...lot,
      communityConsensus: calculateConsensus(lot.id)
    }));
  }, [lots, activeCity]);

  // KPIs
  const totalParking = filteredLots.reduce((acc, lot) => acc + lot.totalSlots, 0);
  const totalOccupied = filteredLots.reduce((acc, lot) => acc + lot.occupiedSlots, 0);
  const totalAvailable = filteredLots.reduce((acc, lot) => acc + lot.availableSlots, 0);
  const totalRevenue = filteredLots.reduce((acc, lot) => acc + (lot.occupiedSlots * lot.pricePerHour), 0);
  const occupancyPercent = totalParking > 0 ? Math.round((totalOccupied / totalParking) * 100) : 0;
  
  // Deterministic Mock Data (No Math.random)
  const activeViolations = filteredLots.length * 2 + 3; // deterministic based on length
  const aiDetections = totalOccupied + activeViolations * 14;

  // Community Signal Stats
  const communityReports = getCommunityReports();
  const recentReports = communityReports.filter(r => (new Date().getTime() - new Date(r.timestamp).getTime()) < 24 * 60 * 60 * 1000);
  const conflictingLots = filteredLots.filter(l => l.communityConsensus && l.communityConsensus.status !== 'AVAILABLE' && l.availableSlots > 0).length;


  // Trend Data for 24h
  const trendData = useMemo(() => {
    const currentHour = new Date().getHours();
    return Array.from({ length: 12 }).map((_, i) => {
      const h = (currentHour + i) % 24;
      const baseOcc = Math.max(20, Math.floor(40 + Math.sin((h - 8) * Math.PI / 12) * 50));
      return {
        time: `${h}:00`,
        occupancy: baseOcc,
        predicted: baseOcc + (i > 0 ? Math.floor(Math.sin(i) * 5) : 0),
        confidence: [baseOcc - 5, baseOcc + 15] // band
      };
    });
  }, [activeCity]);

  // Revenue Trend
  const revTrendData = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => ({
      day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
      revenue: 15000 + (Math.sin(i * 1.5) * 5000)
    }));
  }, [activeCity]);

  return (
    <div className="flex-1 bg-slate-950 font-sans text-slate-50 overflow-y-auto">
      {/* Top Strip */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 sticky top-0 z-40">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Building2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white uppercase">National Mobility Command</h1>
              <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                <span className="flex items-center gap-1 text-emerald-400"><div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div> SYSTEM ONLINE</span>
                <span>•</span>
                <span>{currentTime}</span>
              </div>
            </div>
          </div>

          <div className="relative group z-50">
            <button className="flex items-center gap-2 bg-slate-950 border border-slate-700 px-4 py-2 rounded-lg font-bold text-white hover:border-slate-500 transition-colors">
              <MapPin className="w-4 h-4 text-blue-500" />
              {activeCity === 'INDIA' ? 'National Overview' : citiesData[activeCity].name}
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>
            <div className="absolute top-full right-0 mt-2 w-56 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all p-2">
              <div onClick={() => setActiveCity('INDIA')} className={`px-3 py-2 rounded-lg cursor-pointer flex items-center justify-between text-sm ${activeCity === 'INDIA' ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>
                National Overview {activeCity === 'INDIA' && <CheckCircle2 className="w-4 h-4" />}
              </div>
              <div className="my-1 border-t border-slate-700"></div>
              {(Object.keys(citiesData) as CityName[]).map(city => (
                <div key={city} onClick={() => {setActiveCity(city); setSelectedFacility(null);}} className={`px-3 py-2 rounded-lg cursor-pointer flex items-center justify-between text-sm ${activeCity === city ? 'bg-blue-600 text-white font-bold' : 'text-slate-300 hover:bg-slate-700'}`}>
                  {city} {activeCity === city && <CheckCircle2 className="w-4 h-4" />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1600px] mx-auto p-4 md:p-6 flex flex-col gap-6">
        {/* Community Signal Strip */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center border border-cyan-500/20">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-white font-bold tracking-wide">COMMUNITY SIGNAL</h3>
              <p className="text-slate-400 text-sm">{recentReports.length} reports received in the last 24h</p>
            </div>
          </div>
          <div className="flex gap-4">
            <div className="bg-slate-950 px-4 py-2 rounded-lg border border-slate-800 text-center">
              <p className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Facilities Affected</p>
              <p className="text-xl font-black text-white">{new Set(recentReports.map(r => r.facilityId)).size}</p>
            </div>
            <div className={`px-4 py-2 rounded-lg border text-center ${conflictingLots > 0 ? 'bg-amber-500/10 border-amber-500/30' : 'bg-slate-950 border-slate-800'}`}>
              <p className={`text-[10px] uppercase font-bold tracking-wider ${conflictingLots > 0 ? 'text-amber-500' : 'text-slate-500'}`}>Requires Verification</p>
              <p className={`text-xl font-black ${conflictingLots > 0 ? 'text-amber-400' : 'text-white'}`}>
                {conflictingLots > 0 ? `⚠ ${conflictingLots}` : '0'}
              </p>
            </div>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
          <KpiCard title="TOTAL CAPACITY" value={totalParking} icon={<LayoutDashboard />} />
          <KpiCard title="AVAILABLE" value={totalAvailable} valueColor="text-emerald-400" icon={<CheckCircle2 />} badge="LIVE AI" />
          <KpiCard title="OCCUPIED" value={totalOccupied} valueColor="text-rose-400" icon={<Car />} badge="LIVE AI" />
          <KpiCard title="OCCUPANCY %" value={`${occupancyPercent}%`} icon={<Activity />} />
          <KpiCard title="VIOLATIONS" value={activeViolations} valueColor="text-orange-400" icon={<AlertTriangle />} badge="VISION" />
          <KpiCard title="AI DETECTIONS" value={aiDetections} icon={<Video />} badge="VISION" />
          <KpiCard title="AVG DURATION" value="2.4 Hrs" icon={<Clock />} />
          <KpiCard title="EST. REVENUE" value={`₹${totalRevenue}`} valueColor="text-purple-400" icon={<DollarSign />} />
        </div>

        {/* Main 3-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Col: Live Map (Span 5) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col h-[500px]">
              <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
                <h3 className="font-bold text-white flex items-center gap-2"><MapPin className="w-5 h-5 text-blue-500"/> Live City Map</h3>
                <DataBadge type="LIVE AI" />
              </div>
              <div className="flex-1 relative z-0">
                <MapContainer 
                  center={activeCity === 'INDIA' ? [22.0, 78.0] : [citiesData[activeCity].lat, citiesData[activeCity].lng]} 
                  zoom={activeCity === 'INDIA' ? 5 : 12} 
                  style={{ height: '100%', width: '100%' }}
                  zoomControl={false}
                  key={activeCity} // force re-render on city change
                >
                  <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
                  {filteredLots.map(lot => {
                    const occPct = (lot.occupiedSlots / lot.totalSlots) * 100;
                    const hasCommunityConflict = lot.communityConsensus && lot.communityConsensus.status !== 'AVAILABLE' && lot.availableSlots > 0;
                    const color = hasCommunityConflict ? '#06b6d4' : (occPct > 90 ? '#ef4444' : occPct > 70 ? '#eab308' : '#10b981');
                    
                    return (
                      <CircleMarker 
                        key={lot.id} 
                        center={[lot.lat, lot.lng]} 
                        radius={hasCommunityConflict ? 10 : 8} 
                        pathOptions={{ 
                          color: hasCommunityConflict ? '#0891b2' : color, 
                          fillColor: color, 
                          fillOpacity: 0.6,
                          weight: hasCommunityConflict ? 3 : 1
                        }}
                        eventHandlers={{ click: () => setSelectedFacility(lot) }}
                      >
                        <Popup className="custom-popup">
                          <div className="p-1">
                            <strong className="block text-slate-900 mb-1">{lot.name}</strong>
                            <div className="text-xs text-slate-700">Occupancy: {Math.round(occPct)}%</div>
                          </div>
                        </Popup>
                      </CircleMarker>
                    );
                  })}
                </MapContainer>
              </div>
            </div>

            {/* AI Insights Feed */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4">
              <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
                <Zap className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-white">City Intelligence Feed</h3>
              </div>
              <div className="flex flex-col gap-3">
                {conflictingLots > 0 && (
                  <InsightAlert type="WARNING" title="COMMUNITY SIGNAL" desc={`${conflictingLots} facilities require verification. AI capacity estimates contradict recent user reports.`} />
                )}
                <InsightAlert type="WARNING" title="HIGH DEMAND" desc={`${activeCity === 'INDIA' ? 'Mumbai' : activeCity} Central expected to reach 91% occupancy at 18:30.`} />
                <InsightAlert type="SUCCESS" title="TRAFFIC DIVERSION" desc="AI routing 18% of incoming vehicles to peripheral facilities. Congestion -14%." />
                <InsightAlert type="ERROR" title="VIOLATION SPIKE" desc={`12 parking violations detected by Vision V1 near ${activeCity} main gate. Confidence: 94%.`} />
              </div>
            </div>
          </div>

          {/* Middle Col: Charts (Span 4) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-white flex items-center gap-2"><Activity className="w-5 h-5 text-purple-500" /> AI Demand Forecast</h3>
                <DataBadge type="AI FORECAST" />
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={trendData}>
                    <defs>
                      <linearGradient id="colorOcc2" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#a855f7" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#a855f7" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                    <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} domain={[0, 100]} />
                    <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px' }} />
                    <Area type="monotone" dataKey="confidence" stroke="none" fill="#334155" fillOpacity={0.3} />
                    <Area type="monotone" dataKey="occupancy" stroke="#a855f7" strokeWidth={3} fill="url(#colorOcc2)" />
                    <Line type="monotone" dataKey="predicted" stroke="#3b82f6" strokeWidth={2} strokeDasharray="5 5" dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-between mt-4 text-xs font-bold text-slate-400 px-4">
                <span className="flex items-center gap-1"><div className="w-2 h-2 bg-purple-500 rounded-full"></div> Current</span>
                <span className="flex items-center gap-1"><div className="w-2 h-2 bg-blue-500 rounded-full"></div> Predicted</span>
                <span className="flex items-center gap-1"><div className="w-2 h-2 bg-slate-600 rounded-full"></div> 95% Confidence Band</span>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-white flex items-center gap-2"><DollarSign className="w-5 h-5 text-emerald-500" /> Revenue Analytics</h3>
              </div>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revTrendData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 10}} />
                    <RechartsTooltip cursor={{fill: '#1e293b'}} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px' }} />
                    <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Right Col: Facility / Network (Span 3) */}
          <div className="lg:col-span-3 flex flex-col gap-6">
            {selectedFacility ? (
              <div className="bg-slate-900 border border-blue-900 rounded-2xl p-5 shadow-[0_0_30px_rgba(37,99,235,0.15)] relative overflow-hidden flex flex-col">
                <div className="absolute top-0 left-0 w-full h-1 bg-blue-500"></div>
                <div className="flex justify-between items-start mb-4 relative z-10">
                  <h3 className="font-black text-white text-lg leading-tight">{selectedFacility.name}</h3>
                  <button onClick={() => setSelectedFacility(null)} className="text-slate-500 hover:text-white">✕</button>
                </div>
                
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Occupancy</span>
                    <p className="text-xl font-black text-white">{Math.round((selectedFacility.occupiedSlots/selectedFacility.totalSlots)*100)}%</p>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Available</span>
                    <p className="text-xl font-black text-emerald-400">{selectedFacility.availableSlots}</p>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500">AI Cameras</span>
                    <p className="text-lg font-black text-blue-400">ONLINE</p>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <span className="text-[10px] uppercase font-bold text-slate-500">Violations</span>
                    <p className="text-lg font-black text-rose-400">{selectedFacility.id === 'vad_1' ? '2' : '0'}</p>
                  </div>
                </div>

                <div className="mt-auto">
                  <button className="w-full bg-blue-600/20 text-blue-400 border border-blue-600/50 py-3 rounded-xl font-bold text-sm hover:bg-blue-600/40 transition-colors">
                    View Camera Feed
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col h-[350px]">
                <h3 className="font-bold text-white mb-4">City Parking Network</h3>
                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                  <div className="flex flex-col gap-2">
                    {filteredLots.map(lot => {
                      const occ = Math.round((lot.occupiedSlots/lot.totalSlots)*100);
                      const color = occ > 90 ? 'text-rose-400' : occ > 70 ? 'text-amber-400' : 'text-emerald-400';
                      return (
                        <div key={lot.id} onClick={() => setSelectedFacility(lot)} className="bg-slate-950 p-3 rounded-xl border border-slate-800 hover:border-slate-600 cursor-pointer transition-colors flex justify-between items-center">
                          <div className="truncate pr-2">
                            <p className="text-sm font-bold text-white truncate">{lot.name}</p>
                            <p className="text-[10px] text-slate-500 font-bold uppercase">{lot.city}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className={`text-sm font-black ${color}`}>{occ}%</p>
                            <p className="text-[10px] text-slate-500 font-bold uppercase">{lot.availableSlots} free</p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}
            
            {/* Violations Table Mini */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex-1 flex flex-col">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-white flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-rose-500"/> Active Violations</h3>
              </div>
              <div className="flex flex-col gap-2">
                {['GJ06 AB 1234 - No Parking Zone', 'MH01 CD 5678 - Blocking Exit', 'GJ06 XY 9999 - Overstay (3hrs)'].map((v, i) => (
                  <div key={i} className="flex items-center gap-3 bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                    <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                    <p className="text-xs font-mono text-slate-300">{v}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, icon, valueColor = "text-white", badge }: any) {
  return (
    <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-col justify-between hover:border-slate-700 transition-colors">
      <div className="flex justify-between items-start mb-2">
        <div className="text-slate-400">
          {icon}
        </div>
        {badge && <DataBadge type={badge as any} />}
      </div>
      <div>
        <h3 className={`text-2xl font-black ${valueColor} mb-1`}>{value}</h3>
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{title}</p>
      </div>
    </div>
  );
}

function InsightAlert({ type, title, desc }: any) {
  const colors = {
    WARNING: 'border-amber-500/30 bg-amber-500/10 text-amber-500',
    SUCCESS: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500',
    ERROR: 'border-rose-500/30 bg-rose-500/10 text-rose-500',
  };
  const colorClass = colors[type as keyof typeof colors];
  
  return (
    <div className={`p-4 rounded-xl border ${colorClass}`}>
      <h4 className="text-xs font-black uppercase tracking-wider mb-1">{title}</h4>
      <p className="text-sm opacity-90">{desc}</p>
    </div>
  );
}
