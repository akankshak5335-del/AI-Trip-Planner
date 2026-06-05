'use client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Loader, Send, MapPin, Calendar, Plane, XCircle } from 'lucide-react'
import React, { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import EmptyBoxState from './EmptyBoxState'
import GroupSizeUi from './GroupSizeUi'
import BudgetUi from './BudgetUi'
import TripDateRange from './TripDateRange'
import FinalUi from './FinalUi'
import { useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { useTripDetail, useUserDetail } from '@/app/provider'
import { GlassCard, GlassCardSkeleton } from '@/components/ui/glass-card'
import { motion, AnimatePresence } from 'motion/react'

type Message = {
  role: string
  content: string
  ui?: string | null
}

export type TripInfo = {
  budget: string
  destination: string
  duration: string
  startDate?: string  // ISO date string for departure
  endDate?: string    // ISO date string for return
  group_size: string
  origin: string
  category: string
  hotels: Hotel[]
  itinerary: Itinerary[]
}

export type Hotel = {
  hotel_name: string
  hotel_address: string
  price_per_night: string
  hotel_image_url: string
  geo_coordinates: { latitude: number; longitude: number }
  rating: number
  description: string
}

export type Activity = {
  place_name: string
  place_details: string
  place_image_url: string
  geo_coordinates: { latitude: number; longitude: number }
  place_address: string
  ticket_pricing: string
  time_travel_each_location: string
  best_time_to_visit: string
}

type Itinerary = {
  day: number
  day_plan: string
  best_time_to_visit_day: string
  activities: Activity[]
}

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

const fetchImageFromApi = async (url: string, timeout = 10000): Promise<string | null> => {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(timeout) })
    if (r.ok) {
      const data = await r.json()
      if (Array.isArray(data) && data.length > 0) return data[0]
    }
  } catch { /* ignore */ }
  return null
}

const getDestinationImage = async (name: string): Promise<string | null> => {
  const sources = [
    `https://api.unsplash.com/search/photos?query=${encodeURIComponent(name)}&per_page=1`,
    `https://source.unsplash.com/800x600/?${encodeURIComponent(name)}`,
  ]
  // Run all sources in parallel, return first success
  const results = await Promise.all(
    sources.map((url, i) =>
      fetchImageFromApi(url).then(result => result ? { result, index: i } : null)
    )
  )
  const first = results.find(r => r !== null)
  return first?.result ?? null
}

const ChatBox = () => {
  const [messages, setMessages] = useState<Message[]>([])
  const [userInput, setUserInput] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [isFinal, setIsFinal] = useState(false)
  const [tripDetail, setTripDetail] = useState<TripInfo>()
  const [savedTripId, setSavedTripId] = useState<string>()
  const [error, setError] = useState<string | null>(null)
  const [isGeneratingImages, setIsGeneratingImages] = useState(false)
  const [isGeneratingTrip, setIsGeneratingTrip] = useState(false)
  const [datesSelected, setDatesSelected] = useState(false)
  const originRef = useRef<string>('')
  const datesRef = useRef<string>('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const SaveTripDetail = useMutation(api.tripDetail.CreateTripDetail)
  const UpdateTripImages = useMutation(api.tripDetail.updateTripImages)
  const DeleteTrip = useMutation(api.tripDetail.deleteTrip)
  const { userDetail } = useUserDetail()
  const { tripDetailInfo, setTripDetailInfo, initialPrompt, setInitialPrompt, isEditing, setIsEditing, editingTripId, setEditingTripId } = useTripDetail()

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, loading])

  const isValidQuery = (val: unknown): val is string => {
    return typeof val === 'string' && val.trim() !== '' && val !== 'undefined' && val !== 'null'
  }

  const fetchTripImages = async (tripPlan: TripInfo) => {
    console.log('[trip-generation] images fetch started')

    // Deduplicate hotels by name before processing
    const seenHotelNames = new Set<string>()
    const dedupedHotels = (tripPlan.hotels || []).filter(h => {
      const name = h?.hotel_name
      if (!name || seenHotelNames.has(name)) return false
      seenHotelNames.add(name)
      return true
    })

    // Deduplicate activities by place_name before processing
    const seenActivityNames = new Set<string>()
    const dedupedItinerary = (tripPlan.itinerary || []).map(day => ({
      ...day,
      activities: (day.activities || []).filter(a => {
        const name = a?.place_name
        if (!name || seenActivityNames.has(name)) return false
        seenActivityNames.add(name)
        return true
      })
    }))

    const enrichedData = await Promise.all([
      (async () => {
        // Fetch all hotel images in parallel
        const hotelsResult = await Promise.all(
          dedupedHotels.map(async (hotel) => {
            const hotelQuery = isValidQuery(hotel?.hotel_name)
              ? `${hotel.hotel_name} hotel`
              : `${tripPlan.destination} hotel`
            console.log('[trip-generation] fetching hotel image:', hotelQuery)
            const url = `/api/unsplash?query=${encodeURIComponent(hotelQuery)}`
            // Try unsplash and fallback destination image in parallel
            const [photoUrl, fallbackUrl] = await Promise.all([
              fetchImageFromApi(url),
              getDestinationImage(tripPlan.destination)
            ])
            return { ...hotel, hotel_image_url: photoUrl || fallbackUrl || '' }
          })
        )
        return { hotels: hotelsResult }
      })(),
      (async () => {
        // Fetch all activity images in parallel
        const itineraryResult = await Promise.all(
          dedupedItinerary.map(async (day) => {
            const activitiesResult = await Promise.all(
              day.activities.map(async (activity) => {
                const activityQuery = isValidQuery(activity?.place_name)
                  ? activity.place_name
                  : tripPlan.destination
                console.log('[trip-generation] fetching activity image:', activityQuery)
                const url = `/api/unsplash?query=${encodeURIComponent(activityQuery)}`
                // Try unsplash and fallback destination image in parallel (not activity-specific)
                const [photoUrl, fallbackUrl] = await Promise.all([
                  fetchImageFromApi(url),
                  getDestinationImage(tripPlan.destination)
                ])
                return { ...activity, place_image_url: photoUrl || fallbackUrl || '' }
              })
            )
            return { ...day, activities: activitiesResult }
          })
        )
        return { itinerary: itineraryResult }
      })()
    ])

    const enrichedHotels = enrichedData[0].hotels
    const enrichedItinerary = enrichedData[1].itinerary
    console.log('[trip-generation] images fetched')
    return { ...tripPlan, hotels: enrichedHotels, itinerary: enrichedItinerary }
  }

  // Detect if user input looks like date confirmation
  const looksLikeDateConfirmation = (text: string) => {
    return text.toLowerCase().includes('from') && text.toLowerCase().includes('to')
  }

  const onSend = async () => {
    if (!userInput?.trim()) return
    setLoading(true)
    setError(null)

    const currentInput = userInput.trim()

    // Store dates if this looks like a date selection
    if (looksLikeDateConfirmation(currentInput)) {
      datesRef.current = currentInput
      setDatesSelected(true)
    }

    const newMsg: Message = { role: 'user', content: currentInput }
    setUserInput('')
    setMessages((prev: Message[]) => [...prev, newMsg])

    try {
      // STEP 1: Normal AI conversation call (isFinal=false for conversational flow)
      const result = await axios.post('/api/aimodel', {
        messages: [...messages, newMsg],
        isFinal: false
      })

      if (result?.data?.resp) {
        const responseData = result.data
        console.log('[ChatBox] ===> Response received:', { ui: responseData.ui, hasTripPlan: !!responseData.trip_plan });

        // STEP 2: If AI returned ui:"final" without trip_plan, trigger actual generation
        // This means dates were confirmed but AI didn't generate trip yet
        if (responseData.ui === 'final' && !responseData.trip_plan && !isFinal) {
          console.log('[ChatBox] ===> Dates confirmed, all fields complete — triggering FINAL_PROMPT generation');
          console.log('[trip-generation] started');
          setIsGeneratingTrip(true)
          setLoading(true)

          // Show generation progress message
          setMessages((prev: Message[]) => [...prev, {
            role: 'assistant',
            content: 'Generating your personalized trip... Finding best hotels... Building activities...',
            ui: null
          }])

          // Call again with isFinal=true to trigger FINAL_PROMPT
          const finalResult = await axios.post('/api/aimodel', {
            messages: [...messages, newMsg],
            isFinal: true
          })

          console.log('[ChatBox] ===> FINAL_PROMPT response:', finalResult.data);
          console.log('[trip-generation] FINAL_PROMPT completed');

          // Check if trip_plan exists in response
          const responseData = finalResult.data;
          if (responseData?.trip_plan) {
            console.log('[ChatBox] ===> server returned trip_plan directly');
          } else if (responseData && typeof responseData === 'object') {
            // Server returned JSON but trip_plan wasn't extracted - try client-side fallback
            console.log('[ChatBox] ===> server JSON parsed but no trip_plan, attempting client-side extraction');
            const data = responseData as Record<string, unknown>;
            const tryExtractTripPlan = (obj: Record<string, unknown>): Record<string, unknown> | null => {
              if (obj.trip_plan && typeof obj.trip_plan === 'object') return obj.trip_plan as Record<string, unknown>;
              for (const key of Object.keys(obj)) {
                const val = obj[key];
                if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
                  const nested = tryExtractTripPlan(val as Record<string, unknown>);
                  if (nested) return nested;
                }
              }
              return null;
            };
            const extracted = tryExtractTripPlan(data);
            if (extracted) {
              console.log('[ChatBox] ===> client-side trip_plan extraction succeeded');
              (responseData as Record<string, unknown>).trip_plan = extracted;
            }
          }

          if (responseData?.trip_plan) {
            const tripPlan = responseData.trip_plan
            console.log('[ChatBox] ===> GENERATION SUCCESS, tripPlan.hotels:', tripPlan.hotels?.length, 'tripPlan.itinerary:', tripPlan.itinerary?.length);
            console.log('[trip-generation] hotels fetched, activities fetched');

            // Parse dates if missing
            if (!tripPlan.startDate || !tripPlan.endDate) {
              const dateStr = datesRef.current
              if (dateStr) {
                const dateMatch = dateStr.match(/from\s+(\w+)\s+(\d+),?\s*(\d*)\s+to\s+(\w+)\s+(\d+),?\s*(\d*)/i)
                if (dateMatch) {
                  const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
                  const startMonth = months.indexOf(dateMatch[1].toLowerCase().slice(0, 3))
                  const startDay = parseInt(dateMatch[2])
                  const startYear = dateMatch[3] ? parseInt(dateMatch[3]) : new Date().getFullYear()
                  const endMonth = months.indexOf(dateMatch[4].toLowerCase().slice(0, 3))
                  const endDay = parseInt(dateMatch[5])
                  const endYear = dateMatch[6] ? parseInt(dateMatch[6]) : startYear
                  tripPlan.startDate = `${startYear}-${String(startMonth + 1).padStart(2, '0')}-${String(startDay).padStart(2, '0')}`
                  tripPlan.endDate = `${endYear}-${String(endMonth + 1).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`
                }
              }
            }

            const tripId = crypto.randomUUID()
            setTripDetail(tripPlan)
            setTripDetailInfo(tripPlan)
            console.log('[ChatBox] Saving trip, tripDetailInfo set');
            console.log('[trip-generation] saving trip to DB');
            // Only save if userDetail is available
            if (userDetail?._id) {
              SaveTripDetail({ tripDetail: tripPlan, tripId, uid: userDetail._id })
              setSavedTripId(tripId)
            } else {
              console.warn('[ChatBox] userDetail not available, trip will not be saved to database');
            }
            setIsFinal(true)
            console.log('[trip-generation] completed');

            setIsGeneratingImages(true)
            fetchTripImages(tripPlan).then(async (tripPlanWithImages) => {
              try {
                console.log('[trip-generation] fetching hotel/activity images');
                await UpdateTripImages({ tripId, tripDetail: tripPlanWithImages })
                // Also update React state so UI gets the images immediately
                setTripDetail(tripPlanWithImages)
                setTripDetailInfo(tripPlanWithImages)
              } catch (e) {
                console.error('[ChatBox] Failed to update trip images:', e)
              } finally {
                setIsGeneratingImages(false)
                setIsGeneratingTrip(false)
                console.log('[trip-generation] images fetched, generation complete');
              }
            })

            // Update the assistant message to show trip is ready
            setMessages((prev: Message[]) => {
              const updated = [...prev]
              // Replace the last assistant message with success
              const lastIdx = updated.length - 1
              if (lastIdx >= 0 && updated[lastIdx].role === 'assistant') {
                updated[lastIdx] = { ...updated[lastIdx], content: 'Your trip is ready! Click below to view your personalized itinerary.', ui: 'final' }
              }
              return updated
            })

            setLoading(false)
            return
          } else {
            // Final UI not showing - log what's happening for debugging
            console.warn('[ChatBox] Final UI not showing, responseData:', JSON.stringify(responseData));
            setMessages((prev: Message[]) => [...prev, {
              role: 'assistant',
              content: responseData.resp || 'Something went wrong. Please try again.',
              ui: null
            }])
          }
        }

        // Normal response - add message
        setMessages((prev: Message[]) => [...prev, {
          role: 'assistant',
          content: responseData.resp,
          ui: responseData.ui
        }])

        // Handle response with trip_plan already present (shouldn't happen in normal flow but for safety)
        if (responseData.ui === 'final' && responseData.trip_plan) {
          console.log('[ChatBox] ===> WARNING: ui=final with trip_plan in normal flow — saving anyway');
          const tripPlan = responseData.trip_plan
          const tripId = crypto.randomUUID()
          setTripDetail(tripPlan)
          setTripDetailInfo(tripPlan)
          SaveTripDetail({ tripDetail: tripPlan, tripId, uid: userDetail?._id })
          setSavedTripId(tripId)
          setIsFinal(true)

          setIsGeneratingImages(true)
          fetchTripImages(tripPlan).then(async (tripPlanWithImages) => {
            try {
              await UpdateTripImages({ tripId, tripDetail: tripPlanWithImages })
            } catch (e) {
              console.error('[ChatBox] Failed to update trip images:', e)
            } finally {
              setIsGeneratingImages(false)
            }
          })
        }
      }
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? (err.response?.data?.resp ?? 'Request failed. Check your connection.')
        : 'Something went wrong. Please try again.';
      setError(message);
      setMessages((prev: Message[]) => [...prev, {
        role: 'assistant',
        content: message,
        ui: null
      }])
    } finally {
      setLoading(false)
    }
  }

  const RenderGenerativeUi = (ui: string) => {
    if (ui === 'budget') {
      return (
        <div className='mt-3'>
          <BudgetUi onSelectedOption={(v: string) => { setUserInput(v); onSend() }} />
        </div>
      )
    } else if (ui === 'groupSize') {
      return (
        <div className='mt-3'>
          <GroupSizeUi onSelectedOption={(v: string) => { setUserInput(v); onSend() }} />
        </div>
      )
    } else if (ui === 'tripDuration') {
      // Prevent duplicate date pickers — if dates already selected, skip rendering
      if (datesSelected) {
        console.log('[ChatBox] tripDuration UI requested but dates already selected — skipping duplicate picker');
        return null
      }
      return (
        <div className='mt-3'>
          <TripDateRange onSelectedOption={(v: string) => { setUserInput(v); onSend() }} />
        </div>
      )
    } else if (ui === 'final') {
      return (
        <div className='mt-3'>
          <FinalUi disable={!tripDetail} tripId={savedTripId} isGenerating={isGeneratingImages} />
        </div>
      )
    }
    return null
  }

  useEffect(() => {
    if (initialPrompt && messages.length === 0) {
      // If editing, delete old trip first then proceed
      if (isEditing && editingTripId) {
        DeleteTrip({ tripId: editingTripId }).then(() => {
          setUserInput(initialPrompt)
          setInitialPrompt(null)
          setTimeout(() => { onSend() }, 100)
        })
      } else {
        setUserInput(initialPrompt)
        setInitialPrompt(null)
        setTimeout(() => { onSend() }, 100)
      }
    }
  }, [initialPrompt, messages.length])

  useEffect(() => {
    const lastMsg = messages[messages.length - 1]
    if (lastMsg?.ui == 'final') {
      setIsFinal(true)
    }
  }, [messages])

  // User clicks "View Trip" button in FinalUi to navigate

  return (
    <div className='h-full flex flex-col glass-card rounded-2xl overflow-hidden'>
      {/* Header */}
      <div className='flex items-center gap-3 p-4 border-b border-white/10'>
        <div className='p-2 glass rounded-xl'>
          <Plane className='h-5 w-5 text-primary' />
        </div>
        <div>
          <h3 className='font-semibold'>Trip Planner</h3>
          <p className='text-xs text-muted-foreground'>AI-powered itinerary creation</p>
        </div>
      </div>

      {/* Messages area */}
      <section className='flex-1 overflow-y-auto p-4 space-y-4 hide-scrollbar'>
        <AnimatePresence>
          {messages.length === 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <EmptyBoxState />
            </motion.div>
          )}

          {messages.map((msg: Message, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
                {msg.role === 'user' ? (
                  <div className='bg-primary/90 px-4 py-3 rounded-2xl rounded-br-md'>
                    <p className='text-sm font-medium text-primary-foreground'>{msg.content}</p>
                  </div>
                ) : (
                  <>
                    {/* Safety: Don't render raw JSON in chat bubble */}
                    {typeof msg.content === 'string' && msg.content.includes('"trip_plan"') ? (
                      <div className='bg-primary/90 px-4 py-3 rounded-2xl rounded-bl-md'>
                        <p className='text-sm font-medium text-primary-foreground'>Generating your trip...</p>
                      </div>
                    ) : (
                      <div className='bg-primary/90 px-4 py-3 rounded-2xl rounded-bl-md'>
                        <p className='text-sm font-medium text-primary-foreground whitespace-pre-wrap'>{msg.content}</p>
                      </div>
                    )}
                    {RenderGenerativeUi(msg.ui ?? '')}
                  </>
                )}
              </div>
            </motion.div>
          ))}

          {loading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className='flex justify-start'
            >
              <GlassCard className='flex items-center gap-3 px-4 py-3 rounded-2xl rounded-bl-md'>
                <Loader className='h-4 w-4 animate-spin text-primary' />
                <span className='text-sm text-muted-foreground'>Planning your trip...</span>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </section>

      {/* Input area */}
      <section className='p-4 border-t border-white/10'>
        {error && (
          <div className='flex items-center gap-2 mb-3 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm'>
            <XCircle className='w-4 h-4 shrink-0' />
            <span>{error}</span>
            <button onClick={() => setError(null)} className='ml-auto text-red-400 hover:text-red-300 font-medium'>✕</button>
          </div>
        )}
        <div className='flex items-center gap-3 glass-card px-4 py-3 rounded-2xl'>
          <input
            type='text'
            placeholder='Tell me about your dream trip...'
            className='flex-1 bg-transparent border-none outline-none text-sm placeholder:text-muted-foreground'
            onChange={(e) => setUserInput(e.target.value)}
            value={userInput}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend() } }}
          />
          <Button
            size='icon'
            className='bg-primary hover:bg-primary/80 shrink-0'
            onClick={() => onSend()}
            disabled={loading || !userInput?.trim()}
          >
            <Send className='h-4 w-4' />
          </Button>
        </div>
      </section>
    </div>
  )
}

export default ChatBox