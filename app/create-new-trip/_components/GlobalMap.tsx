'use client'

import React, { useEffect, useRef } from 'react'
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useTripDetail } from '@/app/provider';

const GlobalMap = () => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const { tripDetailInfo } = useTripDetail();

  // Initialize map
  useEffect(() => {
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_API_KEY || '';
    if (!mapContainerRef.current) return;
    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [78.9629, 20.5937],
      zoom: 1.6,
      projection: 'globe'
    });

    map.on('style.load', () => {
      map.setFog({
        color: 'rgb(0, 0, 0)',
        'high-color': 'rgb(15, 10, 35)',
        'horizon-blend': 0.0,
        'space-color': 'rgb(0, 0, 0)',
        'star-intensity': 1.0
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
    };
  }, []);

  // Add markers and routes when trip data changes
  useEffect(() => {
    if (!mapRef.current || !tripDetailInfo) return;
    let mounted = true;
    const map = mapRef.current;

    const loadMapData = async () => {
      if (!mounted) return
      try {
        const originCoords = tripDetailInfo.origin
          ? await getCoordinatesForLocation(tripDetailInfo.origin)
          : null;
        if (!mounted) return
        const destCoords = tripDetailInfo.destination
          ? await getCoordinatesForLocation(tripDetailInfo.destination)
          : null;
        if (!mounted) return

        // Helper to add routes
        const addRoutes = () => {
          console.log('[GlobalMap] addRoutes called', { originCoords, destCoords, tripDetailInfo: !!tripDetailInfo });
          // Clean up existing routes
          ['route-origin-dest-line', 'route-hotels-line', 'route-activities-line'].forEach(id => {
            if (map.getLayer(id)) map.removeLayer(id);
          });
          ['route-origin-dest', 'route-hotels', 'route-activities'].forEach(id => {
            if (map.getSource(id)) map.removeSource(id);
          });

          if (!originCoords || !destCoords) {
            console.log('[GlobalMap] Cannot add routes - missing coords');
            return;
          }

          // Route line - Origin to Destination
          {
            map.addSource('route-origin-dest', {
              type: 'geojson',
              data: {
                type: 'Feature',
                properties: {},
                geometry: {
                  type: 'LineString',
                  coordinates: [
                    [originCoords.lng, originCoords.lat],
                    [destCoords.lng, destCoords.lat]
                  ]
                }
              }
            });
            map.addLayer({
              id: 'route-origin-dest-line',
              type: 'line',
              source: 'route-origin-dest',
              paint: {
                'line-color': '#8B5CF6',
                'line-width': 3,
                'line-dasharray': [0.5, 1.5]
              }
            });
          }

          // Hotel routes
          const hotelCoords: number[][][] = [];
          tripDetailInfo.hotels?.forEach(hotel => {
            if (hotel.geo_coordinates?.latitude && hotel.geo_coordinates?.longitude && destCoords) {
              hotelCoords.push([
                [destCoords.lng, destCoords.lat],
                [hotel.geo_coordinates.longitude, hotel.geo_coordinates.latitude]
              ]);
            }
          });
          if (hotelCoords.length > 0) {
            map.addSource('route-hotels', {
              type: 'geojson',
              data: {
                type: 'FeatureCollection',
                features: hotelCoords.map(coord => ({
                  type: 'Feature',
                  properties: {},
                  geometry: { type: 'LineString', coordinates: coord }
                }))
              }
            });
            map.addLayer({
              id: 'route-hotels-line',
              type: 'line',
              source: 'route-hotels',
              paint: {
                'line-color': '#00D4FF',
                'line-width': 2,
                'line-dasharray': [0.5, 1.5]
              }
            });
          }

          // Activity routes
          const actCoords: number[][][] = [];
          tripDetailInfo.itinerary?.forEach(day => {
            day.activities?.forEach(act => {
              if (act.geo_coordinates?.latitude && act.geo_coordinates?.longitude && destCoords) {
                actCoords.push([
                  [destCoords.lng, destCoords.lat],
                  [act.geo_coordinates.longitude, act.geo_coordinates.latitude]
                ]);
              }
            });
          });
          if (actCoords.length > 0) {
            map.addSource('route-activities', {
              type: 'geojson',
              data: {
                type: 'FeatureCollection',
                features: actCoords.map(coord => ({
                  type: 'Feature',
                  properties: {},
                  geometry: { type: 'LineString', coordinates: coord }
                }))
              }
            });
            map.addLayer({
              id: 'route-activities-line',
              type: 'line',
              source: 'route-activities',
              paint: {
                'line-color': '#FF6B6B',
                'line-width': 2,
                'line-dasharray': [0.5, 1.5]
              }
            });
          }
        };

        // Add markers
        const lngs: number[] = [];
        const lats: number[] = [];

        // Clean existing markers
        document.querySelectorAll('.mapboxgl-marker').forEach(m => m.remove());

        // Origin
        if (tripDetailInfo.origin && originCoords) {
          new mapboxgl.Marker({ color: '#3B82F6' })
            .setLngLat([originCoords.lng, originCoords.lat])
            .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML(`<div class="p-2"><h3 class="font-bold text-purple-500">From: ${tripDetailInfo.origin}</h3><p class="text-sm text-purple-400">Starting point</p></div>`))
            .addTo(map);
          lngs.push(originCoords.lng); lats.push(originCoords.lat);
        }

        // Destination
        if (tripDetailInfo.destination && destCoords) {
          new mapboxgl.Marker({ color: '#8B5CF6', scale: 1.5 })
            .setLngLat([destCoords.lng, destCoords.lat])
            .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML(`<div class="p-2"><h3 class="font-bold text-purple-500">${tripDetailInfo.destination}</h3><p class="text-sm text-purple-400">Your destination</p></div>`))
            .addTo(map);
          lngs.push(destCoords.lng); lats.push(destCoords.lat);
          map.flyTo({ center: [destCoords.lng, destCoords.lat], zoom: 5, duration: 3000, essential: true });
        }

        // Hotels
        tripDetailInfo.hotels?.forEach(hotel => {
          if (hotel.geo_coordinates?.latitude && hotel.geo_coordinates?.longitude) {
            new mapboxgl.Marker({ color: '#00D4FF', scale: 1.2 })
              .setLngLat([hotel.geo_coordinates.longitude, hotel.geo_coordinates.latitude])
              .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML(`<div class="p-2"><h3 class="font-bold text-purple-500">${hotel.hotel_name}</h3><p class="text-sm text-purple-400">${hotel.hotel_address}</p><p class="text-sm font-semibold text-green-400">${hotel.price_per_night}/night</p></div>`))
              .addTo(map);
            lngs.push(hotel.geo_coordinates.longitude); lats.push(hotel.geo_coordinates.latitude);
          }
        });

        // Activities
        tripDetailInfo.itinerary?.forEach(day => {
          day.activities?.forEach(act => {
            if (act.geo_coordinates?.latitude && act.geo_coordinates?.longitude) {
              new mapboxgl.Marker({ color: '#FF6B6B' })
                .setLngLat([act.geo_coordinates.longitude, act.geo_coordinates.latitude])
                .setPopup(new mapboxgl.Popup({ offset: 25 }).setHTML(`<div class="p-2"><h3 class="font-bold text-purple-500">${act.place_name}</h3><p class="text-sm text-purple-400">${act.place_address}</p>${act.ticket_pricing ? `<p class="text-sm font-semibold text-yellow-400">${act.ticket_pricing}</p>` : ''}</div>`))
                .addTo(map);
              lngs.push(act.geo_coordinates.longitude); lats.push(act.geo_coordinates.latitude);
            }
          });
        });

        // Fit bounds
        if (lngs.length > 1) {
          map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 100, maxZoom: 8, duration: 2500, essential: true });
        }

        // Add routes after markers - with delay to ensure map is ready
        setTimeout(() => {
          if (map.isStyleLoaded()) {
            addRoutes();
          } else {
            map.once('style.load', addRoutes);
          }
        }, 500);
      } catch (err) {
        console.error('[GlobalMap] Failed to load map data:', err);
      }
    };

    void loadMapData();
    return () => { mounted = false };
  }, [tripDetailInfo]);

  return (
    <div className='w-full h-full rounded-2xl overflow-hidden relative'>
      <div className='absolute inset-0 z-0' style={{ backgroundColor: '#000000' }} />
      <div ref={mapContainerRef} className='relative z-10' style={{ width: '100%', height: '100%' }} />
      <div className='absolute top-4 right-4 z-20 glass-card p-3 rounded-lg'>
        <h4 className='text-xs font-semibold mb-2 text-purple-500'>Legend</h4>
        <div className='space-y-1'>
          <div className='flex items-center gap-2 text-xs text-purple-400'><div className='w-3 h-3 rounded-full bg-purple-500' /><span>Destination</span></div>
          <div className='flex items-center gap-2 text-xs text-purple-400'><div className='w-3 h-3 rounded-full bg-cyan-400' /><span>Hotels</span></div>
          <div className='flex items-center gap-2 text-xs text-purple-400'><div className='w-3 h-3 rounded-full bg-red-400' /><span>Activities</span></div>
          <div className='flex items-center gap-2 text-xs text-purple-400'><div className='w-3 h-3 rounded-full bg-blue-500' /><span>Origin</span></div>
        </div>
      </div>
    </div>
  )
}

async function getCoordinatesForLocation(location: string): Promise<{ lat: number; lng: number }> {
  const loc = location.toLowerCase().trim()
  const LOCATION_COORDS: Record<string, { lat: number; lng: number }> = {
    'mumbai': { lat: 19.0760, lng: 72.8777 }, 'delhi': { lat: 28.6139, lng: 77.2090 },
    'bangalore': { lat: 12.9716, lng: 77.5946 }, 'chennai': { lat: 13.0827, lng: 80.2707 },
    'kolkata': { lat: 22.5726, lng: 88.3639 }, 'goa': { lat: 15.2993, lng: 74.1240 },
    'jaipur': { lat: 26.9124, lng: 75.7873 }, 'agra': { lat: 27.1767, lng: 78.0081 },
    'kerala': { lat: 10.8505, lng: 76.2711 }, 'himachal': { lat: 31.1048, lng: 77.1734 },
    'iceland': { lat: 64.9631, lng: -19.0208 }, 'paris': { lat: 48.8566, lng: 2.3522 },
    'london': { lat: 51.5074, lng: -0.1278 }, 'new york': { lat: 40.7128, lng: -74.0060 },
    'tokyo': { lat: 35.6762, lng: 139.6503 }, 'dubai': { lat: 25.2048, lng: 55.2708 },
    'singapore': { lat: 1.3521, lng: 103.8198 }, 'bali': { lat: -8.3405, lng: 115.0920 },
    'thailand': { lat: 15.8700, lng: 100.9925 }, 'sri lanka': { lat: 7.8731, lng: 80.7718 },
    'nepal': { lat: 28.3949, lng: 84.1240 }, 'australia': { lat: -25.2744, lng: 133.7751 },
    'usa': { lat: 37.0902, lng: -95.7129 }, 'uk': { lat: 55.3781, lng: -3.4360 },
    'japan': { lat: 36.2048, lng: 138.2529 }, 'russia': { lat: 61.5240, lng: 105.3188 },
    'maldives': { lat: 3.2028, lng: 73.2207 }, 'switzerland': { lat: 46.8182, lng: 8.2275 },
    'france': { lat: 46.2276, lng: 2.2137 }, 'germany': { lat: 51.1657, lng: 10.4515 },
    'italy': { lat: 41.8719, lng: 12.5674 }, 'spain': { lat: 40.4637, lng: -3.7492 },
    'greece': { lat: 39.0742, lng: 21.8243 }, 'portugal': { lat: 39.3999, lng: -8.2245 },
    'netherlands': { lat: 52.1326, lng: 5.2913 }, 'canada': { lat: 56.1304, lng: -106.3468 },
    'brazil': { lat: -14.2350, lng: -51.9253 }, 'mexico': { lat: 23.6345, lng: -102.5528 },
    'china': { lat: 35.8617, lng: 104.1954 }, 'south korea': { lat: 35.9078, lng: 127.7669 },
    'vietnam': { lat: 14.0583, lng: 108.2772 }, 'indonesia': { lat: -0.7893, lng: 113.9213 },
    'malaysia': { lat: 4.2105, lng: 101.9758 }, 'philippines': { lat: 12.8797, lng: 121.7740 },
    'new zealand': { lat: -40.9006, lng: 174.8860 }, 'south africa': { lat: -30.5595, lng: 22.9375 },
    'egypt': { lat: 26.8206, lng: 30.8025 }, 'morocco': { lat: 31.7917, lng: -7.0926 },
    'turkey': { lat: 38.9637, lng: 35.2433 }, 'uae': { lat: 23.4241, lng: 53.8478 },
  }
  if (LOCATION_COORDS[loc]) return LOCATION_COORDS[loc]
  for (const [key, coords] of Object.entries(LOCATION_COORDS)) {
    if (loc.includes(key) || key.includes(loc)) return coords
  }

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`
    const response = await fetch(geoUrl, { next: { revalidate: 86400 } })
    if (response.ok) {
      const data = await response.json()
      if (data.results && data.results.length > 0) {
        return { lat: data.results[0].latitude, lng: data.results[0].longitude }
      }
    }
  } catch { /* fall through to error */ }

  throw new Error(`Location not found: ${location}`)
}

export default GlobalMap