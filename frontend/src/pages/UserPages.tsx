import { useState, useEffect } from 'react';
import { User, Settings, HelpCircle, Bookmark, ShieldCheck, MapPin, AlertTriangle, Bell, Plus, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getPreferences, savePreferences, getSavedParking, toggleSavedParking, getNotifications } from '../services/UserStorage';
import type { UserPreferences, NotificationItem } from '../types';
import { Link, Navigate } from 'react-router-dom';
import { citiesData } from '../data/citiesData';

export function ProfilePage() {
  const { user, isAuthenticated } = useAuth();
  
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 md:p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
          <User className="w-6 h-6 text-blue-500" /> My Profile
        </h1>
        
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 mb-6 flex flex-col md:flex-row items-center md:items-start gap-6">
          <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-slate-800 shrink-0">
            {user?.avatar ? <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" /> : <User className="w-full h-full p-4 text-slate-500 bg-slate-800" />}
          </div>
          <div className="text-center md:text-left flex-1">
            <h2 className="text-2xl font-bold text-white">{user?.name}</h2>
            <p className="text-slate-400 mb-4">{user?.email}</p>
            <div className="flex flex-wrap gap-3 justify-center md:justify-start">
              <span className="bg-emerald-600/20 text-emerald-400 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border border-emerald-500/20 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                {user?.role} ACCOUNT
              </span>
              <span className="bg-slate-800 text-slate-300 px-3 py-1 rounded-full text-xs font-bold border border-slate-700">
                Member since {new Date(user?.createdAt || Date.now()).getFullYear()}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider text-slate-400">Account Stats</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <span className="text-slate-300">Total Bookings</span>
                <span className="text-white font-bold text-lg">14</span>
              </div>
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <span className="text-slate-300">Community Reports</span>
                <span className="text-emerald-400 font-bold text-lg">3</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-300">Reward Points</span>
                <span className="text-amber-400 font-bold text-lg flex items-center gap-1">450 <ShieldCheck className="w-4 h-4"/></span>
              </div>
            </div>
          </div>
          
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
             <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-wider text-slate-400">Security & Privacy Isolation</h3>
             <div className="space-y-3 text-xs text-slate-400">
               <div className="flex items-center gap-2 text-emerald-400 font-semibold bg-emerald-950/40 p-2.5 rounded-xl border border-emerald-900/50">
                 <ShieldCheck className="w-4 h-4 shrink-0" />
                 <span>Customer Data Protected & Encrypted</span>
               </div>
               <div className="flex items-center gap-2 text-blue-400 font-semibold bg-blue-950/40 p-2.5 rounded-xl border border-blue-900/50">
                 <ShieldCheck className="w-4 h-4 shrink-0" />
                 <span>CCTV & RTSP Feeds Strictly Isolated</span>
               </div>
               <div className="flex items-center gap-2 text-purple-400 font-semibold bg-purple-950/40 p-2.5 rounded-xl border border-purple-900/50">
                 <ShieldCheck className="w-4 h-4 shrink-0" />
                 <span>AI Operations Console Restricted</span>
               </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { isAuthenticated } = useAuth();
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      setPrefs(getPreferences());
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!prefs) return null;

  const updatePref = (key: keyof UserPreferences, value: any) => {
    const newPrefs = { ...prefs, [key]: value };
    setPrefs(newPrefs);
    savePreferences(newPrefs);
  };

  const updateNotif = (key: keyof UserPreferences['notifications'], value: boolean) => {
    const newPrefs = { ...prefs, notifications: { ...prefs.notifications, [key]: value } };
    setPrefs(newPrefs);
    savePreferences(newPrefs);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 md:p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
          <Settings className="w-6 h-6 text-blue-500" /> Account Settings
        </h1>
        
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/50">
              <h3 className="font-bold text-white">General Preferences</h3>
            </div>
            <div className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-bold text-slate-400 mb-2">Default City</label>
                <select 
                  value={prefs.defaultCity}
                  onChange={(e) => updatePref('defaultCity', e.target.value)}
                  className="w-full max-w-sm bg-slate-950 border border-slate-800 text-white rounded-lg px-4 py-2 focus:border-blue-500 outline-none text-sm"
                >
                  {Object.values(citiesData).map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
                <div>
                  <p className="text-white font-bold text-sm">Prioritize EV Charging</p>
                  <p className="text-xs text-slate-400">Show EV lots first in search</p>
                </div>
                <input type="checkbox" checked={prefs.evPreference} onChange={e => updatePref('evPreference', e.target.checked)} className="w-5 h-5 accent-blue-500 rounded bg-slate-800 border-slate-700" />
              </div>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-white font-bold text-sm">Accessibility Needs</p>
                  <p className="text-xs text-slate-400">Highlight lots with wheelchair access</p>
                </div>
                <input type="checkbox" checked={prefs.accessibilityPreference} onChange={e => updatePref('accessibilityPreference', e.target.checked)} className="w-5 h-5 accent-blue-500 rounded bg-slate-800 border-slate-700" />
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/50">
              <h3 className="font-bold text-white">Notification Preferences</h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
                <p className="text-slate-300 font-medium text-sm">Booking Alerts & Receipts</p>
                <input type="checkbox" checked={prefs.notifications.bookingAlerts} onChange={e => updateNotif('bookingAlerts', e.target.checked)} className="w-5 h-5 accent-blue-500" />
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
                <p className="text-slate-300 font-medium text-sm">Parking Availability Alerts</p>
                <input type="checkbox" checked={prefs.notifications.parkingAlerts} onChange={e => updateNotif('parkingAlerts', e.target.checked)} className="w-5 h-5 accent-blue-500" />
              </div>
              <div className="flex items-center justify-between py-2 border-b border-slate-800/50">
                <p className="text-slate-300 font-medium text-sm">Community Reports Updates</p>
                <input type="checkbox" checked={prefs.notifications.communityAlerts} onChange={e => updateNotif('communityAlerts', e.target.checked)} className="w-5 h-5 accent-blue-500" />
              </div>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/50">
              <h3 className="font-bold text-white">CCTV & Privacy Isolation Policy</h3>
            </div>
            <div className="p-6 space-y-3 text-xs text-slate-300">
              <p className="leading-relaxed text-slate-400">
                Spot Grid is built with strict privacy-by-design principles. Customer accounts only receive sanitized parking availability telemetry.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-emerald-400 font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> Customer Data Protected
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-blue-400 font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> CCTV Streams Isolated
                </div>
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-purple-400 font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> AI Console Restricted
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SavedParkingPage() {
  const { isAuthenticated } = useAuth();
  const [lots, setLots] = useState<any[]>([]);

  useEffect(() => {
    if (isAuthenticated) {
      const savedIds = getSavedParking();
      import('../services/DemoEngine').then(mod => {
        const allLots = mod.demoEngine.getAllLots();
        setLots(allLots.filter(l => savedIds.includes(l.id)));
      });
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const handleRemove = (id: string) => {
    toggleSavedParking(id);
    setLots(lots.filter(l => l.id !== id));
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 md:p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
          <Bookmark className="w-6 h-6 text-blue-500 fill-blue-500/20" /> Saved Parking
        </h1>
        <p className="text-slate-400 text-sm mb-8">Quickly access your favorite and frequently used parking facilities.</p>
        
        {lots.length === 0 ? (
          <div className="py-16 text-center border-2 border-dashed border-slate-800 rounded-2xl bg-slate-900/50">
             <Bookmark className="w-12 h-12 text-slate-700 mx-auto mb-3" />
             <p className="text-slate-400 font-medium">No saved parking locations yet.</p>
             <Link to="/driver" className="inline-block mt-4 text-blue-400 font-bold hover:text-blue-300">Explore Map</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lots.map(lot => (
              <div key={lot.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 relative group">
                <button 
                  onClick={() => handleRemove(lot.id)}
                  className="absolute top-4 right-4 text-slate-500 hover:text-rose-400"
                >
                  <Bookmark className="w-5 h-5 fill-current" />
                </button>
                <div className="w-10 h-10 bg-blue-500/10 rounded-lg flex items-center justify-center mb-4">
                  <MapPin className="w-5 h-5 text-blue-400" />
                </div>
                <h3 className="text-lg font-bold text-white mb-1 pr-8">{lot.name}</h3>
                <p className="text-xs text-slate-400 mb-4">{lot.city} • {lot.area}</p>
                <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-800">
                  <Link to={`/driver?lotId=${lot.id}`} className="flex-1 text-center bg-blue-600 hover:bg-blue-500 text-white py-2 rounded font-bold text-sm transition-colors">
                    View on Map
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function MyReportsPage() {
  const { isAuthenticated } = useAuth();
  const [reports, setReports] = useState([
    {
      id: 'rep_1',
      facilityName: 'PU South Campus EV Hub',
      issueType: 'Parking availability mismatch',
      status: 'Under Review',
      timestamp: '8 minutes ago',
      comment: 'App showed 8 free slots but entrance sign displayed 6 free slots.'
    },
    {
      id: 'rep_2',
      facilityName: 'Limda Village Public Parking',
      issueType: 'Slot EV-4 blocked',
      status: 'Resolved',
      timestamp: 'Yesterday',
      comment: 'Non-EV vehicle parked in charging slot.'
    }
  ]);

  const [showNewReport, setShowNewReport] = useState(false);
  const [newFacility, setNewFacility] = useState('PU South Campus EV Hub');
  const [newIssue, setNewIssue] = useState('Parking availability incorrect');
  const [newComment, setNewComment] = useState('');

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const item = {
      id: `rep_${Date.now()}`,
      facilityName: newFacility,
      issueType: newIssue,
      status: 'Under Review',
      timestamp: 'Just now',
      comment: newComment || 'Submitted by driver.'
    };
    setReports([item, ...reports]);
    setShowNewReport(false);
    setNewComment('');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-6 h-6 text-amber-500" /> My Community Reports
            </h1>
            <p className="text-xs text-slate-400 mt-1">Track community parking reports submitted to operators</p>
          </div>
          <button 
            onClick={() => setShowNewReport(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-lg shadow-blue-900/30"
          >
            <Plus className="w-4 h-4" /> Report Parking Issue
          </button>
        </div>

        {showNewReport && (
          <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-6 animate-in fade-in space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Submit New Community Report</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 font-bold uppercase mb-1">Facility Name</label>
                <input 
                  type="text" 
                  value={newFacility}
                  onChange={e => setNewFacility(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs"
                  required
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 font-bold uppercase mb-1">Issue Category</label>
                <select 
                  value={newIssue}
                  onChange={e => setNewIssue(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white text-xs"
                >
                  <option value="Parking availability incorrect">Parking availability incorrect</option>
                  <option value="Slot occupied but shown free">Slot occupied but shown free</option>
                  <option value="Slot shown occupied but actually free">Slot shown occupied but actually free</option>
                  <option value="Slot blocked">Slot blocked</option>
                  <option value="Parking facility closed">Parking facility closed</option>
                  <option value="Wrong parking information">Wrong parking information</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-400 font-bold uppercase mb-1">Comments</label>
              <textarea 
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Describe what you observed..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-white text-xs h-20 resize-none"
              ></textarea>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNewReport(false)} className="px-4 py-2 bg-slate-800 text-slate-300 text-xs font-bold rounded-xl">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl">Submit Report</button>
            </div>
          </form>
        )}

        <div className="space-y-4">
          {reports.map(rep => (
            <div key={rep.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="font-bold text-white text-sm">{rep.facilityName}</h3>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${rep.status === 'Resolved' ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-amber-950 text-amber-400 border border-amber-800'}`}>
                    {rep.status}
                  </span>
                </div>
                <p className="text-xs text-blue-400 font-semibold mb-2">{rep.issueType}</p>
                <p className="text-xs text-slate-400">{rep.comment}</p>
              </div>
              <span className="text-[10px] font-medium text-slate-500 shrink-0">{rep.timestamp}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (isAuthenticated) {
      setNotifications(getNotifications());
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 md:p-8">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
          <Bell className="w-6 h-6 text-blue-500" /> Notifications & Alerts
        </h1>
        <p className="text-slate-400 text-xs mb-6">Live parking availability updates, booking reminders, and community alerts</p>

        <div className="space-y-3">
          {notifications.map(n => (
            <div key={n.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-start gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${n.type === 'SUCCESS' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : n.type === 'WARNING' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30' : 'bg-blue-500/10 text-blue-400 border border-blue-500/30'}`}>
                <Bell className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-center mb-1">
                  <h4 className="text-sm font-bold text-white">{n.title}</h4>
                  <span className="text-[10px] text-slate-500">{new Date(n.timestamp).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{n.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RewardsPage() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-gradient-to-r from-amber-900/40 via-slate-900 to-amber-950/30 border border-amber-500/30 rounded-3xl p-8 mb-8 text-center md:text-left flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/30">
              🎁 Spot Grid Driver Rewards
            </span>
            <h1 className="text-3xl font-black text-white mt-3 mb-1">450 Spot Grid Credits</h1>
            <p className="text-xs text-amber-200/70">Earned through accurate community reporting and on-time parking checkouts.</p>
          </div>
          <button className="px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider shadow-lg shadow-amber-500/20">
            Redeem Voucher
          </button>
        </div>

        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Available Reward Vouchers</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-white text-sm">Free 1-Hour EV Fast Charge</h4>
              <p className="text-xs text-slate-400 mt-1">Valid at all Parul University EV stations</p>
              <span className="text-xs font-bold text-amber-400 mt-2 block">250 Credits</span>
            </div>
            <button className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl border border-slate-700">Claim</button>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex items-center justify-between gap-4">
            <div>
              <h4 className="font-bold text-white text-sm">₹50 Off Next Booking</h4>
              <p className="text-xs text-slate-400 mt-1">Valid across Vadodara & Surat lots</p>
              <span className="text-xs font-bold text-amber-400 mt-2 block">150 Credits</span>
            </div>
            <button className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl border border-slate-700">Claim</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="flex-1 overflow-y-auto bg-slate-950 p-6 md:p-8">
      <div className="max-w-3xl mx-auto text-center py-16">
        <HelpCircle className="w-16 h-16 text-blue-500 mx-auto mb-6" />
        <h1 className="text-3xl font-bold text-white mb-4">How can we help?</h1>
        <p className="text-slate-400 mb-8 max-w-lg mx-auto">If you are experiencing issues with bookings, ANPR access, or community reporting, our support team is available 24/7.</p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto text-left">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors cursor-pointer">
            <h3 className="text-white font-bold mb-2">FAQs</h3>
            <p className="text-sm text-slate-400">Browse answers to common questions about Spot Grid.</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors cursor-pointer">
            <h3 className="text-white font-bold mb-2">Contact Support</h3>
            <p className="text-sm text-slate-400">Chat with our team or open a support ticket.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
