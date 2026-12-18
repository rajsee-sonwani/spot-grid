import { useEffect, useState } from 'react';
import { getBookings, seedDemoHistory, type BookingRecord } from '../services/BookingStorage';
import { getCommunityReports, seedDemoCommunityReports } from '../services/CommunityStorage';
import type { CommunityReport } from '../types';
import { Clock, CheckCircle2, History, ChevronRight, MapPin, XCircle, ShieldCheck, ThumbsUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { initialLots } from '../data/demoData';

export default function HistoryPage() {
  const [activeTab, setActiveTab] = useState<'BOOKINGS' | 'REPORTS'>('BOOKINGS');
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'>('ALL');

  useEffect(() => {
    seedDemoHistory();
    seedDemoCommunityReports();
    setBookings(getBookings());
    setReports(getCommunityReports());
  }, []);

  const filteredBookings = bookings.filter(b => {
    if (filter === 'ALL') return true;
    return b.status.toUpperCase() === filter;
  });

  const totalSpent = bookings.reduce((sum, b) => sum + b.amount, 0);

  return (
    <div className="flex-1 flex flex-col bg-[#050B14] text-slate-50 overflow-y-auto">
      <div className="max-w-5xl w-full mx-auto p-6 md:p-12">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <h1 className="text-4xl font-black text-white flex items-center gap-4 mb-2">
              <History className="w-10 h-10 text-blue-500" />
              SPOT GRID HISTORY
            </h1>
            <p className="text-slate-400">View and manage your past parking sessions and transactions.</p>
          </div>
          
          <div className="flex items-center gap-6 bg-slate-900/50 p-4 rounded-2xl border border-slate-800">
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1">Total Sessions</p>
              <p className="text-2xl font-black text-white">{bookings.length}</p>
            </div>
            <div className="w-px h-10 bg-slate-800"></div>
            <div>
              <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-1">Total Spent</p>
              <p className="text-2xl font-black text-emerald-400">₹{totalSpent}</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-slate-800/50 pb-4">
          <button
            onClick={() => setActiveTab('BOOKINGS')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'BOOKINGS' ? 'bg-blue-600 text-white' : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-slate-800'}`}
          >
            <History className="w-4 h-4" /> My Bookings
          </button>
          <button
            onClick={() => setActiveTab('REPORTS')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'REPORTS' ? 'bg-blue-600 text-white' : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-slate-800'}`}
          >
            <ShieldCheck className="w-4 h-4" /> My Reports
          </button>
        </div>

        {activeTab === 'BOOKINGS' && (
          <>
            {/* Filters */}
            <div className="flex gap-2 mb-8">
              {(['ALL', 'ACTIVE', 'COMPLETED', 'CANCELLED'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${filter === f ? 'bg-blue-600 text-white' : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-slate-800'}`}
                >
                  {f}
                </button>
              ))}
            </div>

        {/* List */}
        <div className="flex flex-col gap-4">
          {filteredBookings.length === 0 ? (
            <div className="text-center py-20 bg-slate-900/20 rounded-3xl border border-slate-800/50 border-dashed">
              <History className="w-12 h-12 text-slate-700 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-slate-500">No History Found</h3>
              <p className="text-slate-600 mt-2">You haven't made any bookings in this category.</p>
            </div>
          ) : (
            filteredBookings.map(booking => (
              <div key={booking.id} className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-slate-700 transition-colors group">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    booking.status === 'Active' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
                    booking.status === 'Completed' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' :
                    'bg-slate-800 text-slate-500'
                  }`}>
                    {booking.status === 'Active' ? <Clock className="w-6 h-6" /> :
                     booking.status === 'Completed' ? <CheckCircle2 className="w-6 h-6" /> :
                     <XCircle className="w-6 h-6" />}
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-white mb-1 group-hover:text-blue-400 transition-colors">{booking.lotName}</h3>
                    <div className="flex items-center gap-4 text-sm text-slate-400">
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> Slot {booking.slotNumber}</span>
                      <span>•</span>
                      <span>{new Date(booking.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between md:justify-end gap-8 w-full md:w-auto border-t md:border-t-0 border-slate-800 pt-4 md:pt-0">
                  <div className="text-left md:text-right">
                    <p className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-1">Amount</p>
                    <p className="text-lg font-black text-white">₹{booking.amount}</p>
                  </div>
                  
                  <Link to={`/driver?lotId=${booking.lotId}&bookingId=${booking.id}`} className="flex items-center gap-2 text-blue-400 hover:text-blue-300 font-bold text-sm bg-blue-500/10 px-4 py-2 rounded-lg transition-colors">
                    View Details <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
        </>
        )}

        {activeTab === 'REPORTS' && (
          <div className="flex flex-col gap-4">
            {reports.length === 0 ? (
              <div className="text-center py-20 bg-slate-900/20 rounded-3xl border border-slate-800/50 border-dashed">
                <ShieldCheck className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-slate-500">No Reports Found</h3>
                <p className="text-slate-600 mt-2">You haven't submitted any parking status reports yet.</p>
              </div>
            ) : (
              reports.map(report => {
                const lot = initialLots.find(l => l.id === report.facilityId);
                const statusColor = 
                  report.status === 'FULL' || report.status === 'CLOSED' ? 'text-rose-400 bg-rose-500/10 border-rose-500/20' :
                  report.status === 'ALMOST_FULL' ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' :
                  'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';

                return (
                  <div key={report.id} className="bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-800 p-6 flex flex-col md:flex-row justify-between gap-6 hover:border-slate-700 transition-colors">
                    <div className="flex items-start gap-4">
                      <div className={`px-3 py-1.5 rounded-lg border font-black text-xs uppercase tracking-wider shrink-0 ${statusColor}`}>
                        {report.status.replace('_', ' ')}
                      </div>
                      <div>
                        <h3 className="text-lg font-black text-white mb-1">{lot ? lot.name : 'Unknown Facility'}</h3>
                        <div className="flex items-center gap-3 text-sm text-slate-400 mb-2">
                          <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> Reported from Location</span>
                          <span>•</span>
                          <span>{new Date(report.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        {report.comment && (
                          <p className="text-sm text-slate-300 italic border-l-2 border-slate-700 pl-3">"{report.comment}"</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex flex-col md:items-end gap-2 border-t md:border-t-0 border-slate-800 pt-4 md:pt-0">
                      <div className="flex items-center gap-2 text-cyan-400 bg-cyan-950/30 px-3 py-1.5 rounded-lg border border-cyan-900/50">
                        <ThumbsUp className="w-4 h-4" /> 
                        <span className="text-xs font-bold uppercase tracking-wider">Confirmed by {report.confirmations} users</span>
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-500 bg-emerald-950/30 px-2 py-1 rounded border border-emerald-900/50">
                        Status: VERIFIED
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
        
      </div>
    </div>
  );
}
