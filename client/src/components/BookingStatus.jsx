import { Link } from 'react-router-dom'
import { formatPrice } from '../utils/format'

const STATUS_STYLES = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  under_review: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  contacted: 'bg-blue-100 text-blue-800 border-blue-200',
  visit_scheduled: 'bg-purple-100 text-purple-800 border-purple-200',
  accepted: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  rejected: 'bg-red-100 text-red-700 border-red-200',
  completed: 'bg-gray-100 text-gray-700 border-gray-200',
  cancelled: 'bg-gray-100 text-gray-500 border-gray-200',
}

const STATUS_LABELS = {
  pending: 'Pending',
  under_review: 'Under Review',
  contacted: 'Contacted',
  visit_scheduled: 'Visit Scheduled',
  accepted: 'Accepted',
  rejected: 'Rejected',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export function formatBookingStatus(status) {
  return STATUS_LABELS[status] || status?.replace(/_/g, ' ') || 'Pending'
}

export function BookingStatusBadge({ status }) {
  const key = status || 'pending'
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize ${STATUS_STYLES[key] || STATUS_STYLES.pending}`}>
      {formatBookingStatus(key)}
    </span>
  )
}

export function BookingCard({ booking, showVenueLink = true }) {
  const venueName = booking.venue_name || `Venue #${booking.venue_id}`
  const date = booking.event_date ? String(booking.event_date).slice(0, 10) : '—'
  const slot = booking.time_slot?.replace(/_/g, ' ') || '—'

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-velvet-cream p-4">
      <div className="min-w-0 flex-1">
        {showVenueLink && booking.venue_id ? (
          <Link to={`/venues/${booking.venue_id}`} className="font-medium text-velvet-charcoal hover:text-velvet-burgundy">
            {venueName}
          </Link>
        ) : (
          <p className="font-medium">{venueName}</p>
        )}
        <p className="mt-0.5 text-sm text-gray-500">
          {date} · {slot} · {booking.guest_count || '—'} guests
          {booking.event_type ? ` · ${booking.event_type}` : ''}
        </p>
        {Number(booking.estimated_cost) > 0 && (
          <p className="mt-1 text-xs font-medium text-velvet-burgundy">
            Venue {formatPrice(booking.venue_cost || 0)}
            {Number(booking.addon_cost) > 0 && ` + add-ons ${formatPrice(booking.addon_cost)}`}
            {' = '}{formatPrice(booking.estimated_cost)} estimated
          </p>
        )}
        {Array.isArray(booking.addon_snapshot) && booking.addon_snapshot.length > 0 && (
          <p className="mt-1 text-xs text-gray-500">
            Add-ons: {booking.addon_snapshot.map((addon) => addon.name).join(', ')}
          </p>
        )}
        {booking.notes && <p className="mt-1 text-xs text-gray-400 line-clamp-1">{booking.notes}</p>}
      </div>
      <BookingStatusBadge status={booking.status} />
    </div>
  )
}
