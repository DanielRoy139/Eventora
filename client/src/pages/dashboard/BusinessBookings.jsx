import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { BookingStatusBadge, bookingDisplayName, formatBookingDate } from '../../components/BookingStatus'
import { formatPrice } from '../../utils/format'

export default function BusinessBookings() {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true)
    setError('')
    api.getBusinessBookings()
      .then((d) => setBookings(d.bookings || []))
      .catch((err) => {
        setBookings([])
        setError(err.message || 'Could not load booking requests. Login as business@eventora.pk')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const updateStatus = async (id, status) => {
    await api.updateBookingStatus(id, status)
    load()
  }

  return (
    <div className="card-velvet p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Booking Requests Inbox</h2>
          <p className="text-sm text-gray-500">Accept or reject customer venue and catering requests</p>
        </div>
        <button type="button" onClick={load} className="btn-ghost text-sm">Refresh</button>
      </div>

      {error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      <div className="mt-4 space-y-3">
        {loading && <p className="text-gray-400">Loading...</p>}
        {!loading && !error && bookings.length === 0 && (
          <p className="rounded-xl bg-velvet-cream p-6 text-center text-gray-500">No booking requests yet.</p>
        )}
        {bookings.map((b) => (
          <div key={b.id} className="rounded-xl bg-velvet-cream p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium">{bookingDisplayName(b)}</p>
                <p className="text-sm text-gray-500">
                  {b.booking_type === 'catering' ? 'Catering · ' : ''}
                  Customer: {b.customer_name || '—'} · {formatBookingDate(b.event_date)} · {b.time_slot} · {b.guest_count} guests
                </p>
                {b.event_type && <p className="text-xs text-gray-400">Event: {b.event_type}</p>}
                {Number(b.estimated_cost) > 0 && (
                  <p className="mt-1 text-xs font-medium text-velvet-burgundy">
                    {b.booking_type === 'catering' ? (
                      <>Catering {formatPrice(b.estimated_cost)} estimated</>
                    ) : (
                      <>
                        Venue {formatPrice(b.venue_cost || 0)}
                        {Number(b.addon_cost) > 0 && ` + add-ons ${formatPrice(b.addon_cost)}`}
                        {' = '}{formatPrice(b.estimated_cost)} estimated
                      </>
                    )}
                  </p>
                )}
                {Array.isArray(b.addon_snapshot) && b.addon_snapshot.length > 0 && (
                  <p className="mt-1 text-xs text-gray-500">
                    Add-ons: {b.addon_snapshot.map((addon) => addon.name).join(', ')}
                  </p>
                )}
                <div className="mt-2"><BookingStatusBadge status={b.status} /></div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => updateStatus(b.id, 'contacted')} className="min-h-11 rounded-lg bg-blue-100 px-3 py-2 text-xs font-medium text-blue-800">Contacted</button>
                <button onClick={() => updateStatus(b.id, 'visit_scheduled')} className="min-h-11 rounded-lg bg-purple-100 px-3 py-2 text-xs font-medium text-purple-800">Schedule Visit</button>
                <button onClick={() => updateStatus(b.id, 'accepted')} className="min-h-11 rounded-lg bg-emerald-100 px-3 py-2 text-xs font-medium text-emerald-800">Accept</button>
                <button onClick={() => updateStatus(b.id, 'rejected')} className="min-h-11 rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-700">Reject</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
