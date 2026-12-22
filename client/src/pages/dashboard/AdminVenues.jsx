import { useEffect, useMemo, useState } from 'react'
import { Building2, MapPin, Search } from 'lucide-react'
import { api } from '../../services/api'
import { formatPriceRange } from '../../utils/format'
import { useToast } from '../../context/ToastContext'

export default function AdminVenues() {
  const { toastError } = useToast()
  const [venues, setVenues] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [city, setCity] = useState('')
  const [area, setArea] = useState('')

  useEffect(() => {
    api.getVenues()
      .then((d) => setVenues(d.venues || []))
      .catch((err) => {
        setVenues([])
        toastError('Could not load venues', err.message || 'Admin venues failed to load.')
      })
      .finally(() => setLoading(false))
  }, [])

  const cities = useMemo(
    () => [...new Set(venues.map((v) => v.city).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [venues]
  )

  const areas = useMemo(() => {
    const list = venues
      .filter((v) => !city || (v.city || '').toLowerCase() === city.toLowerCase())
      .map((v) => v.area)
      .filter(Boolean)
    return [...new Set(list)].sort((a, b) => a.localeCompare(b))
  }, [venues, city])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return venues.filter((v) => {
      const matchCity = !city || (v.city || '').toLowerCase() === city.toLowerCase()
      const matchArea = !area || (v.area || '').toLowerCase() === area.toLowerCase()
      const haystack = [
        v.name,
        v.venue_type,
        v.city,
        v.area,
        v.address,
        v.business_name,
      ].join(' ').toLowerCase()
      const matchQuery = !q || haystack.includes(q)
      return matchCity && matchArea && matchQuery
    })
  }, [venues, city, area, query])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-semibold">All Venues</h2>
        <p className="text-sm text-gray-500">
          Platform listings · {loading ? '…' : `${filtered.length} of ${venues.length} shown`}
        </p>
      </div>

      <div className="card-velvet space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className="mb-1.5 block text-sm font-medium text-gray-600">Search</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                className="input-velvet pl-10"
                placeholder="Venue name, type, or address..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-600">Location (City)</label>
            <select
              className="input-velvet"
              value={city}
              onChange={(e) => {
                setCity(e.target.value)
                setArea('')
              }}
            >
              <option value="">All Cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-600">Area</label>
            <select
              className="input-velvet"
              value={area}
              onChange={(e) => setArea(e.target.value)}
            >
              <option value="">All Areas</option>
              {areas.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
        </div>
        {(city || area || query) && (
          <button
            type="button"
            className="text-sm font-medium text-velvet-burgundy hover:underline"
            onClick={() => {
              setQuery('')
              setCity('')
              setArea('')
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {loading && <p className="text-sm text-gray-400">Loading venues...</p>}

      {!loading && filtered.length === 0 && (
        <p className="card-velvet p-8 text-center text-gray-500">No venues match these filters.</p>
      )}

      {!loading && filtered.length > 0 && (
        <>
          <div className="space-y-3 lg:hidden">
            {filtered.map((v) => (
              <article key={v.id} className="card-velvet overflow-hidden">
                {(v.image_url || v.image) && (
                  <img src={v.image_url || v.image} alt="" className="h-36 w-full object-cover" />
                )}
                <div className="p-4">
                  <p className="font-display font-semibold text-velvet-charcoal">{v.name}</p>
                  <p className="mt-1 text-sm text-gray-500">{v.venue_type} · {v.capacity} guests</p>
                  <p className="mt-2 flex items-start gap-1.5 text-sm text-gray-600">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-velvet-burgundy" />
                    {[v.area, v.city].filter(Boolean).join(', ') || '—'}
                  </p>
                  {v.address && <p className="mt-1 text-xs text-gray-400">{v.address}</p>}
                  <p className="mt-3 font-medium text-velvet-burgundy">
                    {formatPriceRange(v.price_min || v.priceMin, v.price_max || v.priceMax)}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <div className="card-velvet hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-velvet-gold/20 bg-velvet-cream/60 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Venue</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Area</th>
                  <th className="px-4 py-3 font-semibold">Capacity</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => (
                  <tr key={v.id} className="border-b border-velvet-gold/10 last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-16 overflow-hidden rounded-lg bg-velvet-cream">
                          {(v.image_url || v.image) ? (
                            <img src={v.image_url || v.image} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-velvet-burgundy/30">
                              <Building2 className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-velvet-charcoal">{v.name}</p>
                          {v.address && <p className="truncate text-xs text-gray-400">{v.address}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{v.venue_type}</td>
                    <td className="px-4 py-3 text-gray-600">{v.city || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{v.area || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{v.capacity}</td>
                    <td className="px-4 py-3 font-medium text-velvet-burgundy">
                      {formatPriceRange(v.price_min || v.priceMin, v.price_max || v.priceMax)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
