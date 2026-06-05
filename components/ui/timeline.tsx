"use client"
import { TripInfo } from "@/app/create-new-trip/_components/ChatBox"
import { Calendar, Users, Wallet2, MapPin, Clock, AlertTriangle } from "lucide-react"
import { motion } from "motion/react"
import React from "react"
import HotelCardItem from "@/app/create-new-trip/_components/HotelCardItem"
import PlaceCardItem from "@/app/create-new-trip/_components/PlaceCardItem"

type WeatherDay = {
  date: string
  dayName: string
  tempMax: number
  tempMin: number
  weatherCode: number
}

interface TimelineEntry {
  title: string
  content: React.ReactNode
  weather?: WeatherDay | null
  warning?: string
}

const WEATHER_ICONS: Record<number, React.FC> = {
  0: () => <span className="text-yellow-500 font-bold">☀️</span>,
  1: () => <span className="text-yellow-400 font-bold">🌤️</span>,
  2: () => <span className="text-gray-500 font-bold">⛅</span>,
  3: () => <span className="text-gray-600 font-bold">☁️</span>,
  45: () => <span className="text-gray-500 font-bold">🌫️</span>,
  48: () => <span className="text-gray-500 font-bold">🌫️</span>,
  51: () => <span className="text-blue-400 font-bold">🌦️</span>,
  53: () => <span className="text-blue-500 font-bold">🌧️</span>,
  55: () => <span className="text-blue-600 font-bold">🌧️</span>,
  61: () => <span className="text-blue-400 font-bold">🌧️</span>,
  63: () => <span className="text-blue-500 font-bold">🌧️</span>,
  65: () => <span className="text-blue-600 font-bold">🌧️</span>,
  71: () => <span className="text-blue-300 font-bold">🌨️</span>,
  73: () => <span className="text-blue-400 font-bold">🌨️</span>,
  75: () => <span className="text-blue-600 font-bold">🌨️</span>,
  80: () => <span className="text-blue-400 font-bold">🌦️</span>,
  81: () => <span className="text-blue-500 font-bold">🌦️</span>,
  82: () => <span className="text-blue-600 font-bold">🌦️</span>,
  95: () => <span className="text-gray-600 font-bold">⛈️</span>,
  96: () => <span className="text-gray-700 font-bold">⛈️</span>,
  99: () => <span className="text-gray-800 font-bold">⛈️</span>,
}

export const Timeline = ({ data, tripData }: { data: TimelineEntry[], tripData?: TripInfo }) => {
  const hotelsEntry = data.find(item => item.title === "Recommended Hotels")
  const dayEntries = data.filter(item => item.title !== "Recommended Hotels")

  return (
    <div className="w-full overflow-y-auto no-scrollbar h-full">
      <div className="w-full px-6 py-8">
        {/* Header card */}
        <div className="glass-card mb-8 p-6">
          <div className="flex items-start gap-3 mb-4">
            <div className="p-3 glass rounded-xl">
              <MapPin className='h-6 w-6 text-primary' />
            </div>
            <div>
              <h2 className='text-2xl md:text-3xl font-bold'>
                Your Trip from <span className='gradient-text'>{tripData?.origin}</span>
              </h2>
              <h2 className='text-2xl md:text-3xl font-bold'>
                to <span className='gradient-text'>{tripData?.destination}</span>
              </h2>
            </div>
          </div>

          <div className='flex flex-wrap gap-4'>
            <div className='glass px-4 py-2 rounded-xl flex items-center gap-2 text-sm'>
              <Calendar className='h-4 w-4 text-primary' />
              <span>{tripData?.duration}</span>
            </div>
            <div className='glass px-4 py-2 rounded-xl flex items-center gap-2 text-sm'>
              <Wallet2 className='h-4 w-4 text-primary' />
              <span>{tripData?.budget}</span>
            </div>
            <div className='glass px-4 py-2 rounded-xl flex items-center gap-2 text-sm'>
              <Users className='h-4 w-4 text-primary' />
              <span>{tripData?.group_size}</span>
            </div>
          </div>
        </div>

        {/* Hotels Section */}
        {hotelsEntry && tripData?.hotels?.map && (
          <div className="mb-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 glass rounded-lg">
                <MapPin className='h-5 w-5 text-primary' />
              </div>
              <h3 className='text-2xl font-bold'>{hotelsEntry.title}</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tripData?.hotels.map((hotel, index) => (
                <HotelCardItem key={index} hotel={hotel} />
              ))}
            </div>
          </div>
        )}

        {/* Vertical Timeline */}
        <div className="relative">
          {/* Vertical line */}
          <div className="absolute left-[19px] top-2 bottom-2 w-0.5 bg-gradient-to-b from-primary via-blue-500 to-primary/20 rounded-full" />

          {/* Day entries */}
          <div className="space-y-8">
            {dayEntries.map((item, index) => {
              const dayMatch = item.title.match(/^Day (\d+)$/)
              const dayNumber = dayMatch ? parseInt(dayMatch[1]) : null
              const dayData = tripData?.itinerary?.[index]
              const WeatherIcon = item.weather ? WEATHER_ICONS[item.weather.weatherCode] || (() => <span>🌡️</span>) : null

              if (!dayData) return null;

              return (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                  className="relative flex gap-4"
                >
                  {/* Dot */}
                  <div className="relative z-10 flex-shrink-0">
                    <div className="w-10 h-10 rounded-full glass bg-primary/20 border-2 border-primary flex items-center justify-center">
                      <span className="text-primary font-bold text-sm">{dayNumber}</span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex-1 pb-2">
                    <div className='flex items-center gap-3 mb-1'>
                      <h3 className='font-bold text-xl'>{item.title}</h3>
                      {item.weather && WeatherIcon && (
                        <div className='flex items-center gap-1 bg-white/10 px-3 py-1 rounded-full'>
                          <WeatherIcon />
                          <span className='text-sm font-semibold text-black dark:text-white'>
                            {item.weather.tempMax}°/{item.weather.tempMin}°
                          </span>
                        </div>
                      )}
                    </div>
                    {dayData.best_time_to_visit_day && (
                      <div className='flex items-center gap-1.5 text-orange-500 mb-4'>
                        <Clock className='w-4 h-4' />
                        <span className='text-sm font-medium'>{dayData.best_time_to_visit_day}</span>
                      </div>
                    )}
                    {item.warning && (
                      <div className='flex items-center gap-1.5 text-amber-600 mb-3 bg-amber-50 px-3 py-2 rounded-lg'>
                        <AlertTriangle className='w-4 h-4' />
                        <span className='text-sm font-medium'>{item.warning}</span>
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {dayData.activities?.map && dayData.activities.map((activity, actIndex) => (
                        <PlaceCardItem key={actIndex} activity={activity} />
                      ))}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
