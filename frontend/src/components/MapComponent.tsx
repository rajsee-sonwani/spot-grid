import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { ParkingLot } from '../types';

// Fix for default marker icons in Leaflet with React
delete (L.Icon.Default.prototype as any)._getIconUrl;

// Component to programmatically change map center and handle dynamic container resize / route bounds
function ChangeView({ 
  center, 
  zoom, 
  routeGeometry, 
  isNavigating 
}: { 
  center: [number, number]; 
  zoom: number; 
  routeGeometry?: [number, number][]; 
  isNavigating?: boolean; 
}) {
  const map = useMap();

  useEffect(() => {
    if (isNavigating && routeGeometry && routeGeometry.length > 1) {
      try {
        const bounds = L.latLngBounds(routeGeometry);
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [80, 80], maxZoom: 16, animate: true });
        }
      } catch (err) {
        console.warn("Could not fit route bounds:", err);
      }
    } else if (center && center[0] && center[1]) {
      map.setView(center, zoom, { animate: true });
    }
  }, [isNavigating, routeGeometry, center[0], center[1], zoom, map]);

  // Immediately invalidate Leaflet canvas size on mount and container resize (e.g. sidebar toggle / navigation mode)
  useEffect(() => {
    map.invalidateSize();

    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    const container = map.getContainer();
    let resizeObserver: ResizeObserver | null = null;

    if (container && typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(container);
    }

    return () => {
      clearTimeout(timer);
      if (resizeObserver && container) {
        resizeObserver.unobserve(container);
        resizeObserver.disconnect();
      }
    };
  }, [map]);

  return null;
}

interface MapComponentProps {
  lots: ParkingLot[];
  selectedLot: ParkingLot | null;
  onLotSelect: (lot: ParkingLot) => void;
  center: [number, number];
  zoom: number;
  userLocation?: { lat: number; lng: number } | null;
  destinationPoint?: { lat: number; lng: number; name: string } | null;
  routeGeometry?: [number, number][];
  completedGeometry?: [number, number][];
  remainingGeometry?: [number, number][];
  isNavigating?: boolean;
  destinationEntrance?: { lat: number; lng: number } | null;
  allocatedSlot?: string | null;
}

export default function MapComponent({ 
  lots, 
  selectedLot, 
  onLotSelect, 
  center, 
  zoom, 
  userLocation, 
  destinationPoint,
  routeGeometry,
  completedGeometry,
  remainingGeometry,
  isNavigating = false,
  destinationEntrance,
  allocatedSlot
}: MapComponentProps) {
  
  // Helper to create HTML icons with numbers for lots
  const createNumberedIcon = (color: string, number: number | string, isSelected: boolean) => {
    return L.divIcon({
      className: 'custom-div-icon',
      html: `
        <div style="
          background-color: ${color}; 
          min-width: 34px; 
          height: 34px; 
          border-radius: 20px; 
          padding: 0 8px;
          border: ${isSelected ? '3px solid #60a5fa' : '2px solid white'}; 
          box-shadow: ${isSelected ? '0 0 16px rgba(59,130,246,0.9)' : '0 4px 8px rgba(0,0,0,0.4)'};
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: 800;
          font-size: 12px;
          transform: ${isSelected ? 'scale(1.25)' : 'scale(1.0)'};
          transition: all 0.2s ease;
        ">
          <span style="margin-right: 2px;">🅿️</span>
          <span>${number}</span>
        </div>
      `,
      iconSize: [42, 34],
      iconAnchor: [21, 17]
    });
  };

  const createDestinationIcon = (name: string) => {
    return L.divIcon({
      className: 'destination-div-icon',
      html: `
        <div style="
          background: linear-gradient(135deg, #f43f5e, #e11d48);
          padding: 6px 14px;
          border-radius: 20px;
          border: 2.5px solid white;
          box-shadow: 0 0 20px rgba(244,63,94,0.9);
          color: white;
          font-weight: 900;
          font-size: 12px;
          white-space: nowrap;
          display: flex;
          align-items: center;
          gap: 6px;
        ">
          <span style="font-size: 14px;">📍</span>
          <span>${name}</span>
        </div>
      `,
      iconSize: [180, 36],
      iconAnchor: [90, 18]
    });
  };

  const createEntranceIcon = (slot: string) => {
    return L.divIcon({
      className: 'entrance-icon',
      html: `
        <div style="
          background: linear-gradient(135deg, #10b981, #059669);
          padding: 6px 12px;
          border-radius: 20px;
          border: 2px solid white;
          box-shadow: 0 0 20px rgba(16,185,129,0.8);
          color: white;
          font-weight: 900;
          font-size: 11px;
          white-space: nowrap;
          display: flex;
          align-items: center;
          gap: 6px;
        ">
          <span>PARKING ENTRANCE</span>
          <span style="background: rgba(0,0,0,0.3); padding: 2px 6px; border-radius: 10px; font-size: 10px;">${slot}</span>
        </div>
      `,
      iconSize: [160, 36],
      iconAnchor: [80, 18]
    });
  };

  const activeRemaining = remainingGeometry && remainingGeometry.length > 0 ? remainingGeometry : routeGeometry;

  return (
    <MapContainer 
      center={center} 
      zoom={zoom} 
      className="w-full h-full z-0 bg-slate-950"
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; Google Maps'
        url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
        className="dark-mode-map"
      />
      
      <ChangeView 
        center={center} 
        zoom={zoom} 
        routeGeometry={activeRemaining} 
        isNavigating={isNavigating} 
      />

      {/* Destination Pin Marker (Hidden in active navigation to prevent overlapping entrance) */}
      {!isNavigating && destinationPoint && (
        <Marker
          position={[destinationPoint.lat, destinationPoint.lng]}
          icon={createDestinationIcon(destinationPoint.name)}
        />
      )}

      {/* User Location Marker */}
      {userLocation && (
        <Marker 
          position={[userLocation.lat, userLocation.lng]}
          icon={L.divIcon({
            className: 'user-location-icon',
            html: `
              <div style="
                background-color: #3b82f6; 
                width: 26px; 
                height: 26px; 
                border-radius: 50%; 
                border: 3px solid white; 
                box-shadow: 0 0 24px rgba(59,130,246,0.95);
                position: relative;
                display: flex;
                align-items: center;
                justify-content: center;
              ">
                <div style="
                  width: 8px; height: 8px; background-color: white; border-radius: 50%;
                "></div>
                <div style="
                  position: absolute;
                  top: -8px; left: -8px; right: -8px; bottom: -8px;
                  border-radius: 50%;
                  background-color: rgba(59,130,246,0.35);
                  animation: pulse 1.8s infinite;
                "></div>
              </div>
            `,
            iconSize: [26, 26],
            iconAnchor: [13, 13]
          })}
        />
      )}

      {/* Facility Entrance Marker in Navigation Mode */}
      {isNavigating && destinationEntrance && (
        <Marker 
          position={[destinationEntrance.lat, destinationEntrance.lng]}
          icon={createEntranceIcon(allocatedSlot || 'EV-4')}
        />
      )}

      {/* Driven / Completed Route Line (Muted Dark Slate) */}
      {completedGeometry && completedGeometry.length > 1 && (
        <Polyline 
          positions={completedGeometry} 
          pathOptions={{ 
            color: '#64748b', 
            weight: 5, 
            opacity: 0.55,
            lineCap: 'round',
            lineJoin: 'round',
            dashArray: '4, 8'
          }} 
        />
      )}

      {/* Remaining Road Route Polylines (Glow Layer + Primary Navigation Line) */}
      {activeRemaining && activeRemaining.length > 0 && (
        <>
          {/* Outer Glow Line */}
          <Polyline 
            positions={activeRemaining} 
            pathOptions={{ 
              color: '#1d4ed8', 
              weight: 12, 
              opacity: 0.35,
              lineCap: 'round',
              lineJoin: 'round'
            }} 
          />
          {/* Primary High-Visibility Road Line */}
          <Polyline 
            positions={activeRemaining} 
            pathOptions={{ 
              color: '#3b82f6', 
              weight: 6, 
              opacity: 0.95,
              lineCap: 'round',
              lineJoin: 'round'
            }} 
          />
        </>
      )}

      {/* Show Parking Lot Markers ONLY when NOT in Active Navigation Mode */}
      {!isNavigating && lots.map(lot => {
        const ratio = lot.availableSlots / lot.totalSlots;
        let color = '#94a3b8'; // Default grey
        
        if (lot.availableSlots > 0) {
          if (ratio > 0.3) color = '#10b981'; // Green (Available)
          else if (ratio > 0.1) color = '#f59e0b'; // Yellow (Filling fast)
          else color = '#ef4444'; // Red (Almost full)
        } else {
          color = '#ef4444'; // Red (Full)
        }

        if (lot.type === 'EV_ONLY') color = '#a855f7'; // Purple
        
        const isSelected = selectedLot?.id === lot.id;
        if (isSelected) {
          color = '#2563eb'; // Selected blue
        }

        const icon = createNumberedIcon(color, lot.availableSlots > 0 ? lot.availableSlots : 'FULL', isSelected);

        return (
          <div key={lot.id}>
            <Marker 
              position={[lot.lat, lot.lng]}
              icon={icon}
              eventHandlers={{ click: () => onLotSelect(lot) }}
            />
            {lot.type === 'STREET' && lot.streetCoordinates && (
              <Polyline 
                positions={lot.streetCoordinates} 
                pathOptions={{ 
                  color: color, 
                  weight: 8, 
                  opacity: 0.7,
                  lineCap: 'round'
                }} 
              />
            )}
          </div>
        );
      })}
    </MapContainer>
  );
}
