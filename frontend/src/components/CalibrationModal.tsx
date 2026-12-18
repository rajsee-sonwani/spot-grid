import React, { useState, useEffect, useRef } from 'react';
import { X, Save, Trash2, Plus, Sparkles, Move, RefreshCw, CheckCircle } from 'lucide-react';
import { getCalibration, saveCalibration, autoSuggestSlots, getVideoFrameUrl, type CameraCalibration, type SlotPolygon } from '../api/AIEngineClient';

interface CalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoName: string;
  cameraId: string;
  onCalibrationSaved?: () => void;
}

export default function CalibrationModal({ isOpen, onClose, videoName, cameraId, onCalibrationSaved }: CalibrationModalProps) {
  const [slots, setSlots] = useState<SlotPolygon[]>([]);
  const [currentPoints, setCurrentPoints] = useState<number[][]>([]);
  const [slotIdInput, setSlotIdInput] = useState<string>('A-01');
  const [slotTypeInput, setSlotTypeInput] = useState<'REGULAR' | 'EV' | 'ACCESSIBLE'>('REGULAR');
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [imageLoaded, setImageLoaded] = useState<boolean>(false);
  const imageRef = useRef<HTMLImageElement | null>(null);

  // Load image snapshot on open
  useEffect(() => {
    if (!isOpen) return;

    setIsLoading(true);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = getVideoFrameUrl(videoName);
    img.onload = () => {
      imageRef.current = img;
      setImageLoaded(true);
      setIsLoading(false);
    };
    img.onerror = () => {
      setIsLoading(false);
    };

    // Load existing calibration
    getCalibration(cameraId).then((calib) => {
      if (calib && calib.slots && calib.slots.length > 0) {
        setSlots(calib.slots);
      } else {
        // Fallback check by video name
        getCalibration(videoName).then((vCalib) => {
          if (vCalib && vCalib.slots && vCalib.slots.length > 0) {
            setSlots(vCalib.slots);
          }
        });
      }
    });
  }, [isOpen, videoName, cameraId]);

  // Redraw canvas whenever points or slots change
  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imageRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = imageRef.current.naturalWidth || 1280;
    canvas.height = imageRef.current.naturalHeight || 720;

    // Draw background image
    ctx.drawImage(imageRef.current, 0, 0, canvas.width, canvas.height);

    // Draw saved slot polygons
    slots.forEach((s, idx) => {
      if (!s.polygon || s.polygon.length < 3) return;
      const isSelected = selectedSlotIndex === idx;

      ctx.beginPath();
      ctx.moveTo(s.polygon[0][0], s.polygon[0][1]);
      for (let i = 1; i < s.polygon.length; i++) {
        ctx.lineTo(s.polygon[i][0], s.polygon[i][1]);
      }
      ctx.closePath();

      ctx.strokeStyle = isSelected ? '#3b82f6' : (s.type === 'EV' ? '#a855f7' : s.type === 'ACCESSIBLE' ? '#06b6d4' : '#10b981');
      ctx.lineWidth = isSelected ? 4 : 2.5;
      ctx.stroke();

      ctx.fillStyle = isSelected ? 'rgba(59, 130, 246, 0.25)' : 'rgba(16, 185, 129, 0.15)';
      ctx.fill();

      // Draw slot label in center
      const avgX = s.polygon.reduce((sum, p) => sum + p[0], 0) / s.polygon.length;
      const avgY = s.polygon.reduce((sum, p) => sum + p[1], 0) / s.polygon.length;

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(avgX, avgY, 14, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.id, avgX, avgY);
    });

    // Draw current active polygon points
    if (currentPoints.length > 0) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.fillStyle = '#ef4444';

      ctx.beginPath();
      ctx.moveTo(currentPoints[0][0], currentPoints[0][1]);
      currentPoints.forEach((pt, i) => {
        ctx.arc(pt[0], pt[1], 5, 0, 2 * Math.PI);
        if (i > 0) ctx.lineTo(pt[0], pt[1]);
      });
      ctx.stroke();

      if (currentPoints.length >= 3) {
        ctx.lineTo(currentPoints[0][0], currentPoints[0][1]);
        ctx.stroke();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.2)';
        ctx.fill();
      }
    }
  };

  useEffect(() => {
    if (imageLoaded) {
      redraw();
    }
  }, [imageLoaded, slots, currentPoints, selectedSlotIndex]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = Math.round((e.clientX - rect.left) * scaleX);
    const y = Math.round((e.clientY - rect.top) * scaleY);

    const newPoints = [...currentPoints, [x, y]];
    setCurrentPoints(newPoints);

    // Automatically complete polygon when 4 points are clicked
    if (newPoints.length === 4) {
      const newSlot: SlotPolygon = {
        id: slotIdInput,
        type: slotTypeInput,
        polygon: newPoints
      };
      setSlots([...slots, newSlot]);
      setCurrentPoints([]);

      // Auto-increment slot ID for convenience (e.g. A-01 -> A-02)
      const match = slotIdInput.match(/([A-Z]+)-?(\d+)/i);
      if (match) {
        const prefix = match[1];
        const num = parseInt(match[2], 10) + 1;
        setSlotIdInput(`${prefix}-${num.toString().padStart(2, '0')}`);
      }
    }
  };

  const handleAutoSuggest = async () => {
    setIsLoading(true);
    try {
      const suggested = await autoSuggestSlots(videoName, cameraId);
      if (suggested && suggested.slots && suggested.slots.length > 0) {
        setSlots(suggested.slots);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const calibration: CameraCalibration = {
        camera_id: cameraId,
        source_video: videoName,
        resolution: [canvasRef.current?.width || 1920, canvasRef.current?.height || 1080],
        slots,
        zones: [
          {
            id: 'FIRE-01',
            type: 'FIRE_LANE',
            polygon: [[0, 750], [1920, 750], [1920, 950], [0, 950]]
          }
        ]
      };
      await saveCalibration(calibration);
      setSaveSuccess(true);
      if (onCalibrationSaved) onCalibrationSaved();
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 1000);
    } catch (err) {
      alert('Failed to save calibration config');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSlot = (index: number) => {
    const updated = slots.filter((_, i) => i !== index);
    setSlots(updated);
    if (selectedSlotIndex === index) setSelectedSlotIndex(null);
  };

  const handleDuplicateRow = () => {
    if (slots.length === 0) return;
    const offset = 220; // Shift down
    const cloned = slots.map((s, i) => ({
      ...s,
      id: `B-${(i + 1).toString().padStart(2, '0')}`,
      polygon: s.polygon.map(([px, py]) => [px, py + offset])
    }));
    setSlots([...slots, ...cloned]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/90 z-50 flex items-center justify-center p-4 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-6xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-950">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600/20 text-blue-400 rounded-xl border border-blue-500/30">
              <Move className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-white tracking-wide">PARKING SLOT CALIBRATION TOOL</h2>
              <p className="text-xs text-slate-400">Click 4 points over visible parking spaces to define accurate slot polygons for <span className="text-blue-400 font-bold">{videoName}</span></p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content Body */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 p-6 overflow-y-auto flex-1">
          
          {/* Canvas Interactive Area (Left 3 cols) */}
          <div className="lg:col-span-3 bg-slate-950 rounded-2xl border border-slate-800 relative flex flex-col items-center justify-center min-h-[450px] overflow-hidden" ref={containerRef}>
            {isLoading && (
              <div className="absolute inset-0 bg-slate-950/80 z-20 flex flex-col items-center justify-center gap-3 backdrop-blur-sm">
                <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
                <span className="text-sm font-bold text-slate-300">Loading Frame & Processing...</span>
              </div>
            )}
            
            <canvas 
              ref={canvasRef} 
              onClick={handleCanvasClick} 
              className="w-full h-auto cursor-crosshair object-contain max-h-[580px]"
            />

            {/* Instruction Overlay */}
            <div className="absolute bottom-4 left-4 bg-slate-950/90 border border-slate-800 px-4 py-2 rounded-xl backdrop-blur text-xs text-slate-300 flex items-center gap-4">
              <span>Points for current slot: <strong className="text-blue-400">{currentPoints.length} / 4</strong></span>
              {currentPoints.length > 0 && (
                <button onClick={() => setCurrentPoints([])} className="text-rose-400 hover:underline text-xs">Clear Points</button>
              )}
            </div>
          </div>

          {/* Controls & Slot List Panel (Right 1 col) */}
          <div className="flex flex-col gap-5">
            
            {/* Quick Actions */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col gap-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Quick Actions</span>
              <button 
                onClick={handleAutoSuggest} 
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 transition-all"
              >
                <Sparkles className="w-4 h-4" /> Auto Suggest Slots
              </button>
              <button 
                onClick={handleDuplicateRow}
                disabled={slots.length === 0}
                className="w-full bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 transition-colors"
              >
                <Plus className="w-4 h-4" /> Duplicate Row Down
              </button>
              <button 
                onClick={() => { setSlots([]); setCurrentPoints([]); }}
                disabled={slots.length === 0}
                className="w-full bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 py-2 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 border border-rose-900/50 transition-colors"
              >
                <Trash2 className="w-4 h-4" /> Clear All Slots
              </button>
            </div>

            {/* Current Input Settings */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col gap-3">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Next Slot Config</span>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={slotIdInput} 
                  onChange={(e) => setSlotIdInput(e.target.value)} 
                  placeholder="Slot ID"
                  className="w-1/2 bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-blue-500"
                />
                <select 
                  value={slotTypeInput} 
                  onChange={(e: any) => setSlotTypeInput(e.target.value)}
                  className="w-1/2 bg-slate-900 border border-slate-800 px-2 py-2 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="REGULAR">Regular</option>
                  <option value="EV">EV Charging</option>
                  <option value="ACCESSIBLE">Accessible</option>
                </select>
              </div>
            </div>

            {/* Defined Slots List */}
            <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex-1 flex flex-col min-h-[180px] max-h-[260px] overflow-hidden">
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Calibrated Slots</span>
                <span className="text-xs font-black text-blue-400 bg-blue-950 px-2 py-0.5 rounded border border-blue-900">{slots.length} Slots</span>
              </div>

              <div className="overflow-y-auto space-y-2 flex-1 pr-1">
                {slots.map((s, idx) => (
                  <div 
                    key={idx} 
                    onClick={() => setSelectedSlotIndex(idx)}
                    className={`flex justify-between items-center p-2.5 rounded-xl border transition-all cursor-pointer ${
                      selectedSlotIndex === idx ? 'bg-blue-950/60 border-blue-500 text-white' : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs">{s.id}</span>
                      <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-950 px-1.5 py-0.5 rounded">{s.type}</span>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleDeleteSlot(idx); }} 
                      className="p-1 hover:bg-rose-950/50 text-slate-500 hover:text-rose-400 rounded transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {slots.length === 0 && (
                  <div className="text-center text-slate-600 text-xs py-8">
                    No slots calibrated. Click on image or use Auto Suggest.
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 flex justify-between items-center bg-slate-950">
          <span className="text-xs text-slate-500">Changes will apply immediately to live video AI occupancy processing.</span>
          <div className="flex gap-3">
            <button onClick={onClose} className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl text-xs transition-colors">
              Cancel
            </button>
            <button 
              onClick={handleSave} 
              disabled={isLoading}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs transition-colors flex items-center gap-2 shadow-lg shadow-emerald-600/20"
            >
              {saveSuccess ? <CheckCircle className="w-4 h-4 text-white" /> : <Save className="w-4 h-4" />}
              {saveSuccess ? 'Saved!' : 'Save Calibration'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
