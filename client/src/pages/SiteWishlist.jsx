import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Heart, Trash2, MapPin } from 'lucide-react'
import { api } from '../services/api'
import { formatPriceRange } from '../utils/format'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function SiteWishlist() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toastInfo, toastError } = useToast()
  const [venues, setVenues] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingId, setRemovingId] = useState(null)

  const load = () => {
    setLoading(true)
    setError('')
    api.getWishlist()
      .then((d) => setVenues(d.wishlist || []))
      .catch((err) => {
        setVenues([])
        setError(err.message || 'Please login as a customer to view your wishlist.')
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (!user) {
      setLoading(false)
      setError('Please login as a customer to view your wishlist.')
      return
    }
    load()
  }, [user])

  const remove = async (venueId) => {
    setRemovingId(venueId)
    const hall = venues.find((v) => v.id === venueId)
    try {
      await api.toggleWishlist(venueId)
      setVenues((prev) => prev.filter((v) => v.id !== venueId))
      toastInfo('Removed from Wishlist', `${hall?.name || 'Hall'} was removed from your wishlist.`)
    } catch (err) {
      setError(err.message || 'Could not remove from wishlist')
      toastError('Remove failed', err.message || 'Could not remove from wishlist')
    } finally {
      setRemovingId(null)
    }
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 text-center lg:px-8">
        <Heart className="mx-auto h-10 w-10 text-velvet-burgundy/40" />
        <h1 className="mt-4 font-display text-2xl font-semibold">Wishlist</h1>
        <p className="mt-2 text-gray-500">Login as a customer to save and view halls.</p>
        <button type="button" onClick={() => navigate('/login')} className="btn-primary mt-6 text-sm">
          Login
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-velvet-burgundy">
            <ArrowLeft className="h-4 w-4" /> Back to site
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold text-velvet-charcoal">My Wishlist</h1>
          <p className="mt-1 text-sm text-gray-500">
            {venues.length > 0
              ? `${venues.length} saved hall${venues.length === 1 ? '' : 's'}`
              : 'Halls you save with the heart icon'}
          </p>
        </div>
        <button type="button" onClick={load} className="btn-secondary text-sm">
          Refresh
        </button>
      </div>

      {error && <div className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</div>}

      {loading && <p className="text-center text-gray-400">Loading wishlist...</p>}

      {!loading && venues.length === 0 && (
        <div className="card-velvet p-12 text-center">
          <Heart className="mx-auto h-10 w-10 text-gray-300" />
          <p className="mt-3 text-gray-500">No saved venues yet.</p>
          <p className="mt-1 text-sm text-gray-400">Open any hall and tap the heart to save it here.</p>
          <Link to="/venues" className="btn-primary mt-4 inline-flex text-sm">Browse Venues</Link>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {venues.map((v) => (
          <article key={v.id} className="card-velvet overflow-hidden">
            <Link to={`/venues/${v.id}`}>
              <img
                src={v.image_url || v.image}
                alt={v.name}
                className="h-44 w-full object-cover"
              />
            </Link>
            <div className="p-4">
              <Link to={`/venues/${v.id}`} className="font-display text-lg font-semibold text-velvet-charcoal hover:text-velvet-burgundy">
                {v.name}
              </Link>
              <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
                <MapPin className="h-3.5 w-3.5" />
                {[v.area, v.city].filter(Boolean).join(', ') || 'Karachi'}
              </p>
              <p className="mt-2 text-sm font-semibold text-velvet-burgundy">
                {formatPriceRange(v.price_min || v.priceMin, v.price_max || v.priceMax)}
              </p>
              <div className="mt-4 flex items-center justify-between gap-2">
                <Link to={`/venues/${v.id}`} className="text-sm font-medium text-velvet-burgundy hover:underline">
                  View Hall →
                </Link>
                <button
                  type="button"
                  disabled={removingId === v.id}
                  onClick={() => remove(v.id)}
                  className="inline-flex items-center gap-1 text-sm text-red-600 hover:underline disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {removingId === v.id ? 'Removing...' : 'Remove'}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
