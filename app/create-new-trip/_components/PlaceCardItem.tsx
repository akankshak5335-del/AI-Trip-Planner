'use client'
import { Button } from '@/components/ui/button'
import { Clock, ExternalLink, Ticket, MapPin } from 'lucide-react'
import Image from 'next/image'
import React, { useEffect, useState } from 'react'
import { Activity } from './ChatBox'
import { GlassCardSkeleton } from '@/components/ui/glass-card'

type Props = {
  activity: Activity
}

const PlaceCardItem = ({ activity }: Props) => {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    activity && GetImage()
  }, [activity])

  const isValidUrl = (str: string | null | undefined): str is string => {
    if (!str || typeof str !== 'string') return false
    return str.startsWith('http://') || str.startsWith('https://')
  }

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

  const tryPexels = async (retries = 2): Promise<string | null> => {
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const searchQuery = `${activity?.place_name}`
        const result = await fetch(`/api/pexels?query=${encodeURIComponent(searchQuery)}`, {
          signal: AbortSignal.timeout(10000)
        })
        if (result.ok) {
          const data = await result.json()
          if (data && Array.isArray(data) && data.length > 0) {
            for (const url of data) {
              if (url && typeof url === 'string' && !url.includes('error')) return url
            }
          }
        }
        if (attempt < retries - 1) await delay(300 * (attempt + 1))
      } catch { /* ignore */ }
    }
    return null
  }

  const tryUnsplash = async (retries = 3): Promise<string | null> => {
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const searchQuery = `${activity?.place_name}`
        const result = await fetch(`/api/unsplash?query=${encodeURIComponent(searchQuery)}`, {
          signal: AbortSignal.timeout(15000)
        })
        if (result.ok) {
          const data = await result.json()
          if (data && Array.isArray(data) && data.length > 0) {
            for (const url of data) {
              if (url && typeof url === 'string' && !url.includes('error')) return url
            }
          }
        }
        if (attempt < retries - 1) await delay(500 * (attempt + 1))
      } catch { /* ignore */ }
    }
    return null
  }

  const tryWikipedia = async (): Promise<string | null> => {
    try {
      const wikiQuery = `${activity?.place_name}`
      const wikiResult = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(wikiQuery)}&format=json&origin=*`,
        { signal: AbortSignal.timeout(8000) }
      )
      if (!wikiResult.ok) return null
      const wikiData = await wikiResult.json()
      const searchResults = wikiData?.query?.search
      if (!searchResults || searchResults.length === 0) return null
      const pageTitle = searchResults[0].title
      const pageInfoResult = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(pageTitle)}&prop=pageimages&format=json&pithumbsize=400&origin=*`,
        { signal: AbortSignal.timeout(8000) }
      )
      if (!pageInfoResult.ok) return null
      const pageInfoData = await pageInfoResult.json()
      const pages = pageInfoData?.query?.pages
      if (!pages) return null
      const pageId = Object.keys(pages)[0]
      if (pageId && pageId !== '-1' && pages[pageId]?.thumbnail?.source) {
        return pages[pageId].thumbnail.source
      }
    } catch { /* ignore */ }
    return null
  }

  const tryWikimediaCommons = async (): Promise<string | null> => {
    try {
      const commonsQuery = `${activity?.place_name} ${activity?.place_address}`
      const commonsResult = await fetch(
        `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(commonsQuery)}&format=json&origin=*`,
        { signal: AbortSignal.timeout(8000) }
      )
      if (!commonsResult.ok) return null
      const commonsData = await commonsResult.json()
      const searchResults = commonsData?.query?.search
      if (!searchResults || searchResults.length === 0) return null
      const pageTitle = searchResults[0].title
      const pageInfoResult = await fetch(
        `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(pageTitle)}&prop=pageimages&format=json&pithumbsize=400&origin=*`,
        { signal: AbortSignal.timeout(8000) }
      )
      if (!pageInfoResult.ok) return null
      const pageInfoData = await pageInfoResult.json()
      const pages = pageInfoData?.query?.pages
      if (!pages) return null
      const pageId = Object.keys(pages)[0]
      if (pageId && pageId !== '-1' && pages[pageId]?.thumbnail?.source) {
        return pages[pageId].thumbnail.source
      }
    } catch { /* ignore */ }
    return null
  }

  const isValidQuery = (val: unknown): val is string => {
    return typeof val === 'string' && val.trim() !== '' && val !== 'undefined' && val !== 'null'
  }

  const GetImage = async () => {
    if (!activity?.place_name || !isValidQuery(activity.place_name)) {
      console.warn('[PlaceCardItem] skipping image fetch - invalid place name:', activity?.place_name)
      setError('No image found')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    const [unsplashResult, wikiResult, commonsResult, pexelsResult] = await Promise.all([
      tryUnsplash(),
      tryWikipedia(),
      tryWikimediaCommons(),
      tryPexels()
    ])
    const url = unsplashResult || wikiResult || commonsResult || pexelsResult || null
    if (url) setPhotoUrl(url)
    else setError('No image found')
    setLoading(false)
  }

  if (loading) {
    return <GlassCardSkeleton className='h-64' />
  }

  return (
    <div className='group glass-card glass-card-hover flex flex-col rounded-2xl overflow-hidden'>
      <div className='relative w-full h-48'>
        <Image
          src={photoUrl || (isValidUrl(activity.place_image_url) ? activity.place_image_url : null) || '/placeholder.jpg'}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          alt={activity?.place_name || 'Activity image'}
          className='object-cover group-hover:scale-105 transition-transform duration-500'
        />
        <div className='absolute inset-0 bg-gradient-to-t from-black/50 to-transparent' />
        <div className='absolute top-3 left-3 glass px-2.5 py-1 rounded-xl flex items-center gap-1'>
          <Ticket className='w-3.5 h-3.5 text-blue-400' />
          <span className='text-xs font-semibold text-foreground'>{activity?.ticket_pricing}</span>
        </div>
      </div>

      <div className='p-4 flex flex-col flex-1 justify-between'>
        <div className='space-y-1.5'>
          <h2 className='font-bold text-lg leading-tight line-clamp-1'>{activity?.place_name}</h2>
          <div className='flex items-start gap-1.5 text-muted-foreground'>
            <MapPin className='w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-primary' />
            <span className='text-sm line-clamp-1'>{activity?.place_address}</span>
          </div>
        </div>

        <div className='space-y-1.5 mt-2'>
          <p className='text-sm text-muted-foreground line-clamp-2 leading-relaxed'>{activity?.place_details}</p>
          <div className='flex items-center gap-1.5 text-orange-500'>
            <Clock className='w-3.5 h-3.5 flex-shrink-0' />
            <span className='text-sm font-medium'>{activity?.best_time_to_visit}</span>
          </div>
        </div>

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activity?.place_name)}`}
          target='_blank'
          rel='noopener noreferrer'
          className='block mt-3'
        >
          <Button size='sm' className='w-full bg-primary text-primary-foreground hover:bg-primary/80 text-xs h-8'>
            View on Maps <ExternalLink className='w-3 h-3 ml-1' />
          </Button>
        </a>
      </div>
    </div>
  )
}

export default PlaceCardItem