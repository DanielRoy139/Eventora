import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Users, Building2, FileCheck, AlertTriangle, BarChart3, RefreshCw } from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'

export default function AdminDashboard() {
  const { toastError } = useToast()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      const nextStats = await api.getAdminStats()
      setStats(nextStats)
    } catch (err) {
      toastError('Could not load admin data', err.message || 'Check that you are logged in as admin.')
      setStats(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const cards = [
    { label: 'Total Users', value: stats?.totalUsers ?? '—', icon: Users, to: '/admin/users' },
    { label: 'Active Businesses', value: stats?.totalBusinesses ?? '—', icon: Building2, to: '/admin/verified-businesses' },
    { label: 'Pending Verification', value: stats?.pendingVerifications ?? '—', icon: FileCheck, to: '/admin/pending-verifications' },
    { label: 'Pending Bookings', value: stats?.pendingBookings ?? stats?.openReports ?? '—', icon: AlertTriangle, to: '/admin/bookings?status=pending' },
  ]

  const analytics = [
    {
      label: 'Active Users',
      value: stats ? `${stats.activeUsers || 0}` : '—',
      pct: stats?.activeUsersPct ?? 0,
    },
    {
      label: 'Booking Conversion',
      value: stats ? `${stats.bookingConversion || 0}%` : '—',
      pct: stats?.bookingConversion ?? 0,
    },
    {
      label: 'Verified Businesses',
      value: stats ? `${stats.verifiedBusinessesPct || 0}%` : '—',
      pct: stats?.verifiedBusinessesPct ?? 0,
    },
  ]

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-500">
          Live platform overview from your database
          {stats ? ` · ${stats.totalVenues || 0} venues · ${stats.totalBookings || 0} bookings` : ''}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/venues" className="btn-secondary text-sm">
            View venues
          </Link>
          <button type="button" onClick={load} className="btn-ghost text-sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((s) => (
          <Link
            key={s.label}
            to={s.to}
            className="card-velvet block p-6 transition hover:shadow-velvet focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-velvet-burgundy"
          >
            <s.icon className="h-5 w-5 text-velvet-burgundy" />
            <p className="mt-3 font-display text-2xl font-bold">{loading ? '…' : s.value}</p>
            <p className="text-sm text-gray-500">{s.label}</p>
          </Link>
        ))}
      </div>

      <div>
        <div className="card-velvet p-6">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-velvet-burgundy" />
            <h2 className="font-display text-lg font-semibold">Platform Analytics</h2>
          </div>
          <div className="mt-6 space-y-4">
            {analytics.map((item) => (
              <div key={item.label}>
                <div className="flex justify-between text-sm">
                  <span>{item.label}</span>
                  <span className="font-medium">{loading ? '…' : item.value}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-velvet-burgundy transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, item.pct))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {stats && (
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-velvet-gold/15 pt-4 text-sm">
              <div className="rounded-xl bg-velvet-cream p-3">
                <p className="text-xs text-gray-500">Customers</p>
                <p className="font-semibold text-velvet-charcoal">{stats.totalCustomers ?? 0}</p>
              </div>
              <div className="rounded-xl bg-velvet-cream p-3">
                <p className="text-xs text-gray-500">Business owners</p>
                <p className="font-semibold text-velvet-charcoal">{stats.totalBusinessOwners ?? 0}</p>
              </div>
              <div className="rounded-xl bg-velvet-cream p-3">
                <p className="text-xs text-gray-500">Accepted bookings</p>
                <p className="font-semibold text-velvet-sage">{stats.acceptedBookings ?? 0}</p>
              </div>
              <div className="rounded-xl bg-velvet-cream p-3">
                <p className="text-xs text-gray-500">Verified businesses</p>
                <p className="font-semibold text-velvet-burgundy">{stats.verifiedBusinesses ?? 0}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
