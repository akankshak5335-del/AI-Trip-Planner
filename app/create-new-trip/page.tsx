'use client'

import React, { useState, useEffect, Suspense } from 'react'
import ChatBox from './_components/ChatBox'
import Itinerary from './_components/Itinerary'
import GlobalMap from './_components/GlobalMap'
import { Button } from '@/components/ui/button'
import { Globe2, Plane } from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { motion } from 'motion/react'
import { useTripDetail } from '@/app/provider'
import { useSearchParams } from 'next/navigation'

const STORAGE_KEY = 'trip-planner-view'

function TripContent() {
  const [activeIndex, setActiveIndex] = useState(0)
  const searchParams = useSearchParams()
  const { setInitialPrompt } = useTripDetail()

  // Handle destination prefill from URL
  useEffect(() => {
    const destination = searchParams.get('destination')
    if (destination) {
      setInitialPrompt(destination)
    }
  }, [searchParams, setInitialPrompt])

  // Load saved preference on mount (default to Itinerary = 0)
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    // Always default to Itinerary (0) - remove saved preference
    if (saved !== null) {
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [])

  // Save preference on change
  const handleToggle = () => {
    const newIndex = activeIndex === 0 ? 1 : 0
    setActiveIndex(newIndex)
    localStorage.setItem(STORAGE_KEY, newIndex.toString())
  }

  return (
    <div className='min-h-screen px-4 py-6'>
      <div className='flex gap-6 h-[88vh]'>
        {/* Main content - Chat */}
        <div className='w-full md:w-1/2'>
          <ChatBox />
        </div>

        {/* Side panel - Itinerary or Map */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className='hidden md:flex md:w-1/2 relative'
        >
          <div className='w-full h-full'>
            {activeIndex === 0 ? <Itinerary /> : <GlobalMap />}
          </div>

          {/* Toggle button - bottom middle */}
          <div className='absolute bottom-6 left-1/2 -translate-x-1/2 z-50'>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size='icon'
                  className='bg-primary hover:bg-primary/80 text-primary-foreground rounded-full shadow-lg h-12 w-12'
                  onClick={handleToggle}
                >
                  {activeIndex === 0 ? <Globe2 className='h-5 w-5' /> : <Plane className='h-5 w-5' />}
                </Button>
              </TooltipTrigger>
              <TooltipContent side='top' className='bg-primary text-primary-foreground border-none'>
                <p>{activeIndex === 0 ? 'Show Map' : 'Show Itinerary'}</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </motion.div>
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className='min-h-screen px-4 py-6'>
      <div className='flex gap-6 h-[88vh]'>
        <div className='w-full md:w-1/2 animate-pulse bg-muted rounded-lg' />
        <div className='hidden md:flex md:w-1/2 animate-pulse bg-muted rounded-lg' />
      </div>
    </div>
  )
}

export default function CreateNewTrip() {
  return (
    <Suspense fallback={<LoadingState />}>
      <TripContent />
    </Suspense>
  )
}