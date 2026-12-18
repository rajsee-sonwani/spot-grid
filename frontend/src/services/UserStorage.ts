import type { User, Vehicle, UserPreferences, NotificationItem } from '../types';

const STORAGE_KEYS = {
  USER: 'spotgrid_user',
  VEHICLES: 'spotgrid_vehicles',
  PREFS: 'spotgrid_preferences',
  NOTIFS: 'spotgrid_notifications',
  SAVED: 'spotgrid_saved_parking',
  SESSIONS: 'spotgrid_sessions'
};

const DEFAULT_PREFS: UserPreferences = {
  defaultCity: 'Vadodara',
  avoidTolls: false,
  avoidHighways: false,
  evPreference: false,
  accessibilityPreference: false,
  notifications: {
    bookingAlerts: true,
    parkingAlerts: true,
    communityAlerts: true,
    marketing: false
  }
};

const DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n1',
    userId: 'u1',
    title: 'Booking Confirmed',
    body: 'Your slot A-12 at Parul University Smart Parking is confirmed.',
    type: 'SUCCESS',
    timestamp: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    read: false
  },
  {
    id: 'n2',
    userId: 'u1',
    title: 'Availability changed',
    body: 'Parking availability at your selected facility has dropped below 20%.',
    type: 'WARNING',
    timestamp: new Date(Date.now() - 1000 * 60 * 8).toISOString(),
    read: false
  },
  {
    id: 'n3',
    userId: 'u1',
    title: 'Welcome to Spot Grid',
    body: 'Revolutionizing Urban Mobility.',
    type: 'INFO',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    read: true
  }
];

// --- Authentication ---
export function getUser(): User | null {
  const data = localStorage.getItem(STORAGE_KEYS.USER);
  return data ? JSON.parse(data) : null;
}

export function login(email: string, role: 'DRIVER' | 'OPERATOR' | 'AI_OPERATOR' | 'ADMIN' = 'DRIVER'): User {
  const user: User = {
    id: 'u1',
    name: email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1),
    email,
    city: 'Vadodara',
    role,
    createdAt: new Date().toISOString(),
    avatar: `https://ui-avatars.com/api/?name=${email}&background=0D8ABC&color=fff`
  };
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  
  // Seed demo data on first login
  if (!localStorage.getItem(STORAGE_KEYS.PREFS)) {
    localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(DEFAULT_PREFS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.NOTIFS)) {
    localStorage.setItem(STORAGE_KEYS.NOTIFS, JSON.stringify(DEMO_NOTIFICATIONS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.VEHICLES)) {
    localStorage.setItem(STORAGE_KEYS.VEHICLES, JSON.stringify([{
      id: 'v1',
      userId: 'u1',
      plate: 'GJ 06 XX 1234',
      type: 'SUV',
      brand: 'Hyundai',
      model: 'Creta',
      color: 'White',
      fuelType: 'PETROL',
      isPrimary: true
    }]));
  }
  if (!localStorage.getItem(STORAGE_KEYS.SAVED)) {
    localStorage.setItem(STORAGE_KEYS.SAVED, JSON.stringify(['vad_1', 'vad_2'])); // Parul, Inorbit
  }
  
  return user;
}

export function logout() {
  localStorage.removeItem(STORAGE_KEYS.USER);
  localStorage.removeItem(STORAGE_KEYS.SESSIONS);
  sessionStorage.clear();
}

// --- Vehicles ---
export function getVehicles(): Vehicle[] {
  const data = localStorage.getItem(STORAGE_KEYS.VEHICLES);
  return data ? JSON.parse(data) : [];
}

export function saveVehicles(vehicles: Vehicle[]) {
  localStorage.setItem(STORAGE_KEYS.VEHICLES, JSON.stringify(vehicles));
}

// --- Preferences ---
export function getPreferences(): UserPreferences {
  const data = localStorage.getItem(STORAGE_KEYS.PREFS);
  return data ? JSON.parse(data) : DEFAULT_PREFS;
}

export function savePreferences(prefs: UserPreferences) {
  localStorage.setItem(STORAGE_KEYS.PREFS, JSON.stringify(prefs));
}

// --- Notifications ---
export function getNotifications(): NotificationItem[] {
  const data = localStorage.getItem(STORAGE_KEYS.NOTIFS);
  return data ? JSON.parse(data) : [];
}

export function saveNotifications(notifs: NotificationItem[]) {
  localStorage.setItem(STORAGE_KEYS.NOTIFS, JSON.stringify(notifs));
}

// --- Saved Parking ---
export function getSavedParking(): string[] {
  const data = localStorage.getItem(STORAGE_KEYS.SAVED);
  return data ? JSON.parse(data) : [];
}

export function toggleSavedParking(facilityId: string) {
  const saved = getSavedParking();
  if (saved.includes(facilityId)) {
    localStorage.setItem(STORAGE_KEYS.SAVED, JSON.stringify(saved.filter(id => id !== facilityId)));
  } else {
    localStorage.setItem(STORAGE_KEYS.SAVED, JSON.stringify([...saved, facilityId]));
  }
}

// --- Active Sessions ---
export function getActiveSession() {
  const data = localStorage.getItem(STORAGE_KEYS.SESSIONS);
  return data ? JSON.parse(data) : null;
}

export function setActiveSession(session: any) {
  localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(session));
}

export function clearActiveSession() {
  localStorage.removeItem(STORAGE_KEYS.SESSIONS);
}
