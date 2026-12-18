import React from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ('DRIVER' | 'OPERATOR' | 'AI_OPERATOR' | 'ADMIN')[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role as any)) {
    return (
      <div className="flex-1 min-h-[80vh] flex items-center justify-center p-6 bg-slate-950">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center shadow-2xl animate-in zoom-in-95">
          <div className="w-16 h-16 bg-rose-950/60 border border-rose-500/40 text-rose-400 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-black text-white mb-2">ACCESS RESTRICTED</h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-6">
            You don't have permission to access the AI Operations Console. Raw CCTV streams, YOLO detections, ByteTrack telemetry, and slot calibration tools are restricted to authorized operators.
          </p>
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-[11px] font-mono text-slate-400 mb-6 flex justify-between items-center">
            <span>Role: <strong className="text-amber-400 uppercase">{user.role}</strong></span>
            <span>Error: 403 FORBIDDEN</span>
          </div>
          <Link 
            to="/driver" 
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-blue-900/30 transition-all"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Spot Grid
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
