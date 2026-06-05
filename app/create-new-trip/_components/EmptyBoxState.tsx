'use client'
import React from 'react'
import { Sparkles } from 'lucide-react'

const EmptyBoxState = () => {
  return (
    <div className='flex flex-col items-center justify-center h-full space-y-6 py-4'>
      {/* Header */}
      <div className='text-center space-y-3'>
        <div className='inline-flex items-center gap-2 glass px-4 py-2 rounded-full text-sm font-medium'>
          <Sparkles className='h-4 w-4 text-primary' />
          <span>AI Trip Planner</span>
        </div>
        <h2 className='text-2xl md:text-3xl font-bold'>
          Start Planning Your <span className='gradient-text'>Dream Trip</span>
        </h2>
        <p className='text-muted-foreground max-w-md mx-auto text-sm md:text-base'>
          Tell me your dream destination to get started.
        </p>
      </div>
    </div>
  )
}

export default EmptyBoxState