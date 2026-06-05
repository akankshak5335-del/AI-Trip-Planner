'use client'
import { Button } from '@/components/ui/button'
import { X, Pencil } from 'lucide-react'
import React, { useState } from 'react'
import { TripInfo } from '@/app/create-new-trip/_components/ChatBox'

interface EditTripModalProps {
  tripInfo: TripInfo
  tripId: string
  onClose: () => void
  onSave: (updatedInfo: { destination?: string; origin?: string; duration?: string; group_size?: string; budget?: string; category?: string }, tripId: string) => void
}

const BUDGET_OPTIONS = ['low', 'medium', 'high']
const GROUP_OPTIONS = ['Solo', 'Couple', 'Family', 'Friends', 'Group']
const DURATION_OPTIONS = ['1 day', '2 days', '3 days', '4 days', '5 days', '6 days', '7 days', '8 days', '9 days', '10 days']
const CATEGORY_OPTIONS = ['Adventure', 'Beach', 'Cultural', 'Food & Cuisine', 'Honeymoon', 'Luxury', 'Road Trip', 'Shopping', 'Skiing', 'Wildlife']

export default function EditTripModal({ tripInfo, tripId, onClose, onSave }: EditTripModalProps) {
  const [destination, setDestination] = useState(tripInfo.destination || '')
  const [origin, setOrigin] = useState(tripInfo.origin || '')
  const [duration, setDuration] = useState(tripInfo.duration || '')
  const [groupSize, setGroupSize] = useState(tripInfo.group_size || '')
  const [budget, setBudget] = useState(tripInfo.budget || '')
  const [category, setCategory] = useState(tripInfo.category || '')

  const handleSave = () => {
    onSave({
      destination: destination || undefined,
      origin: origin || undefined,
      duration: duration || undefined,
      group_size: groupSize || undefined,
      budget: budget || undefined,
      category: category || undefined
    }, tripId)
    onClose()
  }

  const hasChanges = () => {
    return destination !== tripInfo.destination ||
      origin !== tripInfo.origin ||
      duration !== tripInfo.duration ||
      groupSize !== tripInfo.group_size ||
      budget !== tripInfo.budget ||
      category !== tripInfo.category
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-xl">
              <Pencil className="h-5 w-5 text-primary" />
            </div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Edit Trip</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        {/* Form */}
        <div className="p-5 space-y-5">
          {/* Destination */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Destination</label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="e.g., Paris, Tokyo, Iceland"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {/* Origin */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Origin</label>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g., New York, London"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Duration</label>
            <div className="flex flex-wrap gap-2">
              {DURATION_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setDuration(opt)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    duration === opt
                      ? 'bg-primary text-white shadow-md'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Group Size */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Group Size</label>
            <div className="flex flex-wrap gap-2">
              {GROUP_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setGroupSize(opt)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    groupSize === opt
                      ? 'bg-primary text-white shadow-md'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Budget */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Budget</label>
            <div className="flex gap-2">
              {BUDGET_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setBudget(opt)}
                  className={`flex-1 px-4 py-3 rounded-xl text-sm font-medium capitalize transition-all ${
                    budget === opt
                      ? 'bg-primary text-white shadow-md'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Category */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Category</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  onClick={() => setCategory(opt)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    category === opt
                      ? 'bg-primary text-white shadow-md'
                      : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-5 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={!hasChanges()}
            className="flex-1 bg-primary hover:bg-primary/80"
          >
            Regenerate Trip
          </Button>
        </div>
      </div>
    </div>
  )
}
