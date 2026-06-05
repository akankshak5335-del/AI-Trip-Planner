import { NextResponse } from 'next/server'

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

async function getCoordsForLocation(location: string): Promise<{ lat: number; lng: number } | null> {
  const loc = location.toLowerCase().trim()

  // Check hardcoded list first
  if (LOCATION_COORDS[loc]) return LOCATION_COORDS[loc]

  // Check partial matches
  for (const [key, coords] of Object.entries(LOCATION_COORDS)) {
    if (loc.includes(key) || key.includes(loc)) return coords
  }

  // Use Open-Meteo Geocoding API for any location
  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`
    const response = await fetch(geoUrl, { next: { revalidate: 86400 } })
    if (response.ok) {
      const data = await response.json()
      if (data.results && data.results.length > 0) {
        return { lat: data.results[0].latitude, lng: data.results[0].longitude }
      }
    }
  } catch {
    // Fall back to null
  }

  return null
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const destination = searchParams.get('destination')
  const days = Math.max(1, Math.min(parseInt(searchParams.get('days') || '5', 10), 14))

  if (!destination) {
    return NextResponse.json({ error: 'Destination is required' }, { status: 400 })
  }

  const coords = await getCoordsForLocation(destination)
  if (!coords) {
    return NextResponse.json({ error: 'Location not found' }, { status: 404 })
  }

  try {
    // Open-Meteo API (free, no API key needed)
    const { lat, lng } = coords
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=${Math.min(days, 14)}`

    const response = await fetch(forecastUrl, { next: { revalidate: 3600 } })
    if (!response.ok) {
      throw new Error('Weather API request failed')
    }

    const data = await response.json()

    // Transform to simpler format
    const weatherDays = data.daily.time.map((date: string, i: number) => ({
      date,
      dayName: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
      tempMax: Math.round(data.daily.temperature_2m_max[i]),
      tempMin: Math.round(data.daily.temperature_2m_min[i]),
      weatherCode: data.daily.weathercode[i],
    }))

    return NextResponse.json({
      destination,
      timezone: data.timezone,
      weather: weatherDays,
    })
  } catch (error) {
    console.error('Weather API error:', error)
    return NextResponse.json({ error: 'Failed to fetch weather' }, { status: 500 })
  }
}
