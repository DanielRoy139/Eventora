import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, Heart, ArrowRight, CheckCircle2, XCircle, Clock } from 'lucide-react'
import { api } from '../../services/api'
import { BookingCard } from '../../components/BookingStatus'
import DashboardStatusAlerts from '../../components/DashboardStatusAlerts'

const checklist = [
  { task: 'Venue Selection', done: true },
  { task: 'Catering Confirmation', done: false },
  { task: 'Decoration Selection', done: false },
  { task: 'Photography Booking', done: false },
  { task: 'Guest List', done: false },
]

export default function CustomerDashboard() {
  const [bookings, setBookings] = useState([])
  const [wishlistCount, setWishlistCount] = useState(0)
  const [notifCount, setNotifCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.getBookings().then((d) => setBookings(d.bookings || [])).catch(() => setBookings([])),
      api.getWishlist().then((d) => setWishlistCount((d.wishlist || []).length)).catch(() => {}),
      api.getNotifications().then((d) => setNotifCount((d.notifications || []).filter((n) => !n.read).length)).catch(() => {}),
    ]).finally(() => setLoading(false))
  }, [])

  const stats = useMemo(() => {
    const pending = bookings.filter((b) => ['pending', 'under_review', 'contacted', 'visit_scheduled'].includes(b.status)).length
    const accepted = bookings.filter((b) => b.status === 'accepted').length
    const rejected = bookings.filter((b) => b.status === 'rejected').length
    return { pending, accepted, rejected, total: bookings.length }
  }, [bookings])

  const recent = bookings.slice(0, 5)

  return (
    <div className="space-y-8">
      <DashboardStatusAlerts role="customer" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card-velvet p-5">
          <p className="flex items-center gap-2 text-sm text-gray-500"><Clock className="h-4 w-4" /> Pending / In Progress</p>
          <p className="mt-1 font-display text-3xl font-bold text-velvet-burgundy">{stats.pending}</p>
        </div>
        <div className="card-velvet p-5">
          <p className="flex items-center gap-2 text-sm text-gray-500"><CheckCircle2 className="h-4 w-4" /> Accepted</p>
          <p className="mt-1 font-display text-3xl font-bold text-velvet-sage">{stats.accepted}</p>
        </div>
        <div className="card-velvet p-5">
          <p className="flex items-center gap-2 text-sm text-gray-500"><XCircle className="h-4 w-4" /> Rejected</p>
          <p className="mt-1 font-display text-3xl font-bold text-red-600">{stats.rejected}</p>
        </div>
        <div className="card-velvet p-5">
          <p className="flex items-center gap-2 text-sm text-gray-500"><Heart className="h-4 w-4" /> Wishlist / Alerts</p>
          <p className="mt-1 font-display text-3xl font-bold text-velvet-gold">{wishlistCount} / {notifCount}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-velvet p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">My Bookings</h2>
              <p className="text-sm text-gray-500">Venue and catering requests, with owner response status</p>
            </div>
            <Calendar className="h-5 w-5 text-velvet-burgundy" />
          </div>

          <div className="mt-4 space-y-3">
            {loading && <p className="text-sm text-gray-400">Loading bookings...</p>}
            {!loading && recent.length === 0 && (
              <div className="rounded-xl bg-velvet-cream p-6 text-center">
                <p className="text-gray-500">You haven’t booked a venue or catering yet.</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Link to="/venues" className="btn-primary inline-flex text-sm">Browse Venues</Link>
                  <Link to="/catering" className="btn-secondary inline-flex text-sm">Book Catering</Link>
                </div>
              </div>
            )}
            {recent.map((b) => (
              <BookingCard key={b.id} booking={b} />
            ))}
          </div>

          {bookings.length > 0 && (
            <Link to="/dashboard/bookings" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-velvet-burgundy hover:underline">
              View all bookings <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        <div className="card-velvet p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Event Checklist</h2>
            <CheckCircle2 className="h-5 w-5 text-velvet-sage" />
          </div>
          <div className="mt-4 space-y-2">
            {checklist.map((item) => (
              <label key={item.task} className="flex items-center gap-3 rounded-lg p-2 hover:bg-velvet-cream">
                <input type="checkbox" defaultChecked={item.done} className="rounded text-velvet-burgundy focus:ring-velvet-burgundy" />
                <span className={item.done ? 'text-gray-400 line-through' : ''}>{item.task}</span>
              </label>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-velvet-gold/20 bg-velvet-cream/50 p-4 text-sm text-gray-600">
            <p className="font-medium text-velvet-charcoal">Booking status guide</p>
            <ul className="mt-2 space-y-1 text-xs">
              <li><strong>Pending</strong> — waiting for venue owner</li>
              <li><strong>Contacted / Visit Scheduled</strong> — owner is reviewing</li>
              <li><strong>Accepted</strong> — your booking is confirmed</li>
              <li><strong>Rejected</strong> — request was declined</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="card-velvet flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h3 className="font-display text-lg font-semibold">Continue Planning</h3>
          <p className="text-sm text-gray-500">Browse venues or track booking status</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/venues" className="btn-primary text-sm">Browse Venues <ArrowRight className="h-4 w-4" /></Link>
          <Link to="/dashboard/bookings" className="btn-secondary text-sm">My Bookings</Link>
        </div>
      </div>
    </div>
  )
}
