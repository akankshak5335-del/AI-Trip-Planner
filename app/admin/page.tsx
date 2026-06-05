'use client'

import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useQuery, useMutation } from 'convex/react'
import { api } from '@/convex/_generated/api'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import {
  Users,
  Globe2,
  MapPin,
  Trash2,
  Eye,
  AlertTriangle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  RefreshCw,
  CheckCircle,
  XCircle,
  TrendingUp,
  UserCheck,
  UserX,
  Inbox
} from 'lucide-react'
import Link from 'next/link'
import { useTheme } from 'next-themes'

function StatCard({ title, value, icon: Icon, description, trend }: {
  title: string
  value: string | number
  icon: React.ComponentType<{ className?: string }>
  description?: string
  trend?: string
}) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 hover:border-indigo-500/50 transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-slate-400 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-white mt-2">{value}</p>
          {description && (
            <p className="text-xs text-slate-500 mt-1">{description}</p>
          )}
          {trend && (
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp className="h-3 w-3 text-emerald-500" />
              <span className="text-xs text-emerald-500">{trend}</span>
            </div>
          )}
        </div>
        <div className="p-3 bg-indigo-500/10 rounded-xl">
          <Icon className="h-6 w-6 text-indigo-400" />
        </div>
      </div>
    </div>
  )
}

function Pagination({ page, totalPages, onPageChange }: {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}) {
  return (
    <div className="flex items-center justify-center gap-4 mt-6">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(page - 1)}
        disabled={page === 0}
        className="border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 bg-slate-800/50"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      <span className="text-sm text-slate-400">
        Page {page + 1} of {totalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages - 1}
        className="border-slate-700 text-slate-400 hover:text-white hover:border-slate-500 bg-slate-800/50"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  )
}

function EmptyState({ icon: Icon, title, description }: { icon: React.ComponentType<{ className?: string }>; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-full bg-slate-800/50 flex items-center justify-center mb-4">
        <Icon className="h-8 w-8 text-slate-600" />
      </div>
      <h3 className="text-lg font-semibold text-slate-300 mb-1">{title}</h3>
      <p className="text-sm text-slate-500 max-w-sm">{description}</p>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="animate-pulse space-y-4 p-5">
      <div className="h-4 bg-slate-800 rounded w-1/4"></div>
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="h-16 bg-slate-800/50 rounded-lg"></div>
        ))}
      </div>
    </div>
  )
}

function UsersTable({ onAction }: { onAction: () => void }) {
  const { addToast } = useToast()
  const [page, setPage] = useState(0)
  const [limit] = useState(10)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [sortBy, setSortBy] = useState<"name" | "email">("name")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc")
  const [refreshKey, setRefreshKey] = useState(0)
  const usersData = useQuery(api.user.listAllUsers, { page, limit, search: debouncedSearch, sortBy, sortOrder })
  const suspendUser = useMutation(api.user.suspendUser)
  const deleteUser = useMutation(api.user.deleteUser)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const users = usersData?.users
  const totalPages = usersData?.totalPages ?? 1

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => { setPage(0) }, [debouncedSearch, sortBy, sortOrder])

  const toggleSort = (column: "name" | "email") => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(column)
      setSortOrder("asc")
    }
  }

  const handleSuspend = async (userId: string, currentStatus: boolean) => {
    setActionLoading(userId)
    try {
      await suspendUser({ userId: userId as any, suspended: !currentStatus })
      if (currentStatus) {
        addToast("User unsuspended", "success")
      } else {
        addToast("User suspended", "error")
      }
      onAction()
    } catch {
      addToast("Failed to update user", "error")
    } finally {
      setActionLoading(null)
    }
  }

  const handleDelete = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user and all their trips? This cannot be undone.')) return
    setActionLoading(userId)
    try {
      await deleteUser({ userId: userId as any })
      addToast("User deleted", "success")
      onAction()
    } catch {
      addToast("Failed to delete user", "error")
    } finally {
      setActionLoading(null)
    }
  }

  if (!usersData) {
    return <LoadingSkeleton />
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <Users className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">All Users</h3>
              <p className="text-sm text-slate-400">{usersData?.total ?? 0} total users</p>
            </div>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-8 py-2.5 text-sm border border-slate-700 rounded-lg bg-slate-800 text-white placeholder-slate-500 w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="overflow-x-auto hidden md:block">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-800/30">
              <th className="text-left py-4 px-5 text-sm font-medium text-slate-400">
                <button onClick={() => toggleSort("name")} className="flex items-center gap-2 hover:text-white">
                  User {sortBy === "name" && (sortOrder === "asc" ? "↑" : "↓")}
                </button>
              </th>
              <th className="text-left py-4 px-5 text-sm font-medium text-slate-400">
                <button onClick={() => toggleSort("email")} className="flex items-center gap-2 hover:text-white">
                  Email {sortBy === "email" && (sortOrder === "asc" ? "↑" : "↓")}
                </button>
              </th>
              <th className="text-left py-4 px-5 text-sm font-medium text-slate-400">Status</th>
              <th className="text-right py-4 px-5 text-sm font-medium text-slate-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users?.map((user, index) => (
              <tr key={user._id} className={`border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors ${index % 2 === 1 ? 'bg-slate-800/20' : ''}`}>
                <td className="py-4 px-5">
                  <div className="flex items-center gap-3">
                    <img
                      src={user.imageUrl || '/placeholder.png'}
                      alt={user.name}
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-slate-700"
                    />
                    <span className="font-medium text-white">{user.name}</span>
                  </div>
                </td>
                <td className="py-4 px-5 text-sm text-slate-400">{user.email}</td>
                <td className="py-4 px-5">
                  {user.suspended ? (
                    <span className="inline-flex items-center gap-1.5 text-xs bg-red-500/20 text-red-400 px-3 py-1.5 rounded-full">
                      <XCircle className="h-3.5 w-3.5" />
                      Suspended
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs bg-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-full">
                      <CheckCircle className="h-3.5 w-3.5" />
                      Active
                    </span>
                  )}
                </td>
                <td className="py-4 px-5 text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant={user.suspended ? "outline" : "destructive"}
                      onClick={() => handleSuspend(user._id, !!user.suspended)}
                      disabled={actionLoading === user._id}
                      className={user.suspended ? "border-slate-600 text-slate-300 hover:text-white hover:border-slate-500" : "bg-red-500/20 text-red-400 hover:bg-red-500/30 border-0"}
                    >
                      {user.suspended ? <UserCheck className="h-3.5 w-3.5" /> : <UserX className="h-3.5 w-3.5" />}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(user._id)}
                      disabled={actionLoading === user._id}
                      className="bg-red-500/20 text-red-400 hover:bg-red-500/30 border-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users?.length === 0 && (
          <EmptyState icon={Users} title="No users found" description="Try adjusting your search to find what you're looking for." />
        )}
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden p-4 space-y-3">
        {users?.map((user) => (
          <div key={user._id} className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/50">
            <div className="flex items-center gap-3 mb-3">
              <img
                src={user.imageUrl || '/placeholder.png'}
                alt={user.name}
                className="h-12 w-12 rounded-full object-cover ring-2 ring-slate-700"
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-white truncate">{user.name}</p>
                <p className="text-sm text-slate-400 truncate">{user.email}</p>
              </div>
              {user.suspended ? (
                <span className="inline-flex items-center gap-1.5 text-xs bg-red-500/20 text-red-400 px-2 py-1 rounded-full">
                  <XCircle className="h-3 w-3" />
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs bg-emerald-500/20 text-emerald-400 px-2 py-1 rounded-full">
                  <CheckCircle className="h-3 w-3" />
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={user.suspended ? "outline" : "destructive"}
                onClick={() => handleSuspend(user._id, !!user.suspended)}
                disabled={actionLoading === user._id}
                className={`flex-1 ${user.suspended ? "border-slate-600 text-slate-300" : "bg-red-500/20 text-red-400 border-0"}`}
              >
                {user.suspended ? "Unsuspend" : "Suspend"}
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => handleDelete(user._id)}
                disabled={actionLoading === user._id}
                className="flex-1 bg-red-500/20 text-red-400 border-0"
              >
                Delete
              </Button>
            </div>
          </div>
        ))}
      </div>
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}

function TripsTable({ onAction, onViewTrip }: { onAction: () => void; onViewTrip: (trip: any) => void }) {
  const { addToast } = useToast()
  const [page, setPage] = useState(0)
  const [limit] = useState(10)
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [sortBy, setSortBy] = useState<"destination">("destination")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc")
  const tripsData = useQuery(api.tripDetail.listAllTrips, { page, limit, search: debouncedSearch, sortBy, sortOrder })
  const deleteTrip = useMutation(api.tripDetail.adminDeleteTrip)
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  const trips = tripsData?.trips
  const totalPages = tripsData?.totalPages ?? 1

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => { setPage(0) }, [debouncedSearch, sortBy, sortOrder])

  const toggleSort = (column: "destination") => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(column)
      setSortOrder("asc")
    }
  }

  const handleDelete = async (tripId: any) => {
    if (!confirm('Are you sure you want to delete this trip? This cannot be undone.')) return
    setActionLoading(tripId)
    try {
      await deleteTrip({ tripId })
      addToast("Trip deleted", "success")
      onAction()
    } catch {
      addToast("Failed to delete trip", "error")
    } finally {
      setActionLoading(null)
    }
  }

  if (!tripsData) {
    return <LoadingSkeleton />
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
      <div className="p-5 border-b border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-lg">
              <Globe2 className="h-5 w-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">All Trips</h3>
              <p className="text-sm text-slate-400">{tripsData?.total ?? 0} total trips</p>
            </div>
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by destination..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-8 py-2.5 text-sm border border-slate-700 rounded-lg bg-slate-800 text-white placeholder-slate-500 w-full focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Desktop Table */}
      <div className="overflow-x-auto hidden md:block">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-800/30">
              <th className="text-left py-4 px-5 text-sm font-medium text-slate-400">Trip ID</th>
              <th className="text-left py-4 px-5 text-sm font-medium text-slate-400">
                <button onClick={() => toggleSort("destination")} className="flex items-center gap-2 hover:text-white">
                  Destination {sortBy === "destination" && (sortOrder === "asc" ? "↑" : "↓")}
                </button>
              </th>
              <th className="text-left py-4 px-5 text-sm font-medium text-slate-400">Duration</th>
              <th className="text-right py-4 px-5 text-sm font-medium text-slate-400">Actions</th>
            </tr>
          </thead>
          <tbody>
            {trips?.map((trip, index) => {
              const tripInfo = trip.tripDetail as any
              return (
                <tr key={trip._id} className={`border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors ${index % 2 === 1 ? 'bg-slate-800/20' : ''}`}>
                  <td className="py-4 px-5 font-mono text-xs text-slate-400">{trip.tripId.slice(0, 16)}...</td>
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-indigo-400" />
                      <span className="font-medium text-white">{tripInfo?.destination || 'Unknown'}</span>
                    </div>
                  </td>
                  <td className="py-4 px-5 text-sm text-slate-400">{tripInfo?.duration || 'N/A'}</td>
                  <td className="py-4 px-5 text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => onViewTrip(trip)}
                        className="border-slate-600 text-slate-300 hover:text-white hover:border-slate-500"
                      >
                        <Eye className="h-3.5 w-3.5 text-indigo-400" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(trip._id)}
                        disabled={actionLoading === trip._id}
                        className="bg-red-500/20 text-red-400 hover:bg-red-500/30 border-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {trips?.length === 0 && (
          <EmptyState icon={Globe2} title="No trips found" description="Try adjusting your search to find what you're looking for." />
        )}
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden p-4 space-y-3">
        {trips?.map((trip) => {
          const tripInfo = trip.tripDetail as any
          return (
            <div key={trip._id} className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/50">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-indigo-400" />
                  <span className="font-medium text-white">{tripInfo?.destination || 'Unknown'}</span>
                </div>
                <span className="text-sm text-slate-400">{tripInfo?.duration || 'N/A'}</span>
              </div>
              <p className="text-xs text-slate-500 font-mono mb-3">{trip.tripId}</p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onViewTrip(trip)}
                  className="flex-1 border-slate-600 text-slate-300 hover:text-white"
                >
                  View
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleDelete(trip._id)}
                  disabled={actionLoading === trip._id}
                  className="flex-1 bg-red-500/20 text-red-400 border-0"
                >
                  Delete
                </Button>
              </div>
            </div>
          )
        })}
      </div>
      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}

function PopularDestinations({ destinations }: { destinations: { destination: string; count: number }[] }) {
  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div className="flex items-center gap-3 mb-5">
        <div className="p-2 bg-indigo-500/10 rounded-lg">
          <MapPin className="h-5 w-5 text-indigo-400" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">Popular Destinations</h3>
          <p className="text-sm text-slate-400">Top 10 most visited</p>
        </div>
      </div>
      {destinations.length === 0 ? (
        <EmptyState icon={MapPin} title="No data yet" description="Popular destinations will appear as users create trips." />
      ) : (
        <div className="space-y-3">
          {destinations.map(({ destination, count }, index) => (
            <div key={destination} className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg hover:bg-slate-800/50 transition-colors">
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                  index === 0 ? 'bg-yellow-500/20 text-yellow-400' :
                  index === 1 ? 'bg-slate-400/20 text-slate-300' :
                  index === 2 ? 'bg-orange-500/20 text-orange-400' :
                  'bg-slate-700/50 text-slate-400'
                }`}>
                  {index + 1}
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-slate-500" />
                  <span className="text-white font-medium">{destination}</span>
                </div>
              </div>
              <span className="text-sm font-medium text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full">
                {count} {count === 1 ? 'trip' : 'trips'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TripModal({ trip, onClose }: { trip: any; onClose: () => void }) {
  const tripInfo = trip.tripDetail || {}
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6 max-w-2xl w-full mx-4 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Trip Details</h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-800/50 rounded-lg p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Destination</p>
              <p className="font-semibold text-white">{tripInfo.destination || 'N/A'}</p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Origin</p>
              <p className="font-semibold text-white">{tripInfo.origin || 'N/A'}</p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Duration</p>
              <p className="font-semibold text-white">{tripInfo.duration || 'N/A'}</p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Travelers</p>
              <p className="font-semibold text-white">{tripInfo.travelers || 'N/A'}</p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Budget</p>
              <p className="font-semibold text-white">{tripInfo.budget || 'N/A'}</p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Trip ID</p>
              <p className="font-mono text-sm text-indigo-400">{trip.tripId}</p>
            </div>
          </div>
          {tripInfo.startDate && (
            <div className="bg-slate-800/50 rounded-lg p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">Start Date</p>
              <p className="font-semibold text-white">{tripInfo.startDate}</p>
            </div>
          )}
          {tripInfo.endDate && (
            <div className="bg-slate-800/50 rounded-lg p-4">
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-1">End Date</p>
              <p className="font-semibold text-white">{tripInfo.endDate}</p>
            </div>
          )}
          {tripInfo.interests && tripInfo.interests.length > 0 && (
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-wider mb-3">Interests</p>
              <div className="flex flex-wrap gap-2">
                {tripInfo.interests.map((interest: string, i: number) => (
                  <span key={i} className="text-sm bg-indigo-500/20 text-indigo-400 px-3 py-1.5 rounded-full">
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="pt-4 border-t border-slate-700">
            <Link href={`/trip/${trip.tripId}`}>
              <Button className="w-full bg-indigo-500 hover:bg-indigo-600 text-white">View Full Trip</Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function AdminPage() {
  const { addToast } = useToast()
  const { setTheme } = useTheme()
  const [refreshKey, setRefreshKey] = useState(0)
  const [selectedTrip, setSelectedTrip] = useState<any>(null)
  const [showModal, setShowModal] = useState(false)

  const stats = useQuery(api.user.getPlatformStats)

  const handleRefresh = () => {
    setRefreshKey(k => k + 1)
    addToast("Data refreshed", "info")
  }

  const handleViewTrip = (trip: any) => {
    setSelectedTrip(trip)
    setShowModal(true)
  }

  useEffect(() => {
    // Save current theme before switching to dark
    const currentTheme = localStorage.getItem('theme')
    if (currentTheme) {
      sessionStorage.setItem('previousTheme', currentTheme)
    }
    setTheme('dark')

    // Restore previous theme when leaving admin
    return () => {
      const previousTheme = sessionStorage.getItem('previousTheme')
      if (previousTheme) {
        setTheme(previousTheme)
      }
    }
  }, [setTheme])

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Top Header */}
      <header className="bg-slate-900 border-b border-slate-800 px-6 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
            <p className="text-sm text-slate-400">Platform overview and management</p>
          </div>
          <Button
            onClick={handleRefresh}
            variant="outline"
            className="border-slate-700 text-slate-300 hover:text-white hover:border-indigo-500 bg-slate-800/50"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </header>

      <div className="p-6 space-y-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Users"
            value={stats?.totalUsers || 0}
            icon={Users}
            trend="All time"
          />
          <StatCard
            title="Active Users"
            value={stats?.activeUsers || 0}
            icon={UserCheck}
            description={`${stats?.suspendedUsers || 0} suspended`}
          />
          <StatCard
            title="Total Trips"
            value={stats?.totalTrips || 0}
            icon={Globe2}
            trend="All time"
          />
          <StatCard
            title="Destinations"
            value={stats?.popularDestinations?.length || 0}
            icon={MapPin}
            description="Top 10"
          />
        </div>

        {/* Popular Destinations */}
        <PopularDestinations destinations={stats?.popularDestinations || []} />

        {/* Tables Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <UsersTable onAction={handleRefresh} />
          <TripsTable onAction={handleRefresh} onViewTrip={handleViewTrip} />
        </div>
      </div>

      {showModal && selectedTrip && (
        <TripModal trip={selectedTrip} onClose={() => { setShowModal(false); setSelectedTrip(null) }} />
      )}
    </div>
  )
}