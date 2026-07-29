import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Heart, Trash2, MapPin } from 'lucide-react'
import { api } from '../../services/api'
import { formatPriceRange } from '../../utils/format'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

export default function WishlistPage() {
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
      <div className="card-velvet p-10 text-center">
        <Heart className="mx-auto h-10 w-10 text-velvet-burgundy/40" />
        <h2 className="mt-4 font-display text-lg font-semibold">My Wishlist</h2>
        <p className="mt-2 text-gray-500">Login as a customer to save and view halls.</p>
        <button type="button" onClick={() => navigate('/login')} className="btn-primary mt-4 text-sm">
          Login
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="card-velvet p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">My Wishlist</h2>
            <p className="text-sm text-gray-500">Halls you saved with the heart icon</p>
          </div>
          <button type="button" onClick={load} className="btn-ghost text-sm">Refresh</button>
        </div>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</div>}

      <div className="card-velvet p-6">
        {loading && <p className="text-gray-400">Loading wishlist...</p>}

        {!loading && venues.length === 0 && (
          <div className="py-10 text-center">
            <Heart className="mx-auto h-10 w-10 text-gray-300" />
            <p className="mt-3 text-gray-500">No saved venues yet.</p>
            <p className="mt-1 text-sm text-gray-400">Open any hall and tap the heart to save it here.</p>
            <Link to="/venues" className="btn-primary mt-4 inline-flex text-sm">Browse Venues</Link>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {venues.map((v) => (
            <div key={v.id} className="overflow-hidden rounded-xl border border-velvet-gold/15 bg-velvet-cream">
              <img
                src={v.image_url || v.image}
                alt={v.name}
                className="h-36 w-full object-cover"
              />
              <div className="p-4">
                <p className="font-medium text-velvet-charcoal">{v.name}</p>
                <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                  <MapPin className="h-3.5 w-3.5" />
                  {[v.area, v.city].filter(Boolean).join(', ') || 'Karachi'}
                </p>
                <p className="mt-2 text-sm font-semibold text-velvet-burgundy">
                  {formatPriceRange(v.price_min || v.priceMin, v.price_max || v.priceMax)}
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <Link to={`/venues/${v.id}`} className="text-sm font-medium text-velvet-burgundy hover:underline">
                    View Hall →
                  </Link>
                  <button
                    type="button"
                    disabled={removingId === v.id}
                    onClick={() => remove(v.id)}
                    className="ml-auto inline-flex items-center gap-1 text-sm text-red-600 hover:underline disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {removingId === v.id ? 'Removing...' : 'Remove'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
