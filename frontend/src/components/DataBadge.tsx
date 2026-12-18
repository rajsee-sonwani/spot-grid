

type BadgeType = 'LIVE AI' | 'DEMO' | 'AI FORECAST' | 'OPERATOR' | 'IOT' | 'READY' | 'AI BACKEND OFFLINE' | 'CALIBRATION REQUIRED' | 'STANDBY';

interface DataBadgeProps {
  type: BadgeType;
  className?: string;
}

export default function DataBadge({ type, className = '' }: DataBadgeProps) {
  let styles = '';
  let dotColor = '';

  switch (type) {
    case 'LIVE AI':
      styles = 'bg-blue-950 text-blue-400 border-blue-900 shadow-[0_0_10px_rgba(59,130,246,0.2)]';
      dotColor = 'bg-blue-400 animate-pulse';
      break;
    case 'AI FORECAST':
      styles = 'bg-purple-950 text-purple-400 border-purple-900 shadow-[0_0_10px_rgba(168,85,247,0.2)]';
      dotColor = 'bg-purple-400';
      break;
    case 'DEMO':
      styles = 'bg-slate-800 text-slate-400 border-slate-700';
      dotColor = 'bg-slate-500';
      break;
    case 'OPERATOR':
      styles = 'bg-amber-950 text-amber-500 border-amber-900';
      dotColor = 'bg-amber-500';
      break;
    case 'IOT':
      styles = 'bg-emerald-950 text-emerald-400 border-emerald-900';
      dotColor = 'bg-emerald-400';
      break;
    case 'CALIBRATION REQUIRED':
      styles = 'bg-amber-950 text-amber-400 border-amber-800 shadow-[0_0_10px_rgba(245,158,11,0.2)]';
      dotColor = 'bg-amber-400 animate-pulse';
      break;
    case 'AI BACKEND OFFLINE':
      styles = 'bg-rose-950 text-rose-400 border-rose-900 shadow-[0_0_10px_rgba(244,63,94,0.2)]';
      dotColor = 'bg-rose-500';
      break;
    default:
      styles = 'bg-slate-800 text-slate-400 border-slate-700';
      dotColor = 'bg-slate-500';
  }

  return (
    <div className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-black tracking-widest uppercase border ${styles} ${className}`}>
      <div className={`w-1.5 h-1.5 rounded-full ${dotColor}`}></div>
      {type}
    </div>
  );
}
