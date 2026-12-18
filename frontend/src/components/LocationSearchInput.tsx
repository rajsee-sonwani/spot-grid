import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, Compass, Building, Train, ShoppingBag, Hospital, Plane, Landmark, AlertCircle, Loader2, X } from 'lucide-react';
import { searchLocations, reverseGeocode, PRESET_LANDMARKS, type LocationItem } from '../services/geocodingService';

interface LocationSearchInputProps {
  value: string;
  onChange: (val: string, location?: { lat: number; lng: number; name: string }) => void;
  placeholder?: string;
  label: string;
  isOrigin?: boolean;
  onUseMyLocation?: () => void;
  className?: string;
}

export default function LocationSearchInput({
  value,
  onChange,
  placeholder = 'Search location...',
  label,
  isOrigin = false,
  onUseMyLocation,
  className = ''
}: LocationSearchInputProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<LocationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    onChange(query);
    setGeoError(null);

    if (query.trim().length > 0) {
      setLoading(true);
      setIsOpen(true);
      const results = await searchLocations(query);
      setSuggestions(results);
      setLoading(false);
    } else {
      const results = await searchLocations('');
      setSuggestions(results);
      setIsOpen(true);
    }
  };

  const handleSelect = (item: LocationItem) => {
    onChange(item.name, { lat: item.lat, lng: item.lng, name: item.name });
    setIsOpen(false);
  };

  const handleGeolocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Location permission unavailable');
      return;
    }

    setLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        const placeName = await reverseGeocode(latitude, longitude);
        onChange(placeName, { lat: latitude, lng: longitude, name: placeName });
        setLocating(false);
        setIsOpen(false);
        if (onUseMyLocation) onUseMyLocation();
      },
      (error) => {
        console.warn('Geolocation error:', error);
        setLocating(false);
        setGeoError('Location permission unavailable');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const getCategoryIcon = (category?: string) => {
    switch (category) {
      case 'STATION': return <Train className="w-4 h-4 text-blue-400" />;
      case 'MALL': return <ShoppingBag className="w-4 h-4 text-amber-400" />;
      case 'HOSPITAL': return <Hospital className="w-4 h-4 text-rose-400" />;
      case 'AIRPORT': return <Plane className="w-4 h-4 text-cyan-400" />;
      case 'PALACE': return <Landmark className="w-4 h-4 text-purple-400" />;
      case 'UNIVERSITY': return <Building className="w-4 h-4 text-emerald-400" />;
      default: return <MapPin className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div ref={wrapperRef} className={`relative flex-1 ${className}`}>
      <label className="block text-[10px] font-extrabold uppercase tracking-widest text-slate-400 mb-1">
        {label}
      </label>
      
      <div className="relative flex items-center">
        <div className="absolute left-3 flex items-center pointer-events-none">
          {isOrigin ? (
            <Navigation className="w-4 h-4 text-blue-400 rotate-45" />
          ) : (
            <MapPin className="w-4 h-4 text-rose-400" />
          )}
        </div>

        <input
          type="text"
          value={value}
          onChange={handleInputChange}
          onFocus={async () => {
            const results = await searchLocations(value);
            setSuggestions(results);
            setIsOpen(true);
          }}
          placeholder={placeholder}
          className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-9 pr-24 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium"
        />

        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setSuggestions(PRESET_LANDMARKS.slice(0, 6));
              setIsOpen(true);
            }}
            className="absolute right-20 text-slate-500 hover:text-slate-300 p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {isOrigin && (
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              handleGeolocation();
            }}
            disabled={locating}
            className="absolute right-2 px-2.5 py-1 bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 rounded-lg text-xs font-semibold text-blue-400 hover:text-blue-300 transition-all flex items-center gap-1.5"
            title="Use current GPS location"
          >
            {locating ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Compass className="w-3.5 h-3.5 text-blue-400" />
            )}
            <span className="hidden sm:inline">Use Location</span>
          </button>
        )}
      </div>

      {geoError && (
        <div className="mt-1 flex items-center gap-1.5 text-xs text-rose-400 font-medium">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{geoError} — please select or type manually.</span>
        </div>
      )}

      {/* Autocomplete Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 z-[2000] bg-slate-900 border border-slate-700 rounded-xl shadow-2xl overflow-hidden backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/50">
            {isOrigin && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleGeolocation();
                }}
                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-blue-500/10 transition-colors text-left text-blue-400"
              >
                <div className="p-2 bg-blue-500/15 rounded-lg">
                  <Compass className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <div className="text-xs font-bold">Use Current GPS Location</div>
                  <div className="text-[11px] text-slate-400">Detect lat/lng automatically via browser</div>
                </div>
              </button>
            )}

            {loading ? (
              <div className="p-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                Searching locations...
              </div>
            ) : suggestions.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-500">
                No matching locations found
              </div>
            ) : (
              suggestions.map((item, idx) => (
                <button
                  key={`${item.name}-${idx}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(item);
                  }}
                  className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-slate-800/80 transition-colors text-left group"
                >
                  <div className="p-1.5 bg-slate-800 rounded-lg group-hover:bg-slate-700 transition-colors">
                    {getCategoryIcon(item.category)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-slate-200 group-hover:text-white truncate">
                      {item.name}
                    </div>
                    {item.subtitle && (
                      <div className="text-[11px] text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
