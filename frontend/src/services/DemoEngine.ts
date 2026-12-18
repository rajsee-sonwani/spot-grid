import { initialLots } from '../data/demoData';
import type { ParkingLot, ParkingSlot, CityName, AIViolation } from '../types';

type Listener = (lots: ParkingLot[], liveEvent?: string, violations?: AIViolation[]) => void;

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

class DemoEngine {
  private lots: ParkingLot[] = [];
  private violations: AIViolation[] = [];
  private listeners: Set<Listener> = new Set();
  
  // Deterministic Demo states
  private demoSequenceSteps = [
    { available: 13, occupied: 7, label: "0s: Initial State" },
    { available: 12, occupied: 8, label: "5s: Vehicle Entered" },
    { available: 14, occupied: 6, label: "10s: Two Vehicles Left" }
  ];
  private demoTimeoutIds: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    this.lots = JSON.parse(JSON.stringify(initialLots));
  }

  public getLotsByCity(city: CityName): ParkingLot[] {
    return this.lots.filter(l => l.city === city);
  }

  public getAllLots(): ParkingLot[] {
    return this.lots;
  }

  /**
   * Destination-based parking search with dynamic radius expansion (1km -> 2km -> 5km)
   */
  public getLotsNearDestination(
    destLat: number,
    destLng: number,
    forceMaxRadiusKm?: number,
    destinationName?: string
  ): { lots: ParkingLot[]; radiusUsedKm: number; totalFound: number } {
    let annotated: ParkingLot[] = this.lots.map(lot => {
      const dist = haversineDistanceKm(destLat, destLng, lot.lat, lot.lng);
      return { ...lot, distanceKm: parseFloat(dist.toFixed(2)) };
    });

    let radiusUsedKm = forceMaxRadiusKm || 1.0;
    let nearby = annotated.filter(l => (l.distanceKm || 0) <= radiusUsedKm);

    if (!forceMaxRadiusKm) {
      if (nearby.length < 3) {
        radiusUsedKm = 2.0;
        nearby = annotated.filter(l => (l.distanceKm || 0) <= radiusUsedKm);
      }
      if (nearby.length < 3) {
        radiusUsedKm = 5.0;
        nearby = annotated.filter(l => (l.distanceKm || 0) <= radiusUsedKm);
      }
    }

    // If no lots are found in preset dataset for a custom destination, dynamically generate realistic facilities around destination!
    if (nearby.length === 0) {
      const baseName = destinationName ? destinationName.split(',')[0] : 'Destination';
      const dynamicLots: ParkingLot[] = [
        {
          id: `dyn_${Math.round(destLat * 1000)}_${Math.round(destLng * 1000)}_1`,
          name: `${baseName} Smart Parking Hub`,
          city: 'Vadodara',
          area: baseName,
          lat: destLat + 0.0025,
          lng: destLng + 0.0020,
          totalSlots: 100,
          availableSlots: 34,
          occupiedSlots: 66,
          pricePerHour: 25,
          type: 'COMMERCIAL',
          dataSource: 'LIVE_IOT',
          safetyScore: 92,
          accessibilityScore: 90,
          distanceKm: 0.35,
          hasEVCharging: true,
          isReservable: true,
          hasCCTV: true,
          hasSecurity: true,
          slots: Array.from({ length: 100 }, (_, i) => ({
            id: `dyn_slot_1_${i}`,
            number: i < 10 ? `EV-${i + 1}` : `A-${i + 1}`,
            isAvailable: i % 3 === 0,
            type: i < 10 ? 'EV' : 'REGULAR',
            status: i % 3 === 0 ? 'AVAILABLE' : 'OCCUPIED'
          }))
        },
        {
          id: `dyn_${Math.round(destLat * 1000)}_${Math.round(destLng * 1000)}_2`,
          name: `${baseName} Central Public Parking`,
          city: 'Vadodara',
          area: baseName,
          lat: destLat - 0.0040,
          lng: destLng - 0.0030,
          totalSlots: 120,
          availableSlots: 52,
          occupiedSlots: 68,
          pricePerHour: 20,
          type: 'PUBLIC',
          dataSource: 'OPERATOR',
          safetyScore: 88,
          accessibilityScore: 85,
          distanceKm: 0.58,
          hasEVCharging: false,
          isReservable: true,
          hasCCTV: true,
          hasSecurity: true,
          slots: Array.from({ length: 120 }, (_, i) => ({
            id: `dyn_slot_2_${i}`,
            number: `A-${i + 1}`,
            isAvailable: i % 2 === 0,
            type: 'REGULAR',
            status: i % 2 === 0 ? 'AVAILABLE' : 'OCCUPIED'
          }))
        },
        {
          id: `dyn_${Math.round(destLat * 1000)}_${Math.round(destLng * 1000)}_3`,
          name: `${baseName} Plaza Parking`,
          city: 'Vadodara',
          area: baseName,
          lat: destLat + 0.0070,
          lng: destLng - 0.0050,
          totalSlots: 80,
          availableSlots: 18,
          occupiedSlots: 62,
          pricePerHour: 30,
          type: 'MALL',
          dataSource: 'AI_ESTIMATE',
          safetyScore: 85,
          accessibilityScore: 82,
          distanceKm: 0.95,
          hasEVCharging: true,
          isReservable: true,
          hasCCTV: true,
          hasSecurity: false,
          slots: Array.from({ length: 80 }, (_, i) => ({
            id: `dyn_slot_3_${i}`,
            number: i < 8 ? `EV-${i + 1}` : `A-${i + 1}`,
            isAvailable: i % 4 === 0,
            type: i < 8 ? 'EV' : 'REGULAR',
            status: i % 4 === 0 ? 'AVAILABLE' : 'OCCUPIED'
          }))
        }
      ];

      nearby = dynamicLots;
    }

    nearby.sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));

    return {
      lots: nearby,
      radiusUsedKm,
      totalFound: nearby.length
    };
  }

  public subscribe(listener: Listener) {
    this.listeners.add(listener);
    listener(this.lots, undefined, this.violations);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(msg?: string) {
    this.listeners.forEach(l => l([...this.lots], msg, [...this.violations]));
  }

  public startSimulation() {
    // No-op for deterministic mode. Used by legacy components.
  }

  // Called to start deterministic demo sequence
  public triggerDemoSequence() {
    this.demoTimeoutIds.forEach(clearTimeout);
    this.demoTimeoutIds = [];
    
    this.lots = JSON.parse(JSON.stringify(initialLots));
    this.notify("DEMO SIMULATION STARTED");

    this.demoTimeoutIds.push(setTimeout(() => {
      this.applyDemoStep(0);
    }, 0));

    this.demoTimeoutIds.push(setTimeout(() => {
      this.applyDemoStep(1);
    }, 5000));

    this.demoTimeoutIds.push(setTimeout(() => {
      this.applyDemoStep(2);
    }, 10000));
  }
  
  private applyDemoStep(stepIndex: number) {
    const step = this.demoSequenceSteps[stepIndex];
    if (!step) return;

    const puIndex = this.lots.findIndex(l => l.id === 'vad_1');
    if (puIndex !== -1) {
      const lot = this.lots[puIndex];
      lot.availableSlots = step.available;
      lot.occupiedSlots = step.occupied;
      
      this.notify(`DEMO: ${step.label}`);
    }
  }

  public stopSimulation() {
    this.demoTimeoutIds.forEach(clearTimeout);
    this.demoTimeoutIds = [];
    this.lots = JSON.parse(JSON.stringify(initialLots));
    this.notify("DEMO SIMULATION STOPPED");
  }

  // Operator Action
  public forceSlotStatus(lotId: string, slotId: string, status: ParkingSlot['status']) {
    const lotIndex = this.lots.findIndex(l => l.id === lotId);
    if (lotIndex === -1) return;

    const lot = this.lots[lotIndex];
    const slotIndex = lot.slots.findIndex(s => s.id === slotId);
    if (slotIndex === -1) return;

    const oldStatus = lot.slots[slotIndex].status;
    lot.slots[slotIndex].status = status;

    if (oldStatus !== status) {
      if (oldStatus === 'AVAILABLE') lot.availableSlots--;
      if (oldStatus === 'OCCUPIED' || oldStatus === 'RESERVED') lot.occupiedSlots--;
      
      if (status === 'AVAILABLE') lot.availableSlots++;
      if (status === 'OCCUPIED' || status === 'RESERVED') lot.occupiedSlots++;
    }

    this.notify(`Operator Override: Slot ${lot.slots[slotIndex].number} set to ${status}`);
  }
}

export const demoEngine = new DemoEngine();
