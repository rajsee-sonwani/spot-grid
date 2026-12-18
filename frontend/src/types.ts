export type CityName = 'Mumbai' | 'Delhi' | 'Bengaluru' | 'Ahmedabad' | 'Surat' | 'Navsari' | 'Pune' | 'Hyderabad' | 'Chennai' | 'Vadodara' | 'Jaipur' | 'Gandhinagar';
export type StateName = 'Maharashtra' | 'Delhi NCR' | 'Karnataka' | 'Gujarat' | 'Telangana' | 'Tamil Nadu' | 'Rajasthan';

export interface CityData {
  id: string;
  name: CityName;
  state: StateName;
  lat: number;
  lng: number;
  zoom: number;
  totalParkingLots: number;
  smartSensorsDeployed: number;
}

export type ParkingType = 'PUBLIC' | 'STREET' | 'MUNICIPAL' | 'MALL' | 'HOSPITAL' | 'AIRPORT' | 'COMMERCIAL' | 'RESIDENTIAL' | 'EV_ONLY' | 'PARK_AND_RIDE';
export type DataSource = 'LIVE_CCTV' | 'LIVE_IOT' | 'OPERATOR' | 'AI_ESTIMATE' | 'SIMULATED';

export interface ParkingSlot {
  id: string;
  number: string;
  isAvailable: boolean;
  type: 'REGULAR' | 'EV' | 'DISABLED' | 'PREMIUM';
  status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'MAINTENANCE';
}

export interface EVCharger {
  id: string;
  type: 'AC_SLOW' | 'DC_FAST';
  powerKW: number;
  pricePerKWh: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'OFFLINE';
}

export interface ParkingLot {
  id: string;
  name: string;
  city: CityName;
  area: string;
  lat: number;
  lng: number;
  totalSlots: number;
  availableSlots: number;
  occupiedSlots: number;
  pricePerHour: number;
  type: ParkingType;
  dataSource: DataSource;
  safetyScore: number; // 0-100
  accessibilityScore: number; // 0-100
  distanceKm?: number;
  
  // Specific features
  hasEVCharging: boolean;
  isReservable: boolean;
  hasCCTV: boolean;
  hasSecurity: boolean;

  // Street parking polyline (if applicable)
  streetCoordinates?: [number, number][];

  slots: ParkingSlot[];
  evChargers?: EVCharger[];

  // Community Reports
  reports?: CommunityReport[];
  communityConsensus?: CommunityConsensus;

  // Topology Hints for Generic Navigation
  entranceLat?: number;
  entranceLng?: number;
  floors?: number;
}

export type CommunityReportStatus = 'AVAILABLE' | 'ALMOST_FULL' | 'FULL' | 'CLOSED' | 'UNAVAILABLE' | 'NOT_FOUND' | 'OTHER';

export interface CommunityReport {
  id: string;
  facilityId: string;
  status: CommunityReportStatus;
  spacesApprox?: number;
  comment?: string;
  photoUrl?: string;
  location: { lat: number; lng: number }; // where the user was when reporting
  timestamp: string;
  confirmations: number;
}

export interface CommunityConsensus {
  confidence: number; // 0-100
  status: CommunityReportStatus;
  reportCount: number;
  lastReportTime: string;
}

export interface Reservation {
  id: string;
  lotId: string;
  slotId: string;
  lotName: string;
  slotNumber: string;
  vehicleNumber: string;
  startTime: string;
  durationHours: number;
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  amountPaid: number;
  qrCode: string;
}

export interface Prediction {
  time: string;
  predictedAvailable: number;
  demandLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export interface AIViolation {
  id: string;
  type: 'NO_PARKING' | 'WRONG_SIDE' | 'FIRE_LANE' | 'DOUBLE_PARKING' | 'BLOCKING_ROAD';
  location: string;
  city: CityName;
  timestamp: string;
  confidence: number;
  vehiclePlate: string;
  imageUrl: string;
  status: 'ALERT_SENT' | 'VERIFIED' | 'DISMISSED' | 'RESOLVED';
}

export interface IllegalParkingReport {
  id: string;
  reporterId: string;
  type: string;
  location: { lat: number, lng: number };
  address: string;
  city: CityName;
  timestamp: string;
  photoUrl?: string;
}

// User Account Models
export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  city: CityName;
  role: 'DRIVER' | 'OPERATOR' | 'AI_OPERATOR' | 'ADMIN' | 'CITY_AUTHORITY';
  createdAt: string;
}

export interface Vehicle {
  id: string;
  userId: string;
  plate: string;
  type: 'SEDAN' | 'SUV' | 'HATCHBACK' | 'BIKE' | 'TRUCK';
  brand: string;
  model: string;
  color: string;
  fuelType: 'PETROL' | 'DIESEL' | 'EV' | 'CNG';
  isPrimary: boolean;
}

export interface UserPreferences {
  defaultCity: CityName;
  avoidTolls: boolean;
  avoidHighways: boolean;
  evPreference: boolean;
  accessibilityPreference: boolean;
  notifications: {
    bookingAlerts: boolean;
    parkingAlerts: boolean;
    communityAlerts: boolean;
    marketing: boolean;
  };
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: 'INFO' | 'WARNING' | 'SUCCESS' | 'ERROR';
  timestamp: string;
  read: boolean;
  link?: string;
}
