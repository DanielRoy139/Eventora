import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Clock, Filter } from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'

const BOOKING_FILTERS = [
  { id: 'all', label: 'All pending businesses' },
  { id: 'has_pending', label: 'Has pending bookings' },
  { id: 'has_accepted', label: 'Has accepted bookings' },
  { id: 'no_bookings', label: 'No bookings yet' },
]

function formatDate(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString()
  } catch {
    return String(value)
  }
}

export default function AdminVerification() {
  const { toastSuccess, toastError } = useToast()
  const [businesses, setBusinesses] = useState([])
  const [bookingSummary, setBookingSummary] = useState({ accepted: 0, pending: 0, total: 0 })
  const [loading, setLoading] = useState(true)
  const [actingId, setActingId] = useState(null)
  const [bookingFilter, setBookingFilter] = useState('all')

  const load = () => {
    setLoading(true)
    api.getPendingVerifications()
      .then((d) => {
        setBusinesses(d.businesses || [])
        setBookingSummary(d.bookingSummary || { accepted: 0, pending: 0, total: 0 })
      })
      .catch((err) => {
        setBusinesses([])
        toastError('Load failed', err.message || 'Could not load pending businesses')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    return businesses.filter((b) => {
      const pending = Number(b.pending_bookings || 0)
      const accepted = Number(b.accepted_bookings || 0)
      const total = Number(b.total_bookings || 0)
      if (bookingFilter === 'has_pending') return pending > 0
      if (bookingFilter === 'has_accepted') return accepted > 0
      if (bookingFilter === 'no_bookings') return total === 0
      return true
    })
  }, [businesses, bookingFilter])

  const verify = async (id, approved) => {
    setActingId(id)
    try {
      await api.verifyBusiness(id, approved)
      toastSuccess(
        approved ? 'Approved' : 'Rejected',
        approved ? 'Business is now verified.' : 'Business removed from pending list.'
      )
      load()
    } catch (err) {
      toastError('Action failed', err.message || 'Could not update status')
    } finally {
      setActingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Business Verification</h2>
          <p className="text-sm text-gray-500">
            Approve hall owners before they get a verified badge
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/verified-businesses" className="btn-secondary text-sm">Verified Businesses</Link>
          <button type="button" onClick={load} className="btn-ghost text-sm">Refresh</button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-velvet p-5">
          <p className="flex items-center gap-2 text-sm text-gray-500">
            <CheckCircle2 className="h-4 w-4 text-velvet-sage" /> Accepted bookings (platform)
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-velvet-sage">{bookingSummary.accepted}</p>
        </div>
        <div className="card-velvet p-5">
          <p className="flex items-center gap-2 text-sm text-gray-500">
            <Clock className="h-4 w-4 text-amber-600" /> Pending bookings (platform)
          </p>
          <p className="mt-1 font-display text-3xl font-bold text-amber-700">{bookingSummary.pending}</p>
        </div>
        <div className="card-velvet p-5">
          <p className="text-sm text-gray-500">Pending businesses</p>
          <p className="mt-1 font-display text-3xl font-bold text-velvet-burgundy">{businesses.length}</p>
        </div>
      </div>

      <div className="card-velvet p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Filter className="h-4 w-4 text-velvet-burgundy" />
          <span className="text-sm font-medium text-gray-600">Filter by bookings</span>
          <div className="flex flex-wrap gap-2">
            {BOOKING_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBookingFilter(f.id)}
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

        <div className="space-y-3">
          {loading && <p className="text-gray-400">Loading...</p>}
          {!loading && filtered.length === 0 && (
            <p className="rounded-xl bg-velvet-cream p-6 text-center text-gray-500">
              {businesses.length === 0 ? 'All businesses verified.' : 'No businesses match this booking filter.'}
            </p>
          )}
          {filtered.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-velvet-cream p-4">
              <div className="min-w-0">
                <p className="font-medium">{b.business_name}</p>
                <p className="text-sm capitalize text-gray-500">
                  {b.business_type}
                  {b.owner_name ? ` · ${b.owner_name}` : ''}
                  {b.city ? ` · ${b.city}` : ''}
                </p>
                <p className="mt-1 text-xs text-gray-400">
                  {b.owner_email || 'No email'} · Submitted {formatDate(b.created_at)}
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs">
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-800">
                    Pending bookings: {b.pending_bookings || 0}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-medium text-emerald-800">
                    Accepted bookings: {b.accepted_bookings || 0}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 font-medium text-gray-600">
                    Venues: {b.venue_count || 0}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={actingId === b.id}
                  onClick={() => verify(b.id, true)}
                  className="rounded-lg bg-velvet-sage px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={actingId === b.id}
                  onClick={() => verify(b.id, false)}
                  className="rounded-lg bg-red-100 px-3 py-1.5 text-xs font-medium text-red-600 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
