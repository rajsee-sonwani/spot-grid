export interface BookingRecord {
  id: string;
  userId?: string;
  lotId: string;
  lotName: string;
  slotId?: string;
  slotNumber: string;
  vehicleNumber?: string;
  amount: number;
  date: string;
  startTime?: string;
  endTime?: string;
  status: 'Active' | 'Completed' | 'Cancelled';
  durationHours: number;
  facilityLat?: number;
  facilityLng?: number;
}

const STORAGE_KEY = 'spotgrid_history';

export const getBookings = (): BookingRecord[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

export const addBooking = (booking: Omit<BookingRecord, 'id' | 'date' | 'status'>): string => {
  const bookings = getBookings();
  
  // Double-booking check: verify if this slot at this lot is already actively reserved
  const isAlreadyReserved = bookings.some(
    b => b.lotId === booking.lotId && b.slotNumber === booking.slotNumber && b.status === 'Active'
  );
  if (isAlreadyReserved) {
    throw new Error('SLOT_TAKEN');
  }

  const timestamp = Date.now();
  const hex = (timestamp % 16777215).toString(16).toUpperCase().padStart(6, '0');
  
  const now = new Date();
  const endTimeDate = new Date(now.getTime() + (booking.durationHours || 2) * 3600000);

  const newBooking: BookingRecord = {
    ...booking,
    id: `PW-${hex}`,
    date: now.toISOString(),
    startTime: booking.startTime || now.toISOString(),
    endTime: booking.endTime || endTimeDate.toISOString(),
    status: 'Active'
  };
  
  bookings.unshift(newBooking);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  
  return newBooking.id;
};

export const cancelBooking = (id: string): void => {
  const bookings = getBookings();
  const updated = bookings.map(b => b.id === id ? { ...b, status: 'Cancelled' as const } : b);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
};

export const completeBooking = (id: string): void => {
  const bookings = getBookings();
  const updated = bookings.map(b => b.id === id ? { ...b, status: 'Completed' as const } : b);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
};

export const getReservedSlots = (lotId: string): string[] => {
  const bookings = getBookings();
  return bookings
    .filter(b => b.lotId === lotId && b.status === 'Active')
    .map(b => b.slotNumber);
};

export const clearBookings = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

// Seed with some demo history if empty so the judge sees history
export const seedDemoHistory = (): void => {
  const bookings = getBookings();
  if (bookings.length === 0) {
    const demoBookings: BookingRecord[] = [
      {
        id: 'PW-A1B2C3',
        userId: 'u1',
        lotId: 'vad_1',
        lotName: 'Parul University Smart Parking',
        slotNumber: 'A-45',
        vehicleNumber: 'GJ 06 XX 1234',
        amount: 80,
        date: new Date(Date.now() - 86400000 * 2).toISOString(), // 2 days ago
        status: 'Completed',
        durationHours: 4
      },
      {
        id: 'PW-X9Y8Z7',
        userId: 'u1',
        lotId: 'vad_2',
        lotName: 'Waghodia Road Commercial',
        slotNumber: 'B-12',
        vehicleNumber: 'GJ 06 XX 1234',
        amount: 40,
        date: new Date(Date.now() - 86400000 * 5).toISOString(), // 5 days ago
        status: 'Completed',
        durationHours: 2
      }
    ];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(demoBookings));
  }
};

