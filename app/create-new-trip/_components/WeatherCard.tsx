'use client'
import React, { useEffect, useState } from 'react'
import { useTripDetail } from '@/app/provider'
import { Sun, Cloud, CloudRain, CloudSnow, CloudDrizzle, Loader } from 'lucide-react'
import { parse, differenceInDays } from 'date-fns'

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
  0: Sun,
  1: Sun,
  2: Cloud,
  3: Cloud,
  45: Cloud,
  48: Cloud,
  51: CloudDrizzle,
  53: CloudDrizzle,
  55: CloudDrizzle,
  61: CloudRain,
  63: CloudRain,
  65: CloudRain,
  71: CloudSnow,
  73: CloudSnow,
  75: CloudSnow,
  80: CloudRain,
  81: CloudRain,
  82: CloudRain,
  95: CloudRain,
  96: CloudRain,
  99: CloudRain,
}

function getDaysFromDuration(duration: string): number {
  // Match "from MMM d, yyyy to MMM d, yyyy - N days" pattern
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

const WeatherCard = () => {
  const { tripDetailInfo } = useTripDetail()
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (tripDetailInfo?.destination && tripDetailInfo?.duration) {
      const days = getDaysFromDuration(tripDetailInfo.duration)
      fetchWeather(tripDetailInfo.destination, days)
    }
  }, [tripDetailInfo?.destination, tripDetailInfo?.duration])

  const fetchWeather = async (destination: string, days: number) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/weather?destination=${encodeURIComponent(destination)}&days=${days}`)
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      setWeather(data)
    } catch {
      setError('Could not load weather')
    } finally {
      setLoading(false)
    }
  }

  if (!tripDetailInfo?.destination) {
    return (
      <div className='glass-card p-4 rounded-2xl'>
        <p className='text-sm text-muted-foreground text-center'>Weather will appear once destination is set</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className='glass-card p-6 rounded-2xl flex items-center justify-center gap-3'>
        <Loader className='h-5 w-5 animate-spin text-primary' />
        <span className='text-sm text-muted-foreground'>Loading weather...</span>
      </div>
    )
  }

  if (error || !weather) {
    return (
      <div className='glass-card p-4 rounded-2xl'>
        <p className='text-sm text-red-400 text-center'>{error || 'Weather unavailable'}</p>
      </div>
    )
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  return (
    <div className='space-y-3'>
      <div className='flex items-center gap-2'>
        <Sun className='h-5 w-5 text-yellow-500' />
        <h3 className='font-semibold text-foreground'>Weather in {weather.destination}</h3>
      </div>

      <div className='space-y-2'>
        {weather.weather.map((day, i) => {
          const Icon = WEATHER_ICONS[day.weatherCode] || Cloud
          const isToday = i === 0
          const weatherColor = day.weatherCode >= 61 ? 'text-blue-600' : day.weatherCode <= 1 ? 'text-yellow-500' : 'text-gray-600'
          return (
            <div
              key={day.date}
              className={`glass-card px-4 py-3 rounded-xl flex items-center justify-between ${isToday ? 'ring-2 ring-primary' : ''}`}
            >
              <div className='flex items-center gap-3'>
                {React.createElement(Icon, { className: `h-6 w-6 ${weatherColor}` })}
                <div>
                  <span className='font-medium text-foreground'>
                    {isToday ? 'Today' : day.dayName}
                  </span>
                  <span className='text-muted-foreground text-sm ml-2'>
                    {formatDate(day.date)}
                  </span>
                </div>
              </div>
              <span className='text-xl font-bold text-foreground'>
                {day.tempMax}°<span className='text-sm text-muted-foreground'>/{day.tempMin}°</span>
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default WeatherCard
