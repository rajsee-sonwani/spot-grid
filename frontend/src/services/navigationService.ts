import type { ParkingLot } from '../types';

export type NavigationStep = 
  | 'IDLE' 
  | 'OUTDOOR_NAVIGATION' 
  | 'ARRIVING_AT_FACILITY' 
  | 'INDOOR_NAVIGATION' 
  | 'APPROACHING_SLOT' 
  | 'SLOT_REACHED' 
  | 'NAVIGATION_COMPLETE' 
  | 'EXITED';

export interface RouteInstruction {
  text: string;
  distanceMeters: number;
  type: 'STRAIGHT' | 'TURN_RIGHT' | 'TURN_LEFT' | 'SLIGHT_RIGHT' | 'SLIGHT_LEFT' | 'ARRIVE_ENTRANCE' | 'ARRIVE_SLOT';
  icon: string;
}

export interface NavigationSession {
  bookingId?: string;
  facilityId: string;
  facilityName: string;
  facilityLat: number;
  facilityLng: number;
  entranceLat: number;
  entranceLng: number;
  allocatedSlot: string;
  slotType: string;
  state: NavigationStep;
  currentPos: { lat: number; lng: number };
  isDemoLocation: boolean;
  distanceMeters: number;
  totalDistanceMeters: number;
  completedDistanceMeters: number;
  etaSeconds: number;
  routeGeometry: [number, number][]; // Full route
  completedGeometry: [number, number][]; // Driven route portion
  remainingGeometry: [number, number][]; // Remaining route portion
  instructions: RouteInstruction[];
  currentInstructionIndex: number;
  slotChangedAlert?: string | null;
  startTime: string;
  lastUpdated: string;
}

// Distance helper (Haversine)
export function getDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // meters
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Entrance Location Resolver
export function getFacilityEntrance(facility: ParkingLot): { lat: number; lng: number } {
  if (facility.entranceLat && facility.entranceLng) {
    return { lat: facility.entranceLat, lng: facility.entranceLng };
  }
  return {
    lat: facility.lat - 0.0006,
    lng: facility.lng - 0.0008
  };
}

// Road Polyline Generator (Creates realistic road approach waypoints with multi-step turns)
export function generateRoadPolyline(start: { lat: number; lng: number }, end: { lat: number; lng: number }): [number, number][] {
  const points: [number, number][] = [];
  const steps = 12;
  
  const midLat = start.lat + (end.lat - start.lat) * 0.45;
  const midLng = start.lng + (end.lng - start.lng) * 0.75;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (t < 0.5) {
      const subT = t * 2;
      const lat = start.lat + (midLat - start.lat) * subT;
      const lng = start.lng + (midLng - start.lng) * subT;
      points.push([lat, lng]);
    } else {
      const subT = (t - 0.5) * 2;
      const lat = midLat + (end.lat - midLat) * subT;
      const lng = midLng + (end.lng - midLng) * subT;
      points.push([lat, lng]);
    }
  }
  return points;
}

// Generate Turn-by-Turn Route Instructions
export function generateRouteInstructions(
  origin: { lat: number; lng: number },
  entrance: { lat: number; lng: number },
  facilityName: string,
  allocatedSlot: string
): RouteInstruction[] {
  const distTotal = getDistanceMeters(origin.lat, origin.lng, entrance.lat, entrance.lng);
  const leg1 = Math.round(distTotal * 0.4);
  const leg2 = Math.round(distTotal * 0.4);

  return [
    {
      text: `Head north on University Road`,
      distanceMeters: leg1,
      type: 'STRAIGHT',
      icon: '↑'
    },
    {
      text: `In 150m, turn right onto Parking Access Lane`,
      distanceMeters: leg2,
      type: 'TURN_RIGHT',
      icon: '↱'
    },
    {
      text: `Continue 80m to ${facilityName} Entrance`,
      distanceMeters: Math.round(distTotal * 0.2),
      type: 'STRAIGHT',
      icon: '↑'
    },
    {
      text: `Arriving at ${facilityName} Entrance. Reserved Slot: ${allocatedSlot}`,
      distanceMeters: 0,
      type: 'ARRIVE_ENTRANCE',
      icon: '🏁'
    }
  ];
}

class NavigationService {
  private activeSession: NavigationSession | null = null;
  private watchId: number | null = null;
  private demoInterval: any = null;
  private listeners: ((session: NavigationSession | null) => void)[] = [];

  public getActiveSession(): NavigationSession | null {
    return this.activeSession;
  }

  public subscribe(callback: (session: NavigationSession | null) => void): () => void {
    this.listeners.push(callback);
    callback(this.activeSession);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  private notify() {
    this.listeners.forEach(l => l(this.activeSession));
  }

  public async startNavigation(
    facility: ParkingLot,
    allocatedSlot: string = 'EV-4',
    bookingId?: string,
    originPos?: { lat: number; lng: number }
  ): Promise<NavigationSession> {
    this.stopNavigation(); // Clear previous active sessions

    const entrance = getFacilityEntrance(facility);
    
    // Determine start position
    const startPos = originPos || { lat: facility.lat - 0.0035, lng: facility.lng - 0.0045 };
    const isDemo = !originPos;

    const routeGeom = generateRoadPolyline(startPos, entrance);
    const distMeters = getDistanceMeters(startPos.lat, startPos.lng, entrance.lat, entrance.lng);
    const etaSecs = Math.ceil(distMeters / 8.33); // ~30 km/h avg speed

    const instructions = generateRouteInstructions(startPos, entrance, facility.name, allocatedSlot);

    this.activeSession = {
      bookingId: bookingId || 'PW-DCD8BD',
      facilityId: facility.id,
      facilityName: facility.name,
      facilityLat: facility.lat,
      facilityLng: facility.lng,
      entranceLat: entrance.lat,
      entranceLng: entrance.lng,
      allocatedSlot,
      slotType: allocatedSlot.startsWith('EV') ? 'EV' : 'REGULAR',
      state: 'OUTDOOR_NAVIGATION',
      currentPos: startPos,
      isDemoLocation: isDemo,
      distanceMeters: Math.round(distMeters),
      totalDistanceMeters: Math.round(distMeters),
      completedDistanceMeters: 0,
      etaSeconds: etaSecs,
      routeGeometry: routeGeom,
      completedGeometry: [[startPos.lat, startPos.lng]],
      remainingGeometry: routeGeom,
      instructions,
      currentInstructionIndex: 0,
      startTime: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    };

    this.notify();

    if (isDemo) {
      this.startDemoMovement();
    } else {
      this.startLocationWatch();
    }
    return this.activeSession!;
  }

  private startDemoMovement() {
    if (!this.activeSession) return;
    let stepIndex = 0;
    const points = this.activeSession.routeGeometry;

    this.demoInterval = setInterval(() => {
      if (!this.activeSession || this.activeSession.state !== 'OUTDOOR_NAVIGATION') {
        clearInterval(this.demoInterval);
        return;
      }

      stepIndex++;
      if (stepIndex < points.length) {
        const currentPt = points[stepIndex];
        this.activeSession.currentPos = { lat: currentPt[0], lng: currentPt[1] };
        
        // Update route split: completed vs remaining
        this.activeSession.completedGeometry = points.slice(0, stepIndex + 1);
        this.activeSession.remainingGeometry = points.slice(stepIndex);

        const distRemaining = getDistanceMeters(
          currentPt[0],
          currentPt[1],
          this.activeSession.entranceLat,
          this.activeSession.entranceLng
        );

        this.activeSession.distanceMeters = Math.round(distRemaining);
        this.activeSession.completedDistanceMeters = Math.max(0, this.activeSession.totalDistanceMeters - Math.round(distRemaining));
        this.activeSession.etaSeconds = Math.ceil(distRemaining / 8.33);

        if (stepIndex > points.length / 2 && this.activeSession.instructions.length > 1) {
          this.activeSession.currentInstructionIndex = 1;
        }

        if (distRemaining <= 40 || stepIndex === points.length - 1) {
          this.activeSession.state = 'ARRIVING_AT_FACILITY';
          this.activeSession.currentInstructionIndex = this.activeSession.instructions.length - 1;
          clearInterval(this.demoInterval);
        }

        this.notify();
      } else {
        clearInterval(this.demoInterval);
      }
    }, 1400);
  }

  public setSessionState(state: NavigationStep) {
    if (this.activeSession) {
      this.activeSession.state = state;
      this.activeSession.lastUpdated = new Date().toISOString();
      this.notify();
    }
  }

  public reallocateSlot(newSlot: string, reason: string = 'Slot status changed') {
    if (this.activeSession) {
      this.activeSession.allocatedSlot = newSlot;
      this.activeSession.slotChangedAlert = `⚠ ${reason}: Reallocated to ${newSlot}`;
      this.notify();
    }
  }

  public clearAlert() {
    if (this.activeSession) {
      this.activeSession.slotChangedAlert = null;
      this.notify();
    }
  }

  public stopNavigation() {
    if (this.demoInterval) {
      clearInterval(this.demoInterval);
      this.demoInterval = null;
    }
    if (this.watchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
    if (this.activeSession) {
      this.activeSession.state = 'EXITED';
    }
    this.activeSession = null;
    this.notify();
  }

  private startLocationWatch() {
    if (typeof navigator !== 'undefined' && navigator.geolocation && !this.activeSession?.isDemoLocation) {
      this.watchId = navigator.geolocation.watchPosition(
        (pos) => {
          if (!this.activeSession) return;
          const current = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          this.updateUserPosition(current);
        },
        (err) => {
          console.warn("Geolocation watch warning:", err.message);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 1000 }
      );
    }
  }

  public updateUserPosition(pos: { lat: number; lng: number }) {
    if (!this.activeSession) return;

    this.activeSession.currentPos = pos;
    const distToEntrance = getDistanceMeters(
      pos.lat,
      pos.lng,
      this.activeSession.entranceLat,
      this.activeSession.entranceLng
    );

    this.activeSession.distanceMeters = Math.round(distToEntrance);
    this.activeSession.completedDistanceMeters = Math.max(0, this.activeSession.totalDistanceMeters - Math.round(distToEntrance));
    this.activeSession.etaSeconds = Math.ceil(distToEntrance / 8.33);

    // Arrival detection: within 40m of entrance
    if (distToEntrance <= 40 && this.activeSession.state === 'OUTDOOR_NAVIGATION') {
      this.activeSession.state = 'ARRIVING_AT_FACILITY';
    }

    this.notify();
  }
}

export const navigationService = new NavigationService();
