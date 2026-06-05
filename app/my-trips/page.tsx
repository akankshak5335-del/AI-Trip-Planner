'use client'
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useUserDetail } from '@/app/provider';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { TripInfo } from '@/app/create-new-trip/_components/ChatBox';
import { Globe2, MapPin, Calendar, Users, Plus, Plane, ArrowRight, Star, Trash2, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Image from 'next/image';

// Placeholder image for trips without images
const TRIP_PLACEHOLDER = 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&auto=format&fit=crop';
const ITEMS_PER_PAGE = 6;

// Shared image cache across all cards — prevents duplicate fetches
const destinationImageCache: Record<string, string> = {};
const pendingFetches: Record<string, Promise<string | null>> = {};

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

export default function MyTripsPage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const userDetailContext = useUserDetail();
  const userDetail = userDetailContext?.userDetail;

  useEffect(() => {
    if (isLoaded && !user) {
      router.push('/sign-in');
    }
  }, [isLoaded, user, router]);

  const trips = useQuery(api.tripDetail.getUserTrips, userDetail ? { uid: userDetail._id } : 'skip');
  const deleteAllTrips = useMutation(api.tripDetail.deleteAllTrips);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);

  const displayedTrips = trips?.slice(0, visibleCount);
  const hasMore = trips && trips.length > visibleCount;

  const handleDeleteAll = async () => {
    if (!confirm(`Are you sure you want to delete all ${trips?.length || 0} trips? This cannot be undone.`)) return;
    setIsDeletingAll(true);
    try {
      await deleteAllTrips({ uid: userDetail._id });
    } catch (error) {
      console.error('Failed to delete all trips:', error);
      setIsDeletingAll(false);
    }
  };

  if (!isLoaded || !userDetail) {
    return (
      <div className="flex items-center justify-center h-[80vh]">
        <div className="text-center">
          <Globe2 className="animate-bounce h-14 w-14 text-primary mx-auto" />
          <p className="mt-4 text-muted-foreground text-lg">Loading your adventures...</p>
        </div>
      </div>
    );
  }

  if (!trips || trips.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-primary/20 rounded-full blur-3xl scale-150" />
          <div className="relative bg-primary/10 p-8 rounded-full">
            <Globe2 className="h-20 w-20 text-primary" />
          </div>
        </div>
        <h2 className="text-3xl font-bold text-foreground">No trips yet</h2>
        <p className="text-muted-foreground mt-3 text-center max-w-md text-lg">
          Your dream adventures are waiting. Start planning your first trip and make it unforgettable.
        </p>
        <Button
          onClick={() => router.push('/create-new-trip')}
          className="mt-8 bg-primary hover:bg-yellow-600 text-white px-8 py-6 text-lg rounded-full gap-2 shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all"
        >
          <Plus className="h-5 w-5" />
          Plan Your First Trip
        </Button>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl w-full">
          {[
            { icon: <MapPin className="h-5 w-5" />, title: "Discover", desc: "Find hidden gems worldwide" },
            { icon: <Star className="h-5 w-5" />, title: "Curated", desc: "AI-powered itineraries" },
            { icon: <Plane className="h-5 w-5" />, title: "Explore", desc: "Hotels, activities & more" },
          ].map((feature, i) => (
            <div key={i} className="text-center p-4">
              <div className="bg-primary/10 w-12 h-12 rounded-full flex items-center justify-center mx-auto text-primary">
                {feature.icon}
              </div>
              <h3 className="font-semibold mt-3 text-foreground">{feature.title}</h3>
              <p className="text-sm text-muted-foreground mt-1">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background ">
      {/* Header */}
      <div className="bg-linear-to-br from-primary via-primary to-yellow-500 text-white">
        <div className="max-w-5xl mx-auto px-6 py-12">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-200 text-sm font-medium uppercase tracking-wider">Your Travel Journal</p>
              <h1 className="text-4xl font-bold mt-1">My Trips</h1>
              <p className="text-white/70 mt-2 text-lg">{(trips?.length || 0)} adventure{(trips?.length || 0) !== 1 ? 's' : ''} planned</p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                onClick={handleDeleteAll}
                disabled={isDeletingAll || !trips?.length}
                className="bg-white/20 hover:bg-red-500 text-white disabled:bg-white/10 disabled:text-white/50 px-4 py-3 rounded-full gap-2 font-semibold shadow-lg"
              >
                {isDeletingAll ? (
                  <>
                    <div className="h-5 w-5 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash className="h-5 w-5" />
                    Delete All
                  </>
                )}
              </Button>
              <Button
                onClick={() => router.push('/create-new-trip')}
                className="bg-white text-primary hover:bg-yellow-50 px-6 py-5 rounded-full gap-2 font-semibold shadow-lg"
              >
                <Plus className="h-5 w-5" />
                New Trip
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Trip Cards */}
      <div className="max-w-5xl mx-auto px-6 -mt-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-12">
          {displayedTrips?.map((trip, index) => {
            const tripInfo = trip.tripDetail as TripInfo;
            return (
              <TripCard
                key={trip.tripId}
                trip={trip}
                tripInfo={tripInfo}
                onClick={() => router.push(`/trip/${trip.tripId}`)}
                index={index}
              />
            );
          })}
        </div>

        {/* Load More Button */}
        {hasMore && (
          <div className="flex justify-center pb-12">
            <Button
              onClick={() => setVisibleCount(prev => prev + ITEMS_PER_PAGE)}
              className="bg-primary hover:bg-primary/80 text-white px-8 py-3 rounded-full gap-2 font-semibold shadow-lg"
            >
              Load More Trips
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

function TripCard({ trip, tripInfo, onClick, index }: { trip: any; tripInfo: TripInfo; onClick: () => void; index: number }) {
  const [bgImage, setBgImage] = useState<string | null>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const deleteTrip = useMutation(api.tripDetail.deleteTrip);

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this trip?')) return;

    setIsDeleting(true);
    try {
      await deleteTrip({ tripId: trip.tripId });
    } catch (error) {
      console.error('Failed to delete trip:', error);
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    const dest = (tripInfo?.destination || '').trim();

    // Priority 1: Use a hotel image from the trip itself
    const hotelImg = tripInfo?.hotels?.[0]?.hotel_image_url;
    if (hotelImg && typeof hotelImg === 'string' && (hotelImg.startsWith('http://') || hotelImg.startsWith('https://'))) {
      setBgImage(hotelImg);
      return;
    }

    // Priority 2: Use an activity image from the trip's first day's first activity
    const activityImg = tripInfo?.itinerary?.[0]?.activities?.[0]?.place_image_url;
    if (activityImg && typeof activityImg === 'string' && (activityImg.startsWith('http://') || activityImg.startsWith('https://'))) {
      setBgImage(activityImg);
      return;
    }

    // Priority 3: Destination image from Unsplash (cached + deduplicated)
    if (!dest) return;

    if (destinationImageCache[dest]) {
      setBgImage(destinationImageCache[dest]);
      return;
    }

    if (dest in pendingFetches) {
      pendingFetches[dest].then((url) => {
        if (url) setBgImage(url);
      });
      return;
    }

    const promise = (async () => {
      try {
        // Try Unsplash first
        let res = await fetchWithTimeout(`/api/unsplash?query=${encodeURIComponent(dest)}`);
        if (res.ok) {
          const urls: string[] = await res.json();
          const url = urls?.[0] || null;
          if (url) {
            destinationImageCache[dest] = url;
            return url;
          }
        }

        // Fallback to Pexels
        res = await fetchWithTimeout(`/api/pexels?query=${encodeURIComponent(dest)}`);
        if (res.ok) {
          const urls: string[] = await res.json();
          const url = urls?.[0] || null;
          if (url) {
            destinationImageCache[dest] = url;
            return url;
          }
        }

        // Fallback to Google Places
        res = await fetchWithTimeout(`/api/google-place-detail?placeName=${encodeURIComponent(dest)}`);
        if (res.ok) {
          const urls: string[] = await res.json();
          const url = urls?.[0] || null;
          if (url) {
            destinationImageCache[dest] = url;
            return url;
          }
        }

        return null;
      } catch {
        return null;
      } finally {
        delete pendingFetches[dest];
      }
    })();

    pendingFetches[dest] = promise;
    promise.then((url) => {
      if (url) setBgImage(url);
    });
  }, [tripInfo?.destination, tripInfo?.hotels, tripInfo?.itinerary]);

  const badgeStyle = "bg-white/20 backdrop-blur-sm text-white text-xs font-medium px-3 py-1 rounded-full flex items-center gap-1";

  return (
    <div
      onClick={onClick}
      className="group relative cursor-pointer rounded-2xl overflow-hidden shadow-md hover:shadow-2xl transition-all duration-500 hover:-translate-y-1"
    >
      {/* Background Image */}
      <div className="relative h-52 w-full bg-muted">
        {!imageLoaded && (
          <div className="absolute inset-0 bg-secondary animate-pulse" />
        )}
        <Image
          src={bgImage || TRIP_PLACEHOLDER}
          alt={tripInfo?.destination || 'Trip'}
          fill
          className={`object-cover transition-opacity duration-500 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => setImageLoaded(true)}
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent " />

        {/* Content over image */}
        <div className="absolute inset-0 p-5 flex flex-col justify-between">
          {/* Top badges */}
          <div className="flex items-center gap-2 flex-wrap ">
            <span className={badgeStyle}>
              <MapPin className="h-3 w-3" />
              {tripInfo?.destination || 'Unknown'}
            </span>
            <span className={badgeStyle}>
              <Calendar className="h-3 w-3" />
              {tripInfo?.duration || 'N/A'}
            </span>
          </div>

          {/* Bottom info */}
          <div>
            <p className="text-white/70 text-sm ">from {tripInfo?.origin || 'Unknown'}</p>
            <div className="flex items-center justify-between mt-1">
              <div className="flex items-center gap-2">
                <span className={badgeStyle}>
                  <Users className="h-3 w-3" />
                  {tripInfo?.group_size || 'N/A'}
                </span>
                <span className={badgeStyle}>
                  {tripInfo?.budget || 'N/A'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="bg-white/20 backdrop-blur-sm rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-red-500/80 disabled:opacity-50"
                >
                  {isDeleting ? (
                    <div className="h-4 w-4 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4 text-white" />
                  )}
                </button>
                <div className="bg-white/20 backdrop-blur-sm rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <ArrowRight className="h-4 w-4 text-white" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
