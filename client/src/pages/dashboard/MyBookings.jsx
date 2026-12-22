import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../services/api'
import { BookingCard, formatBookingStatus } from '../../components/BookingStatus'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'rejected', label: 'Rejected' },
  { id: 'active', label: 'In Progress' },
]

export default function MyBookings() {
  const [bookings, setBookings] = useState([])
  const [filter, setFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true)
    api.getBookings()
      .then((d) => {
        setBookings(d.bookings || [])
        setError('')
      })
      .catch(() => {
        setBookings([])
        setError('Could not load bookings. Please login as a customer.')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    if (filter === 'all') return bookings
    if (filter === 'active') {
      return bookings.filter((b) => ['pending', 'under_review', 'contacted', 'visit_scheduled'].includes(b.status))
    }
    return bookings.filter((b) => b.status === filter)
  }, [bookings, filter])

  return (
    <div className="space-y-6">
      <div className="card-velvet p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">My Bookings</h2>
            <p className="text-sm text-gray-500">
              Venue and catering requests — status shows Accepted or Rejected after the owner responds
            </p>
          </div>
          <button type="button" onClick={load} className="btn-ghost text-sm">Refresh</button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium ${
                filter === f.id ? 'bg-velvet-burgundy text-white' : 'bg-velvet-cream text-gray-600 hover:bg-velvet-burgundy/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</div>}

      <div className="card-velvet p-6">
        {loading && <p className="text-gray-400">Loading...</p>}
        {!loading && filtered.length === 0 && (
          <div className="py-8 text-center">
            <p className="text-gray-500">No bookings in this filter.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link to="/venues" className="btn-primary inline-flex text-sm">Book a Venue</Link>
              <Link to="/catering" className="btn-secondary inline-flex text-sm">Book Catering</Link>
            </div>
          </div>
        )}
        <div className="space-y-3">
          {filtered.map((b) => (
            <div key={b.id} className="rounded-xl border border-velvet-gold/15 p-1">
              <BookingCard booking={b} />
              <div className="px-4 pb-3 text-xs text-gray-400">
                Request ID #{b.id} · Current status: <strong className="text-gray-600">{formatBookingStatus(b.status)}</strong>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
