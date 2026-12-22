import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Calendar, Users, X } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { formatPrice } from '../utils/format'

const TIME_SLOTS = [
  { id: 'morning', label: 'Morning' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'night', label: 'Night' },
]

const EVENT_TYPES = ['Wedding', 'Mehndi', 'Barat', 'Walima', 'Engagement', 'Birthday', 'Corporate', 'Seminar']

function todayIso() {
  const d = new Date()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

export default function CateringBookingForm({ booking, onClose, onSuccess }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const minGuests = Number(booking?.minGuests) || 50
  const [form, setForm] = useState({
    eventDate: '',
    timeSlot: '',
    guestCount: String(Math.max(Number(booking?.guestCount) || minGuests, minGuests)),
    eventType: 'Wedding',
    name: user?.name || '',
    phone: user?.phone || '',
    email: user?.email || '',
    notes: '',
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  const guests = Number(form.guestCount) || 0
  const perHead = Number(booking?.perHead) || 0
  const total = perHead * guests

  const summary = useMemo(() => {
    if (!booking) return ''
    if (booking.mode === 'custom') {
      return `${booking.items?.length || 0} custom dishes`
    }
    return booking.packageName
  }, [booking])

  if (!booking) return null

  const submit = async (e) => {
    e.preventDefault()
    setError('')

    if (!user) {
      navigate('/login', { state: { from: '/catering' } })
      return
    }
    if (user.role !== 'customer') {
      setError('Please login with a customer account to book catering.')
      return
    }
    if (!form.eventDate) {
      setError('Please select an event date.')
      return
    }
    if (!form.timeSlot) {
      setError('Please select a time slot.')
      return
    }
    if (!guests || guests < minGuests) {
      setError(`Please enter at least ${minGuests} guests.`)
      return
    }

    setSubmitting(true)
    try {
      const notes = [
        form.notes,
        form.name && `Contact: ${form.name}`,
        form.phone && `Phone: ${form.phone}`,
        form.email && `Email: ${form.email}`,
      ].filter(Boolean).join(' | ')

      const payload = {
        eventDate: form.eventDate,
        timeSlot: form.timeSlot,
        guestCount: guests,
        eventType: form.eventType,
        notes,
      }
      if (booking.mode === 'custom') {
        payload.customItems = (booking.items || []).map((item) => ({
          packageId: item.packageId,
          dish: item.dish,
        }))
      } else {
        payload.packageId = booking.packageId
      }

      const res = await api.bookCatering(payload)
      setSent(true)
      onSuccess?.(res)
    } catch (err) {
      setError(err.message || 'Could not submit catering booking.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-velvet-charcoal/50 p-0 sm:items-center sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-velvet sm:rounded-3xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-velvet-gold">Book catering</p>
            <h2 className="mt-1 font-display text-xl font-semibold text-velvet-charcoal">
              {booking.mode === 'custom' ? 'Custom catering menu' : booking.packageName}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {booking.caterer ? `${booking.caterer} · ` : ''}
              {summary}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-velvet-cream hover:text-velvet-charcoal"
            aria-label="Close booking form"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {sent ? (
          <div className="mt-6 rounded-2xl bg-velvet-cream p-5 text-center">
            <p className="font-medium text-velvet-charcoal">Catering request submitted.</p>
            <p className="mt-1 text-sm text-gray-500">
              Status is Pending until the caterer accepts or rejects it.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Link to="/dashboard/bookings" className="btn-primary text-sm">View My Bookings</Link>
              <button type="button" onClick={onClose} className="btn-secondary text-sm">Close</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-5 space-y-3">
            <div className="rounded-2xl bg-velvet-cream p-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Per head</span>
                <span className="font-semibold text-velvet-burgundy">{formatPrice(perHead)}</span>
              </div>
              <div className="mt-1 flex justify-between gap-3">
                <span className="text-gray-500">Estimated total</span>
                <span className="font-display text-lg font-bold text-velvet-burgundy">{formatPrice(total)}</span>
              </div>
              {booking.mode === 'custom' && (booking.items || []).length > 0 && (
                <p className="mt-2 text-xs text-gray-500">
                  {(booking.items || []).map((item) => item.dish).join(', ')}
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Event Date</label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="date"
                    min={todayIso()}
                    className="input-velvet pl-10"
                    value={form.eventDate}
                    onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Time Slot</label>
                <select
                  className="input-velvet"
                  value={form.timeSlot}
                  onChange={(e) => setForm({ ...form, timeSlot: e.target.value })}
                  required
                >
                  <option value="" disabled hidden>Select slot</option>
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot.id} value={slot.id}>{slot.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Guests</label>
                <div className="relative">
                  <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    type="number"
                    min={minGuests}
                    className="input-velvet pl-10"
                    value={form.guestCount}
                    onChange={(e) => setForm({ ...form, guestCount: e.target.value })}
                    required
                  />
                </div>
                <p className="mt-1 text-xs text-gray-400">Minimum {minGuests} guests</p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Event Type</label>
                <select
                  className="input-velvet"
                  value={form.eventType}
                  onChange={(e) => setForm({ ...form, eventType: e.target.value })}
                >
                  {EVENT_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Full Name</label>
              <input
                className="input-velvet"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Phone</label>
                <input
                  className="input-velvet"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Email</label>
                <input
                  type="email"
                  className="input-velvet"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Notes</label>
              <textarea
                className="input-velvet min-h-[80px]"
                placeholder="Venue name, timing, or special dish requests"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Submitting...' : 'Send Catering Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
