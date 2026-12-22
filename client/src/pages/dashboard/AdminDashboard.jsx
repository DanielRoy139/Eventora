import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Users, Building2, FileCheck, AlertTriangle, BarChart3, RefreshCw } from 'lucide-react'
import { api } from '../../services/api'
import { useToast } from '../../context/ToastContext'

function formatDate(value) {
  if (!value) return ''
  try {
    return new Date(value).toLocaleDateString()
  } catch {
    return String(value).slice(0, 10)
  }
}

export default function AdminDashboard() {
  const location = useLocation()
  const { toastSuccess, toastError } = useToast()
  const [stats, setStats] = useState(null)
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)
  const [actingId, setActingId] = useState(null)

  const load = async () => {
    setLoading(true)
    try {
      const [s, p] = await Promise.all([
        api.getAdminStats(),
        api.getPendingVerifications(),
      ])
      setStats(s)
      setPending(p.businesses || [])
    } catch (err) {
      toastError('Could not load admin data', err.message || 'Check that you are logged in as admin.')
      setStats(null)
      setPending([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  useEffect(() => {
    if (loading || location.hash !== '#pending-verifications') return
    document.getElementById('pending-verifications')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [loading, location.hash])

  const verify = async (id, approved) => {
    setActingId(id)
    try {
      await api.verifyBusiness(id, approved)
      toastSuccess(
        approved ? 'Business approved' : 'Business rejected',
        approved ? 'Verified badge is now available for this business.' : 'Request removed from pending list.'
      )
      await load()
    } catch (err) {
      toastError('Action failed', err.message || 'Could not update verification')
    } finally {
      setActingId(null)
    }
  }

  const cards = [
    { label: 'Total Users', value: stats?.totalUsers ?? '—', icon: Users, to: '/admin/users' },
    { label: 'Active Businesses', value: stats?.totalBusinesses ?? '—', icon: Building2, to: '/admin/verified-businesses' },
    { label: 'Pending Verification', value: stats?.pendingVerifications ?? pending.length ?? '—', icon: FileCheck, to: '/admin#pending-verifications' },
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

      <div className="grid gap-6 lg:grid-cols-2">
        <div id="pending-verifications" className="card-velvet scroll-mt-24 p-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold">Pending Verifications</h2>
              <p className="text-sm text-gray-500">Business owners waiting for approval</p>
            </div>
            <span className="text-xs text-gray-400">{pending.length} waiting</span>
          </div>

          <div className="mt-4 space-y-3">
            {loading && <p className="text-sm text-gray-400">Loading...</p>}
            {!loading && pending.length === 0 && (
              <p className="rounded-xl bg-velvet-cream p-6 text-center text-gray-500">
                No pending verification requests.
              </p>
            )}
            {pending.slice(0, 6).map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-velvet-cream p-4">
                <div className="min-w-0">
                  <p className="font-medium text-velvet-charcoal">{b.business_name}</p>
                  <p className="text-sm capitalize text-gray-500">
                    {b.business_type}
                    {b.owner_name ? ` · ${b.owner_name}` : ''}
                    {b.city ? ` · ${b.city}` : ''}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-400">
                    Submitted {formatDate(b.created_at)}
                    {b.owner_email ? ` · ${b.owner_email}` : ''}
                  </p>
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
