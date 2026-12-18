export interface LocationItem {
  name: string;
  subtitle?: string;
  lat: number;
  lng: number;
  category?: 'STATION' | 'UNIVERSITY' | 'MALL' | 'HOSPITAL' | 'AIRPORT' | 'PALACE' | 'AREA' | 'OTHER';
}

// Built-in high priority landmarks for instant offline search & demo
export const PRESET_LANDMARKS: LocationItem[] = [
  {
    name: 'Vadodara Railway Station',
    subtitle: 'Sayajiganj, Vadodara, Gujarat',
    lat: 22.3108,
    lng: 73.1811,
    category: 'STATION'
  },
  {
    name: 'Parul University',
    subtitle: 'Post Limda, Waghodia, Vadodara, Gujarat',
    lat: 22.2887,
    lng: 73.3634,
    category: 'UNIVERSITY'
  },
  {
    name: 'Sayajigunj',
    subtitle: 'Near Station Road, Vadodara, Gujarat',
    lat: 22.3080,
    lng: 73.1850,
    category: 'AREA'
  },
  {
    name: 'Inorbit Mall Vadodara',
    subtitle: 'Gorwa Road, Subhanpura, Vadodara, Gujarat',
    lat: 22.3250,
    lng: 73.1650,
    category: 'MALL'
  },
  {
    name: 'Laxmi Vilas Palace',
    subtitle: 'J N Marg, Moti Baug, Vadodara, Gujarat',
    lat: 22.2930,
    lng: 73.1930,
    category: 'PALACE'
  },
  {
    name: 'Alkapuri Commercial Hub',
    subtitle: 'Alkapuri, Vadodara, Gujarat',
    lat: 22.3120,
    lng: 73.1720,
    category: 'AREA'
  },
  {
    name: 'SSG Hospital Vadodara',
    subtitle: 'Jail Road, Sayajigunj, Vadodara, Gujarat',
    lat: 22.3010,
    lng: 73.1950,
    category: 'HOSPITAL'
  },
  {
    name: 'Vadodara Airport (BDQ)',
    subtitle: 'Harni Road, Vadodara, Gujarat',
    lat: 22.3330,
    lng: 73.2210,
    category: 'AIRPORT'
  },
  {
    name: 'Waghodia Road Cross',
    subtitle: 'Waghodia Road, Vadodara, Gujarat',
    lat: 22.3023,
    lng: 73.3512,
    category: 'AREA'
  },
  {
    name: 'Akota Stadium',
    subtitle: 'Akota, Vadodara, Gujarat',
    lat: 22.2950,
    lng: 73.1680,
    category: 'OTHER'
  },
  {
    name: 'CSMT Railway Station',
    subtitle: 'Fort, Mumbai, Maharashtra',
    lat: 18.9400,
    lng: 72.8350,
    category: 'STATION'
  },
  {
    name: 'Connaught Place',
    subtitle: 'New Delhi, Delhi NCR',
    lat: 28.6315,
    lng: 77.2167,
    category: 'AREA'
  },
  {
    name: 'MG Road Bengaluru',
    subtitle: 'Bengaluru, Karnataka',
    lat: 12.9756,
    lng: 77.6066,
    category: 'AREA'
  }
];

export async function searchLocations(query: string): Promise<LocationItem[]> {
  if (!query || query.trim().length === 0) return PRESET_LANDMARKS.slice(0, 6);

  const cleanQuery = query.trim().toLowerCase();

  // 1. Filter local presets
  const localMatches = PRESET_LANDMARKS.filter(item =>
    item.name.toLowerCase().includes(cleanQuery) ||
    (item.subtitle && item.subtitle.toLowerCase().includes(cleanQuery))
  );

  if (localMatches.length >= 3) {
    return localMatches;
  }

  // 2. Fetch online Nominatim results if query is longer than 2 chars
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&countrycodes=in`,
      {
        headers: {
          'Accept-Language': 'en-US,en;q=0.9',
          'User-Agent': 'SpotGridSmartParkingApp/1.0'
        }
      }
    );
    if (response.ok) {
      const data = await response.json();
      const onlineResults: LocationItem[] = data.map((item: any) => ({
        name: item.display_name.split(',')[0],
        subtitle: item.display_name.split(',').slice(1, 4).join(',').trim(),
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        category: 'OTHER'
      }));

      // Combine local + online results, avoiding exact duplicate names
      const existingNames = new Set(localMatches.map(m => m.name.toLowerCase()));
      const filteredOnline = onlineResults.filter(o => !existingNames.has(o.name.toLowerCase()));
      return [...localMatches, ...filteredOnline];
    }
  } catch (err) {
    console.warn('Nominatim geocoding fallback failed, using local presets:', err);
  }

  return localMatches;
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  // Check if near any preset landmark (within 500m)
  for (const item of PRESET_LANDMARKS) {
    const dLat = (item.lat - lat) * 111;
    const dLng = (item.lng - lng) * 111 * Math.cos(lat * Math.PI / 180);
    const distKm = Math.sqrt(dLat * dLat + dLng * dLng);
    if (distKm < 0.5) {
      return item.name;
    }
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      {
        headers: {
          'Accept-Language': 'en-US,en;q=0.9',
          'User-Agent': 'SpotGridSmartParkingApp/1.0'
        }
      }
    );
    if (res.ok) {
      const data = await res.json();
      const parts = data.display_name.split(',');
      return parts.slice(0, 2).join(',').trim();
    }
  } catch (e) {
    console.warn('Reverse geocode failed:', e);
  }

  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}
