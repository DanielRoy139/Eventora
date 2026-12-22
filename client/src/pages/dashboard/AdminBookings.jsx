import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../../services/api'
import { BookingStatusBadge, bookingDisplayName, formatBookingDate } from '../../components/BookingStatus'
import { formatPrice } from '../../utils/format'

const FILTERS = [
  { id: 'all', label: 'All bookings' },
  { id: 'pending', label: 'Pending' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'rejected', label: 'Rejected' },
]

export default function AdminBookings() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requestedStatus = searchParams.get('status')
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState(
    FILTERS.some((filter) => filter.id === requestedStatus) ? requestedStatus : 'all'
  )

  useEffect(() => {
    const next = FILTERS.some((filter) => filter.id === requestedStatus) ? requestedStatus : 'all'
    setStatusFilter(next)
  }, [requestedStatus])

  const load = () => {
    setLoading(true)
    setError('')
    api.getAdminBookings()
      .then((data) => setBookings(data.bookings || []))
      .catch((err) => {
        setBookings([])
        setError(err.message || 'Could not load bookings')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const changeFilter = (id) => {
    setStatusFilter(id)
    if (id === 'all') setSearchParams({}, { replace: true })
    else setSearchParams({ status: id }, { replace: true })
  }

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return bookings
    return bookings.filter((booking) => (booking.status || 'pending') === statusFilter)
  }, [bookings, statusFilter])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Bookings</h2>
          <p className="text-sm text-gray-500">
            Venue and catering requests across the platform · {filtered.length} shown
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin" className="btn-secondary text-sm">Back to Overview</Link>
          <button type="button" onClick={load} className="btn-ghost text-sm" disabled={loading}>
            Refresh
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter.id}
            type="button"
            onClick={() => changeFilter(filter.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              statusFilter === filter.id
                ? 'bg-velvet-burgundy text-white'
                : 'bg-velvet-cream text-gray-600 hover:bg-velvet-burgundy/10'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      <div className="card-velvet p-6">
        {loading && <p className="text-sm text-gray-400">Loading bookings...</p>}
        {!loading && !error && filtered.length === 0 && (
          <p className="rounded-xl bg-velvet-cream p-6 text-center text-gray-500">No bookings match this filter.</p>
        )}
        <div className="space-y-3">
          {filtered.map((booking) => (
            <div key={booking.id} className="rounded-xl bg-velvet-cream p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-velvet-charcoal">{bookingDisplayName(booking)}</p>
                  <p className="text-sm text-gray-500">
                    {booking.booking_type === 'catering' ? 'Catering · ' : ''}
                    {booking.business_name ? `${booking.business_name} · ` : ''}
                    Customer: {booking.customer_name || '—'} · {formatBookingDate(booking.event_date)} · {booking.time_slot || '—'}
                    {booking.guest_count ? ` · ${booking.guest_count} guests` : ''}
                  </p>
                  {Number(booking.estimated_cost) > 0 && (
                    <p className="mt-1 text-xs font-medium text-velvet-burgundy">{formatPrice(booking.estimated_cost)}</p>
                  )}
                </div>
                <BookingStatusBadge status={booking.status} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
