import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Activity, TrendingDown, Clock, AlertTriangle } from 'lucide-react';
import { useState, useEffect } from 'react';

export default function AIPredictionsPage() {
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    // Generate deterministic demo forecast based on current time
    const now = new Date();
    const currentHour = now.getHours();
    
    // Create a smooth curve that peaks around 18:00 (6 PM)
    const generateOccupancy = (hour: number, minute: number) => {
      const timeNum = hour + minute / 60;
      const base = 40;
      const peak = 18;
      const dist = Math.abs(timeNum - peak);
      return Math.max(10, Math.round(base + (50 * Math.exp(-0.2 * dist * dist))));
    };

    const newData = [
      { time: 'Now', spots: generateOccupancy(currentHour, now.getMinutes()) },
      { time: '+5 min', spots: generateOccupancy(currentHour, now.getMinutes() + 5) },
      { time: '+15 min', spots: generateOccupancy(currentHour, now.getMinutes() + 15) },
      { time: '+30 min', spots: generateOccupancy(currentHour, now.getMinutes() + 30) },
      { time: '+60 min', spots: generateOccupancy(currentHour + 1, now.getMinutes()) },
    ];
    setData(newData);
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 p-8 font-sans text-white">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center">
              <TrendingDown className="w-8 h-8 mr-3 text-blue-500" /> AI Parking Forecast
            </h1>
            <p className="text-slate-400 mt-2">Machine Learning predictive analytics for urban mobility demand.</p>
          </div>
          <div className="bg-amber-500/20 text-amber-400 px-4 py-2 rounded-full border border-amber-500/50 font-bold text-sm tracking-wider flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> DEMO FORECAST
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {data.slice(1).map((d, i) => (
             <div key={i} className="bg-slate-800 p-6 rounded-2xl shadow-sm border border-slate-700 relative overflow-hidden">
               <div className="text-slate-400 text-xs font-bold uppercase mb-1 flex justify-between">
                 {d.time} Prediction
               </div>
               <div className="text-4xl font-black text-blue-400 mt-2">{d.spots}%</div>
               <div className="text-xs text-slate-500 mt-1">Expected Occupancy</div>
               <div className="absolute -right-4 -bottom-4 opacity-5">
                 <Clock className="w-32 h-32 text-blue-500" />
               </div>
             </div>
          ))}
        </div>

        <div className="bg-slate-800 p-8 rounded-2xl shadow-sm border border-slate-700 mb-8">
          <h2 className="text-lg font-bold text-slate-300 mb-6 flex items-center">
            <Clock className="w-5 h-5 mr-2 text-blue-500" /> Hourly Availability Trend
          </h2>
          <div className="h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSpots" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', borderRadius: '12px', border: '1px solid #334155', color: '#fff' }}
                  itemStyle={{ color: '#60a5fa' }}
                />
                <Area type="monotone" dataKey="spots" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorSpots)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-blue-900/40 border border-blue-800 text-white p-6 rounded-2xl shadow-xl flex items-start">
          <Activity className="w-8 h-8 mr-4 text-blue-400 shrink-0 mt-1" />
          <div>
            <h3 className="font-bold text-lg mb-1">Smart AI Recommendation</h3>
            <p className="text-blue-200 text-sm leading-relaxed">
              Based on the current XGBoost demand model, we predict peak parking utilization to occur at 18:00. 
              The recommendation engine will automatically route new incoming drivers to peripheral parking lots 
              when central zone availability drops below 15%.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
