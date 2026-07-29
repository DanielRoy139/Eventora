import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart, Trash2, MapPin } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { formatPriceRange } from '../utils/format'
import { useToast } from '../context/ToastContext'

export default function WishlistDropdown() {
  const { user } = useAuth()
  const { toastInfo, toastError } = useToast()
  const [open, setOpen] = useState(false)
  const [venues, setVenues] = useState([])
  const [loading, setLoading] = useState(false)
  const [removingId, setRemovingId] = useState(null)
  const panelRef = useRef(null)

  const preview = venues.slice(0, 5)

  const load = () => {
    if (!user || user.role !== 'customer') return
    setLoading(true)
    api.getWishlist()
      .then((d) => setVenues(d.wishlist || []))
      .catch(() => setVenues([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [user])

  useEffect(() => {
    if (!open) return undefined
    load()
    const onClick = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const remove = async (venueId, e) => {
    e.preventDefault()
    e.stopPropagation()
    setRemovingId(venueId)
    const hall = venues.find((v) => v.id === venueId)
    try {
      await api.toggleWishlist(venueId)
      setVenues((prev) => prev.filter((v) => v.id !== venueId))
      toastInfo('Removed from Wishlist', `${hall?.name || 'Hall'} was removed from your wishlist.`)
    } catch (err) {
      toastError('Remove failed', err.message || 'Could not remove hall')
    } finally {
      setRemovingId(null)
    }
  }

  if (!user || user.role !== 'customer') return null

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-lg p-2 text-velvet-charcoal transition-colors hover:bg-velvet-burgundy/5 hover:text-velvet-burgundy"
        title="Wishlist"
        aria-label="Wishlist"
        aria-expanded={open}
      >
        <Heart className={`h-[18px] w-[18px] ${venues.length > 0 ? 'fill-velvet-burgundy text-velvet-burgundy' : ''}`} />
        {venues.length > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-velvet-burgundy px-1 text-[10px] font-semibold text-white">
            {venues.length > 9 ? '9+' : venues.length}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-[min(100vw-1.5rem,22rem)] overflow-hidden rounded-2xl border border-velvet-gold/25 bg-white shadow-velvet animate-toast-in">
          <div className="flex items-center justify-between border-b border-velvet-gold/15 px-4 py-3">
            <div>
              <p className="font-display text-sm font-semibold text-velvet-charcoal">Wishlist</p>
              <p className="text-[11px] text-gray-400">
                {venues.length > 0
                  ? `${venues.length} saved hall${venues.length === 1 ? '' : 's'}`
                  : 'No halls saved yet'}
              </p>
            </div>
            <Heart className="h-4 w-4 fill-velvet-burgundy/30 text-velvet-burgundy/50" />
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && (
              <p className="px-4 py-6 text-center text-sm text-gray-400">Loading...</p>
            )}
            {!loading && preview.length === 0 && (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-gray-500">No saved venues yet.</p>
                <Link
                  to="/venues"
                  onClick={() => setOpen(false)}
                  className="mt-2 inline-block text-xs font-medium text-velvet-burgundy hover:underline"
                >
                  Browse venues
                </Link>
              </div>
            )}
            {!loading &&
              preview.map((v) => (
                <div
                  key={v.id}
                  className="flex gap-3 border-b border-velvet-gold/10 px-3 py-3 transition-colors hover:bg-velvet-cream"
                >
                  <Link to={`/venues/${v.id}`} onClick={() => setOpen(false)} className="shrink-0">
                    <img
                      src={v.image_url || v.image}
                      alt={v.name}
                      className="h-14 w-16 rounded-lg object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/venues/${v.id}`}
                      onClick={() => setOpen(false)}
                      className="block truncate text-sm font-semibold text-velvet-charcoal hover:text-velvet-burgundy"
                    >
                      {v.name}
                    </Link>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-gray-500">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {[v.area, v.city].filter(Boolean).join(', ') || 'Karachi'}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-velvet-burgundy">
                      {formatPriceRange(v.price_min || v.priceMin, v.price_max || v.priceMax)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={removingId === v.id}
                    onClick={(e) => remove(v.id, e)}
                    className="self-start rounded-lg p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    title="Remove"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
          </div>

          <div className="border-t border-velvet-gold/15 bg-velvet-cream/60 p-2">
            <Link
              to="/wishlist"
              onClick={() => setOpen(false)}
              className="flex w-full items-center justify-center rounded-xl bg-velvet-burgundy px-3 py-2.5 text-sm font-medium text-white transition hover:bg-velvet-burgundy-dark"
            >
              See all wishlist
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
