import { useState, useEffect, useRef } from 'react';
import { Camera, Play, Square, Upload, Activity, AlertTriangle, MapPin, Search, Info, Bug, CheckCircle2 } from 'lucide-react';
import { uploadVideo, analyzeVideo, stopJob, getStreamUrl, getWebsocketUrl, getActiveJob, type AIJobStatus, type AISlotStatus } from '../api/AIEngineClient';
import DataBadge from '../components/DataBadge';
import CalibrationModal from '../components/CalibrationModal';
import { demoEngine } from '../services/DemoEngine';
import type { AIViolation } from '../types';

export default function AIVisionPage() {
  const [jobId, setJobId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [status, setStatus] = useState<AIJobStatus | null>(null);
  const [isBackendOnline, setIsBackendOnline] = useState(true);
  const [isCalibrateModalOpen, setIsCalibrateModalOpen] = useState(false);
  const [selectedSlotDetail, setSelectedSlotDetail] = useState<AISlotStatus | null>(null);
  const [isDebugOccupancy, setIsDebugOccupancy] = useState(false);
  const [cameraId] = useState('DEMO-CAM-01');
  
  // Connect to the demo engine to get violations for the bottom panel
  const [violations, setViolations] = useState<AIViolation[]>([]);
  useEffect(() => {
    const unsubscribe = demoEngine.subscribe((_, __, vios) => {
      if (vios) setViolations(vios);
    });
    return () => unsubscribe();
  }, []);

  const [videoName, setVideoName] = useState<string>('busy_parking_lot.mp4');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Check initial active job
    getActiveJob().then(id => {
      if (id) {
        setJobId(id);
        // Note: we might not know sessionId on reload, which might break WS filtering
        // For a fresh demo, this is acceptable.
      }
    }).catch(() => setIsBackendOnline(false));
  }, []);

  useEffect(() => {
    let ws: WebSocket | null = null;
    
    if (jobId) {
      ws = new WebSocket(getWebsocketUrl(jobId));
      
      ws.onopen = () => {
        setIsBackendOnline(true);
      };
      
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.session_id && sessionId && data.session_id !== sessionId) {
             return; // Ignore telemetry from a different or stale session
          }

          if (data.type === 'status') {
            setStatus(prev => prev ? ({ ...prev, status: data.status }) : ({ status: data.status } as AIJobStatus));
            if (data.status === 'COMPLETED' || data.status === 'FAILED' || data.status === 'CANCELLED' || data.status === 'STOPPING') {
               ws?.close();
            }
          } else if (data.type === 'telemetry') {
            setStatus(prev => ({ ...prev, ...data, status: 'PROCESSING' }));
          }
        } catch (e) {
          console.error("Error parsing WS message", e);
        }
      };
      
      ws.onerror = () => {
        setIsBackendOnline(false);
      };
      
      ws.onclose = () => {
        // Handle disconnect if unexpected
      };
    }
    
    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, [jobId, sessionId]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const name = await uploadVideo(file);
        setVideoName(name);
        setStatus(null); // Wipe state on new upload
        setJobId(null);
        setSessionId(null);
        alert(`Uploaded ${name} successfully!`);
      } catch (err) {
        alert('Failed to upload video');
      }
    }
  };

  const handleStart = async () => {
    try {
      setStatus({ status: 'INITIALIZING' } as AIJobStatus);
      const res = await analyzeVideo(videoName, cameraId);
      setJobId(res.job_id);
      setSessionId(res.session_id);
      setIsBackendOnline(true);
    } catch (e) {
      console.error(e);
      setIsBackendOnline(false);
      setStatus({ status: 'FAILED', error: 'Could not connect to AI backend' } as AIJobStatus);
    }
  };

  const handleStop = async () => {
    if (jobId) {
      await stopJob(jobId);
      setStatus(null); // Force wipe telemetry so idle screen shows --
      setJobId(null);
      setSessionId(null);
    }
  };

  return (
    <div className="flex-1 bg-slate-950 font-sans text-slate-50 overflow-y-auto p-6 md:p-8">
      
      {/* Interactive Calibration Modal */}
      <CalibrationModal 
        isOpen={isCalibrateModalOpen} 
        onClose={() => setIsCalibrateModalOpen(false)} 
        videoName={videoName}
        cameraId={cameraId}
        onCalibrationSaved={() => {
          setStatus(null);
          handleStart();
        }}
      />

      {/* Header */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <div className="flex items-center gap-4 mb-2">
            <h1 className="text-3xl font-black text-white flex items-center gap-3">
              <Camera className="w-8 h-8 text-blue-500" />
              SPOT GRID VISION V1
            </h1>
            <button 
              onClick={() => demoEngine.triggerDemoSequence()}
              className="px-3 py-1 bg-amber-500/20 text-amber-500 border border-amber-500/50 rounded text-[10px] font-black tracking-widest uppercase hover:bg-amber-500/30 transition-colors"
            >
              TRIGGER DEMO
            </button>
            <button 
              onClick={() => setIsDebugOccupancy(!isDebugOccupancy)}
              className={`px-3 py-1 border rounded text-[10px] font-black tracking-widest uppercase flex items-center gap-1.5 transition-colors ${
                isDebugOccupancy ? 'bg-purple-600/30 text-purple-300 border-purple-500' : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
              }`}
            >
              <Bug className="w-3 h-3" /> DEBUG OCCUPANCY {isDebugOccupancy ? 'ON' : 'OFF'}
            </button>
          </div>
          <p className="text-slate-400">Zero-hardware live CCTV analysis engine with polygon slot calibration</p>
        </div>
        <DataBadge type={!isBackendOnline ? 'AI BACKEND OFFLINE' : status?.calibration_status === 'MISSING' ? 'CALIBRATION REQUIRED' : status?.status === 'PROCESSING' ? 'LIVE AI' : 'READY'} className={`text-sm px-4 py-2 ${!isBackendOnline ? 'bg-rose-500 text-white' : status?.calibration_status === 'MISSING' ? 'bg-amber-500 text-slate-950 font-bold' : ''}`} />
      </div>

      {/* Top Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 shadow-sm">
          <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Model Architecture</div>
          <div className="text-lg font-black text-blue-400">YOLOv11 + ByteTrack</div>
        </div>
        <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 shadow-sm">
          <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Engine Status</div>
          <div className="text-lg font-black uppercase tracking-wider text-white flex items-center gap-2">
            {status?.status === 'PROCESSING' && <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>}
            {status?.status || 'IDLE'}
          </div>
        </div>
        <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 shadow-sm">
          <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Inference FPS</div>
          <div className="text-lg font-black text-emerald-400">{status?.fps?.toFixed(1) || '0.0'}</div>
        </div>
        <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 shadow-sm">
          <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Compute Latency</div>
          <div className="text-lg font-black text-amber-400">{status?.latency_ms?.toFixed(1) || '0.0'} ms</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        
        {/* CENTER/LEFT: Video Area */}
        <div className="lg:col-span-2 bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden relative shadow-2xl flex flex-col items-center justify-center min-h-[500px]">
          {status?.status === 'COMPLETED' && status.output_video ? (
               <div className="relative w-full h-full">
                 <video 
                   src={`http://localhost:5173/assets/${status.output_video.split('/').pop()}`} 
                   controls 
                   autoPlay 
                   className="w-full h-full object-contain"
                 />
                 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-950/90 p-8 rounded-2xl border border-slate-700 shadow-2xl backdrop-blur text-center w-3/4 max-w-md pointer-events-none">
                    <Activity className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
                    <h2 className="text-2xl font-black text-white mb-2">ANALYSIS COMPLETE</h2>
                    <div className="grid grid-cols-2 gap-4 mt-6 text-left">
                       <div>
                         <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Frames</div>
                         <div className="text-white font-bold">{status.total_frames || '--'}</div>
                       </div>
                       <div>
                         <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Vehicles Detected</div>
                         <div className="text-white font-bold">{status.total_detections || '--'}</div>
                       </div>
                       <div>
                         <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Unique Tracks</div>
                         <div className="text-white font-bold">{status.unique_tracks || '--'}</div>
                       </div>
                       <div>
                         <div className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">Avg FPS</div>
                         <div className="text-emerald-400 font-bold">{status.fps?.toFixed(1) || '--'}</div>
                       </div>
                    </div>
                 </div>
               </div>
          ) : status?.status === 'INITIALIZING' || status?.status === 'LOADING_MODEL' || status?.status === 'PROCESSING' || status?.status === 'STOPPING' ? (
              <div className="relative w-full h-full flex flex-col items-center justify-center">
                {status.status === 'INITIALIZING' || status.status === 'LOADING_MODEL' ? (
                   <div className="flex flex-col items-center justify-center z-10 p-10">
                     <Activity className="w-16 h-16 text-blue-500 animate-spin mb-4 drop-shadow-[0_0_15px_rgba(59,130,246,0.5)]" />
                     <div className="text-xl font-bold text-blue-400 tracking-widest drop-shadow-lg">LOADING MODEL & WARMUP...</div>
                   </div>
                ) : (
                   <img 
                      src={getStreamUrl(jobId!)} 
                      alt="Live AI Inference Stream" 
                      className="w-full h-full object-contain"
                   />
                )}
                
                {status.status === 'PROCESSING' && status.calibration_status === 'MISSING' && (
                  <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center z-30 backdrop-blur-sm">
                    <AlertTriangle className="w-16 h-16 text-amber-500 mb-4" />
                    <div className="text-2xl font-black tracking-widest uppercase text-amber-500 mb-2">PARKING CALIBRATION REQUIRED</div>
                    <div className="text-slate-300 mb-6 max-w-md text-center">No parking slot polygon calibration found for this camera angle. Calibrate slots to enable accurate occupancy detection.</div>
                    <button onClick={() => setIsCalibrateModalOpen(true)} className="bg-amber-600 hover:bg-amber-500 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-lg shadow-amber-600/30">
                       CALIBRATE PARKING SLOTS
                    </button>
                  </div>
                )}
                
                {status.status === 'PROCESSING' && (
                  <div className="absolute top-6 left-6 flex items-center gap-2 bg-slate-950/80 px-4 py-2 rounded-xl border border-slate-700 backdrop-blur z-20">
                    <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></span>
                    <span className="text-xs font-bold tracking-widest text-slate-200">LIVE AI ● PROCESSING</span>
                  </div>
                )}
                
                {status.status === 'PROCESSING' && (
                  <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center z-20 bg-slate-950/80 px-6 py-3 rounded-2xl border border-slate-700 backdrop-blur">
                    {status.progress_percent !== undefined && (
                    <div className="w-64 bg-slate-900 rounded-full h-2 mt-6 border border-slate-700 overflow-hidden relative shadow-inner">
                       <div className="bg-blue-500 h-full rounded-full transition-all duration-300 ease-out shadow-[0_0_10px_rgba(59,130,246,0.8)]" style={{ width: `${status.progress_percent}%` }}></div>
                    </div>
                  )}
                  <div className="flex gap-4 mt-4 text-[10px] font-bold tracking-wider uppercase">
                     <div className="text-slate-300 bg-slate-900/80 px-3 py-1.5 rounded border border-slate-700 backdrop-blur">Frame: {status.frame} / {status.total_frames || '?'}</div>
                     <div className="text-slate-300 bg-slate-900/80 px-3 py-1.5 rounded border border-slate-700 backdrop-blur">{status.progress_percent?.toFixed(1) || 0}%</div>
                     {status.eta_seconds !== undefined && (
                       <div className="text-emerald-400 bg-slate-900/80 px-3 py-1.5 rounded border border-emerald-900 backdrop-blur">ETA: {status.eta_seconds.toFixed(0)}s</div>
                     )}
                  </div>
                </div>
                )}
             </div>
          ) : status?.status === 'FAILED' ? (
             <div className="text-center text-rose-500 z-10">
                <AlertTriangle className="w-16 h-16 mx-auto mb-4 drop-shadow-[0_0_15px_rgba(244,63,94,0.5)]" />
                <div className="text-xl font-black uppercase tracking-wider">AI Pipeline Failed</div>
                <div className="text-sm mt-2 text-rose-400 font-medium bg-rose-950/50 p-4 rounded-xl border border-rose-900">{status.error || 'Unknown error occurred'}</div>
             </div>
          ) : (
              <div className="text-center text-slate-500 z-10">
                 <Camera className="w-16 h-16 mx-auto mb-4 opacity-50" />
                 <div className="text-xl font-black tracking-widest uppercase text-slate-400">
                    {status?.calibration_status === 'MISSING' ? 'PARKING CALIBRATION REQUIRED' : 'READY FOR INFERENCE'}
                 </div>
                 <div className="text-sm mt-2 font-medium mb-6">
                    {status?.calibration_status === 'MISSING' ? 'Please configure camera zones' : 'Upload parking video'}
                 </div>
                 {status?.calibration_status !== 'MISSING' && (
                   <button onClick={() => { setVideoName('busy_parking_lot.mp4'); handleStart(); }} className="bg-emerald-600 hover:bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-[0_0_15px_rgba(16,185,129,0.4)] flex items-center justify-center gap-2 mx-auto">
                      <Play className="w-4 h-4" /> RUN SAMPLE VIDEO
                   </button>
                 )}
              </div>
          )}
          {/* Subtle grid background for idle state */}
          {(!status || status.status === 'IDLE' || status.status === 'READY') && (
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHBhdGggZD0iTTAgMjBoMjBWMEgwem0xOSAxOUgxVjFoMTh6IiBmaWxsPSIjMWUyOTNiIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiIG9wYWNpdHk9IjAuNSIvPjwvc3ZnPg==')] pointer-events-none opacity-20"></div>
          )}
        </div>

        {/* RIGHT: LIVE AI ANALYTICS */}
        <div className="flex flex-col gap-6">
          {/* Controls */}
          <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 flex gap-2 justify-between shadow-sm">
            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="video/mp4,video/avi,video/quicktime,video/x-matroska" />
            <button onClick={handleUploadClick} className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 p-3 rounded-xl flex items-center justify-center gap-2 font-bold transition-colors text-sm">
              <Upload className="w-4 h-4" /> Upload
            </button>
            <button onClick={() => setIsCalibrateModalOpen(true)} className="flex-1 bg-amber-600 hover:bg-amber-500 text-white border border-amber-500 p-3 rounded-xl flex items-center justify-center gap-2 font-bold transition-colors text-sm shadow-[0_0_15px_rgba(217,119,6,0.4)]">
              <Camera className="w-4 h-4" /> Calibrate
            </button>
            <button onClick={handleStart} disabled={!!jobId && status?.status !== 'CANCELLED' && status?.status !== 'COMPLETED' && status?.status !== 'FAILED' && status?.status !== 'READY'} className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white p-3 rounded-xl flex items-center justify-center gap-2 font-bold transition-all shadow-[0_0_15px_rgba(37,99,235,0.4)] text-sm">
              <Play className="w-4 h-4" /> Start
            </button>
            <button onClick={handleStop} disabled={!jobId || status?.status === 'COMPLETED' || status?.status === 'CANCELLED' || status?.status === 'STOPPING'} className="flex-1 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white p-3 rounded-xl flex items-center justify-center gap-2 font-bold transition-colors shadow-[0_0_15px_rgba(225,29,72,0.4)] text-sm">
              <Square className="w-4 h-4" /> Stop
            </button>
          </div>

          <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 flex-1 shadow-sm">
             <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
               <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Live Telemetry</h3>
               <DataBadge type={status?.status === 'PROCESSING' ? 'LIVE AI' : 'STANDBY'} />
             </div>
             
             <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 font-semibold text-sm">Vehicles in Frame</span>
                  <span className="text-xl font-black text-white">{status?.vehicles_in_frame ?? '--'}</span>
                </div>
                <div className="flex justify-between items-center bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 font-semibold text-sm">Unique Tracks</span>
                  <span className="text-xl font-black text-white">{status?.unique_tracks ?? '--'}</span>
                </div>
                
                {/* Core Rule: Total / Occupied / Available / Rate from calibration ONLY */}
                <div className="flex justify-between items-center bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 font-semibold text-sm">Total Calibrated Slots</span>
                  <span className="text-xl font-black text-white">{status?.total_slots !== null && status?.total_slots !== undefined ? status.total_slots : '--'}</span>
                </div>
                <div className="flex justify-between items-center bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 font-semibold text-sm">Occupied Slots</span>
                  <span className="text-xl font-black text-rose-400">{status?.occupied_slots !== null && status?.occupied_slots !== undefined ? status.occupied_slots : '--'}</span>
                </div>
                <div className="flex justify-between items-center bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 font-semibold text-sm">Available Slots</span>
                  <span className="text-xl font-black text-emerald-400">{status?.available_slots !== null && status?.available_slots !== undefined ? status.available_slots : '--'}</span>
                </div>
                <div className="flex justify-between items-center bg-slate-950 p-3.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 font-semibold text-sm">Occupancy Rate</span>
                  <span className="text-xl font-black text-white">
                    {status?.occupancy_rate !== null && status?.occupancy_rate !== undefined
                      ? `${status.occupancy_rate}%`
                      : '--'}
                  </span>
                </div>
                
                <div className="flex justify-between items-center bg-amber-950/20 p-3.5 rounded-xl border border-amber-900/30">
                  <span className="text-amber-500 font-semibold text-sm">Active Violations</span>
                  <span className="text-xl font-black text-amber-400">{status?.violations ?? '--'}</span>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Developer DEBUG OCCUPANCY Section */}
      {isDebugOccupancy && status?.debug_matches && (
        <div className="bg-purple-950/30 rounded-2xl border border-purple-900/50 p-6 mb-8 shadow-xl">
          <div className="flex items-center justify-between mb-4 border-b border-purple-900/40 pb-3">
            <h3 className="font-bold text-purple-300 text-lg flex items-center gap-2">
              <Bug className="w-5 h-5 text-purple-400" /> Developer Debug: Bipartite Vehicle-to-Slot Assignments
            </h3>
            <span className="text-xs text-purple-400 font-bold bg-purple-950 px-3 py-1 rounded border border-purple-800">
              {status.debug_matches.length} Matched Detections
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-purple-950/60 uppercase text-[10px] font-bold text-purple-400">
                <tr>
                  <th className="px-4 py-3 border-b border-purple-900/40">Vehicle Class</th>
                  <th className="px-4 py-3 border-b border-purple-900/40">Track ID</th>
                  <th className="px-4 py-3 border-b border-purple-900/40">Assigned Slot</th>
                  <th className="px-4 py-3 border-b border-purple-900/40">Overlap %</th>
                  <th className="px-4 py-3 border-b border-purple-900/40">Bottom Center Inside</th>
                  <th className="px-4 py-3 border-b border-purple-900/40">YOLO Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-900/20">
                {status.debug_matches.map((match, idx) => (
                  <tr key={idx} className="hover:bg-purple-900/20">
                    <td className="px-4 py-2.5 font-bold uppercase text-purple-200">{match.vehicle_class}</td>
                    <td className="px-4 py-2.5 font-mono text-purple-400">Track #{match.track_id}</td>
                    <td className="px-4 py-2.5 font-black text-emerald-400">{match.slot_id}</td>
                    <td className="px-4 py-2.5 font-bold">{Math.round(match.overlap * 100)}%</td>
                    <td className="px-4 py-2.5">
                      {match.bottom_inside ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> YES</span>
                      ) : (
                        <span className="text-slate-500">NO (Overlap Match)</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-300">{Math.round(match.confidence * 100)}%</td>
                  </tr>
                ))}
                {status.debug_matches.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-purple-400/60">No active vehicle-to-slot matches detected.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MID: Live Parking Grid and Explainable AI Recommendation */}
      {status?.calibration_status === 'READY' && status?.slots && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 bg-slate-900 rounded-2xl shadow-sm border border-slate-800 p-6 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-white text-lg flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-500" /> Live Calibrated Parking Slots
              </h3>
              <div className="flex gap-4 text-xs font-bold uppercase tracking-wider">
                 <span className="flex items-center gap-1.5 text-emerald-400"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Free</span>
                 <span className="flex items-center gap-1.5 text-rose-400"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Occupied</span>
                 <span className="flex items-center gap-1.5 text-amber-400"><span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> Pending</span>
              </div>
            </div>
            
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
               {status.slots.map(slot => (
                 <div 
                   key={slot.slot_id} 
                   onClick={() => setSelectedSlotDetail(slot)}
                   className={`flex flex-col items-center justify-center p-3 rounded-xl border cursor-pointer transition-all hover:scale-105 ${
                      slot.state === 'FREE' ? 'bg-emerald-950/30 border-emerald-900 text-emerald-400 hover:border-emerald-500' :
                      slot.state === 'OCCUPIED' ? 'bg-rose-950/30 border-rose-900 text-rose-400 hover:border-rose-500' :
                      'bg-amber-950/30 border-amber-900 text-amber-400 hover:border-amber-500'
                   }`}
                 >
                   <div className="font-black text-lg">{slot.slot_id}</div>
                   <div className="text-[9px] font-bold tracking-widest uppercase mt-1 opacity-80">{slot.state.replace('PENDING_', '')}</div>
                   {slot.state === 'OCCUPIED' && slot.track_id && (
                     <div className="text-[9px] font-mono text-rose-300/80 mt-0.5">#{slot.track_id}</div>
                   )}
                 </div>
               ))}
            </div>
          </div>
          
          {/* Explainable AI Inspector / Recommendation Card */}
          <div className="bg-slate-900 rounded-2xl shadow-sm border border-slate-800 p-6 flex flex-col justify-between relative overflow-hidden">
             {selectedSlotDetail ? (
               <div className="flex flex-col justify-between h-full">
                 <div>
                   <div className="flex justify-between items-center mb-4 border-b border-slate-800 pb-3">
                     <span className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5"><Info className="w-4 h-4 text-blue-400" /> Explainable AI Inspector</span>
                     <button onClick={() => setSelectedSlotDetail(null)} className="text-xs text-slate-500 hover:text-white">Close</button>
                   </div>

                   <div className="text-center my-2">
                     <div className="text-3xl font-black text-white">{selectedSlotDetail.slot_id}</div>
                     <span className={`inline-block px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider mt-2 ${
                       selectedSlotDetail.state === 'OCCUPIED' ? 'bg-rose-950 text-rose-400 border border-rose-900' : 'bg-emerald-950 text-emerald-400 border border-emerald-900'
                     }`}>
                       {selectedSlotDetail.state}
                     </span>
                   </div>

                   <div className="space-y-3 mt-4 text-xs">
                     <div className="flex justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                       <span className="text-slate-400">Track ID</span>
                       <span className="font-mono font-bold text-white">{selectedSlotDetail.track_id ? `#${selectedSlotDetail.track_id}` : 'None'}</span>
                     </div>
                     <div className="flex justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                       <span className="text-slate-400">Vehicle Type</span>
                       <span className="font-bold text-white uppercase">{selectedSlotDetail.vehicle_class || 'N/A'}</span>
                     </div>
                     <div className="flex justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                       <span className="text-slate-400">Polygon Overlap</span>
                       <span className="font-bold text-emerald-400">{selectedSlotDetail.overlap ? `${Math.round(selectedSlotDetail.overlap * 100)}%` : '0%'}</span>
                     </div>
                     <div className="flex justify-between bg-slate-950 p-2.5 rounded-lg border border-slate-800">
                       <span className="text-slate-400">Detection Confidence</span>
                       <span className="font-bold text-blue-400">{selectedSlotDetail.confidence ? `${Math.round(selectedSlotDetail.confidence * 100)}%` : 'N/A'}</span>
                     </div>
                   </div>
                 </div>
                 <button onClick={() => setSelectedSlotDetail(null)} className="w-full mt-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-colors">
                   Back to Recommendation
                 </button>
               </div>
             ) : status.slots.find(s => s.state === 'FREE') ? (
               <>
                 <div className="absolute top-0 left-0 w-full h-1 bg-emerald-500"></div>
                 <div className="w-16 h-16 bg-emerald-950/50 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-900/50">
                    <MapPin className="w-8 h-8 text-emerald-500" />
                 </div>
                 <div className="text-slate-400 font-bold text-xs uppercase tracking-widest mb-1 text-center">AI Recommendation</div>
                 <div className="text-4xl font-black text-white mb-2 text-center">
                    {status.slots.find(s => s.state === 'FREE')?.slot_id}
                 </div>
                 <div className="text-emerald-400 font-semibold text-sm text-center">Best Available Slot</div>
                 
                 <button className="mt-6 w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-colors text-sm shadow-[0_0_15px_rgba(16,185,129,0.3)]">
                    GUIDE TO SLOT
                 </button>
               </>
             ) : (
               <>
                 <div className="absolute top-0 left-0 w-full h-1 bg-rose-500"></div>
                 <div className="w-16 h-16 bg-rose-950/50 rounded-full flex items-center justify-center mx-auto mb-4 border border-rose-900/50">
                    <AlertTriangle className="w-8 h-8 text-rose-500" />
                 </div>
                 <div className="text-slate-400 font-bold text-xs uppercase tracking-widest mb-1 text-center">Facility Status</div>
                 <div className="text-3xl font-black text-white mb-2 text-center">FULL</div>
                 <div className="text-rose-400 font-semibold text-sm text-center">No Free Slots Detected</div>
               </>
             )}
          </div>
        </div>
      )}

      {/* BOTTOM: Integrated Violations Panel */}
      <div className="bg-slate-900 rounded-2xl shadow-sm border border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/50">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <h3 className="font-bold text-white text-lg">Smart Curb Management</h3>
          </div>
          <div className="relative w-64 hidden sm:block">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search plate, city..." 
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-lg focus:outline-none focus:border-slate-600 text-sm text-white placeholder-slate-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-950">
              <tr>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800">Time</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800">Location</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800">Violation Type</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800">Vehicle Plate</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800">AI Confidence</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-800">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {violations.slice(0, 5).map((vio) => (
                <tr key={vio.id} className="hover:bg-slate-800/50 transition-colors">
                  <td className="px-6 py-4 text-sm text-slate-400">
                    {new Date(vio.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-300 text-sm">{vio.location}</span>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {vio.city}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-black tracking-wider uppercase bg-amber-950/50 text-amber-500 border border-amber-900">
                      <AlertTriangle className="w-3 h-3" />
                      {vio.type.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono font-bold text-white bg-slate-950 px-2 py-1.5 rounded border border-slate-700 text-sm">
                      {vio.vehiclePlate}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-full bg-slate-800 rounded-full h-1.5 max-w-[80px]">
                        <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: `${vio.confidence}%` }}></div>
                      </div>
                      <span className="text-xs font-bold text-slate-400">{vio.confidence}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      <button className="px-3 py-1.5 bg-blue-600/20 text-blue-400 font-semibold text-xs rounded border border-blue-900 hover:bg-blue-600/40 transition-colors">E-Challan</button>
                      <button className="px-3 py-1.5 bg-slate-800 text-slate-400 font-semibold text-xs rounded border border-slate-700 hover:bg-slate-700 transition-colors">Dismiss</button>
                    </div>
                  </td>
                </tr>
              ))}
              {violations.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                      <div className="w-12 h-12 rounded-full bg-emerald-950/30 flex items-center justify-center mx-auto mb-3 border border-emerald-900">
                        <Activity className="w-6 h-6 text-emerald-500" />
                      </div>
                      <p className="font-bold text-slate-400 text-sm mb-1">Monitoring Curb Infrastructure</p>
                      <p className="text-xs text-slate-600">No active violations detected by AI engines.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      
    </div>
  );
}
