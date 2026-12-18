import { useState, useEffect } from 'react';
import { Calendar, MapPin, Search, CheckCircle2, XCircle, Navigation2, QrCode, AlertTriangle } from 'lucide-react';
import { getBookings, cancelBooking, type BookingRecord } from '../services/BookingStorage';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function BookingsPage() {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<'ACTIVE' | 'UPCOMING' | 'COMPLETED' | 'CANCELLED'>('ACTIVE');
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [search, setSearch] = useState('');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const reloadBookings = () => {
    setBookings(getBookings());
  };

  useEffect(() => {
    if (isAuthenticated) {
      reloadBookings();
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const handleConfirmCancel = (id: string) => {
    cancelBooking(id);
    setCancellingId(null);
    reloadBookings();
  };

  const filteredBookings = bookings.filter(b => {
    if (activeTab === 'ACTIVE' && b.status !== 'Active') return false;
    if (activeTab === 'UPCOMING' && b.status !== 'Active') return false;
    if (activeTab === 'COMPLETED' && b.status !== 'Completed') return false;
    if (activeTab === 'CANCELLED' && b.status !== 'Cancelled') return false;

    if (search && !b.lotName.toLowerCase().includes(search.toLowerCase()) && !b.id.toLowerCase().includes(search.toLowerCase())) return false;
    
    return true;
  });

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
              <Calendar className="w-6 h-6 text-blue-500" /> My Bookings
            </h1>
            <p className="text-slate-400 text-sm">Manage your active parking sessions and view reservation history.</p>
          </div>
          
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text" 
              placeholder="Search ID or location..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg pl-9 pr-4 py-2 text-sm focus:border-blue-500 outline-none"
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b border-slate-800 pb-px overflow-x-auto custom-scrollbar">
          {['ACTIVE', 'UPCOMING', 'COMPLETED', 'CANCELLED'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={`px-4 py-2 text-sm font-bold whitespace-nowrap transition-colors relative ${activeTab === tab ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
            >
              {tab}
              {activeTab === tab && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500 rounded-t-full"></div>
              )}
            </button>
          ))}
        </div>

        {/* Booking Cards */}
        <div className="space-y-4">
          {filteredBookings.length === 0 ? (
            <div className="py-16 text-center border-2 border-dashed border-slate-800 rounded-2xl bg-slate-900/50">
              <Calendar className="w-12 h-12 text-slate-700 mx-auto mb-3" />
              <p className="text-slate-400 font-medium">No {activeTab.toLowerCase()} bookings found.</p>
              {activeTab === 'ACTIVE' && (
                <Link to="/driver" className="inline-block mt-4 bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-bold text-sm transition-colors">
                  Find Parking
                </Link>
              )}
            </div>
          ) : (
            filteredBookings.map(b => (
              <div key={b.id} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden hover:border-slate-700 transition-colors flex flex-col md:flex-row group">
                
                {/* Left QR / Status Code section */}
                <div className={`p-6 flex flex-col items-center justify-center shrink-0 border-b md:border-b-0 md:border-r border-slate-800 md:w-48 ${b.status === 'Active' ? 'bg-blue-950/30' : 'bg-slate-950/50'}`}>
                  {b.status === 'Active' ? (
                    <>
                      <div className="w-20 h-20 bg-white rounded-lg flex items-center justify-center p-2 mb-3 shadow-[0_0_15px_rgba(37,99,235,0.2)]">
                        <QrCode className="w-full h-full text-slate-900" />
                      </div>
                      <p className="text-[10px] uppercase font-bold tracking-widest text-blue-400">Gate Pass</p>
                    </>
                  ) : b.status === 'Completed' ? (
                    <>
                      <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mb-3">
                        <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                      </div>
                      <p className="text-xs font-bold text-emerald-500">Completed</p>
                    </>
                  ) : (
                    <>
                      <div className="w-12 h-12 rounded-full bg-rose-500/10 flex items-center justify-center mb-3">
                        <XCircle className="w-6 h-6 text-rose-500" />
                      </div>
                      <p className="text-xs font-bold text-rose-500">Cancelled</p>
                    </>
                  )}
                  <p className="text-[9px] text-slate-500 mt-1 font-mono">{b.id}</p>
                </div>
                
                {/* Right Details Section */}
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-bold text-white flex items-center gap-2">
                        {b.lotName}
                        {b.status === 'Active' && <span className="bg-blue-600 text-white text-[9px] px-2 py-0.5 rounded uppercase tracking-wider animate-pulse">Live</span>}
                      </h3>
                      <p className="text-slate-400 text-sm flex items-center gap-1 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-blue-400" /> Slot: <strong className="text-white bg-slate-800 px-1.5 rounded ml-1">{b.slotNumber}</strong>
                        {b.vehicleNumber && <span className="ml-2 text-xs text-slate-400">({b.vehicleNumber})</span>}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-white">₹{b.amount.toFixed(2)}</p>
                      <p className="text-[10px] text-slate-400">Pre-paid</p>
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap gap-4 md:gap-8 mt-auto pt-4 border-t border-slate-800">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-500 mb-0.5">Date</p>
                      <p className="text-sm font-semibold text-slate-200">{new Date(b.date).toLocaleDateString()}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-500 mb-0.5">Entry Time</p>
                      <p className="text-sm font-semibold text-slate-200">{new Date(b.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-slate-500 mb-0.5">Duration</p>
                      <p className="text-sm font-semibold text-slate-200">{b.durationHours} Hours</p>
                    </div>
                  </div>
                  
                  {b.status === 'Active' && (
                    <div className="mt-4 flex gap-3">
                      <Link 
                        to={`/driver?lotId=${b.lotId}&bookingId=${b.id}`}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2 rounded-lg text-sm flex items-center justify-center gap-2 transition-colors"
                      >
                        <Navigation2 className="w-4 h-4 fill-current" /> NAVIGATE TO SLOT
                      </Link>
                      <button 
                        onClick={() => setCancellingId(b.id)}
                        className="px-4 bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 font-bold py-2 rounded-lg text-sm transition-colors border border-rose-800/60"
                      >
                        CANCEL BOOKING
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Cancel Confirmation Modal */}
      {cancellingId && (
        <div className="fixed inset-0 z-[3000] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full text-center flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Cancel this booking?</h3>
              <p className="text-xs text-slate-400 mt-1">Your slot will be released back to available slots immediately.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 w-full pt-2">
              <button
                onClick={() => setCancellingId(null)}
                className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2.5 rounded-xl text-xs border border-slate-700 transition-colors"
              >
                KEEP BOOKING
              </button>
              <button
                onClick={() => handleConfirmCancel(cancellingId)}
                className="w-full bg-rose-600 hover:bg-rose-500 text-white font-extrabold py-2.5 rounded-xl text-xs transition-colors"
              >
                CANCEL BOOKING
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
