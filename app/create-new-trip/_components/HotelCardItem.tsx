'use client'
import { Button } from '@/components/ui/button'
import Image from 'next/image'
import React, { useEffect, useState } from 'react'
import { Hotel } from './ChatBox'
import { Star, Wallet, MapPin, ExternalLink } from 'lucide-react'
import { GlassCardSkeleton } from '@/components/ui/glass-card'

type Props = {
  hotel: Hotel
}

const HotelCardItem = ({ hotel }: Props) => {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    hotel && GetImage()
  }, [hotel])

  const isValidUrl = (str: string | null | undefined): str is string => {
    if (!str || typeof str !== 'string') return false
    return str.startsWith('http://') || str.startsWith('https://')
  }

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

  const tryPexels = async (retries = 2): Promise<string | null> => {
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const searchQuery = `${hotel?.hotel_name} hotel`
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
        const searchQuery = `${hotel?.hotel_name} hotel`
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
      const wikiQuery = `${hotel?.hotel_name}`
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
      const commonsQuery = `${hotel?.hotel_name} hotel`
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
    if (!hotel?.hotel_name || !isValidQuery(hotel.hotel_name)) {
      console.warn('[HotelCardItem] skipping image fetch - invalid hotel name:', hotel?.hotel_name)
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
          src={photoUrl || (isValidUrl(hotel.hotel_image_url) ? hotel.hotel_image_url : null) || '/placeholder.jpg'}
          alt={hotel?.hotel_name || 'Hotel image'}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className='absolute inset-0 bg-gradient-to-t from-black/40 to-transparent' />
        <div className='absolute top-3 right-3 glass px-2.5 py-1 rounded-xl flex items-center gap-1'>
          <Star className='w-3.5 h-3.5 text-amber-400 fill-amber-400' />
          <span className='text-sm font-semibold text-foreground'>{hotel?.rating}</span>
        </div>
      </div>

      <div className='p-4 flex flex-col flex-1 justify-between'>
        <div className='space-y-1.5'>
          <h2 className='font-bold text-lg leading-tight line-clamp-1 gradient-text'>{hotel?.hotel_name}</h2>
          <div className='flex items-start gap-1.5 text-muted-foreground'>
            <MapPin className='w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-primary' />
            <span className='text-sm line-clamp-2'>{hotel?.hotel_address}</span>
          </div>
        </div>

        <div className='mt-3 space-y-3'>
          <div className='flex items-center gap-1.5'>
            <Wallet className='w-4 h-4 text-emerald-500' />
            <span className='font-bold text-emerald-500'>{hotel?.price_per_night}</span>
            <span className='text-xs text-muted-foreground'>/night</span>
          </div>
          <div className='flex gap-2'>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotel?.hotel_name)}`}
              target='_blank'
              rel='noopener noreferrer'
              className='flex-1'
            >
              <Button size='sm' variant='outline' className='w-full text-xs h-8'>
                <MapPin className='w-3 h-3 mr-1' />
                Maps
              </Button>
            </a>
            <a
              href={`https://www.google.com/travel/hotels?q=${encodeURIComponent(hotel?.hotel_name)}&hl=en`}
              target='_blank'
              rel='noopener noreferrer'
              className='flex-1'
            >
              <Button size='sm' className='w-full bg-primary text-primary-foreground hover:bg-primary/80 text-xs h-8'>
                Book Hotel <ExternalLink className='w-3 h-3 ml-1' />
              </Button>
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

export default HotelCardItem