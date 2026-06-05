'use client'
import { Timeline } from '@/components/ui/timeline';
import React, { useEffect, useState } from 'react'
import { useTripDetail } from '@/app/provider';
import { TripInfo } from './ChatBox';
import Image from 'next/image'
import { ArrowLeft } from 'lucide-react';
import HotelCardItem from './HotelCardItem';
import PlaceCardItem from './PlaceCardItem';
import { parse, differenceInDays } from 'date-fns';

type WeatherDay = {
  date: string
  dayName: string
  tempMax: number
  tempMin: number
  weatherCode: number
}

type WeatherData = {
  destination: string
  weather: WeatherDay[]
}

const WEATHER_ICONS: Record<number, React.ElementType> = {
  0: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-yellow-500"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
  1: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-yellow-400"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
  2: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-gray-500"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" /></svg>,
  3: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-gray-600"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" /></svg>,
  45: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-gray-500"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M8 19h8M12 17v2" /></svg>,
  48: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-gray-500"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M8 19h8M12 17v2" /></svg>,
  51: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-400"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01" /></svg>,
  53: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-500"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01" /></svg>,
  55: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-600"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01" /></svg>,
  61: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-400"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M16 14v6M8 14v6M12 16v6" /></svg>,
  63: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-500"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M16 14v6M8 14v6M12 16v6" /></svg>,
  65: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-600"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M16 14v6M8 14v6M12 16v6" /></svg>,
  71: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-300"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01" /></svg>,
  73: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-400"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01" /></svg>,
  75: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-600"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01" /></svg>,
  80: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-400"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M16 14v6M8 14v6M12 16v6" /></svg>,
  81: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-500"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M16 14v6M8 14v6M12 16v6" /></svg>,
  82: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-blue-600"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" /><path d="M16 14v6M8 14v6M12 16v6" /></svg>,
  95: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-gray-600"><path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973" /><path d="m13 12-3 5h4l-3 5" /></svg>,
  96: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-gray-700"><path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973" /><path d="m13 12-3 5h4l-3 5" /></svg>,
  99: () => <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5 text-gray-800"><path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973" /><path d="m13 12-3 5h4l-3 5" /></svg>,
}

const Itinerary = () => {
    const {tripDetailInfo} = useTripDetail();
    const tripData = tripDetailInfo && (tripDetailInfo.hotels?.length || tripDetailInfo.itinerary?.length) ? tripDetailInfo : undefined;
    const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
    const [loadingWeather, setLoadingWeather] = useState(false);

    console.log('[Itinerary] tripDetailInfo:', tripDetailInfo);
    console.log('[Itinerary] tripData:', tripData);

    function getDaysFromDuration(duration: string): number {
      // Try to parse "from May 17, 2026 to May 21, 2026 - 5 days" format
      const dateRangeMatch = duration.match(/from (\w+) (\d+),?\s*(\d{4})?\s+to\s+(\w+) (\d+),?\s*(\d{4})/i)
      if (dateRangeMatch) {
        try {
          const months = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
          const startMonth = months.indexOf(dateRangeMatch[1].toLowerCase().slice(0, 3))
          const startDay = parseInt(dateRangeMatch[2])
          const startYear = dateRangeMatch[3] ? parseInt(dateRangeMatch[3]) : new Date().getFullYear()
          const endMonth = months.indexOf(dateRangeMatch[4].toLowerCase().slice(0, 3))
          const endDay = parseInt(dateRangeMatch[5])
          const endYear = dateRangeMatch[6] ? parseInt(dateRangeMatch[6]) : startYear
          const startDate = new Date(startYear, startMonth, startDay)
          const endDate = new Date(endYear, endMonth, endDay)
          return Math.max(1, Math.min(differenceInDays(endDate, startDate) + 1, 14))
        } catch {
          // fall through to fallback
        }
      }
      // Fallback: extract "N days" from duration string
      const dayMatch = duration.match(/(\d+)\s*days?/i)
      if (dayMatch) {
        return Math.min(Math.max(parseInt(dayMatch[1], 10), 1), 14)
      }
      return 5
    }

    useEffect(() => {
      if (tripDetailInfo?.destination && tripDetailInfo?.duration) {
        const days = getDaysFromDuration(tripDetailInfo.duration)
        fetchWeather(tripDetailInfo.destination, days)
      }
    }, [tripDetailInfo?.destination, tripDetailInfo?.duration])

    const fetchWeather = async (destination: string, days: number) => {
      setLoadingWeather(true)
      try {
        const res = await fetch(`/api/weather?destination=${encodeURIComponent(destination)}&days=${days}`)
        if (res.ok) {
          const data = await res.json()
          setWeatherData(data)
        }
      } catch {
        // weather fetch failed, continue without
      } finally {
        setLoadingWeather(false)
      }
    }

  const hotelItems = tripData?.hotels?.map((hotel,index)=>(
            <HotelCardItem key={index} hotel={hotel}/>
          )) || []

  const dayItems = tripData?.itinerary?.map((dayData,index)=>({
        title:`Day ${dayData?.day}`,
        weather: weatherData?.weather?.[index] || null,
        content:(
            <div key={index}>
                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                {dayData?.activities?.map((activity,actIndex)=>(
                    <PlaceCardItem key={actIndex} activity={activity}/>
                ))}
                </div>
            </div>
        )
    })) || []

  const data = tripData ? [
    {
      title: "Recommended Hotels",
      content: (
        <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
         {hotelItems}
        </div>
      ),
    },
    ...dayItems

  ]:[]

  return (
    <>
     {tripData ? <Timeline data ={data} tripData = {tripData} />
    :
    <div className="relative w-full h-full rounded-2xl overflow-hidden">
      <div className='absolute inset-0 bg-gradient-to-br from-primary/20 to-blue-500/20 z-10' />
      <h2 className='flex gap-2 items-center absolute bottom-8 text-2xl text-white left-8 z-20 font-medium'> <ArrowLeft/> Getting to know you to build perfect trip...</h2>
    <Image src={'https://images.unsplash.com/photo-1473625247510-8ceb1760943f?q=90&w=2000&auto=format&fit=crop'} alt='travel' fill
     className="object-cover"
    />
    </div>
    }
    </>
  );
}

export default Itinerary
