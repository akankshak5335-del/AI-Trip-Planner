'use client'
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Calendar, ArrowRight, AlertCircle } from "lucide-react"
import { format, differenceInDays, addDays } from "date-fns"

type Props = {
  onSelectedOption: (value: string) => void
}

const MAX_DAYS = 20

const TripDateRange = ({ onSelectedOption }: Props) => {
  const today = new Date()
  const [startDate, setStartDate] = useState<Date | undefined>(undefined)
  const [returnDate, setReturnDate] = useState<Date | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  const duration = startDate && returnDate
    ? differenceInDays(returnDate, startDate) + 1
    : 0

  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newStart = e.target.value ? new Date(e.target.value + 'T00:00:00') : undefined
    setStartDate(newStart)
    setError(null)
    // Reset return date if it's now beyond the max range
    if (returnDate && newStart) {
      const maxReturn = addDays(newStart, MAX_DAYS - 1)
      if (returnDate > maxReturn) {
        setReturnDate(undefined)
      }
    }
  }

  const handleReturnDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newReturn = e.target.value ? new Date(e.target.value + 'T00:00:00') : undefined
    setReturnDate(newReturn)
    setError(null)
  }

  const handleConfirm = () => {
    if (!startDate || !returnDate) return

    if (duration > MAX_DAYS) {
      setError(`You cannot create a trip exceeding ${MAX_DAYS} days. Please select a shorter date range.`)
      return
    }

    setError(null)
    const formatted = `from ${format(startDate, 'MMM d, yyyy')} to ${format(returnDate, 'MMM d, yyyy')}`
    onSelectedOption(formatted)
  }

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="mt-4 p-6 bg-card border border-border rounded-2xl">
        <h2 className="text-lg font-semibold text-center mb-4">
          When do you want to travel?
        </h2>

        <div className="space-y-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="text-sm text-muted-foreground mb-1 block">Start Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="date"
                  min={format(today, 'yyyy-MM-dd')}
                  value={startDate ? format(startDate, 'yyyy-MM-dd') : ''}
                  onChange={handleStartDateChange}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
            <ArrowRight className="h-5 w-5 text-muted-foreground mt-5" />
            <div className="flex-1">
              <label className="text-sm text-muted-foreground mb-1 block">Return Date</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="date"
                  min={startDate ? format(startDate, 'yyyy-MM-dd') : format(today, 'yyyy-MM-dd')}
                  max={startDate ? format(addDays(startDate, MAX_DAYS - 1), 'yyyy-MM-dd') : undefined}
                  value={returnDate ? format(returnDate, 'yyyy-MM-dd') : ''}
                  onChange={handleReturnDateChange}
                  disabled={!startDate}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50"
                />
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {duration > 0 && (
          <p className={`text-center text-sm mb-4 ${duration > MAX_DAYS ? 'text-red-500 font-medium' : 'text-muted-foreground'}`}>
            {duration} {duration === 1 ? 'day' : 'days'}
            {duration > MAX_DAYS && ` (exceeds ${MAX_DAYS} day limit)`}
          </p>
        )}

        <div className="flex justify-center">
          <Button
            onClick={handleConfirm}
            disabled={!startDate || !returnDate}
            className="bg-primary hover:bg-primary/80 w-full"
          >
            Confirm
          </Button>
        </div>
      </div>
    </div>
  )
}

export default TripDateRange
