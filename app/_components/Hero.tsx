'use client'
import React, { useState, useEffect } from 'react'
import { Textarea } from '@/components/ui/textarea';
import { Send, Sparkles, MapPin, Calendar, Users, Globe2, Landmark, Plane, Backpack, Compass, Tent, Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { GlassCard } from '@/components/ui/glass-card';

const extractDestination = (input: string): string => {
  let cleaned = input.trim()
  const prefixes = ['trip to ', 'visit ', 'travel to ', 'go to ', 'plan a trip to ', 'plan trip to ']
  for (const prefix of prefixes) {
    if (cleaned.toLowerCase().startsWith(prefix)) {
      cleaned = cleaned.slice(prefix.length).trim()
    }
  }
  return cleaned
}

export const suggestions = [
    { title: 'Create New Trip', icon: <Globe2 className='text-blue-400 h-5 w-5' /> },
    { title: 'Inspire Me Where To Go', icon: <Plane className='text-green-500 h-5 w-5' /> },
    { title: 'Discover Hidden Gems', icon: <Landmark className='text-orange-500 h-5 w-5' /> },
    { title: 'Adventure Destination', icon: <Globe2 className='text-yellow-600 h-5 w-5' /> },
]

const quickActions = [
  { icon: <MapPin className='h-5 w-5' />, label: 'Explore', prompt: 'Show me popular destinations' },
  { icon: <Calendar className='h-5 w-5' />, label: 'Plan Trip', prompt: 'Plan a trip for my next vacation' },
  { icon: <Users className='h-5 w-5' />, label: 'Group Trip', prompt: 'Help me plan a group trip' },
  { icon: <Sparkles className='h-5 w-5' />, label: 'Surprise Me', prompt: 'Surprise me with a unique destination' },
]

const Hero = () => {
  const { user, isLoaded: userLoaded } = useUser()
  const router = useRouter()
  const [inputText, setInputText] = useState('')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Prevent hydration mismatch
  if (!mounted || !userLoaded) {
    return (
      <div className='relative min-h-[85vh] flex items-center justify-center px-4 py-20'>
        <div className='relative z-10 max-w-3xl w-full text-center space-y-8'>
          <div className='inline-flex items-center gap-2 glass px-4 py-2 rounded-full text-sm font-medium'>
            <Sparkles className='h-4 w-4 text-primary' />
            <span>Powered by Advanced AI</span>
          </div>
          <div className='space-y-4'>
            <h1 className='text-4xl md:text-6xl lg:text-7xl font-bold leading-tight'>
              <span className='gradient-text'>Plan Perfect Trips</span>
              <br />
              <span className='text-foreground'>in Seconds</span>
            </h1>
            <p className='text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto'>
              Tell us where you want to go and we'll create a personalized itinerary with flights, hotels, and activities.
            </p>
          </div>
          <div className='h-12 bg-muted/50 animate-pulse rounded-xl max-w-xl mx-auto' />
          <div className='flex flex-wrap justify-center gap-3'>
            <div className='glass px-4 py-2.5 rounded-xl text-sm font-medium w-24 h-10' />
            <div className='glass px-4 py-2.5 rounded-xl text-sm font-medium w-24 h-10' />
            <div className='glass px-4 py-2.5 rounded-xl text-sm font-medium w-24 h-10' />
            <div className='glass px-4 py-2.5 rounded-xl text-sm font-medium w-24 h-10' />
          </div>
        </div>
      </div>
    )
  }

  const handleNavigate = (prompt?: string) => {
    if (!user) {
      router.push('/sign-in')
      return
    }
    const finalPrompt = prompt ?? inputText.trim()
    const destination = extractDestination(finalPrompt)
    if (destination) {
      router.push(`/create-new-trip?destination=${encodeURIComponent(destination)}`)
    } else {
      router.push('/create-new-trip')
    }
  }

  return (
    <div className='relative min-h-[85vh] flex items-center justify-center px-4 py-20'>
      {/* Background gradient orbs */}
      <div className='absolute inset-0 overflow-hidden pointer-events-none'>
        <div className='absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl' />
        <div className='absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-500/15 rounded-full blur-3xl' />
        <div className='absolute top-1/2 right-1/3 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl' />
      </div>

      <div className='relative z-10 max-w-3xl w-full text-center space-y-8'>
        {/* Badge */}
        <div className='inline-flex items-center gap-2 glass px-4 py-2 rounded-full text-sm font-medium'>
          <Sparkles className='h-4 w-4 text-primary' />
          <span>Powered by Advanced AI</span>
        </div>

        {/* Main heading */}
        <div className='space-y-4'>
          <h1 className='text-4xl md:text-6xl lg:text-7xl font-bold leading-tight'>
            <span className='gradient-text'>Plan Perfect Trips</span>
            <br />
            <span className='text-foreground'>in Seconds</span>
          </h1>
          <p className='text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto'>
            Tell us where you want to go and we'll create a personalized itinerary with flights, hotels, and activities.
          </p>
        </div>

        {/* Search input card */}
        <GlassCard className='p-2 md:p-3' hover={false}>
          <div className='flex flex-col md:flex-row gap-3'>
            <div className='flex-1 flex items-center gap-3 px-4 py-3 glass rounded-xl'>
              <MapPin className='h-5 w-5 text-muted-foreground shrink-0' />
              <input
                type='text'
                placeholder='Where do you want to go?'
                className='w-full bg-transparent border-none outline-none text-base placeholder:text-muted-foreground'
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); inputText.trim() && handleNavigate(); } }}
              />
            </div>
            <Button
              size='lg'
              className='bg-primary text-primary-foreground hover:bg-primary/90 smooth-transition font-semibold px-8 shrink-0'
              onClick={() => inputText.trim() && handleNavigate()}
            >
              <Send className='h-4 w-4' />
              <span className='hidden sm:inline '>Plan Trip</span>
            </Button>
          </div>
        </GlassCard>

        {/* Quick actions */}
        <div className='flex flex-wrap justify-center gap-3'>
          {quickActions.map((action, index) => (
            <button
              key={index}
              onClick={() => handleNavigate(action.prompt)}
              className='glass px-4 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary smooth-transition flex items-center gap-2'
            >
              {action.icon}
              <span>{action.label}</span>
            </button>
          ))}
        </div>

        {/* Social proof */}
        <div className='flex items-center justify-center gap-6 text-sm text-muted-foreground'>
          <div className='flex items-center gap-2'>
            <div className='flex -space-x-2'>
              {[
                <Globe2 key={1} className='w-5 h-5 text-primary' />,
                <Compass key={2} className='w-5 h-5 text-primary' />,
                <Backpack key={3} className='w-5 h-5 text-primary' />,
                <Camera key={4} className='w-5 h-5 text-primary' />,
              ].map((icon, i) => (
                <div key={i} className='w-8 h-8 rounded-full glass flex items-center justify-center'>
                  {icon}
                </div>
              ))}
            </div>
            <span>10k+ trips planned</span>
          </div>
          <div className='h-4 w-px bg-border' />
          <span>4.9/5 from 500+ reviews</span>
        </div>
      </div>
    </div>
  )
}

export default Hero