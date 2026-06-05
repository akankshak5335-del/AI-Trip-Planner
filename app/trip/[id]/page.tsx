'use client'
import { useUser } from '@clerk/nextjs';
import { useRouter, useParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { parse, differenceInDays } from 'date-fns';
import { useUserDetail, useTripDetail } from '@/app/provider';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { TripInfo, Hotel, Activity } from '@/app/create-new-trip/_components/ChatBox';
import Image from 'next/image';
import { Globe2, MapPin, Calendar, Users, Wallet, Star, Clock, Ticket, ExternalLink, ArrowLeft, ChevronRight, Sun, Cloud, CloudRain, CloudSnow, CloudDrizzle, Loader, Pencil, FileText, Compass, Plane, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import EditTripModal from './_components/EditTripModal';

// Weather types and data fetching
type WeatherDay = {
  date: string
  dayName: string
  tempMax: number
  tempMin: number
  weatherCode: number
}

type WeatherData = {
  destination: string
  timezone: string
  weather: WeatherDay[]
}

const WEATHER_ICONS: Record<number, React.ElementType> = {
  0: Sun, 1: Sun, 2: Cloud, 3: Cloud, 45: Cloud, 48: Cloud,
  51: CloudDrizzle, 53: CloudDrizzle, 55: CloudDrizzle,
  61: CloudRain, 63: CloudRain, 65: CloudRain,
  71: CloudSnow, 73: CloudSnow, 75: CloudSnow,
  80: CloudRain, 81: CloudRain, 82: CloudRain,
  95: CloudRain, 96: CloudRain, 99: CloudRain,
}

function getDateRangeFromDuration(duration: string): { startDate: Date | null; endDate: Date | null } {
  const dateRangeMatch = duration.match(/from (\w+) (\d+),?\s*(\d{4})? to (\w+) (\d+),?\s*(\d{4})?/i)
  if (dateRangeMatch) {
    try {
      const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
      const startMonth = monthNames.indexOf(dateRangeMatch[1].toLowerCase().slice(0, 3))
      const startDay = parseInt(dateRangeMatch[2])
      const startYear = dateRangeMatch[3] ? parseInt(dateRangeMatch[3]) : new Date().getFullYear()
      const endMonth = monthNames.indexOf(dateRangeMatch[4].toLowerCase().slice(0, 3))
      const endDay = parseInt(dateRangeMatch[5])
      const endYear = dateRangeMatch[6] ? parseInt(dateRangeMatch[6]) : startYear

      const startDate = new Date(startYear, startMonth, startDay)
      const endDate = new Date(endYear, endMonth, endDay)
      return { startDate, endDate }
    } catch {
      return { startDate: null, endDate: null }
    }
  }
  return { startDate: null, endDate: null }
}

function formatDateForUrl(date: Date): string {
  return date.toISOString().split('T')[0]
}

async function fetchWeather(destination: string, days: number): Promise<WeatherData | null> {
  try {
    const res = await fetch(`/api/weather?destination=${encodeURIComponent(destination)}&days=${days}`)
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

// Shared image caches with proper promise tracking
const activityImageCache: Record<string, string> = {};
const activityPending: Record<string, Promise<string | null>> = {};

const hotelImageCache: Record<string, string> = {};
const hotelPending: Record<string, Promise<string | null>> = {};

async function fetchWithTimeout(url: string, timeoutMs: number = 15000): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchActivityImage(activity: Activity, index: number, destination: string): Promise<string | null> {
  const key = `${activity.place_name}-${index}`;

  // Use AI-provided URL if valid
  if (activity.place_image_url && typeof activity.place_image_url === 'string' &&
      activity.place_image_url.length > 0 &&
      (activity.place_image_url.startsWith('http://') || activity.place_image_url.startsWith('https://'))) {
    return activity.place_image_url;
  }

  // Return cached result
  if (activityImageCache[key]) return activityImageCache[key];

  // Return pending promise to deduplicate concurrent requests
  if (key in activityPending) return activityPending[key];

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const promise = (async () => {
    const query = `${activity.place_name} ${activity.place_address || ''}`.trim();

    const tryUnsplash = async (retries = 3): Promise<string | null> => {
      for (let attempt = 0; attempt < retries; attempt++) {
        try {
          const r = await fetch(`/api/unsplash?query=${encodeURIComponent(query)}`, {
            signal: AbortSignal.timeout(15000)
          });
          if (r.ok) {
            const data = await r.json();
            if (Array.isArray(data) && data.length > 0) return data[0];
          }
          if (attempt < retries - 1) await delay(500 * (attempt + 1));
        } catch { /* retry */ }
      }
      return null;
    };

    const tryWikipedia = async (): Promise<string | null> => {
      try {
        const wikiResult = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(activity.place_name)}&format=json&origin=*`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!wikiResult.ok) return null;
        const wikiData = await wikiResult.json();
        const searchResults = wikiData?.query?.search;
        if (!searchResults || searchResults.length === 0) return null;

        const pageTitle = searchResults[0].title;
        const pageInfoResult = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(pageTitle)}&prop=pageimages&format=json&pithumbsize=400&origin=*`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!pageInfoResult.ok) return null;
        const pageInfoData = await pageInfoResult.json();
        const pages = pageInfoData?.query?.pages;
        if (!pages) return null;
        const pageId = Object.keys(pages)[0];
        if (pageId && pageId !== '-1' && pages[pageId]?.thumbnail?.source) {
          return pages[pageId].thumbnail.source;
        }
      } catch { return null; }
      return null;
    };

    const tryWikimediaCommons = async (): Promise<string | null> => {
      try {
        const commonsResult = await fetch(
          `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(activity.place_name)}&format=json&origin=*`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!commonsResult.ok) return null;
        const commonsData = await commonsResult.json();
        const searchResults = commonsData?.query?.search;
        if (!searchResults || searchResults.length === 0) return null;

        const pageTitle = searchResults[0].title;
        const pageInfoResult = await fetch(
          `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(pageTitle)}&prop=pageimages&format=json&pithumbsize=400&origin=*`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!pageInfoResult.ok) return null;
        const pageInfoData = await pageInfoResult.json();
        const pages = pageInfoData?.query?.pages;
        if (!pages) return null;
        const pageId = Object.keys(pages)[0];
        if (pageId && pageId !== '-1' && pages[pageId]?.thumbnail?.source) {
          return pages[pageId].thumbnail.source;
        }
      } catch { return null; }
      return null;
    };

    const tryPexels = async (retries = 2): Promise<string | null> => {
      for (let attempt = 0; attempt < retries; attempt++) {
        try {
          const r = await fetch(`/api/pexels?query=${encodeURIComponent(query)}`, {
            signal: AbortSignal.timeout(10000)
          });
          if (r.ok) {
            const data = await r.json();
            if (Array.isArray(data) && data.length > 0) return data[0];
          }
          if (attempt < retries - 1) await delay(300 * (attempt + 1));
        } catch { /* retry */ }
      }
      return null;
    };

    const tryGooglePlaces = async (): Promise<string | null> => {
      try {
        const r = await fetch(`/api/google-place-detail?placeName=${encodeURIComponent(activity.place_name)}`, {
          signal: AbortSignal.timeout(10000)
        });
        if (r.ok) {
          const data = await r.json();
          if (Array.isArray(data) && data.length > 0) return data[0];
        }
      } catch { return null; }
      return null;
    };

    // Try all sources in parallel - first one wins
    const [unsplashResult, wikiResult, commonsResult, pexelsResult, googleResult] = await Promise.all([
      tryUnsplash(),
      tryWikipedia(),
      tryWikimediaCommons(),
      tryPexels(),
      tryGooglePlaces()
    ]);

    let result = unsplashResult || wikiResult || commonsResult || pexelsResult || googleResult || null;

    // Fallback to destination image if nothing found
    if (!result && destination) {
      try {
        const r = await fetch(`/api/unsplash?query=${encodeURIComponent(destination)}`, {
          signal: AbortSignal.timeout(10000)
        });
        if (r.ok) {
          const data = await r.json();
          if (Array.isArray(data) && data.length > 0) result = data[0];
        }
      } catch { /* ignore */ }
    }

    if (result) activityImageCache[key] = result;
    return result;
  })();

  activityPending[key] = promise;
  return promise;
}

async function fetchHotelImage(hotel: Hotel, destination: string): Promise<string | null> {
  const key = hotel.hotel_name;

  // Use AI-provided URL if valid
  if (hotel.hotel_image_url && typeof hotel.hotel_image_url === 'string' &&
      hotel.hotel_image_url.length > 0 &&
      (hotel.hotel_image_url.startsWith('http://') || hotel.hotel_image_url.startsWith('https://'))) {
    return hotel.hotel_image_url;
  }

  // Return cached result
  if (hotelImageCache[key]) return hotelImageCache[key];

  // Return pending promise to deduplicate concurrent requests
  if (key in hotelPending) return hotelPending[key];

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const promise = (async () => {
    const query = `${hotel.hotel_name} hotel`.trim();

    const tryUnsplash = async (retries = 3): Promise<string | null> => {
      for (let attempt = 0; attempt < retries; attempt++) {
        try {
          const r = await fetch(`/api/unsplash?query=${encodeURIComponent(query)}`, {
            signal: AbortSignal.timeout(15000)
          });
          if (r.ok) {
            const data = await r.json();
            if (Array.isArray(data) && data.length > 0) return data[0];
          }
          if (attempt < retries - 1) await delay(500 * (attempt + 1));
        } catch { /* retry */ }
      }
      return null;
    };

    const tryWikipedia = async (): Promise<string | null> => {
      try {
        const wikiResult = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(hotel.hotel_name)}&format=json&origin=*`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!wikiResult.ok) return null;
        const wikiData = await wikiResult.json();
        const searchResults = wikiData?.query?.search;
        if (!searchResults || searchResults.length === 0) return null;

        const pageTitle = searchResults[0].title;
        const pageInfoResult = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(pageTitle)}&prop=pageimages&format=json&pithumbsize=400&origin=*`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!pageInfoResult.ok) return null;
        const pageInfoData = await pageInfoResult.json();
        const pages = pageInfoData?.query?.pages;
        if (!pages) return null;
        const pageId = Object.keys(pages)[0];
        if (pageId && pageId !== '-1' && pages[pageId]?.thumbnail?.source) {
          return pages[pageId].thumbnail.source;
        }
      } catch { return null; }
      return null;
    };

    const tryWikimediaCommons = async (): Promise<string | null> => {
      try {
        const commonsResult = await fetch(
          `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(hotel.hotel_name)}&format=json&origin=*`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!commonsResult.ok) return null;
        const commonsData = await commonsResult.json();
        const searchResults = commonsData?.query?.search;
        if (!searchResults || searchResults.length === 0) return null;

        const pageTitle = searchResults[0].title;
        const pageInfoResult = await fetch(
          `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(pageTitle)}&prop=pageimages&format=json&pithumbsize=400&origin=*`,
          { signal: AbortSignal.timeout(8000) }
        );
        if (!pageInfoResult.ok) return null;
        const pageInfoData = await pageInfoResult.json();
        const pages = pageInfoData?.query?.pages;
        if (!pages) return null;
        const pageId = Object.keys(pages)[0];
        if (pageId && pageId !== '-1' && pages[pageId]?.thumbnail?.source) {
          return pages[pageId].thumbnail.source;
        }
      } catch { return null; }
      return null;
    };

    const tryPexels = async (retries = 2): Promise<string | null> => {
      for (let attempt = 0; attempt < retries; attempt++) {
        try {
          const r = await fetch(`/api/pexels?query=${encodeURIComponent(query)}`, {
            signal: AbortSignal.timeout(10000)
          });
          if (r.ok) {
            const data = await r.json();
            if (Array.isArray(data) && data.length > 0) return data[0];
          }
          if (attempt < retries - 1) await delay(300 * (attempt + 1));
        } catch { /* retry */ }
      }
      return null;
    };

    const tryGooglePlaces = async (): Promise<string | null> => {
      try {
        const r = await fetch(`/api/google-place-detail?placeName=${encodeURIComponent(hotel.hotel_name)}`, {
          signal: AbortSignal.timeout(10000)
        });
        if (r.ok) {
          const data = await r.json();
          if (Array.isArray(data) && data.length > 0) return data[0];
        }
      } catch { return null; }
      return null;
    };

    // Try all sources in parallel - first one wins
    const [unsplashResult, wikiResult, commonsResult, pexelsResult, googleResult] = await Promise.all([
      tryUnsplash(),
      tryWikipedia(),
      tryWikimediaCommons(),
      tryPexels(),
      tryGooglePlaces()
    ]);

    let result = unsplashResult || wikiResult || commonsResult || pexelsResult || googleResult || null;

    // Fallback to destination image if nothing found
    if (!result && destination) {
      try {
        const r = await fetch(`/api/unsplash?query=${encodeURIComponent(destination)}`, {
          signal: AbortSignal.timeout(10000)
        });
        if (r.ok) {
          const data = await r.json();
          if (Array.isArray(data) && data.length > 0) result = data[0];
        }
      } catch { /* ignore */ }
    }

    if (result) hotelImageCache[key] = result;
    return result;
  })();

  hotelPending[key] = promise;
  return promise;
}

export default function TripDetailPage() {
  const params = useParams();
  const tripId = params.id as string;
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const { userDetail } = useUserDetail();
  const { setInitialPrompt, setIsEditing, setEditingTripId, setTripDetailInfo } = useTripDetail();
  const [showEditModal, setShowEditModal] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (isLoaded && !user) router.push('/sign-in');
  }, [isLoaded, user, router]);

  const trip = useQuery(api.tripDetail.getTripById, { tripId });
  const tripInfo = (trip?.tripDetail || {}) as TripInfo;

  const handleEditTrip = () => {
    setIsEditing(true);
    setEditingTripId(tripId);
    setTripDetailInfo(tripInfo);
    setInitialPrompt(`I want to plan a trip to ${tripInfo.destination || 'my destination'} from ${tripInfo.origin || 'my origin'}. My budget is ${tripInfo.budget || 'medium'}, I'm traveling ${tripInfo.group_size || 'solo'}, and I want to stay for ${tripInfo.duration || '5 days'}. Please regenerate the trip with these details.`);
    router.push('/create-new-trip');
  };

  const handleRegenerate = async (updatedInfo: Partial<TripInfo>) => {
    setIsRegenerating(true);
    setShowEditModal(false);

    const prompt = `I want to plan a trip to ${updatedInfo.destination || tripInfo.destination} from ${updatedInfo.origin || tripInfo.origin}. My budget is ${updatedInfo.budget || tripInfo.budget}, I'm traveling ${updatedInfo.group_size || tripInfo.group_size}, and I want to stay for ${updatedInfo.duration || tripInfo.duration}. Please regenerate the trip with these details.`;

    setIsEditing(true);
    setEditingTripId(tripId);
    setInitialPrompt(prompt);
    router.push('/create-new-trip');
  };

  const handleExportPdf = async () => {
    setIsExporting(true);
    try {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        alert('Please allow popups to export PDF');
        setIsExporting(false);
        return;
      }

      // Build data-only HTML for clean PDF
      const tripData = tripInfo;
      const dest = tripData.destination || 'Unknown Destination';
      const origin = tripData.origin || 'Unknown';

      // Generate weather data inline
      let weatherHtml = '';
      try {
        // Parse duration safely to get number of days
        const dayMatch = tripData.duration?.match(/(\d+)\s*days?/i)
        const weatherDays = dayMatch ? Math.min(Math.max(parseInt(dayMatch[1], 10), 1), 14) : 5
        const weatherRes = await fetch(`/api/weather?destination=${encodeURIComponent(dest)}&days=${weatherDays}`);
        if (weatherRes.ok) {
          const weatherData = await weatherRes.json();
          weatherHtml = `
            <div class="weather-section">
              <h3>Weather Forecast</h3>
              <div class="weather-grid">
                ${(weatherData.weather || []).map((day: any) => `
                  <div class="weather-day">
                    <strong>${day.dayName}</strong><br/>
                    ${day.tempMax}° / ${day.tempMin}°C
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        }
      } catch { /* skip weather */ }

      // Hotels HTML
      const hotelsHtml = (tripData.hotels || []).map((hotel: any) => `
        <div class="hotel-item">
          <h4>${hotel.hotel_name}</h4>
          <p class="address">${hotel.hotel_address}</p>
          <p class="price">${hotel.price_per_night}/night | Rating: ${hotel.rating}/5</p>
        </div>
      `).join('');

      // Itinerary HTML
      const itineraryHtml = (tripData.itinerary || []).map((day: any) => `
        <div class="day-section">
          <div class="day-header">
            <h3>Day ${day.day || day.day}</h3>
            <p class="best-time">${day.best_time_to_visit_day || ''}</p>
          </div>
          <div class="activities">
            ${(day.activities || []).map((act: any) => `
              <div class="activity-item">
                <h4>${act.place_name}</h4>
                <p>${act.place_address || ''}</p>
                <p class="details">${act.place_details || ''}</p>
                <p class="meta">🕐 ${act.best_time_to_visit || ''} | 💰 ${act.ticket_pricing || ''}</p>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('');

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>${dest} Itinerary</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; padding: 24px; background: #fff; color: #333; font-size: 11px; line-height: 1.4; }
            .header { background: linear-gradient(135deg, #ca8a04, #eab308); color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
            .header h1 { font-size: 22px; margin-bottom: 6px; }
            .header .meta { display: flex; gap: 12px; flex-wrap: wrap; font-size: 10px; opacity: 0.9; }
            .header .meta span { background: rgba(255,255,255,0.2); padding: 3px 10px; border-radius: 12px; }
            h2 { font-size: 14px; color: #ca8a04; border-bottom: 2px solid #eab308; padding-bottom: 6px; margin: 20px 0 10px 0; }
            h3 { font-size: 12px; color: #333; }
            h4 { font-size: 11px; color: #333; }
            .section { margin-bottom: 20px; }
            .weather-grid { display: flex; gap: 8px; flex-wrap: wrap; background: #f9f9f9; padding: 12px; border-radius: 8px; }
            .weather-day { background: white; padding: 8px 12px; border-radius: 6px; text-align: center; font-size: 10px; }
            .weather-day strong { display: block; font-size: 11px; }
            .hotel-item { border: 1px solid #eee; border-radius: 6px; padding: 10px; margin-bottom: 8px; }
            .hotel-item h4 { color: #ca8a04; margin-bottom: 4px; }
            .hotel-item .address { color: #666; font-size: 10px; }
            .hotel-item .price { color: #059669; font-weight: bold; margin-top: 4px; font-size: 10px; }
            .day-section { margin-bottom: 16px; page-break-inside: avoid; }
            .day-header { background: #fef3c7; padding: 8px 12px; border-radius: 6px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; }
            .day-header h3 { color: #ca8a04; }
            .day-header .best-time { font-size: 10px; color: #666; }
            .activity-item { border-left: 3px solid #eab308; padding: 8px 12px; margin-bottom: 8px; background: #fafafa; }
            .activity-item h4 { margin-bottom: 4px; }
            .activity-item .details { color: #555; font-size: 10px; margin-bottom: 4px; }
            .activity-item .meta { font-size: 10px; color: #ca8a04; }
            .footer { margin-top: 30px; padding-top: 12px; border-top: 1px solid #eee; text-align: center; color: #999; font-size: 9px; }
            @media print { body { padding: 12px; } .day-section { page-break-inside: avoid; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>✈️ ${dest}</h1>
            <div class="meta">
              <span>📍 From: ${origin}</span>
              <span>📅 ${tripData.duration || 'N/A'}</span>
              <span>👥 ${tripData.group_size || 'N/A'}</span>
              <span>💰 ${tripData.budget || 'N/A'} Budget</span>
            </div>
          </div>

          ${weatherHtml ? `<div class="section">${weatherHtml}</div>` : ''}

          ${hotelsHtml ? `
            <div class="section">
              <h2>🏨 Recommended Hotels</h2>
              ${hotelsHtml}
            </div>
          ` : ''}

          ${itineraryHtml ? `
            <div class="section">
              <h2>📅 Day-by-Day Itinerary</h2>
              ${itineraryHtml}
            </div>
          ` : ''}

          <div class="footer">
            Generated by AI Trip Planner | ${new Date().toLocaleDateString()}
          </div>
        </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 250);
    } catch (error) {
      console.error('Failed to export PDF:', error);
      alert('Failed to export PDF. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!isLoaded || !userDetail) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Globe2 className="animate-bounce h-14 w-14 text-primary" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <Globe2 className="h-16 w-16 text-gray-300" />
        <h2 className="mt-4 text-xl font-semibold">Trip not found</h2>
        <Button onClick={() => router.push('/my-trips')} className="mt-4 bg-primary hover:bg-yellow-600">Go Back</Button>
      </div>
    );
  }

  const dest = tripInfo.destination || 'Unknown Destination';
  const origin = tripInfo.origin || 'Unknown';
  const category = tripInfo.category || '';

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <div className="relative h-72 bg-linear-to-br from-primary via-primary to-yellow-500">
        <div className="absolute inset-0 bg-black/30" />
        <div className="relative max-w-5xl mx-auto px-6 h-full flex flex-col justify-between py-8">
          <Button
            variant="ghost"
            onClick={() => router.push('/my-trips')}
            className="text-white hover:bg-white/20 self-start gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" /> Back to My Trips
          </Button>
          <div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-yellow-200 text-sm font-medium uppercase tracking-wider">Your Trip</p>
                <h1 className="text-4xl font-bold text-white mt-1">{dest}</h1>
                {category && (
                  <div className="flex items-center gap-1.5 mt-2">
                    <Compass className="h-4 w-4 text-yellow-300" />
                    <span className="bg-white/20 backdrop-blur-sm text-white text-sm px-3 py-1 rounded-full">
                      {category}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <Button
                    onClick={() => setShowEditModal(true)}
                    className="bg-white/20 hover:bg-white/30 text-white gap-2"
                  >
                    <Pencil className="h-4 w-4" />
                    Edit Trip
                  </Button>
                  <Button
                    onClick={handleExportPdf}
                    disabled={isExporting}
                    className="bg-white/20 hover:bg-white/30 text-white gap-2"
                  >
                    {isExporting ? (
                      <>
                        <div className="h-4 w-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                        Exporting...
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4" />
                        Export PDF
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4 mt-3 flex-wrap">
              <span className="bg-white/20 backdrop-blur-sm text-white text-sm px-3 py-1 rounded-full flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" /> from {origin}
              </span>
              <span className="bg-white/20 backdrop-blur-sm text-white text-sm px-3 py-1 rounded-full flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" /> {tripInfo.duration || 'N/A'}
              </span>
              <span className="bg-white/20 backdrop-blur-sm text-white text-sm px-3 py-1 rounded-full flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5" /> {tripInfo.group_size || 'N/A'}
              </span>
              <span className="bg-white/20 backdrop-blur-sm text-white text-sm px-3 py-1 rounded-full flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5" /> {tripInfo.budget || 'N/A'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 -mt-6" id="trip-export-content">
        {/* Flight Booking */}
        {(() => {
          // Use explicit dates if available, otherwise parse from duration string
          let startDate: Date | null = null
          let endDate: Date | null = null

          if (tripInfo.startDate && tripInfo.endDate) {
            startDate = new Date(tripInfo.startDate)
            endDate = new Date(tripInfo.endDate)
            // Validate dates
            if (isNaN(startDate.getTime())) startDate = null
            if (isNaN(endDate.getTime())) endDate = null
          }

          if (!startDate || !endDate) {
            const parsed = getDateRangeFromDuration(tripInfo.duration || '')
            startDate = parsed.startDate
            endDate = parsed.endDate
          }

          const formatDisplayDate = (date: Date) => {
            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
            return `${months[date.getMonth()]} ${date.getDate()}`
          }
          const formatFlightDate = (date: Date | null) => {
            if (!date) return ''
            return date.toISOString().split('T')[0]
          }
          const depDateStr = startDate ? formatFlightDate(startDate) : ''
          const retDateStr = endDate ? formatFlightDate(endDate) : ''
          const flightUrl = startDate && endDate
            ? `https://www.google.com/travel/flights?q=${encodeURIComponent(origin)}+to+${encodeURIComponent(dest)}+${encodeURIComponent(depDateStr)}+to+${encodeURIComponent(retDateStr)}&hl=en&gl=us`
            : `https://www.google.com/travel/flights?q=${encodeURIComponent(origin)}+to+${encodeURIComponent(dest)}&hl=en`

          return (
            <section className="mt-9 mb-5">
              <div className="glass-card p-6 rounded-2xl">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                    <Plane className="h-5 w-5 text-primary" /> Book Your Flight
                  </h2>
                </div>

                {/* Route visualization */}
                <div className="flex items-center justify-center gap-4 mb-5">
                  <div className="flex-1 text-center">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-2">
                      <MapPin className="h-5 w-5 text-primary" />
                    </div>
                    <p className="text-sm text-muted-foreground">From</p>
                    <p className="font-semibold text-foreground">{origin}</p>
                    {startDate && (
                      <p className="text-xs text-primary mt-1">{formatDisplayDate(startDate)}</p>
                    )}
                  </div>

                  <div className="flex flex-col items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-px bg-border" />
                      <Plane className="h-5 w-5 text-primary" />
                      <div className="w-16 h-px bg-border" />
                    </div>
                  </div>

                  <div className="flex-1 text-center">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-2">
                      <Globe2 className="h-5 w-5 text-primary" />
                    </div>
                    <p className="text-sm text-muted-foreground">To</p>
                    <p className="font-semibold text-foreground">{dest}</p>
                    {endDate && (
                      <p className="text-xs text-primary mt-1">{formatDisplayDate(endDate)}</p>
                    )}
                  </div>
                </div>

                <a
                  href={flightUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/80 py-3 text-base font-medium">
                    <Plane className="h-4 w-4 mr-2" />
                    Search Flights
                    <ExternalLink className="h-4 w-4 ml-2" />
                  </Button>
                </a>
              </div>
            </section>
          )
        })()}
        {/* Hotels */}
        {tripInfo.hotels && tripInfo.hotels.length > 0 && (
          <section className="mb-10">
            <h2 className="text-2xl font-bold text-foreground mb-4 mt-10 flex items-center gap-2">
              <Star className="h-5 w-5 text-primary" /> Recommended Hotels
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {tripInfo.hotels.map((hotel, i) => (
                <HotelCard key={i} hotel={hotel} destination={dest} />
              ))}
            </div>
          </section>
        )}

        {/* Itinerary Day by Day */}
        {tripInfo.itinerary && tripInfo.itinerary.length > 0 && (
          <section className="mb-12">
            <h2 className="text-2xl font-bold text-foreground mb-6 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" /> Day-by-Day Itinerary
            </h2>
            <DayWeatherContext destination={dest} duration={tripInfo.duration || '5 days'}>
              {({ getWeatherForDay }) => (
                <div className="space-y-8">
                  {tripInfo.itinerary.map((day, dayIndex) => (
                    <DayCard
                      key={dayIndex}
                      day={day}
                      dayIndex={dayIndex}
                      destination={dest}
                      weather={getWeatherForDay(dayIndex)}
                    />
                  ))}
                </div>
              )}
            </DayWeatherContext>
          </section>
        )}
      </div>

      {/* Edit Modal */}
      {showEditModal && (
        <EditTripModal
          tripInfo={tripInfo}
          tripId={tripId}
          onClose={() => setShowEditModal(false)}
          onSave={handleRegenerate}
        />
      )}
    </div>
  );
}

function DayWeatherContext({ destination, duration, children }: { destination: string; duration: string; children: (context: { getWeatherForDay: (dayIndex: number) => WeatherDay | null }) => React.ReactNode }) {
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Parse duration to get number of days (safely)
    const dayMatch = duration.match(/(\d+)\s*days?/i)
    const days = dayMatch ? Math.min(Math.max(parseInt(dayMatch[1], 10), 1), 14) : 5
    setLoading(true)
    fetchWeather(destination, days)
      .then((data) => {
        if (data) setWeather(data)
        else setError('Weather unavailable')
      })
      .catch(() => setError('Weather unavailable'))
      .finally(() => setLoading(false))
  }, [destination, duration])

  const getWeatherForDay = (dayIndex: number): WeatherDay | null => {
    if (!weather?.weather || weather.weather.length === 0) return null
    return weather.weather[dayIndex] || null
  }

  if (loading) {
    return (
      <div className="glass-card p-6 rounded-2xl flex items-center justify-center gap-3 -mt-4 mb-8">
        <Loader className="h-5 w-5 animate-spin text-primary" />
        <span className="text-sm text-muted-foreground">Loading weather...</span>
      </div>
    )
  }

  if (error || !weather) {
    return (
      <div className="glass-card p-4 rounded-2xl -mt-4 mb-8">
        <p className="text-sm text-red-400 text-center">{error || 'Weather unavailable'}</p>
      </div>
    )
  }

  return <>{children({ getWeatherForDay })}</>
}

function HotelCard({ hotel, destination }: { hotel: Hotel; destination: string }) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchHotelImage(hotel, destination).then((url) => {
      if (url) setPhotoUrl(url);
    });
  }, [hotel, destination]);

  return (
    <div className="group bg-card rounded-2xl border border-border shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden">
      <div className="relative h-44 w-full bg-muted">
        {!photoUrl ? (
          <div className="absolute inset-0 bg-linear-to-br from-primary/20 to-yellow-500/20 animate-pulse flex items-center justify-center">
            <Globe2 className="h-10 w-10 text-white/40" />
          </div>
        ) : (
          <Image src={photoUrl} alt={hotel.hotel_name || 'Hotel photo'} fill className="object-cover" />
        )}
        <div className="absolute top-2 right-2 bg-secondary/90 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <span className="text-xs font-semibold">{hotel.rating}</span>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-bold text-foreground line-clamp-1">{hotel.hotel_name}</h3>
        <div className="flex items-start gap-1.5 text-muted-foreground mt-1">
          <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span className="text-sm line-clamp-2">{hotel.hotel_address}</span>
        </div>
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-emerald-600" />
            <span className="font-bold text-emerald-600 text-sm">{hotel.price_per_night}</span>
            <span className="text-xs text-muted-foreground">/night</span>
          </div>
        </div>
        <div className="flex gap-2">
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotel.hotel_name)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1"
          >
            <Button size="sm" variant="outline" className="w-full text-xs h-8">
              <MapPin className="w-3 h-3 mr-1" />
              Maps
            </Button>
          </a>
          <a
            href={`https://www.google.com/travel/hotels?q=${encodeURIComponent(hotel.hotel_name)}&hl=en`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1"
          >
            <Button size="sm" className="w-full bg-primary text-primary-foreground hover:bg-primary/80 text-xs h-8">
              Book Hotel <ExternalLink className="w-3 h-3 ml-1" />
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}

function DayCard({ day, dayIndex, destination, weather }: { day: any; dayIndex: number; destination: string; weather: WeatherDay | null }) {
  const Icon = weather ? WEATHER_ICONS[weather.weatherCode] || Cloud : null
  const weatherColor = weather ? (weather.weatherCode >= 61 ? 'text-blue-600' : weather.weatherCode <= 1 ? 'text-yellow-500' : 'text-gray-600') : ''

  return (
    <div className="relative">
      {/* Day header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="bg-primary text-white w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg shadow-lg">
          {dayIndex + 1}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h3 className="text-xl font-bold text-foreground">Day {day.day || dayIndex + 1}</h3>
            {weather && Icon && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-secondary/80 backdrop-blur-sm rounded-lg border border-border">
                {React.createElement(Icon, { className: `h-4 w-4 ${weatherColor}` })}
                <span className="text-sm font-medium text-foreground">
                  {weather.tempMax}°<span className="text-xs text-muted-foreground">/{weather.tempMin}°</span>
                </span>
              </div>
            )}
          </div>
          {day.best_time_to_visit_day && (
            <p className="text-sm text-muted-foreground flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {day.best_time_to_visit_day}
            </p>
          )}
        </div>
        <ChevronRight className="h-5 w-5 text-muted-foreground ml-auto hidden md:block" />
      </div>

      {/* Activities */}
      {day.activities && day.activities.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pl-4 md:pl-14">
          {day.activities.map((activity: Activity, actIndex: number) => (
            <ActivityCard key={actIndex} activity={activity} index={actIndex} destination={destination} />
          ))}
        </div>
      )}
    </div>
  );
}

function ActivityCard({ activity, index, destination }: { activity: Activity; index: number; destination: string }) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    fetchActivityImage(activity, index, destination).then((url) => {
      if (url) setPhotoUrl(url);
    });
  }, [activity, index, destination]);

  return (
    <div className="group bg-card rounded-2xl border border-border shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col">
      {/* Full-width image */}
      <div className="relative h-48 w-full bg-muted overflow-hidden">
        {!photoUrl && (
          <div className="absolute inset-0 bg-linear-to-br from-primary/20 via-yellow-500/10 to-primary/20 animate-pulse flex items-center justify-center">
            <Globe2 className="h-10 w-10 text-white/30" />
          </div>
        )}
        {photoUrl && (
          <Image
            src={photoUrl}
            alt={activity.place_name || 'Activity photo'}
            fill
            className={`object-cover transition-all duration-500 ${imgLoaded ? 'opacity-100' : 'opacity-0'} group-hover:scale-105`}
            onLoad={() => setImgLoaded(true)}
          />
        )}
        {/* Ticket badge */}
        {activity.ticket_pricing && (
          <div className="absolute top-3 left-3 bg-secondary/90 backdrop-blur-sm px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-sm">
            <Ticket className="w-3.5 h-3.5 text-blue-400" />
            <span className="text-xs font-semibold text-foreground">{activity.ticket_pricing}</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1 justify-between">
        <div className="space-y-2">
          <h4 className="font-bold text-lg text-foreground leading-tight">{activity.place_name}</h4>
          <div className="flex items-start gap-1.5 text-muted-foreground">
            <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span className="text-sm line-clamp-1">{activity.place_address || 'Address not available'}</span>
          </div>
          {activity.place_details && (
            <p className="text-muted-foreground text-sm line-clamp-2 leading-relaxed">{activity.place_details}</p>
          )}
          {activity.best_time_to_visit && (
            <div className="flex items-center gap-1.5 text-orange-600">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span className="text-sm font-medium">{activity.best_time_to_visit}</span>
            </div>
          )}
        </div>

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activity.place_name)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button size="sm" className="w-full mt-3 bg-primary text-primary-foreground hover:bg-primary/80 text-xs h-8">
            View on Maps <ExternalLink className="w-3 h-3 ml-1" />
          </Button>
        </a>
      </div>
    </div>
  );
}
