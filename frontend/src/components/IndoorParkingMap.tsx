import { useEffect, useState, useMemo } from 'react';
import { TopologyEngine } from '../services/TopologyEngine';
import type { NavigationTopology } from '../services/TopologyEngine';
import type { ParkingLot } from '../types';
import { Navigation2 } from 'lucide-react';

interface Props {
  lot: ParkingLot;
  targetSlotId: string | null;
  demoMode: boolean;
  onDemoComplete: () => void;
  onInstructionsUpdate: (instructions: { text: string, distance: number }[]) => void;
}

export default function IndoorParkingMap({ lot, targetSlotId, demoMode, onDemoComplete, onInstructionsUpdate }: Props) {
  const [topology, setTopology] = useState<NavigationTopology | null>(null);
  const [routePath, setRoutePath] = useState<string[]>([]);
  const [vehiclePos, setVehiclePos] = useState<{ x: number, y: number, angle: number } | null>(null);

  // Generate topology for the lot
  useEffect(() => {
    const topo = TopologyEngine.generateTopology(lot);
    setTopology(topo);
  }, [lot]);

  // Generate route when target changes
  useEffect(() => {
    if (topology && targetSlotId) {
      const entryNodeId = `${targetSlotId}_entry`;
      if (topology.nodes[entryNodeId]) {
        const path = TopologyEngine.calculateRoute(topology, 'entrance', entryNodeId);
        setRoutePath(path);
        
        const instrs = TopologyEngine.generateInstructions(topology, path);
        onInstructionsUpdate(instrs);
      }
    }
  }, [targetSlotId, topology, onInstructionsUpdate]);

  // Demo Animation Logic
  useEffect(() => {
    if (demoMode && routePath.length > 0 && topology) {
      let currentStep = 0;
      let startNode = topology.nodes[routePath[0]];
      setVehiclePos({ x: startNode.x, y: startNode.y, angle: 0 });

      const animateStep = () => {
        if (currentStep >= routePath.length - 1) {
          onDemoComplete();
          return;
        }

        const from = topology.nodes[routePath[currentStep]];
        const to = topology.nodes[routePath[currentStep + 1]];
        
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const angle = Math.atan2(dy, dx) * 180 / Math.PI;

        const dist = Math.sqrt(dx*dx + dy*dy);
        const duration = Math.max(500, dist * 3); 
        const start = performance.now();

        const stepFrame = (time: number) => {
          const progress = Math.min((time - start) / duration, 1);
          setVehiclePos({
            x: from.x + dx * progress,
            y: from.y + dy * progress,
            angle
          });

          if (progress < 1) {
            requestAnimationFrame(stepFrame);
          } else {
            currentStep++;
            setTimeout(animateStep, 100);
          }
        };

        requestAnimationFrame(stepFrame);
      };

      setTimeout(animateStep, 1000);
    } else if (routePath.length > 0 && !demoMode && topology) {
      const startNode = topology.nodes[routePath[0]];
      setVehiclePos({ x: startNode.x, y: startNode.y, angle: 0 });
    }
  }, [demoMode, routePath, onDemoComplete, topology]);

  // Draw the Polyline coordinates for the route
  const routePoints = useMemo(() => {
    if (!topology) return '';
    return routePath.map(nodeId => {
      const node = topology.nodes[nodeId];
      return node ? `${node.x},${node.y}` : '';
    }).filter(Boolean).join(' ');
  }, [routePath, topology]);

  if (!topology) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-950 text-slate-500 rounded-xl border border-slate-800">
         <Navigation2 className="w-8 h-8 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-[#0a0f1c] relative overflow-hidden rounded-2xl border border-slate-800 shadow-2xl flex flex-col items-center justify-between p-4">
      {/* 5-Color Legend Banner */}
      <div className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-slate-900/90 border border-slate-800 rounded-xl text-[11px] font-semibold text-slate-300 mb-2 z-10 overflow-x-auto">
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"></span>
          <span>GREEN = FREE</span>
        </div>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-3 h-3 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]"></span>
          <span>RED = OCCUPIED</span>
        </div>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-3 h-3 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.6)]"></span>
          <span>YELLOW = PENDING</span>
        </div>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-3 h-3 rounded-full bg-slate-500"></span>
          <span>GRAY = UNKNOWN</span>
        </div>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-3 h-3 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]"></span>
          <span className="text-blue-400 font-bold">BLUE = RECOMMENDED</span>
        </div>
      </div>

      {/* Dynamic SVG Map */}
      <div className="w-full flex-1 relative flex items-center justify-center min-h-[300px]">
        <svg 
          viewBox={`0 0 ${topology.width} ${topology.height}`} 
          className="w-full h-full object-contain drop-shadow-2xl"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Floor Background */}
          <rect width={topology.width} height={topology.height} fill="#0f172a" rx="20" />
          
          {/* Draw Lanes */}
          {topology.lanes.map((lane, i) => (
            <g key={`lane_${i}`}>
              <rect x={lane.x} y={lane.y} width={lane.width} height={lane.height} fill="#1e293b" />
              {lane.type === 'HORIZONTAL' && (
                 <line x1={lane.x} y1={lane.y + lane.height/2} x2={lane.x + lane.width} y2={lane.y + lane.height/2} stroke="#cbd5e1" strokeWidth="2" strokeDasharray="15,20" opacity="0.3" />
              )}
              {lane.type === 'VERTICAL' && (
                 <line x1={lane.x + lane.width/2} y1={lane.y} x2={lane.x + lane.width/2} y2={lane.y + lane.height} stroke="#cbd5e1" strokeWidth="2" strokeDasharray="15,20" opacity="0.3" />
              )}
            </g>
          ))}

          {/* Entrance Gate */}
          <path d={`M${topology.nodes['entrance'].x - 40},${topology.nodes['entrance'].y} L${topology.nodes['entrance'].x + 40},${topology.nodes['entrance'].y}`} stroke="#fbbf24" strokeWidth="8" />
          <text x={topology.nodes['entrance'].x} y={topology.nodes['entrance'].y + 25} fill="#fbbf24" fontSize="16" fontWeight="bold" textAnchor="middle" opacity="0.8">ENTRANCE</text>

          {/* Draw Slots */}
          {topology.slots.map(slot => {
            const actualSlot = lot.slots.find(s => s.id === slot.id);
            const isTarget = targetSlotId === slot.id;
            
            // Color Mapping based on Requirement 17
            let fill = '#020617';
            let stroke = '#475569';
            let textFill = '#94a3b8';

            if (isTarget) {
              // BLUE = USER RECOMMENDED / TARGET
              fill = 'rgba(59, 130, 246, 0.25)';
              stroke = '#3b82f6';
              textFill = '#60a5fa';
            } else if (actualSlot?.status === 'OCCUPIED') {
              // RED = OCCUPIED
              fill = 'rgba(239, 68, 68, 0.2)';
              stroke = '#ef4444';
              textFill = '#f87171';
            } else if (actualSlot?.status === 'RESERVED') {
              // YELLOW = PENDING / RESERVED
              fill = 'rgba(245, 158, 11, 0.2)';
              stroke = '#f59e0b';
              textFill = '#fbbf24';
            } else if (actualSlot?.status === 'MAINTENANCE') {
              // GRAY = UNKNOWN / MAINTENANCE
              fill = 'rgba(71, 85, 105, 0.2)';
              stroke = '#64748b';
              textFill = '#64748b';
            } else {
              // GREEN = FREE / AVAILABLE
              fill = 'rgba(16, 185, 129, 0.12)';
              stroke = '#10b981';
              textFill = '#34d399';
            }

            return (
              <g key={slot.id}>
                {isTarget && (
                  <rect 
                    x={slot.x} 
                    y={slot.y} 
                    width={slot.width} 
                    height={slot.height} 
                    fill="none" 
                    stroke="#3b82f6" 
                    strokeWidth="4" 
                    className="animate-pulse" 
                    filter="drop-shadow(0 0 10px rgba(59,130,246,0.9))"
                  />
                )}
                <rect 
                  x={slot.x} 
                  y={slot.y} 
                  width={slot.width} 
                  height={slot.height} 
                  fill={fill} 
                  stroke={stroke} 
                  strokeWidth="2"
                  rx="4"
                />
                <text 
                  x={slot.x + slot.width/2} 
                  y={slot.y + slot.height/2 + 5} 
                  fill={textFill} 
                  fontSize="14" 
                  fontWeight="bold" 
                  textAnchor="middle"
                >
                  {slot.number}
                </text>
                {actualSlot?.status === 'OCCUPIED' && !isTarget && (
                   <path 
                     d={`M${slot.x+10},${slot.y+15} L${slot.x+slot.width-10},${slot.y+15} L${slot.x+slot.width-10},${slot.y+slot.height-15} L${slot.x+10},${slot.y+slot.height-15} Z`} 
                     fill="#ef4444" 
                     opacity="0.4"
                   />
                )}
              </g>
            );
          })}

          {/* Route Path Highlights */}
          {routePath.length > 0 && (
            <polyline 
              points={routePoints} 
              fill="none" 
              stroke="#0ea5e9" 
              strokeWidth="6" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              filter="drop-shadow(0 0 12px rgba(14,165,233,0.8))"
              className="animate-pulse opacity-90"
            />
          )}

          {/* Vehicle Marker Animation */}
          {vehiclePos && (
            <g transform={`translate(${vehiclePos.x}, ${vehiclePos.y}) rotate(${vehiclePos.angle + 90})`}>
              <circle cx="0" cy="0" r="20" fill="rgba(14,165,233,0.2)" className="animate-ping" />
              <rect x="-10" y="-16" width="20" height="32" rx="4" fill="#38bdf8" stroke="#0284c7" strokeWidth="2" filter="drop-shadow(0 0 8px rgba(56,189,248,0.8))" />
              {/* Windshield */}
              <rect x="-8" y="-6" width="16" height="8" rx="2" fill="#0f172a" />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
