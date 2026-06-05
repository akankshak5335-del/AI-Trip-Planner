'use client'
import React from 'react'
import { Globe2, Plane, Map, Shield, Sparkles } from 'lucide-react'
import { GlassCard } from '@/components/ui/glass-card'

const features = [
  {
    title: 'Create Your Trip',
    description: 'Tell us your destination and preferences in seconds. Our AI understands natural language.',
    icon: <Globe2 className='h-6 w-6 text-primary' />
  },
  {
    title: 'Smart Itinerary',
    description: 'Get a complete day-by-day plan with flights, hotels, activities, and local tips.',
    icon: <Map className='h-6 w-6 text-blue-400' />
  },
  {
    title: 'Explore Destinations',
    description: 'Browse popular destinations and hidden gems. Find your next adventure.',
    icon: <Plane className='h-6 w-6 text-orange-400' />
  },
  {
    title: 'Secure & Fast',
    description: 'Your travel data is protected. Planning takes seconds, not hours.',
    icon: <Shield className='h-6 w-6 text-purple-400' />
  },
]

const Features = () => {
  return (
    <div className='w-full py-20 px-4'>
      {/* Background decoration */}
      <div className='absolute inset-0 overflow-hidden pointer-events-none'>
        <div className='absolute top-1/2 left-1/4 w-72 h-72 bg-primary/10 rounded-full blur-3xl' />
        <div className='absolute top-1/3 right-1/4 w-60 h-60 bg-blue-500/10 rounded-full blur-3xl' />
      </div>

      <div className='relative max-w-6xl mx-auto'>
        <div className='text-center mb-16 space-y-4'>
          <div className='inline-flex items-center gap-2 glass px-4 py-2 rounded-full text-sm font-medium'>
            <Sparkles className='h-4 w-4 text-primary' />
            <span>Why choose us</span>
          </div>
          <h2 className='text-3xl md:text-5xl font-bold'>
            <span className='gradient-text'>Plan Smarter,</span>
            <br />
            <span className='text-foreground'>Travel Better</span>
          </h2>
          <p className='text-lg text-muted-foreground max-w-xl mx-auto'>
            Everything you need to plan the perfect trip, powered by AI
          </p>
        </div>

        <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6'>
          {features.map((feature, index) => (
            <GlassCard
              key={index}
              hover={true}
              className={`text-center ${
                index === 0 ? 'sm:col-span-2 lg:col-span-1' : ''
              }`}
            >
              <div className='flex flex-col items-center space-y-4'>
                <div className='p-3 glass rounded-2xl'>
                  {feature.icon}
                </div>
                <h3 className='text-lg font-semibold'>{feature.title}</h3>
                <p className='text-sm text-muted-foreground'>{feature.description}</p>
              </div>
            </GlassCard>
          ))}
        </div>
      </div>
    </div>
  )
}

export default Features