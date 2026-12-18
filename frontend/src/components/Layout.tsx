import React, { useEffect, useState } from 'react';
import { Outlet, NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, User, Map, Cpu, Building2, Car, Calendar, History, Bookmark, AlertTriangle, Gift, Settings, HelpCircle, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getNotifications, getVehicles } from '../services/UserStorage';
import type { NotificationItem } from '../types';

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const isDriverMap = location.pathname === '/driver';
  
  const { user, isAuthenticated, logout } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  useEffect(() => {
    setNotifications(getNotifications());
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowNotifications(false);
        setShowProfile(false);
        setShowLogoutModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const confirmLogout = () => {
    logout();
    setShowProfile(false);
    setShowLogoutModal(false);
    navigate('/login');
  };

  const isOperatorUser = user?.role === 'OPERATOR' || user?.role === 'AI_OPERATOR' || user?.role === 'ADMIN';

  return (
    <div className="h-screen bg-slate-950 text-slate-50 flex flex-col font-sans overflow-hidden">
      {/* Unified Navigation Bar */}
      <nav className="h-16 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 flex items-center justify-between px-6 z-50 shrink-0">
        
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center font-bold text-lg text-white shadow-[0_0_15px_rgba(37,99,235,0.5)]">
            P
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Spot Grid</span>
        </Link>

        {/* Center Nav */}
        <div className="hidden md:flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
          <NavItem to="/driver" icon={<Map className="w-4 h-4" />} label="Explore" />
          {isOperatorUser && (
            <NavItem to="/ai-command" icon={<Cpu className="w-4 h-4" />} label="AI Intelligence" />
          )}
          <NavItem to="/city" icon={<Building2 className="w-4 h-4" />} label="City Intelligence" />
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-4 relative">
          <Link to="/driver" className="hidden sm:flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-1.5 rounded-md font-bold text-sm shadow-[0_0_15px_rgba(37,99,235,0.4)] transition-all">
            Find Parking
          </Link>
          <div className="w-px h-6 bg-slate-800 hidden sm:block mx-2"></div>
          
          {/* History Link */}
          <Link to="/history" className="text-slate-400 hover:text-white text-sm font-semibold transition-colors flex items-center gap-2">
            History
          </Link>
          
          {/* Notification Button & Dropdown */}
          <div className="relative">
            <button 
              onClick={() => { setShowNotifications(!showNotifications); setShowProfile(false); }}
              aria-label="Notifications"
              className="text-slate-400 hover:text-white transition-colors relative flex items-center justify-center p-1"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-blue-500 rounded-full border-2 border-slate-950 flex items-center justify-center text-[8px] font-bold text-white"></span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-3 w-80 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-[80vh]">
                <div className="px-4 py-3 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                  <h4 className="text-sm font-bold text-white">Notifications ({unreadCount})</h4>
                  <button onClick={() => setNotifications(notifications.map(n => ({...n, read: true})))} className="text-[10px] uppercase font-bold tracking-wider text-blue-400 hover:text-blue-300">Mark all read</button>
                </div>
                <div className="overflow-y-auto custom-scrollbar flex-1">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-slate-500 text-sm">No notifications</div>
                  ) : (
                    notifications.map(n => (
                      <Link to={n.link || '/notifications'} key={n.id} onClick={() => setShowNotifications(false)} className={`block px-4 py-3 hover:bg-slate-800/50 cursor-pointer border-b border-slate-800/50 ${!n.read ? 'bg-slate-800/20' : ''}`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`w-2 h-2 rounded-full ${n.type === 'SUCCESS' ? 'bg-emerald-500' : n.type === 'WARNING' ? 'bg-orange-500' : n.type === 'ERROR' ? 'bg-rose-500' : 'bg-blue-500'}`}></span>
                          <p className="text-xs font-bold text-white">{n.title}</p>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed ml-4">{n.body}</p>
                        <p className="text-[9px] text-slate-500 ml-4 mt-1 font-medium">{new Date(n.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          
          {/* Profile Button & Dropdown */}
          <div className="relative">
            <button 
              onClick={() => { setShowProfile(!showProfile); setShowNotifications(false); }}
              aria-label="Open profile menu"
              className={`w-9 h-9 rounded-full border-2 flex items-center justify-center text-slate-300 transition-all ${showProfile ? 'border-blue-500 scale-105 shadow-[0_0_15px_rgba(37,99,235,0.4)]' : 'border-slate-700 hover:border-slate-500 bg-slate-800'}`}
            >
              {isAuthenticated && user?.avatar ? (
                <img src={user.avatar} alt="Avatar" className="w-full h-full rounded-full object-cover" />
              ) : (
                <User className="w-4 h-4" />
              )}
            </button>

            {showProfile && (
              <div className="absolute right-0 mt-3 w-64 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl z-50 overflow-hidden origin-top-right animate-in fade-in zoom-in duration-200">
                
                {isAuthenticated ? (
                  <>
                    <div className="p-4 border-b border-slate-800 bg-slate-950/50 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-700 shrink-0">
                        {user?.avatar ? <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover"/> : <User className="w-5 h-5 m-2 text-slate-400"/>}
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-sm font-bold text-white truncate">{user?.name}</p>
                        <p className="text-[10px] text-slate-400 truncate mb-1">{user?.email}</p>
                        <p className="text-[9px] uppercase tracking-wider font-bold text-emerald-400 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                          {user?.role} ACCOUNT
                        </p>
                      </div>
                    </div>
                    
                    <div className="py-2 flex flex-col">
                      <div className="px-4 py-1 text-[9px] font-bold text-slate-500 uppercase tracking-widest">My Parking</div>
                      <Link to="/vehicles" onClick={() => setShowProfile(false)} className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors group">
                        <div className="flex items-center gap-3"><Car className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" /> My Vehicles</div>
                        <span className="text-[10px] text-slate-500 font-bold bg-slate-800 px-1.5 py-0.5 rounded">{getVehicles().length}</span>
                      </Link>
                      <Link to="/bookings" onClick={() => setShowProfile(false)} className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors group">
                        <div className="flex items-center gap-3"><Calendar className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" /> My Bookings</div>
                      </Link>
                      <Link to="/history" onClick={() => setShowProfile(false)} className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors group">
                        <div className="flex items-center gap-3"><History className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" /> Parking History</div>
                      </Link>
                      <Link to="/saved" onClick={() => setShowProfile(false)} className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors group">
                        <div className="flex items-center gap-3"><Bookmark className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" /> Saved Parking</div>
                      </Link>
                      <Link to="/reports" onClick={() => setShowProfile(false)} className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors group">
                        <div className="flex items-center gap-3"><AlertTriangle className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" /> My Reports</div>
                      </Link>
                    </div>
                    
                    <div className="border-t border-slate-800 py-2 flex flex-col">
                      <div className="px-4 py-1 text-[9px] font-bold text-slate-500 uppercase tracking-widest">Account</div>
                      <Link to="/notifications" onClick={() => setShowProfile(false)} className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors group">
                        <div className="flex items-center gap-3"><Bell className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" /> Notifications</div>
                        {unreadCount > 0 && <span className="text-[10px] text-white font-bold bg-blue-600 px-1.5 py-0.5 rounded-full">{unreadCount}</span>}
                      </Link>
                      <Link to="/rewards" onClick={() => setShowProfile(false)} className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors group">
                        <div className="flex items-center gap-3"><Gift className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" /> Rewards & Credits</div>
                      </Link>
                      <Link to="/settings" onClick={() => setShowProfile(false)} className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors group">
                        <div className="flex items-center gap-3"><Settings className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" /> Account Settings</div>
                      </Link>
                      <Link to="/help" onClick={() => setShowProfile(false)} className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors group">
                        <div className="flex items-center gap-3"><HelpCircle className="w-4 h-4 text-slate-400 group-hover:text-blue-400 transition-colors" /> Help & Support</div>
                      </Link>
                    </div>

                    <div className="border-t border-slate-800 py-2">
                      <button onClick={() => setShowLogoutModal(true)} className="w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-rose-400 hover:bg-slate-800 hover:text-rose-300 transition-colors group">
                        <LogOut className="w-4 h-4 text-rose-500/70 group-hover:text-rose-400 transition-colors" /> Sign Out
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="p-4 border-b border-slate-800 mb-1 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700 shrink-0">
                        <User className="w-5 h-5 text-slate-500" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white">Guest User</p>
                        <p className="text-[10px] text-slate-400">guest@spotgrid.app</p>
                      </div>
                    </div>
                    <div className="p-4 flex flex-col gap-2">
                      <Link to="/login" onClick={() => setShowProfile(false)} className="w-full text-center bg-blue-600 hover:bg-blue-500 text-white font-bold py-2 rounded-lg text-sm transition-colors">
                        SIGN IN
                      </Link>
                      <Link to="/register" onClick={() => setShowProfile(false)} className="w-full text-center bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2 rounded-lg text-sm border border-slate-700 transition-colors">
                        CREATE ACCOUNT
                      </Link>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Sign Out Confirmation Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-[3000] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl text-center">
            <div className="w-14 h-14 bg-rose-950/50 text-rose-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-rose-500/30">
              <LogOut className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Sign out of Spot Grid?</h3>
            <p className="text-slate-400 text-xs leading-relaxed mb-6">
              You will be signed out of this device. Your local session and active navigation will be reset.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => setShowLogoutModal(false)}
                className="py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-xl text-xs border border-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={confirmLogout}
                className="py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs shadow-lg shadow-rose-900/30 transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Close dropdowns when clicking outside */}
      {(showNotifications || showProfile) && (
        <div className="fixed inset-0 z-40" onClick={() => { setShowNotifications(false); setShowProfile(false); }}></div>
      )}

      {/* Main Content Area */}
      <main className={`flex-1 flex flex-col relative ${isDriverMap ? 'overflow-hidden' : 'overflow-auto'}`}>
        <Outlet />
      </main>
    </div>
  );
}

function NavItem({ to, icon, label }: { to: string, icon: React.ReactNode, label: string }) {
  return (
    <NavLink 
      to={to} 
      className={({ isActive }) => 
        `flex items-center gap-2 px-4 py-1.5 rounded-md text-sm font-semibold transition-all ${
          isActive 
            ? 'bg-slate-800 text-white shadow-sm' 
            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
        }`
      }
    >
      {icon}
      {label}
    </NavLink>
  );
}
