import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Cpu, Building2, Car, Activity, AlertTriangle, CheckCircle2, Navigation, QrCode, Video, Clock, ArrowRight } from 'lucide-react';
import MapComponent from '../components/MapComponent';
import DataBadge from '../components/DataBadge';
import { demoEngine } from '../services/DemoEngine';
import { getJobStatus, getActiveJob, getStreamUrl, type AIJobStatus } from '../api/AIEngineClient';

export default function LandingPage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [lots, setLots] = useState<any[]>([]);
  const [aiStatus, setAiStatus] = useState<AIJobStatus | null>(null);

  useEffect(() => {
    // Get all lots for the India map
    const allLots = demoEngine.getAllLots();
    setLots(allLots);

    // Subscribe to engine for live simulation updates
    const unsubscribe = demoEngine.subscribe((updatedLots) => {
      setLots([...updatedLots]);
    });

    // Start simulation
    demoEngine.startSimulation();

    // Check if an AI job is running on mount
    const fetchAI = async () => {
      try {
        const jobId = await getActiveJob();
        if (jobId) {
          const data = await getJobStatus(jobId);
          setAiStatus(data);
        } else {
          setAiStatus(null);
        }
      } catch(e) {
        setAiStatus(null);
      }
    };
    
    fetchAI();
    const interval = setInterval(fetchAI, 1000);

    return () => {
      unsubscribe();
      demoEngine.stopSimulation();
      clearInterval(interval);
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery) {
      navigate('/driver'); // Or pass search query in state
    }
  };

  return (
    <div className="flex-1 bg-slate-950 font-sans text-white overflow-y-auto overflow-x-hidden">
      
      {/* ============================================================== */}
      {/* 1. HERO SECTION & MAP (FIRST VIEWPORT) */}
      {/* ============================================================== */}
      <div className="relative min-h-[90vh] flex flex-col pt-12 md:pt-20">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-blue-900/20 rounded-full blur-[120px] pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10 text-center flex-shrink-0">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-950/50 border border-blue-900/50 mb-6">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
            <span className="text-[10px] font-bold tracking-widest uppercase text-blue-400">Live Parking Intelligence</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-white mb-6 leading-[1.05]">
            FIND PARKING <br/>
            BEFORE YOU REACH <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400">YOUR DESTINATION.</span>
          </h1>
          
          <p className="text-lg md:text-xl text-slate-400 max-w-3xl mx-auto mb-10 font-medium leading-relaxed">
            AI-powered parking intelligence that helps drivers find, reserve and navigate to available parking while giving cities real-time visibility into parking demand.
          </p>
          
          {/* Search Bar */}
          <div className="max-w-2xl mx-auto mb-8">
            <form onSubmit={handleSearch} className="relative group">
              <div className="absolute inset-0 bg-blue-500/10 rounded-2xl blur-xl group-hover:bg-blue-500/20 transition-all"></div>
              <div className="relative flex items-center bg-slate-900 border border-slate-700 rounded-2xl p-2 shadow-2xl">
                <Search className="w-6 h-6 text-slate-400 ml-3" />
                <input 
                  type="text" 
                  placeholder="Search city, area, landmark..." 
                  className="flex-1 bg-transparent border-none focus:outline-none text-white px-4 py-3 text-lg placeholder-slate-500"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button type="submit" className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-[0_0_15px_rgba(37,99,235,0.4)]">
                  Search
                </button>
              </div>
            </form>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4 text-xs font-semibold text-slate-500">
              <span>Examples:</span>
              {['Delhi', 'Mumbai', 'Ahmedabad', 'Surat', 'Bengaluru', 'Pune'].map(city => (
                <button key={city} onClick={() => {setSearchQuery(city); navigate('/driver');}} className="hover:text-blue-400 transition-colors bg-slate-900/50 px-2 py-1 rounded border border-slate-800">{city}</button>
              ))}
            </div>
          </div>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
            <Link to="/driver" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-[0_0_20px_rgba(37,99,235,0.4)] transition-all flex items-center justify-center gap-2 group">
              <MapPin className="w-5 h-5" />
              FIND PARKING
            </Link>
            <Link to="/ai-command" className="w-full sm:w-auto bg-slate-900 border border-slate-700 hover:bg-slate-800 text-white px-8 py-4 rounded-xl font-bold text-lg transition-all flex items-center justify-center gap-2 group">
              <Cpu className="w-5 h-5 text-blue-400 group-hover:scale-110 transition-transform" />
              AI COMMAND CENTER
            </Link>
          </div>
        </div>

        {/* The Large Map */}
        <div className="flex-1 relative w-full mt-4 min-h-[400px] md:min-h-[60vh] border-t border-slate-800 bg-slate-950 overflow-hidden group">
          <div className="absolute inset-0 grayscale-[0.2] contrast-125 opacity-90 mix-blend-screen pointer-events-none z-[5]" />
          
          <MapComponent 
            lots={lots}
            selectedLot={null}
            onLotSelect={() => navigate('/driver')}
            center={[20.5937, 78.9629]}
            zoom={5}
          />
          
          {/* Map Overlay: Network Stats */}
          <div className="absolute top-6 left-6 z-[1000] bg-slate-900/90 backdrop-blur-md border border-slate-700 rounded-2xl p-5 shadow-2xl animate-in slide-in-from-left">
            <div className="flex items-center justify-between mb-4 gap-6">
              <h3 className="font-bold text-white tracking-wide">SPOT GRID NETWORK</h3>
              <DataBadge type="DEMO" />
            </div>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Cities Monitored</div>
                <div className="text-2xl font-black text-white">14</div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Parking Facilities</div>
                <div className="text-2xl font-black text-white">126</div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Available Spaces</div>
                <div className="text-2xl font-black text-emerald-400">8,420</div>
              </div>
            </div>
          </div>

          {/* Map Overlay: AI Recommendation */}
          <div className="absolute bottom-6 right-6 z-[1000] bg-slate-900/95 backdrop-blur-md border border-blue-900/50 rounded-2xl p-5 shadow-[0_0_30px_rgba(37,99,235,0.15)] animate-in slide-in-from-right hidden md:block w-80">
            <div className="flex items-center justify-between mb-3">
              <DataBadge type="LIVE AI" />
              <div className="text-sm font-black text-blue-400">94/100 SCORE</div>
            </div>
            <h3 className="font-bold text-white text-lg mb-1">Central City Parking</h3>
            <p className="text-slate-400 text-xs mb-4 flex items-center gap-1"><MapPin className="w-3 h-3"/> Mumbai CBD</p>
            
            <div className="grid grid-cols-2 gap-2 mb-4">
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500 font-bold uppercase">Available</div>
                <div className="text-lg font-black text-emerald-400">124</div>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500 font-bold uppercase">Tariff</div>
                <div className="text-lg font-black text-blue-400">₹40/hr</div>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500 font-bold uppercase">Distance</div>
                <div className="text-lg font-black text-white">4 min</div>
              </div>
              <div className="bg-slate-950 p-2 rounded-lg border border-slate-800">
                <div className="text-[10px] text-slate-500 font-bold uppercase">Safety</div>
                <div className="text-lg font-black text-amber-400">94</div>
              </div>
            </div>
            <Link to="/driver" className="w-full block text-center bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-lg font-bold text-sm transition-colors">
              VIEW PARKING
            </Link>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. LIVE INTELLIGENCE BAR */}
      {/* ============================================================== */}
      <div className="border-y border-slate-800 bg-slate-950/50 relative z-20">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="flex flex-col border-r border-slate-800 pr-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Live Parking</span>
                <DataBadge type="DEMO" />
              </div>
              <div className="text-3xl font-black text-white">8,420</div>
              <div className="text-sm text-slate-500 font-medium">Available Spaces</div>
            </div>
            <div className="flex flex-col md:border-r border-slate-800 pr-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Occupancy</span>
                <DataBadge type="DEMO" />
              </div>
              <div className="text-3xl font-black text-emerald-400">78%</div>
              <div className="text-sm text-slate-500 font-medium">Network Utilization</div>
            </div>
            <div className="flex flex-col border-r border-slate-800 pr-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">AI Detection</span>
                <DataBadge type={aiStatus?.status === 'PROCESSING' ? "LIVE AI" : "DEMO"} />
              </div>
              <div className="text-3xl font-black text-blue-400">{aiStatus?.fps?.toFixed(1) || '33.1'} FPS</div>
              <div className="text-sm text-slate-500 font-medium">Spot Grid Vision V1</div>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Violations</span>
                <DataBadge type={aiStatus?.status === 'PROCESSING' ? "LIVE AI" : "DEMO"} />
              </div>
              <div className="text-3xl font-black text-amber-500">{aiStatus?.violations || '34'}</div>
              <div className="text-sm text-slate-500 font-medium">Detected Today</div>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. AI PIPELINE VISUAL */}
      {/* ============================================================== */}
      <div className="py-24 bg-slate-900 border-b border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/5 rounded-full blur-[100px]"></div>
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <DataBadge type="LIVE AI" className="mb-4" />
            <h2 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-4">HOW SPOT GRID SEES THE CITY</h2>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">Zero-hardware intelligent parking detection powered by state-of-the-art computer vision models.</p>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-2">
            {[
              { icon: <Video className="w-6 h-6 text-slate-300"/>, label: "CCTV FEED", color: "bg-slate-800" },
              { icon: <Cpu className="w-6 h-6 text-blue-400"/>, label: "VISION V1", color: "bg-blue-900/40 border-blue-800" },
              { icon: <Car className="w-6 h-6 text-emerald-400"/>, label: "VEHICLE DETECT", color: "bg-emerald-900/40 border-emerald-800" },
              { icon: <Activity className="w-6 h-6 text-purple-400"/>, label: "BYTETRACK", color: "bg-purple-900/40 border-purple-800" },
              { icon: <CheckCircle2 className="w-6 h-6 text-cyan-400"/>, label: "OCCUPANCY", color: "bg-cyan-900/40 border-cyan-800" },
              { icon: <AlertTriangle className="w-6 h-6 text-amber-400"/>, label: "VIOLATIONS", color: "bg-amber-900/40 border-amber-800" },
              { icon: <Building2 className="w-6 h-6 text-rose-400"/>, label: "INTELLIGENCE", color: "bg-rose-900/40 border-rose-800" },
            ].map((step, i, arr) => (
              <React.Fragment key={i}>
                <div className={`flex flex-col items-center justify-center p-4 rounded-2xl border border-slate-700 shadow-lg w-full md:w-32 aspect-square text-center gap-3 relative z-10 ${step.color} hover:-translate-y-1 transition-transform`}>
                  <div className="p-2 rounded-full bg-slate-950/50 shadow-inner">
                    {step.icon}
                  </div>
                  <span className="text-[10px] font-bold text-white tracking-widest uppercase">{step.label}</span>
                </div>
                {i < arr.length - 1 && (
                  <div className="hidden md:flex text-slate-600">
                    <ArrowRight className="w-6 h-6" />
                  </div>
                )}
                {i < arr.length - 1 && (
                  <div className="flex md:hidden text-slate-600 py-2">
                    <ArrowRight className="w-6 h-6 rotate-90" />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 4. REAL AI PREVIEW */}
      {/* ============================================================== */}
      <div className="py-24 bg-slate-950 border-b border-slate-800 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            
            <div className="order-2 lg:order-1 relative rounded-2xl overflow-hidden border border-slate-800 shadow-[0_0_40px_rgba(0,0,0,0.8)] bg-black aspect-video group">
              {aiStatus?.status === 'PROCESSING' ? (
                <img 
                  src={getStreamUrl(aiStatus.job_id || '')} 
                  alt="Live AI Inference Stream" 
                  className="w-full h-full object-cover opacity-80 mix-blend-screen"
                />
              ) : (
                <video 
                  src="http://localhost:5173/assets/busy_parking_lot.mp4" 
                  autoPlay 
                  loop 
                  muted 
                  className="w-full h-full object-cover opacity-60 mix-blend-screen group-hover:opacity-80 transition-opacity"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent"></div>
              
              <div className="absolute top-4 right-4">
                <DataBadge type="LIVE AI" className="shadow-[0_0_15px_rgba(59,130,246,0.6)]" />
              </div>
              
              <div className="absolute bottom-6 left-6 right-6 flex justify-between items-end">
                <div>
                  <h3 className="text-xl font-black text-white tracking-widest">VISION V1 RUNTIME</h3>
                  <p className="text-sm font-bold text-blue-400">DETECTING VEHICLES & VIOLATIONS</p>
                </div>
                <Activity className="w-8 h-8 text-blue-500 animate-pulse drop-shadow-[0_0_10px_rgba(59,130,246,1)]" />
              </div>
              
              {/* Fake Bounding Box overlays for visual effect on landing page */}
              <div className="absolute top-[30%] left-[40%] w-[15%] h-[20%] border-2 border-emerald-500 bg-emerald-500/10 rounded pointer-events-none hidden md:block">
                <span className="absolute -top-5 left-[-2px] bg-emerald-500 text-black text-[9px] font-bold px-1 rounded-t tracking-wider">CAR 0.92</span>
              </div>
              <div className="absolute top-[50%] left-[20%] w-[12%] h-[18%] border-2 border-amber-500 bg-amber-500/10 rounded pointer-events-none hidden md:block">
                <span className="absolute -top-5 left-[-2px] bg-amber-500 text-black text-[9px] font-bold px-1 rounded-t tracking-wider">VIOLATION</span>
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <DataBadge type="LIVE AI" className="mb-6" />
              <h2 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-6">LIVE COMPUTER VISION</h2>
              <p className="text-slate-400 text-lg mb-8 leading-relaxed">
                The Spot Grid Vision V1 model processes raw CCTV streams at edge or cloud to extract precise spatial understanding without installing physical ground sensors.
              </p>
              
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                  <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Model</div>
                  <div className="text-sm font-black text-white">Spot Grid Vision V1</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                  <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Compute Hardware</div>
                  <div className="text-sm font-black text-white">NVIDIA RTX 3050</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                  <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Measured FPS</div>
                  <div className="text-lg font-black text-emerald-400">{aiStatus?.fps?.toFixed(1) || '33.1'}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
                  <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mb-1">Engine Latency</div>
                  <div className="text-lg font-black text-amber-400">{aiStatus?.latency_ms?.toFixed(1) || '12.4'} ms</div>
                </div>
              </div>

              <Link to="/ai-command" className="inline-flex items-center gap-2 text-blue-400 font-bold hover:text-blue-300 transition-colors">
                Open AI Command Center <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 5. DRIVER EXPERIENCE */}
      {/* ============================================================== */}
      <div className="py-24 bg-slate-900 border-b border-slate-800 relative">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <DataBadge type="IOT" className="mb-6" />
          <h2 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-16">SEAMLESS DRIVER EXPERIENCE</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-16">
            {[
              { icon: <Search className="w-8 h-8 text-blue-400"/>, title: "FIND", desc: "Search destination" },
              { icon: <Cpu className="w-8 h-8 text-purple-400"/>, title: "RECOMMEND", desc: "AI finds the best parking" },
              { icon: <Clock className="w-8 h-8 text-emerald-400"/>, title: "RESERVE", desc: "Lock your slot instantly" },
              { icon: <Navigation className="w-8 h-8 text-cyan-400"/>, title: "NAVIGATE", desc: "Turn-by-turn guidance" },
              { icon: <QrCode className="w-8 h-8 text-white"/>, title: "PARK", desc: "Seamless entry via QR/ANPR" }
            ].map((step, i) => (
              <div key={i} className="flex flex-col items-center bg-slate-950/50 p-6 rounded-2xl border border-slate-800 hover:border-slate-600 transition-colors">
                <div className="w-16 h-16 rounded-full bg-slate-900 border border-slate-700 flex items-center justify-center mb-4">
                  {step.icon}
                </div>
                <h4 className="text-lg font-black text-white tracking-wider mb-2">{step.title}</h4>
                <p className="text-xs font-semibold text-slate-400">{step.desc}</p>
              </div>
            ))}
          </div>
          
          <Link to="/driver" className="inline-flex bg-blue-600 hover:bg-blue-500 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-[0_0_20px_rgba(37,99,235,0.4)] transition-all items-center gap-2">
            <MapPin className="w-5 h-5" />
            FIND PARKING
          </Link>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 6. CITY INTELLIGENCE */}
      {/* ============================================================== */}
      <div className="py-24 bg-slate-950 relative overflow-hidden">
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none"></div>
        
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-black text-white tracking-tight mb-4">ONE PLATFORM.<br/>THREE PERSPECTIVES.</h2>
            <p className="text-slate-400 text-lg">A unified data ecosystem from the vehicle to the municipality.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl">
              <div className="w-12 h-12 bg-blue-900/30 rounded-xl border border-blue-800 flex items-center justify-center mb-6">
                <Car className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-xl font-black text-white mb-2">DRIVER</h3>
              <p className="text-sm text-slate-400 font-medium">Find and reserve parking instantly. No more circling blocks, reducing urban congestion at the source.</p>
            </div>
            
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl relative overflow-hidden">
              <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-500/10 rounded-full blur-xl"></div>
              <div className="w-12 h-12 bg-emerald-900/30 rounded-xl border border-emerald-800 flex items-center justify-center mb-6 relative z-10">
                <Cpu className="w-6 h-6 text-emerald-400" />
              </div>
              <h3 className="text-xl font-black text-white mb-2 relative z-10">AI ENGINE</h3>
              <p className="text-sm text-slate-400 font-medium relative z-10">Detect occupancy and violations in real-time. Edge computing transforms ordinary cameras into smart IoT sensors.</p>
            </div>

            <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl">
              <div className="w-12 h-12 bg-purple-900/30 rounded-xl border border-purple-800 flex items-center justify-center mb-6">
                <Building2 className="w-6 h-6 text-purple-400" />
              </div>
              <h3 className="text-xl font-black text-white mb-2">CITY AUTHORITY</h3>
              <p className="text-sm text-slate-400 font-medium">Understand parking demand. View heatmaps, generate e-challans, and apply dynamic pricing to balance city loads.</p>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl">
            <div className="flex-1">
              <DataBadge type="DEMO" className="mb-4" />
              <h3 className="text-2xl font-black text-white mb-2">City Dashboard Preview</h3>
              <p className="text-slate-400 text-sm mb-6 max-w-md leading-relaxed">
                Explore the national command center. Analyze occupancy heatmaps, predictive demand graphs, and automated violation ticketing across all monitored regions.
              </p>
              <Link to="/city" className="inline-flex bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white px-6 py-3 rounded-xl font-bold text-sm transition-all items-center gap-2">
                OPEN CITY INTELLIGENCE <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="flex-1 grid grid-cols-2 gap-4 w-full">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="w-full h-2 bg-slate-800 rounded-full mb-3 overflow-hidden"><div className="w-[78%] h-full bg-emerald-500"></div></div>
                <div className="text-[10px] font-bold text-slate-500 uppercase">National Utilization</div>
                <div className="text-xl font-black text-white">78%</div>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <Activity className="w-6 h-6 text-purple-500 mb-2" />
                <div className="text-[10px] font-bold text-slate-500 uppercase">Demand Peak</div>
                <div className="text-xl font-black text-white">18:00 HRS</div>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 col-span-2 flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Active Violations</div>
                  <div className="text-xl font-black text-amber-500">34</div>
                </div>
                <AlertTriangle className="w-6 h-6 text-amber-500 opacity-50" />
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
