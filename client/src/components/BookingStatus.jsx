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

export function formatBookingDate(value) {
  if (!value) return '—'
  const raw = String(value)
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return raw.slice(0, 10)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function formatTimeSlot(value) {
  if (!value) return '—'
  const slot = String(value).replace(/_/g, ' ')
  return slot.charAt(0).toUpperCase() + slot.slice(1)
}

function DetailRow({ label, value }) {
  if (value == null || value === '') return null
  return (
    <p className="text-sm text-gray-600">
      <span className="font-medium text-velvet-charcoal">{label}:</span> {value}
    </p>
  )
}

export function BookingDetails({ booking, showCustomer = false, showBusiness = false }) {
  const isCatering = booking?.booking_type === 'catering'
  const snapshot = booking?.catering_snapshot && typeof booking.catering_snapshot === 'object'
    ? booking.catering_snapshot
    : {}
  const addons = Array.isArray(booking?.addon_snapshot) ? booking.addon_snapshot : []
  const dishes = Array.isArray(snapshot.dishes) ? snapshot.dishes : []

  let costLabel = null
  if (Number(booking?.estimated_cost) > 0) {
    if (isCatering) {
      costLabel = `${formatPrice(booking.estimated_cost)} estimated`
    } else {
      const parts = [`Venue ${formatPrice(booking.venue_cost || 0)}`]
      if (Number(booking.addon_cost) > 0) parts.push(`add-ons ${formatPrice(booking.addon_cost)}`)
      costLabel = `${parts.join(' + ')} = ${formatPrice(booking.estimated_cost)} estimated`
    }
  }

  return (
    <div className="mt-2 space-y-1">
      <DetailRow label="Booking type" value={isCatering ? 'Catering' : 'Venue'} />
      {showBusiness && <DetailRow label="Business" value={booking.business_name || booking.caterer_name} />}
      {showCustomer && <DetailRow label="Customer" value={booking.customer_name || '—'} />}
      <DetailRow label="Event date" value={formatBookingDate(booking.event_date)} />
      <DetailRow label="Time slot" value={formatTimeSlot(booking.time_slot)} />
      <DetailRow label="Guests" value={booking.guest_count || '—'} />
      <DetailRow label="Event type" value={booking.event_type} />
      {costLabel && <DetailRow label="Estimated cost" value={costLabel} />}
      {isCatering && dishes.length > 0 && (
        <DetailRow
          label="Menu"
          value={`${dishes.slice(0, 6).join(', ')}${dishes.length > 6 ? ` +${dishes.length - 6} more` : ''}`}
        />
      )}
      {addons.length > 0 && (
        <DetailRow label="Add-ons" value={addons.map((addon) => addon.name).join(', ')} />
      )}
      {booking.notes && <DetailRow label="Notes" value={booking.notes} />}
    </div>
  )
}

export function BookingStatusBadge({ status }) {
  const key = status || 'pending'
  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold capitalize ${STATUS_STYLES[key] || STATUS_STYLES.pending}`}>
      {formatBookingStatus(key)}
    </span>
  )
}

export function bookingDisplayName(booking) {
  if (booking?.booking_type === 'catering') {
    const snapshot = booking.catering_snapshot && typeof booking.catering_snapshot === 'object'
      ? booking.catering_snapshot
      : {}
    return snapshot.label
      || [booking.catering_package_name, booking.caterer_name].filter(Boolean).join(' · ')
      || 'Catering booking'
  }
  return booking?.venue_name || `Venue #${booking?.venue_id}`
}

export function BookingCard({ booking, showVenueLink = true }) {
  const isCatering = booking.booking_type === 'catering'
  const title = bookingDisplayName(booking)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-velvet-cream p-4">
      <div className="min-w-0 flex-1">
        {showVenueLink && booking.venue_id && !isCatering ? (
          <Link to={`/venues/${booking.venue_id}`} className="font-medium text-velvet-charcoal hover:text-velvet-burgundy">
            {title}
          </Link>
        ) : (
          <p className="font-medium">{title}</p>
        )}
        <BookingDetails booking={booking} />
      </div>
      <BookingStatusBadge status={booking.status} />
    </div>
  )
}
