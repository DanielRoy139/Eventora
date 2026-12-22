import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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

export default function AdminPendingVerifications() {
  const { toastSuccess, toastError } = useToast()
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)
  const [actingId, setActingId] = useState(null)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true)
    setError('')
    api.getPendingVerifications()
      .then((data) => setPending(data.businesses || []))
      .catch((err) => {
        setPending([])
        setError(err.message || 'Could not load pending verifications')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const verify = async (id, approved) => {
    setActingId(id)
    try {
      await api.verifyBusiness(id, approved)
      toastSuccess(
        approved ? 'Business approved' : 'Business rejected',
        approved ? 'Verified badge is now available for this business.' : 'Request removed from pending list.'
      )
      load()
    } catch (err) {
      toastError('Action failed', err.message || 'Could not update verification')
    } finally {
      setActingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">Pending Verifications</h2>
          <p className="text-sm text-gray-500">
            Business owners waiting for approval · {pending.length} waiting
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin" className="btn-secondary text-sm">Back to Overview</Link>
          <button type="button" onClick={load} className="btn-ghost text-sm" disabled={loading}>
            Refresh
          </button>
        </div>
      </div>

      {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}

      <div className="card-velvet p-6">
        {loading && <p className="text-sm text-gray-400">Loading...</p>}
        {!loading && !error && pending.length === 0 && (
          <p className="rounded-xl bg-velvet-cream p-6 text-center text-gray-500">
            No pending verification requests.
          </p>
        )}
        <div className="space-y-3">
          {pending.map((business) => (
            <div key={business.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-velvet-cream p-4">
              <div className="min-w-0">
                <p className="font-medium text-velvet-charcoal">{business.business_name}</p>
                <p className="text-sm capitalize text-gray-500">
                  {business.business_type}
                  {business.owner_name ? ` · ${business.owner_name}` : ''}
                  {business.city ? ` · ${business.city}` : ''}
                </p>
                <p className="mt-0.5 text-xs text-gray-400">
                  Submitted {formatDate(business.created_at)}
                  {business.owner_email ? ` · ${business.owner_email}` : ''}
                  {business.owner_phone ? ` · ${business.owner_phone}` : ''}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={actingId === business.id}
                  onClick={() => verify(business.id, true)}
                  className="min-h-10 rounded-lg bg-velvet-sage px-3 py-2 text-xs font-medium text-white disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  type="button"
                  disabled={actingId === business.id}
                  onClick={() => verify(business.id, false)}
                  className="min-h-10 rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-600 disabled:opacity-50"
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
