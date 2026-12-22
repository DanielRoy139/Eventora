import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BadgeCheck, Filter } from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'

const BOOKING_FILTERS = [
  { id: 'all', label: 'All verified' },
  { id: 'has_pending', label: 'Has pending bookings' },
  { id: 'has_accepted', label: 'Has accepted bookings' },
  { id: 'no_bookings', label: 'No bookings yet' },
]

export default function AdminVerifiedBusinesses() {
  const { toastError } = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedFilter = searchParams.get('filter')
  const [businesses, setBusinesses] = useState([])
  const [loading, setLoading] = useState(true)
  const [bookingFilter, setBookingFilter] = useState(
    BOOKING_FILTERS.some((filter) => filter.id === requestedFilter) ? requestedFilter : 'all'
  )
  const [search, setSearch] = useState('')

  useEffect(() => {
    const next = BOOKING_FILTERS.some((filter) => filter.id === requestedFilter) ? requestedFilter : 'all'
    setBookingFilter(next)
  }, [requestedFilter])

  const changeFilter = (id) => {
    setBookingFilter(id)
    if (id === 'all') setSearchParams({}, { replace: true })
    else setSearchParams({ filter: id }, { replace: true })
  }

  const load = () => {
    setLoading(true)
    api.getVerifiedBusinesses()
      .then((d) => setBusinesses(d.businesses || []))
      .catch((err) => {
        setBusinesses([])
        toastError('Load failed', err.message || 'Could not load verified businesses')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return businesses.filter((b) => {
      const pending = Number(b.pending_bookings || 0)
      const accepted = Number(b.accepted_bookings || 0)
      const total = Number(b.total_bookings || 0)
      if (bookingFilter === 'has_pending' && pending === 0) return false
      if (bookingFilter === 'has_accepted' && accepted === 0) return false
      if (bookingFilter === 'no_bookings' && total > 0) return false
      if (q) {
        const hay = `${b.business_name} ${b.owner_name || ''} ${b.city || ''} ${b.business_type || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [businesses, bookingFilter, search])

  const totals = useMemo(() => {
    return businesses.reduce(
      (acc, b) => {
        acc.pending += Number(b.pending_bookings || 0)
        acc.accepted += Number(b.accepted_bookings || 0)
        return acc
      },
      { pending: 0, accepted: 0 }
    )
  }, [businesses])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Verified Businesses</h2>
          <p className="text-sm text-gray-500">
            Approved hall owners with verified badge · {filtered.length} shown
          </p>
        </div>
        <Link to="/admin" className="btn-secondary text-sm">Back to Overview</Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-velvet p-5">
          <p className="text-sm text-gray-500">Verified businesses</p>
          <p className="mt-1 font-display text-3xl font-bold text-velvet-burgundy">{businesses.length}</p>
        </div>
        <div className="card-velvet p-5">
          <p className="text-sm text-gray-500">Accepted bookings (these businesses)</p>
          <p className="mt-1 font-display text-3xl font-bold text-velvet-sage">{totals.accepted}</p>
        </div>
        <div className="card-velvet p-5">
          <p className="text-sm text-gray-500">Pending bookings (these businesses)</p>
          <p className="mt-1 font-display text-3xl font-bold text-amber-700">{totals.pending}</p>
        </div>
      </div>

      <div className="card-velvet p-6">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <input
            className="input-velvet max-w-xs"
            placeholder="Search business or owner..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-velvet-burgundy" />
            {BOOKING_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => changeFilter(f.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  bookingFilter === f.id
                    ? 'bg-velvet-burgundy text-white'
                    : 'bg-velvet-cream text-gray-600 hover:bg-velvet-burgundy/10'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {loading && <p className="text-gray-400">Loading...</p>}
        {!loading && filtered.length === 0 && (
          <p className="rounded-xl bg-velvet-cream p-6 text-center text-gray-500">No verified businesses match.</p>
        )}

        <div className="space-y-3">
          {filtered.map((b) => (
            <div key={b.id} className="rounded-xl border border-velvet-gold/15 bg-velvet-cream/60 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-2 font-medium text-velvet-charcoal">
                    {b.business_name}
                    <BadgeCheck className="h-4 w-4 text-velvet-gold" />
                  </p>
                  <p className="mt-0.5 text-sm capitalize text-gray-500">
                    {b.business_type}
                    {b.owner_name ? ` · ${b.owner_name}` : ''}
                    {b.city ? ` · ${b.city}` : ''}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    {b.owner_email || '—'}
                    {b.verified_at ? ` · Verified ${new Date(b.verified_at).toLocaleDateString()}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-800">
                    Pending: {b.pending_bookings || 0}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-medium text-emerald-800">
                    Accepted: {b.accepted_bookings || 0}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-gray-600">
                    Venues: {b.venue_count || 0}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
