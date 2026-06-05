'use client'
import { useUser } from '@clerk/nextjs';
import { useRouter, useParams } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { TripInfo, Hotel, Activity } from '@/app/create-new-trip/_components/ChatBox';
import Image from 'next/image';
import { Globe2, MapPin, Calendar, Users, Wallet, Star, Clock, Ticket, ExternalLink, ArrowLeft, ChevronRight, Sun, Cloud, CloudRain, CloudSnow, CloudDrizzle, Loader } from 'lucide-react';
import { Button } from '@/components/ui/button';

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

  if (activity.place_image_url && typeof activity.place_image_url === 'string' &&
      activity.place_image_url.length > 0 &&
      (activity.place_image_url.startsWith('http://') || activity.place_image_url.startsWith('https://'))) {
    return activity.place_image_url;
  }

  if (activityImageCache[key]) return activityImageCache[key];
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
          `https://en.wikipedia.org/w/api.php?titles=${encodeURIComponent(pageTitle)}&prop=pageimages&format=json&pithumbsize=400&origin=*`,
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
          `https://commons.wikimedia.org/w/api.php?titles=${encodeURIComponent(pageTitle)}&prop=pageimages&format=json&pithumbsize=400&origin=*`,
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

    const [unsplashResult, wikiResult, commonsResult, pexelsResult, googleResult] = await Promise.all([
      tryUnsplash(),
      tryWikipedia(),
      tryWikimediaCommons(),
      tryPexels(),
      tryGooglePlaces()
    ]);

    let result = unsplashResult || wikiResult || commonsResult || pexelsResult || googleResult || null;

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

  if (hotel.hotel_image_url && typeof hotel.hotel_image_url === 'string' &&
      hotel.hotel_image_url.length > 0 &&
      (hotel.hotel_image_url.startsWith('http://') || hotel.hotel_image_url.startsWith('https://'))) {
    return hotel.hotel_image_url;
  }

  if (hotelImageCache[key]) return hotelImageCache[key];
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
          `https://en.wikipedia.org/w/api.php?titles=${encodeURIComponent(pageTitle)}&prop=pageimages&format=json&pithumbsize=400&origin=*`,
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
          `https://commons.wikimedia.org/w/api.php?titles=${encodeURIComponent(pageTitle)}&prop=pageimages&format=json&pithumbsize=400&origin=*`,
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

    const [unsplashResult, wikiResult, commonsResult, pexelsResult, googleResult] = await Promise.all([
      tryUnsplash(),
      tryWikipedia(),
      tryWikimediaCommons(),
      tryPexels(),
      tryGooglePlaces()
    ]);

    let result = unsplashResult || wikiResult || commonsResult || pexelsResult || googleResult || null;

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

export default function SharedTripPage() {
  const params = useParams();
  const shareToken = params.token as string;
  const router = useRouter();

  const trip = useQuery(api.tripDetail.getTripByShareToken, { shareToken });
  const tripInfo = (trip?.tripDetail || {}) as TripInfo;

  if (!trip) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <Globe2 className="h-16 w-16 text-gray-300" />
        <h2 className="mt-4 text-xl font-semibold">Trip not found</h2>
        <p className="text-gray-500 mt-2">This trip may have been deleted or the link is invalid.</p>
        <Button onClick={() => router.push('/')} className="mt-4 bg-primary hover:bg-yellow-600">Go Home</Button>
      </div>
    );
  }

  const dest = tripInfo.destination || 'Unknown Destination';
  const origin = tripInfo.origin || 'Unknown';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className="relative h-72 bg-linear-to-br from-primary via-primary to-yellow-500">
        <div className="absolute inset-0 bg-black/30" />
        <div className="relative max-w-5xl mx-auto px-6 h-full flex flex-col justify-between py-8">
          <Button
            variant="ghost"
            onClick={() => router.push('/')}
            className="text-white hover:bg-white/20 self-start gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" /> Explore AI Trip Planner
          </Button>
          <div>
            <p className="text-yellow-200 text-sm font-medium uppercase tracking-wider">Shared Trip</p>
            <h1 className="text-4xl font-bold text-white mt-1">{dest}</h1>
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

      <div className="max-w-5xl mx-auto px-6 -mt-6">
        {/* Weather Section */}
        <TripWeatherSection destination={dest} duration={tripInfo.duration || '5 days'} />

        {/* Hotels */}
        {tripInfo.hotels && tripInfo.hotels.length > 0 && (
          <section className="mb-10">
            <h2 className="text-2xl font-bold text-gray-900 mb-4 mt-10 flex items-center gap-2">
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
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" /> Day-by-Day Itinerary
            </h2>
            <div className="space-y-8">
              {tripInfo.itinerary.map((day, dayIndex) => (
                <DayCard key={dayIndex} day={day} dayIndex={dayIndex} destination={dest} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

function TripWeatherSection({ destination, duration }: { destination: string; duration: string }) {
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Parse duration safely to get number of days
    const dayMatch = duration.match(/(\d+)\s*days?/i)
    const days = dayMatch ? Math.min(Math.max(parseInt(dayMatch[1], 10), 1), 14) : 5
    setLoading(true)
    fetchWeather(destination, days)
      .then((data) => {
        if (data) {
          setWeather(data)
        } else {
          setError('Weather unavailable')
        }
      })
      .catch(() => setError('Weather unavailable'))
      .finally(() => setLoading(false))
  }, [destination, duration])

  if (!destination) return null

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

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className="glass-card p-6 rounded-2xl mt-7 mb-8 space-y-3">
      <div className="flex items-center gap-2">
        <Sun className="h-5 w-5 text-yellow-500" />
        <h3 className="font-semibold text-black dark:text-white">Weather in {weather.destination}</h3>
      </div>
      <div className="space-y-2">
        {weather.weather.map((day, i) => {
          const Icon = WEATHER_ICONS[day.weatherCode] || Cloud
          const isToday = i === 0
          const weatherColor = day.weatherCode >= 61 ? 'text-blue-600' : day.weatherCode <= 1 ? 'text-yellow-500' : 'text-gray-600'
          return (
            <div
              key={day.date}
              className={`px-4 py-3 rounded-xl flex items-center justify-between bg-white/50 ${isToday ? 'ring-2 ring-primary' : ''}`}
            >
              <div className='flex items-center gap-3'>
                {React.createElement(Icon, { className: `h-6 w-6 ${weatherColor}` })}
                <div>
                  <span className='font-medium text-black dark:text-white'>
                    {isToday ? 'Today' : day.dayName}
                  </span>
                  <span className='text-gray-500 text-sm ml-2'>
                    {formatDate(day.date)}
                  </span>
                </div>
              </div>
              <span className={"text-xl font-bold text-black dark:text-white"}>
                {day.tempMax}°<span className="text-sm text-gray-500">/{day.tempMin}°</span>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function HotelCard({ hotel, destination }: { hotel: Hotel; destination: string }) {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchHotelImage(hotel, destination).then((url) => {
      if (url) setPhotoUrl(url);
    });
  }, [hotel, destination]);

  return (
    <div className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden">
      <div className="relative h-44 w-full bg-gray-100">
        {!photoUrl ? (
          <div className="absolute inset-0 bg-linear-to-br from-primary/20 to-yellow-500/20 animate-pulse flex items-center justify-center">
            <Globe2 className="h-10 w-10 text-white/40" />
          </div>
        ) : (
          <Image src={photoUrl} alt={hotel.hotel_name || 'Hotel photo'} fill className="object-cover" />
        )}
        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg flex items-center gap-1 shadow-sm">
          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
          <span className="text-xs font-semibold">{hotel.rating}</span>
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-bold text-gray-900 line-clamp-1">{hotel.hotel_name}</h3>
        <div className="flex items-start gap-1.5 text-gray-500 mt-1">
          <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span className="text-sm line-clamp-2">{hotel.hotel_address}</span>
        </div>
        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-emerald-600" />
            <span className="font-bold text-emerald-600 text-sm">{hotel.price_per_night}</span>
            <span className="text-xs text-gray-400">/night</span>
          </div>
        </div>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotel.hotel_name)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Button size="sm" className="w-full mt-3 bg-gray-900 hover:bg-gray-800 text-white text-xs h-8">
            View on Maps <ExternalLink className="w-3 h-3 ml-1" />
          </Button>
        </a>
      </div>
    </div>
  );
}

function DayCard({ day, dayIndex, destination }: { day: any; dayIndex: number; destination: string }) {
  return (
    <div className="relative">
      {/* Day header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="bg-primary text-white w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg shadow-lg">
          {dayIndex + 1}
        </div>
        <div>
          <h3 className="text-xl font-bold text-gray-900">Day {day.day || dayIndex + 1}</h3>
          {day.best_time_to_visit_day && (
            <p className="text-sm text-gray-500 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> {day.best_time_to_visit_day}
            </p>
          )}
        </div>
        <ChevronRight className="h-5 w-5 text-gray-300 ml-auto hidden md:block" />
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
    <div className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col">
      {/* Full-width image */}
      <div className="relative h-48 w-full bg-gray-100 overflow-hidden">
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
          <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-sm">
            <Ticket className="w-3.5 h-3.5 text-blue-600" />
            <span className="text-xs font-semibold text-gray-800">{activity.ticket_pricing}</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1 justify-between">
        <div className="space-y-2">
          <h4 className="font-bold text-lg text-gray-900 leading-tight">{activity.place_name}</h4>
          <div className="flex items-start gap-1.5 text-gray-500">
            <MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <span className="text-sm line-clamp-1">{activity.place_address || 'Address not available'}</span>
          </div>
          {activity.place_details && (
            <p className="text-gray-600 text-sm line-clamp-2 leading-relaxed">{activity.place_details}</p>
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
          <Button size="sm" className="w-full mt-3 bg-gray-900 hover:bg-gray-800 text-white text-xs h-8">
            View on Maps <ExternalLink className="w-3 h-3 ml-1" />
          </Button>
        </a>
      </div>
    </div>
  );
}
