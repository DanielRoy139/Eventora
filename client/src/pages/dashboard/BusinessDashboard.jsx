import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Building2, Calendar, Clock, MapPin, Star, TrendingUp } from 'lucide-react'
import { api } from '../../services/api'
import { BookingStatusBadge, bookingDisplayName, formatBookingDate } from '../../components/BookingStatus'
import DashboardStatusAlerts from '../../components/DashboardStatusAlerts'

export default function BusinessDashboard() {
  const [venues, setVenues] = useState([])
  const [bookings, setBookings] = useState([])
  const [business, setBusiness] = useState(null)
  const [loading, setLoading] = useState(true)
  const isApproved = business?.verified === true || business?.verification_status === 'approved'

  useEffect(() => {
    Promise.all([
      api.getBusinessDashboard()
        .then((d) => {
          setVenues(d.venues || [])
          setBusiness(d.business || null)
        })
        .catch(() => {
          setVenues([])
          setBusiness(null)
        }),
      api.getBusinessBookings().then((d) => setBookings(d.bookings || [])).catch(() => setBookings([])),
    ]).finally(() => setLoading(false))
  }, [])

  const pending = bookings.filter((b) => ['pending', 'under_review', 'contacted', 'visit_scheduled'].includes(b.status)).length
  const accepted = bookings.filter((b) => b.status === 'accepted').length
  const withLocation = venues.filter((v) => v.latitude && v.longitude).length

  const stats = [
    { label: 'My Halls', value: venues.length, icon: Building2, to: '/business/listings' },
    { label: 'Pending Requests', value: pending, icon: Calendar, to: '/business/bookings' },
    { label: 'Accepted', value: accepted, icon: Star, to: '/business/bookings' },
    { label: 'Mapped Locations', value: withLocation, icon: MapPin, to: '/business/listings' },
  ]

  const recent = bookings.slice(0, 5)

  return (
    <div className="space-y-8">
      <DashboardStatusAlerts role="business" />

      {!loading && !isApproved && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Your business is pending admin approval. Venue listing stays locked until an admin approves your account.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} to={s.to} className="card-velvet p-6 transition hover:shadow-velvet">
            <div className="flex items-center justify-between">
              <s.icon className="h-5 w-5 text-velvet-burgundy" />
              <TrendingUp className="h-4 w-4 text-velvet-sage" />
            </div>
            <p className="mt-3 font-display text-2xl font-bold">{loading ? '—' : s.value}</p>
            <p className="text-sm text-gray-500">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link to="/business/availability" className="card-velvet flex items-start gap-4 p-6 hover:shadow-velvet">
          <div className="rounded-xl bg-velvet-burgundy/10 p-3">
            <Clock className="h-6 w-6 text-velvet-burgundy" />
          </div>
          <div>
            <h3 className="font-display font-semibold">Set Availability Calendar</h3>
            <p className="mt-1 text-sm text-gray-500">
              Mark Morning / Lunch / Night as Available, Booked, or Blocked for each hall.
            </p>
          </div>
        </Link>
        <Link to="/business/listings" className="card-velvet flex items-start gap-4 p-6 hover:shadow-velvet">
          <div className="rounded-xl bg-velvet-burgundy/10 p-3">
            <MapPin className="h-6 w-6 text-velvet-burgundy" />
          </div>
          <div>
            <h3 className="font-display font-semibold">Add Hall Location</h3>
            <p className="mt-1 text-sm text-gray-500">
              Set address + map coordinates in My Listings — shown on the public hall detail page.
            </p>
          </div>
        </Link>
      </div>

      <div className="card-velvet p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Recent Booking Requests</h2>
          <Link to="/business/bookings" className="text-sm text-velvet-burgundy hover:underline">View all</Link>
        </div>
        <div className="mt-4">
          {loading && <p className="text-sm text-gray-400">Loading...</p>}
          {!loading && recent.length === 0 && (
            <p className="rounded-xl bg-velvet-cream p-6 text-center text-gray-500">No booking requests yet.</p>
          )}
          {recent.length > 0 && (
            <>
              <div className="space-y-3 md:hidden">
                {recent.map((r) => (
                  <div key={r.id} className="rounded-xl bg-velvet-cream p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium">{r.customer_name || '—'}</p>
                        <p className="mt-1 truncate text-sm text-gray-500">{bookingDisplayName(r)}</p>
                        <p className="mt-1 text-xs text-gray-400">
                          {formatBookingDate(r.event_date)} · {r.guest_count} guests
                        </p>
                      </div>
                      <BookingStatusBadge status={r.status} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-velvet-gold/20 text-left text-gray-500">
                      <th className="pb-3 pr-4">Customer</th>
                      <th className="pb-3 pr-4">Request</th>
                      <th className="pb-3 pr-4">Date</th>
                      <th className="pb-3 pr-4">Guests</th>
                      <th className="pb-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((r) => (
                      <tr key={r.id} className="border-b border-velvet-gold/10">
                        <td className="py-3 pr-4 font-medium">{r.customer_name || '—'}</td>
                        <td className="py-3 pr-4">{bookingDisplayName(r)}</td>
                        <td className="py-3 pr-4">{formatBookingDate(r.event_date)}</td>
                        <td className="py-3 pr-4">{r.guest_count}</td>
                        <td className="py-3"><BookingStatusBadge status={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
