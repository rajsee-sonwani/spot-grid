import React, { useState, useEffect } from 'react';
import { 
  Search, MapPin, Navigation2, Battery, ShieldCheck, 
  CheckCircle2, ArrowRightLeft, Sparkles, AlertTriangle, Check, RefreshCw, X,
  CreditCard, QrCode, Award, CheckCircle, Zap
} from 'lucide-react';
import MapComponent from '../components/MapComponent';
import IndoorParkingMap from '../components/IndoorParkingMap';
import LocationSearchInput from '../components/LocationSearchInput';
import { useNavigate } from 'react-router-dom';
import { demoEngine } from '../services/DemoEngine';
import { addBooking, cancelBooking, getReservedSlots } from '../services/BookingStorage';
import { calculateConsensus, seedDemoCommunityReports, addCommunityReport } from '../services/CommunityStorage';
import { navigationService, getFacilityEntrance, type NavigationSession } from '../services/navigationService';
import type { ParkingLot, DataSource } from '../types';
import DataBadge from '../components/DataBadge';

export default function ConsumerApp() {
  // Destination-Based Search State
  const [origin, setOrigin] = useState<{ name: string; lat: number; lng: number }>({
    name: 'Parul University, Vadodara',
    lat: 22.2887,
    lng: 73.3634
  });
  const [originText, setOriginText] = useState('Parul University, Vadodara');

  const [destination, setDestination] = useState<{ name: string; lat: number; lng: number }>({
    name: 'Vadodara Railway Station',
    lat: 22.3108,
    lng: 73.1811
  });
  const [destinationText, setDestinationText] = useState('Vadodara Railway Station');

  const [forcedRadiusKm] = useState<number | undefined>(undefined);
  const [activeRadiusKm, setActiveRadiusKm] = useState<number>(1.0);
  const [searchStage, setSearchStage] = useState<string | null>(null);

  // Parking Lots State
  const [lots, setLots] = useState<ParkingLot[]>([]);
  const [selectedLot, setSelectedLot] = useState<ParkingLot | null>(null);
  const [liveEvent, setLiveEvent] = useState<string | null>(null);

  // Route & Navigation Session
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>({ lat: 22.2887, lng: 73.3634 });
  const [routeData, setRouteData] = useState<{ geometry: [number, number][], distance: number, duration: number } | null>(null);
  const [navSession, setNavSession] = useState<NavigationSession | null>(null);

  // Indoor Navigation States
  const [demoMode, setDemoMode] = useState(false);
  const [navInstructions, setNavInstructions] = useState<{ text: string, distance: number }[]>([]);
  const [recommendedSlotId, setRecommendedSlotId] = useState<string | null>(null);
  
  // Booking & Payment State
  const navigate = useNavigate();
  const [showBooking, setShowBooking] = useState(false);
  const [bookingStatus, setBookingStatus] = useState<'IDLE' | 'PROCESSING' | 'UPI' | 'SUCCESS'>('IDLE');
  const [durationHours, setDurationHours] = useState(2);
  const [vehicleNumber, setVehicleNumber] = useState('GJ-06-AB-1234');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'CREDITS'>('UPI');
  const [currentBookingId, setCurrentBookingId] = useState<string | null>(null);
  const [allocatedSlotNumber, setAllocatedSlotNumber] = useState<string>('A-02');
  const [bookingError, setBookingError] = useState<string | null>(null);

  // Modals State
  const [showInternalNav, setShowInternalNav] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);

  // Community Reporting State
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({
    status: 'AVAILABLE' as 'AVAILABLE' | 'ALMOST_FULL' | 'FULL' | 'CLOSED' | 'UNAVAILABLE' | 'NOT_FOUND' | 'OTHER',
    spaces: '',
    comment: ''
  });

  // Filters State
  const [filterAvailable, setFilterAvailable] = useState(false);
  const [filterEV, setFilterEV] = useState(false);
  const [filterSafety, setFilterSafety] = useState(false);

  // Subscribe to Navigation Service
  useEffect(() => {
    const unsub = navigationService.subscribe((session) => {
      setNavSession(session ? { ...session } : null);
      if (session) {
        setUserLocation(session.currentPos);
        setRouteData({
          geometry: session.routeGeometry,
          distance: session.distanceMeters,
          duration: session.etaSeconds
        });
      }
    });
    return () => unsub();
  }, []);

  // Perform Destination-Based Parking Search
  const executeDestinationSearch = (overrideRadius?: number) => {
    setSearchStage('Finding destination...');

    setTimeout(() => {
      setSearchStage('Searching nearby parking...');
      setTimeout(() => {
        setSearchStage('Checking availability...');
        setTimeout(() => {
          setSearchStage('Ranking parking options...');
          setTimeout(() => {
            const { lots: searchResults, radiusUsedKm } = demoEngine.getLotsNearDestination(
              destination.lat,
              destination.lng,
              overrideRadius || forcedRadiusKm,
              destination.name
            );

            // Inject community consensus
            const enriched = searchResults.map(lot => ({
              ...lot,
              communityConsensus: calculateConsensus(lot.id)
            }));

            setLots(enriched);
            setActiveRadiusKm(radiusUsedKm);
            if (enriched.length > 0) {
              setSelectedLot(enriched[0]);
            } else {
              setSelectedLot(null);
            }
            setSearchStage(null);
          }, 150);
        }, 150);
      }, 150);
    }, 150);
  };

  // Initial load search for Vadodara Railway Station
  useEffect(() => {
    executeDestinationSearch();
  }, []);

  // Subscribe to demoEngine live updates
  useEffect(() => {
    const unsubscribe = demoEngine.subscribe((_updatedLots, msg) => {
      seedDemoCommunityReports();
      if (destination) {
        const { lots: freshNear } = demoEngine.getLotsNearDestination(
          destination.lat,
          destination.lng,
          activeRadiusKm,
          destination.name
        );
        setLots(freshNear);
        setSelectedLot(prev => {
          if (!prev) return null;
          const match = freshNear.find(l => l.id === prev.id);
          return match ? { ...match } : prev;
        });
      }

      if (msg) {
        setLiveEvent(msg);
        setTimeout(() => setLiveEvent(null), 4000);
      }
    });

    demoEngine.startSimulation();
    return () => {
      unsubscribe();
      demoEngine.stopSimulation();
    };
  }, [destination, activeRadiusKm]);

  // Swap Origin and Destination
  const handleSwapLocations = () => {
    const tempLoc = { ...origin };
    const tempText = originText;
    setOrigin(destination);
    setOriginText(destinationText);
    setDestination(tempLoc);
    setDestinationText(tempText);
  };

  // Distance helper
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return (R * c).toFixed(1);
  };

  // AI Recommendation Scoring
  const getAIMatchScore = (lot: ParkingLot) => {
    let score = 0;
    const reasons = [];

    const distKm = lot.distanceKm || calculateDistance(destination.lat, destination.lng, lot.lat, lot.lng);
    const distNum = typeof distKm === 'string' ? parseFloat(distKm) : distKm;

    if (distNum <= 0.5) {
      score += 40;
      reasons.push("0.4 km from destination");
    } else if (distNum <= 1.0) {
      score += 25;
      reasons.push("Within 1 km radius");
    } else {
      score += 10;
      reasons.push(`${distNum} km from destination`);
    }

    const availabilityRatio = lot.availableSlots / lot.totalSlots;
    if (availabilityRatio > 0.25) {
      score += 30;
      reasons.push("High slot availability");
    } else if (availabilityRatio > 0.05) {
      score += 15;
      reasons.push("Slots available");
    }

    if (lot.dataSource === 'LIVE_CCTV') {
      score += 15;
      reasons.push("Live AI Verified");
    } else if (lot.dataSource === 'LIVE_IOT') {
      score += 10;
      reasons.push("Live Sensor Data");
    }

    if (lot.pricePerHour <= 25) {
      score += 15;
      reasons.push("Low price ₹" + lot.pricePerHour + "/hr");
    }

    return { score: Math.min(100, score), reasons };
  };

  // Open Booking Modal for Selected Lot
  const handleOpenBooking = (lot: ParkingLot) => {
    setSelectedLot(lot);
    setBookingError(null);

    const reserved = getReservedSlots(lot.id);
    const freeSlotObj = lot.slots.find(s => s.status === 'AVAILABLE' && !reserved.includes(s.number));
    const freeSlot = freeSlotObj?.number || (lot.slots.find(s => !reserved.includes(s.number))?.number || 'A-02');
    
    setAllocatedSlotNumber(freeSlot);
    setRecommendedSlotId(freeSlotObj?.id || 'slot_2');
    setShowBooking(true);
    setBookingStatus('IDLE');
  };

  // Process Booking Payment with double-booking check & validation
  const handleProcessPayment = () => {
    if (!selectedLot) return;

    if (!allocatedSlotNumber) {
      setBookingError('Please select an available parking slot.');
      return;
    }
    if (!vehicleNumber.trim()) {
      setBookingError('Please enter a valid vehicle registration number.');
      return;
    }

    setBookingError(null);
    setBookingStatus('PROCESSING');

    setTimeout(() => {
      try {
        const amount = selectedLot.pricePerHour * durationHours;
        const newBookingId = addBooking({
          lotId: selectedLot.id,
          lotName: selectedLot.name,
          slotNumber: allocatedSlotNumber,
          vehicleNumber: vehicleNumber.trim().toUpperCase(),
          amount,
          durationHours,
          facilityLat: selectedLot.lat,
          facilityLng: selectedLot.lng
        });

        setCurrentBookingId(newBookingId);
        setBookingStatus('SUCCESS');
      } catch (err: any) {
        setBookingError('Sorry, this slot was just booked by another user. Please select a different slot.');
        setBookingStatus('IDLE');
      }
    }, 800);
  };

  // Cancel current booking
  const handleCancelCurrentBooking = () => {
    if (currentBookingId) {
      cancelBooking(currentBookingId);
      setLiveEvent(`Booking #${currentBookingId} cancelled. Slot ${allocatedSlotNumber} is now FREE.`);
      setTimeout(() => setLiveEvent(null), 4000);
    }
    setShowBooking(false);
    setBookingStatus('IDLE');
    setCurrentBookingId(null);
  };

  // Start Navigation handler
  const handleStartNavigation = async () => {
    if (!selectedLot) return;

    const allocated = allocatedSlotNumber || recommendedSlotId?.replace('slot_', 'A-') 
      || selectedLot.slots.find(s => s.status === 'AVAILABLE')?.number 
      || 'A-12';

    setShowBooking(false);

    await navigationService.startNavigation(
      selectedLot,
      allocated,
      currentBookingId || 'PW-DCD8BD',
      { lat: origin.lat, lng: origin.lng }
    );
  };

  // ESC Key listener for Exit Navigation modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && navSession) {
        setShowExitModal(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navSession]);

  const handleExitNavigation = () => {
    navigationService.stopNavigation();
    setShowInternalNav(false);
    setDemoMode(false);
  };

  // Restore booking view from URL Query Params (e.g. from History page)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlLotId = params.get('lotId');
    const urlBookingId = params.get('bookingId');
    if (urlLotId && lots.length > 0) {
      const foundLot = lots.find(l => l.id === urlLotId);
      if (foundLot) {
        setSelectedLot(foundLot);
        setShowBooking(true);
        setBookingStatus('SUCCESS');
        if (urlBookingId) {
          setCurrentBookingId(urlBookingId);
        }
      }
    }
  }, [lots]);

  const handleGuideToIndoorSlot = () => {
    navigationService.setSessionState('INDOOR_NAVIGATION');
    setShowInternalNav(true);
  };

  // OSRM Routing from Origin to Selected Parking
  useEffect(() => {
    if (selectedLot && origin) {
      fetch(`https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${selectedLot.lng},${selectedLot.lat}?overview=full&geometries=geojson`)
        .then(res => res.json())
        .then(data => {
          if (data.routes && data.routes.length > 0) {
            const route = data.routes[0];
            const coords = route.geometry.coordinates.map((c: [number, number]) => [c[1], c[0]]);
            setRouteData({
              geometry: coords,
              distance: route.distance,
              duration: route.duration
            });
          }
        })
        .catch(err => {
          console.warn("OSRM Routing fallback:", err);
          setRouteData(null);
        });
    } else {
      setRouteData(null);
    }
  }, [selectedLot, origin]);

  // Submit Community Report
  const handleCommunityReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLot) return;

    addCommunityReport({
      facilityId: selectedLot.id,
      status: reportForm.status,
      spacesApprox: reportForm.spaces ? parseInt(reportForm.spaces, 10) : undefined,
      comment: reportForm.comment,
      location: { lat: origin.lat, lng: origin.lng }
    });

    setLiveEvent(`Community report submitted for ${selectedLot.name}`);
    setTimeout(() => setLiveEvent(null), 4000);
    setShowReportModal(false);
    setReportForm({ status: 'AVAILABLE', spaces: '', comment: '' });
  };

  // Helper for Data Source Badges
  const renderDataSourceBadge = (source: DataSource) => {
    switch (source) {
      case 'LIVE_CCTV':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            LIVE AI
          </span>
        );
      case 'LIVE_IOT':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            LIVE SENSOR
          </span>
        );
      case 'OPERATOR':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-500/15 border border-purple-500/30 text-purple-400">
            OPERATOR
          </span>
        );
      case 'AI_ESTIMATE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 border border-amber-500/30 text-amber-400">
            ESTIMATED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-500/15 border border-slate-500/30 text-slate-400">
            STATIC
          </span>
        );
    }
  };

  const filteredLots = lots.filter(lot => {
    if (filterAvailable && lot.availableSlots === 0) return false;
    if (filterEV && !lot.hasEVCharging) return false;
    if (filterSafety && !lot.hasSecurity) return false;
    return true;
  });

  const isOutdoorNav = navSession && (navSession.state === 'OUTDOOR_NAVIGATION' || navSession.state === 'ARRIVING_AT_FACILITY');

  return (
    <div className="flex-1 flex overflow-hidden relative font-sans bg-slate-950 text-slate-50">
      
      {/* Left Panel: Search & Discovery */}
      {!navSession && (
        <div className="w-full md:w-[420px] bg-slate-900 flex flex-col z-10 border-r border-slate-800 shrink-0 shadow-[4px_0_24px_rgba(0,0,0,0.5)]">
        
          {/* Top Search Bar Section */}
          <div className="p-4 border-b border-slate-800 bg-slate-900/90 backdrop-blur-md">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 text-white font-black text-base tracking-tight">
                <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center text-xs text-white">P</div>
                <span>Spot Grid Discovery</span>
              </div>
              <DataBadge type="IOT" />
            </div>

            {/* Redesigned Search Section */}
            <div className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 shadow-inner flex flex-col gap-3">
              <LocationSearchInput
                label="YOUR LOCATION"
                value={originText}
                onChange={(val, loc) => {
                  setOriginText(val);
                  if (loc) {
                    setOrigin(loc);
                    setUserLocation({ lat: loc.lat, lng: loc.lng });
                  }
                }}
                isOrigin={true}
                placeholder="Where are you right now?"
              />

              <div className="flex items-center justify-center relative -my-1">
                <div className="w-full h-px bg-slate-800"></div>
                <button
                  type="button"
                  onClick={handleSwapLocations}
                  className="absolute p-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-full text-slate-300 transition-transform active:scale-95 shadow-md"
                  title="Swap Origin & Destination"
                >
                  <ArrowRightLeft className="w-3.5 h-3.5 rotate-90" />
                </button>
              </div>

              <LocationSearchInput
                label="DESTINATION"
                value={destinationText}
                onChange={(val, loc) => {
                  setDestinationText(val);
                  if (loc) setDestination(loc);
                }}
                isOrigin={false}
                placeholder="Search any destination..."
              />

              <button
                type="button"
                onClick={() => executeDestinationSearch()}
                disabled={!!searchStage}
                className="w-full mt-1 bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-extrabold py-3 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 active:scale-[0.98] transition-all"
              >
                {searchStage ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{searchStage}</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>FIND PARKING</span>
                  </>
                )}
              </button>
            </div>

            {/* Filter Pills */}
            <div className="flex gap-2 overflow-x-auto pt-3 scrollbar-hide">
              <button 
                onClick={() => setFilterAvailable(!filterAvailable)}
                className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${filterAvailable ? 'bg-blue-600 text-white border border-blue-500' : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'}`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Available Only
              </button>
              <button 
                onClick={() => setFilterEV(!filterEV)}
                className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${filterEV ? 'bg-blue-600 text-white border border-blue-500' : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'}`}
              >
                <Battery className="w-3.5 h-3.5" /> EV Charging
              </button>
              <button 
                onClick={() => setFilterSafety(!filterSafety)}
                className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors ${filterSafety ? 'bg-blue-600 text-white border border-blue-500' : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'}`}
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Security
              </button>
            </div>
          </div>

          {/* Search Radius & Results Count Banner */}
          <div className="px-4 py-2 bg-slate-900 border-b border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span>Showing options within <strong className="text-blue-400">{activeRadiusKm} km</strong> of {destination.name.split(',')[0]}</span>
            <span className="font-bold text-white bg-slate-800 px-2 py-0.5 rounded-md border border-slate-700">{filteredLots.length} Found</span>
          </div>

          {/* Parking Result Cards */}
          <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
            <div className="flex flex-col gap-3">
              {filteredLots.length === 0 ? (
                /* Empty State */
                <div className="text-center py-10 px-4 bg-slate-950/60 rounded-2xl border border-slate-800">
                  <MapPin className="text-rose-500 w-10 h-10 mx-auto mb-3 animate-bounce" />
                  <h3 className="text-white font-bold text-base mb-1">NO PARKING FOUND NEAR YOUR DESTINATION</h3>
                  <p className="text-slate-400 text-xs mb-4">No parking facilities within {activeRadiusKm} km of {destination.name}.</p>

                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => executeDestinationSearch(2.0)}
                      className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-blue-400 font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider transition-colors"
                    >
                      SEARCH WITHIN 2 KM
                    </button>
                    <button
                      onClick={() => executeDestinationSearch(5.0)}
                      className="w-full bg-slate-800 hover:bg-slate-700 border border-slate-700 text-blue-400 font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider transition-colors"
                    >
                      SEARCH WITHIN 5 KM
                    </button>
                  </div>
                </div>
              ) : (
                filteredLots.map((lot, index) => {
                  const match = getAIMatchScore(lot);
                  const isTopPick = index === 0;
                  const ratio = lot.availableSlots / lot.totalSlots;
                  const occPercent = Math.round(((lot.totalSlots - lot.availableSlots) / lot.totalSlots) * 100);

                  let statusColor = 'text-emerald-400 bg-emerald-950/50 border-emerald-900';
                  let statusText = 'AVAILABLE';

                  if (lot.availableSlots === 0) {
                    statusColor = 'text-rose-400 bg-rose-950/50 border-rose-900';
                    statusText = 'FULL';
                  } else if (ratio < 0.15) {
                    statusColor = 'text-amber-400 bg-amber-950/50 border-amber-900';
                    statusText = 'FILLING FAST';
                  }

                  const distFromDest = lot.distanceKm || calculateDistance(destination.lat, destination.lng, lot.lat, lot.lng);

                  return (
                    <div 
                      key={lot.id} 
                      onClick={() => {
                        setSelectedLot(lot);
                      }}
                      className={`bg-slate-950 rounded-2xl p-4 border transition-all cursor-pointer relative overflow-hidden ${selectedLot?.id === lot.id ? 'border-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.2)] bg-slate-900/90' : 'border-slate-800/90 hover:border-slate-700'}`}
                    >
                      {/* AI Recommended Badge */}
                      {isTopPick && (
                        <div className="mb-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md">
                          <Sparkles className="w-3 h-3 text-cyan-300" />
                          <span>AI RECOMMENDED PARKING</span>
                        </div>
                      )}

                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h3 className="font-bold text-white text-sm mb-0.5 leading-snug">{lot.name}</h3>
                          <p className="text-slate-400 text-xs font-medium flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-rose-400" /> 
                            <span className="text-blue-400 font-bold">{distFromDest} km</span> from destination
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded border uppercase tracking-wider ${statusColor}`}>
                            🟢 {statusText}
                          </span>
                          {renderDataSourceBadge(lot.dataSource)}
                        </div>
                      </div>

                      {/* AI Match Reasons for Top Pick */}
                      {isTopPick && match.reasons.length > 0 && (
                        <div className="my-2 p-2 bg-blue-950/40 border border-blue-900/50 rounded-xl text-[11px] text-blue-300 flex flex-col gap-1">
                          <div className="font-bold text-blue-400 flex items-center gap-1">
                            <span>Why recommended:</span>
                          </div>
                          {match.reasons.map((reason, i) => (
                            <div key={i} className="flex items-center gap-1.5 text-slate-300">
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span>{reason}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Occupancy Stats Bar */}
                      <div className="grid grid-cols-3 gap-2 my-3">
                        <div className="bg-slate-900 rounded-xl p-2 border border-slate-800/80 text-center">
                          <span className="text-slate-500 text-[9px] font-extrabold uppercase">Available</span>
                          <div className="text-base font-black text-emerald-400">{lot.availableSlots} <span className="text-[10px] text-slate-500 font-normal">/ {lot.totalSlots}</span></div>
                        </div>
                        <div className="bg-slate-900 rounded-xl p-2 border border-slate-800/80 text-center">
                          <span className="text-slate-500 text-[9px] font-extrabold uppercase">Occupancy</span>
                          <div className="text-base font-black text-amber-400">{occPercent}%</div>
                        </div>
                        <div className="bg-slate-900 rounded-xl p-2 border border-slate-800/80 text-center">
                          <span className="text-slate-500 text-[9px] font-extrabold uppercase">Rate</span>
                          <div className="text-base font-black text-white">₹{lot.pricePerHour}<span className="text-[10px] font-normal text-slate-500">/hr</span></div>
                        </div>
                      </div>

                      {/* Primary Action Buttons — BOOK & PAY, NAVIGATE, REPORT */}
                      <div className="flex flex-col gap-2 pt-2 border-t border-slate-800/60">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenBooking(lot);
                          }}
                          className="w-full bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black py-2.5 rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 active:scale-[0.98]"
                        >
                          <CreditCard className="w-4 h-4" />
                          <span>BOOK & PAY NOW</span>
                        </button>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLot(lot);
                              handleStartNavigation();
                            }}
                            className="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/40 font-bold py-2 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
                          >
                            <Navigation2 className="w-3.5 h-3.5 fill-current" /> NAVIGATE
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLot(lot);
                              setShowReportModal(true);
                            }}
                            className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2 rounded-xl text-xs border border-slate-700 transition-colors text-center"
                          >
                            REPORT
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Map View */}
      <div className="flex-1 h-full relative">
        
        {/* Toast Event Banner */}
        {liveEvent && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-slate-900/90 border border-blue-500/50 text-white text-xs font-bold px-4 py-2 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping"></span>
            {liveEvent}
          </div>
        )}

        {/* Indoor Navigation View */}
        {showInternalNav && selectedLot ? (
          <div className="absolute inset-0 z-30 bg-slate-950 flex flex-col p-4">
            <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl mb-3 flex justify-between items-center shadow-xl">
              <div>
                <span className="text-[10px] font-extrabold text-blue-400 uppercase tracking-widest">INDOOR 2D SLOT GUIDANCE</span>
                <h3 className="text-lg font-black text-white">{selectedLot.name}</h3>
                <p className="text-xs text-slate-400">Navigating to assigned slot: <strong className="text-blue-400 font-bold">{recommendedSlotId?.replace('slot_', 'A-') || allocatedSlotNumber || 'A-12'}</strong></p>
              </div>
              <button
                onClick={() => setShowInternalNav(false)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold border border-slate-700 transition-colors"
              >
                ← Exit Indoor
              </button>
            </div>

            {/* Turn by turn Indoor Instructions Banner */}
            {navInstructions.length > 0 && (
              <div className="mb-3 p-3 bg-blue-950/60 border border-blue-800/80 rounded-xl flex items-center gap-3 text-sm font-bold text-white shadow-lg">
                <Navigation2 className="w-5 h-5 text-blue-400 rotate-45 shrink-0 animate-pulse" />
                <div>
                  <div className="text-xs text-blue-300 uppercase tracking-wider font-extrabold">Next Instruction</div>
                  <div>{navInstructions[0].text}</div>
                </div>
              </div>
            )}

            <div className="flex-1 relative rounded-2xl overflow-hidden border border-slate-800">
              <IndoorParkingMap
                lot={selectedLot}
                targetSlotId={recommendedSlotId || 'slot_12'}
                demoMode={demoMode}
                onDemoComplete={() => setDemoMode(false)}
                onInstructionsUpdate={(instrs) => setNavInstructions(instrs)}
              />
            </div>
          </div>
        ) : (
          <MapComponent
            lots={lots}
            selectedLot={selectedLot}
            onLotSelect={(lot) => {
              setSelectedLot(lot);
            }}
            center={[destination.lat, destination.lng]}
            zoom={15}
            userLocation={userLocation}
            destinationPoint={{ lat: destination.lat, lng: destination.lng, name: destination.name }}
            routeGeometry={navSession?.routeGeometry || routeData?.geometry}
            completedGeometry={navSession?.completedGeometry}
            remainingGeometry={navSession?.remainingGeometry}
            isNavigating={!!isOutdoorNav}
            destinationEntrance={navSession ? { lat: navSession.entranceLat, lng: navSession.entranceLng } : (selectedLot ? getFacilityEntrance(selectedLot) : null)}
            allocatedSlot={navSession?.allocatedSlot || allocatedSlotNumber}
          />
        )}

        {/* Navigation HUD Overlay */}
        {isOutdoorNav && navSession && (
          <div className="absolute top-6 left-6 right-6 md:right-auto md:w-96 z-[1000] bg-slate-950/95 backdrop-blur-xl border border-blue-500/40 rounded-3xl p-5 shadow-2xl text-white flex flex-col gap-4 animate-in fade-in">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping"></span>
                <span className="text-xs font-black text-emerald-400 uppercase tracking-widest">ACTIVE ROUTING</span>
              </div>
              <button
                onClick={() => setShowExitModal(true)}
                className="text-xs text-rose-400 hover:text-rose-300 font-bold bg-rose-500/10 px-2.5 py-1 rounded-lg border border-rose-500/20 transition-colors"
              >
                Exit Navigation
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold text-xl shrink-0">
                ↱
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Turn right in 180m</div>
                <div className="text-base font-black text-white leading-tight">Turn right onto Station Road</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-800">
              <div>
                <div className="text-[10px] text-slate-500 font-bold uppercase">Estimated Time</div>
                <div className="text-lg font-black text-white">{Math.ceil((navSession.etaSeconds || 300) / 60)} min</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 font-bold uppercase">Target Slot</div>
                <div className="text-lg font-black text-blue-400">{navSession.allocatedSlot || allocatedSlotNumber || 'EV-4'}</div>
              </div>
            </div>
          </div>
        )}

        {/* Arrival State Modal */}
        {navSession && navSession.state === 'ARRIVING_AT_FACILITY' && (
          <div className="absolute inset-0 z-[2500] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-3xl p-6 max-w-md w-full shadow-2xl text-center flex flex-col items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 text-3xl animate-bounce">
                🎉
              </div>
              <div>
                <h2 className="text-2xl font-black text-white">ARRIVED AT PARKING</h2>
                <p className="text-xs text-slate-400 mt-1">{selectedLot?.name}</p>
              </div>

              {selectedLot && (
                <div className="w-full bg-slate-950 p-4 rounded-2xl border border-slate-800 grid grid-cols-2 gap-3 text-left">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Available Slots</span>
                    <div className="text-lg font-black text-emerald-400">{selectedLot.availableSlots} / {selectedLot.totalSlots}</div>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">AI Recommended Slot</span>
                    <div className="text-lg font-black text-blue-400">{navSession.allocatedSlot || allocatedSlotNumber || 'A-12'}</div>
                  </div>
                </div>
              )}

              <button
                onClick={handleGuideToIndoorSlot}
                className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-black py-3.5 rounded-2xl text-sm uppercase tracking-wider shadow-lg shadow-blue-500/25 transition-all"
              >
                GUIDE TO SLOT ({navSession.allocatedSlot || allocatedSlotNumber || 'A-12'})
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Booking & Payment Modal */}
      {showBooking && selectedLot && (
        <div className="fixed inset-0 z-[3000] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <div className="text-[10px] font-extrabold text-blue-400 uppercase tracking-widest">RESERVE & PAY</div>
                <h3 className="text-lg font-black text-white">{selectedLot.name}</h3>
              </div>
              <button type="button" onClick={() => setShowBooking(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookingStatus === 'SUCCESS' ? (
              /* Success Screen */
              <div className="flex flex-col items-center text-center gap-4 py-2">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 text-3xl">
                  <CheckCircle className="w-10 h-10 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-white">✓ SLOT CONFIRMED</h3>
                  <p className="text-xs text-slate-400 mt-1">Booking ID: <strong className="text-blue-400 font-mono">#{currentBookingId || 'PW-DCD8BD'}</strong></p>
                </div>

                <div className="w-full bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col gap-3 text-left">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Parking Facility</span>
                    <span className="font-bold text-white text-right">{selectedLot.name}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Allocated Slot</span>
                    <span className="font-extrabold text-blue-400 text-sm bg-blue-950/60 border border-blue-800/80 px-2.5 py-0.5 rounded-lg">{allocatedSlotNumber}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Vehicle Registration</span>
                    <span className="font-bold text-white">{vehicleNumber}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Booking Time</span>
                    <span className="font-bold text-white">{new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })} • {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-800">
                    <span className="text-slate-400">Duration & Total</span>
                    <span className="font-bold text-emerald-400 text-sm">{durationHours} Hours (₹{selectedLot.pricePerHour * durationHours})</span>
                  </div>
                </div>

                {/* QR Code */}
                <div className="p-3 bg-white rounded-2xl flex flex-col items-center shadow-lg">
                  <QrCode className="w-24 h-24 text-slate-950" />
                  <span className="text-[9px] font-extrabold text-slate-600 mt-1 uppercase tracking-wider">Gate Access QR</span>
                </div>

                {/* Action Buttons: START NAVIGATION | VIEW BOOKING | CANCEL BOOKING */}
                <div className="flex flex-col gap-2 w-full mt-2">
                  <button
                    type="button"
                    onClick={handleStartNavigation}
                    className="w-full bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-black py-3.5 rounded-2xl text-xs uppercase tracking-wider shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2"
                  >
                    <Navigation2 className="w-4 h-4 fill-current" />
                    <span>START NAVIGATION</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowBooking(false);
                        navigate('/bookings');
                      }}
                      className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2.5 rounded-xl text-xs border border-slate-700 transition-colors"
                    >
                      VIEW BOOKING
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelCurrentBooking}
                      className="bg-rose-950/40 hover:bg-rose-900/60 text-rose-400 font-bold py-2.5 rounded-xl text-xs border border-rose-800/60 transition-colors"
                    >
                      CANCEL BOOKING
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Payment Form */
              <div className="flex flex-col gap-4">
                {/* Error Banner */}
                {bookingError && (
                  <div className="p-3 bg-rose-950/60 border border-rose-800 rounded-xl text-rose-300 text-xs font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{bookingError}</span>
                  </div>
                )}

                {/* Slot Selection UI */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="text-xs font-bold text-slate-300">Select Available Slot</label>
                    <span className="text-[10px] text-blue-400 font-semibold">Selected: <strong className="text-white bg-blue-950 px-1.5 py-0.5 rounded border border-blue-800">{allocatedSlotNumber}</strong></span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 max-h-28 overflow-y-auto custom-scrollbar p-1.5 bg-slate-950 rounded-xl border border-slate-800">
                    {selectedLot.slots.map((s) => {
                      const isReserved = getReservedSlots(selectedLot.id).includes(s.number);
                      const isOccupied = s.status !== 'AVAILABLE' || isReserved;
                      const isSelected = allocatedSlotNumber === s.number;

                      return (
                        <button
                          key={s.id}
                          type="button"
                          disabled={isOccupied}
                          onClick={() => {
                            setAllocatedSlotNumber(s.number);
                            setBookingError(null);
                          }}
                          className={`p-2 rounded-lg text-xs font-bold transition-all border text-center ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-400 shadow-md ring-2 ring-blue-500/50'
                              : isOccupied
                              ? 'bg-rose-950/20 text-rose-500 border-rose-900/30 cursor-not-allowed opacity-50'
                              : 'bg-slate-900 text-emerald-400 border-emerald-900/60 hover:bg-emerald-950/40 hover:border-emerald-500'
                          }`}
                        >
                          <div>{s.number}</div>
                          <div className="text-[9px] font-extrabold uppercase mt-0.5">
                            {isOccupied ? (isReserved ? 'RESERVED' : 'OCCUPIED') : 'FREE'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Rates & Duration */}
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 flex flex-col gap-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Rate per hour</span>
                    <span className="font-bold text-white">₹{selectedLot.pricePerHour} / hr</span>
                  </div>

                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400">Select Duration</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setDurationHours(Math.max(1, durationHours - 1))}
                        className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center text-sm border border-slate-700"
                      >
                        -
                      </button>
                      <span className="font-extrabold text-white text-sm">{durationHours} Hours</span>
                      <button
                        type="button"
                        onClick={() => setDurationHours(durationHours + 1)}
                        className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center text-sm border border-slate-700"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-800">
                    <span className="text-slate-400 font-bold">Total Amount Due</span>
                    <span className="text-lg font-black text-emerald-400">₹{selectedLot.pricePerHour * durationHours}</span>
                  </div>
                </div>

                {/* Vehicle Number Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">Vehicle Registration Number</label>
                  <input
                    type="text"
                    value={vehicleNumber}
                    onChange={(e) => {
                      setVehicleNumber(e.target.value);
                      setBookingError(null);
                    }}
                    placeholder="e.g. GJ-06-AB-1234"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white uppercase font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Payment Methods */}
                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-2">Select Payment Method</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('UPI')}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${paymentMethod === 'UPI' ? 'bg-blue-600/20 border-blue-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'}`}
                    >
                      <Zap className="w-4 h-4 text-amber-400" />
                      <span>UPI / QR</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('CARD')}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${paymentMethod === 'CARD' ? 'bg-blue-600/20 border-blue-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'}`}
                    >
                      <CreditCard className="w-4 h-4 text-cyan-400" />
                      <span>Card</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('CREDITS')}
                      className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${paymentMethod === 'CREDITS' ? 'bg-blue-600/20 border-blue-500 text-white' : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'}`}
                    >
                      <Award className="w-4 h-4 text-purple-400" />
                      <span>Credits</span>
                    </button>
                  </div>
                </div>

                {/* Submit & Simulate Buttons */}
                <div className="flex flex-col gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleProcessPayment}
                    disabled={bookingStatus === 'PROCESSING'}
                    className="w-full bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black py-3.5 rounded-2xl text-xs uppercase tracking-wider shadow-lg shadow-blue-500/25 transition-all flex items-center justify-center gap-2"
                  >
                    {bookingStatus === 'PROCESSING' ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>PROCESSING PAYMENT...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4" />
                        <span>PAY ₹{selectedLot.pricePerHour * durationHours} NOW</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleProcessPayment}
                    className="w-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 font-bold py-2 rounded-xl text-xs uppercase tracking-wider transition-colors"
                  >
                    ⚡ [DEV] SIMULATE PAYMENT SUCCESS
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Exit Navigation Confirmation Modal */}
      {showExitModal && (
        <div className="fixed inset-0 z-[3000] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl text-center flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">Exit Active Navigation?</h3>
              <p className="text-xs text-slate-400 mt-1">Your route progress will stop, but your slot booking will remain active.</p>
            </div>
            <div className="grid grid-cols-2 gap-3 w-full pt-2">
              <button
                onClick={() => setShowExitModal(false)}
                className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-2.5 rounded-xl text-xs border border-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowExitModal(false);
                  handleExitNavigation();
                }}
                className="w-full bg-rose-600 hover:bg-rose-500 text-white font-extrabold py-2.5 rounded-xl text-xs transition-colors"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Community Report Modal */}
      {showReportModal && selectedLot && (
        <div className="fixed inset-0 z-[3000] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
          <form onSubmit={handleCommunityReportSubmit} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-black text-white">REPORT AVAILABILITY DISCREPANCY</h3>
                <p className="text-xs text-slate-400">{selectedLot.name}</p>
              </div>
              <button type="button" onClick={() => setShowReportModal(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <label className="text-xs font-bold text-slate-300">Report Status</label>
              <select
                value={reportForm.status}
                onChange={(e) => setReportForm({ ...reportForm, status: e.target.value as any })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-blue-500"
              >
                <option value="AVAILABLE">More spaces than shown</option>
                <option value="ALMOST_FULL">Fewer spaces than shown</option>
                <option value="FULL">Parking is full</option>
                <option value="UNAVAILABLE">Slot occupied or blocked</option>
                <option value="CLOSED">Parking facility is closed</option>
                <option value="NOT_FOUND">Wrong location / not found</option>
                <option value="OTHER">Other discrepancy</option>
              </select>

              <label className="text-xs font-bold text-slate-300">Approximate Free Spaces (Optional)</label>
              <input
                type="number"
                placeholder="e.g. 15"
                value={reportForm.spaces}
                onChange={(e) => setReportForm({ ...reportForm, spaces: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-blue-500"
              />

              <label className="text-xs font-bold text-slate-300">Additional Comments</label>
              <textarea
                placeholder="Describe what you see..."
                rows={3}
                value={reportForm.comment}
                onChange={(e) => setReportForm({ ...reportForm, comment: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold py-3 rounded-xl text-xs border border-slate-700 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-extrabold py-3 rounded-xl text-xs transition-colors"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
