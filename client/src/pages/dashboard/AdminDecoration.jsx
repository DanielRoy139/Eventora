import { useEffect, useMemo, useState } from 'react'
import { Palette, Search, Star } from 'lucide-react'
import { api } from '../../services/api'
import { formatPrice } from '../../utils/format'
import { useToast } from '../../context/ToastContext'

export default function AdminDecoration() {
  const { toastError } = useToast()
  const [themes, setThemes] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [themeType, setThemeType] = useState('')

  useEffect(() => {
    api.getDecoration()
      .then((data) => setThemes(data.themes || []))
      .catch((err) => {
        setThemes([])
        toastError('Could not load decoration', err.message || 'Admin decoration failed to load.')
      })
      .finally(() => setLoading(false))
  }, [])

  const types = useMemo(
    () => [...new Set(themes.map((theme) => theme.theme_type).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [themes]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return themes.filter((theme) => {
      const matchType = !themeType || theme.theme_type === themeType
      const haystack = [theme.name, theme.theme_type, theme.decorator, theme.description]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return matchType && (!q || haystack.includes(q))
    })
  }, [themes, query, themeType])

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-semibold">Decoration Themes</h2>
        <p className="text-sm text-gray-500">
          Website decoration packages · {loading ? '…' : `${filtered.length} of ${themes.length} shown`}
        </p>
      </div>

      <div className="card-velvet space-y-4 p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-600">Search</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                className="input-velvet pl-10"
                placeholder="Theme name, type, or decorator..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-600">Theme type</label>
            <select
              className="input-velvet"
              value={themeType}
              onChange={(event) => setThemeType(event.target.value)}
            >
              <option value="">All types</option>
              {types.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
        </div>
        {(query || themeType) && (
          <button
            type="button"
            className="text-sm font-medium text-velvet-burgundy hover:underline"
            onClick={() => {
              setQuery('')
              setThemeType('')
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {loading && <p className="text-sm text-gray-400">Loading decoration themes...</p>}

      {!loading && filtered.length === 0 && (
        <p className="card-velvet p-8 text-center text-gray-500">No decoration themes match these filters.</p>
      )}

      {!loading && filtered.length > 0 && (
        <>
          <div className="space-y-3 lg:hidden">
            {filtered.map((theme) => (
              <article key={theme.id} className="card-velvet overflow-hidden">
                {theme.image_url ? (
                  <img src={theme.image_url} alt="" className="h-36 w-full object-cover" />
                ) : (
                  <div className="flex h-36 items-center justify-center bg-velvet-cream text-velvet-burgundy/30">
                    <Palette className="h-8 w-8" />
                  </div>
                )}
                <div className="p-4">
                  <p className="font-display font-semibold text-velvet-charcoal">{theme.name}</p>
                  <p className="mt-1 text-sm text-gray-500">{theme.theme_type} · {theme.decorator || '—'}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-sm text-gray-600">
                      <Star className="h-4 w-4 fill-velvet-gold text-velvet-gold" />
                      {theme.rating || '—'}
                    </span>
                    <p className="font-medium text-velvet-burgundy">{formatPrice(theme.price)}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="card-velvet hidden overflow-x-auto lg:block">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-velvet-gold/20 bg-velvet-cream/60 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Theme</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Decorator</th>
                  <th className="px-4 py-3 font-semibold">Rating</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((theme) => (
                  <tr key={theme.id} className="border-b border-velvet-gold/10 last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-16 overflow-hidden rounded-lg bg-velvet-cream">
                          {theme.image_url ? (
                            <img src={theme.image_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-velvet-burgundy/30">
                              <Palette className="h-5 w-5" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-velvet-charcoal">{theme.name}</p>
                          {theme.description && <p className="truncate text-xs text-gray-400">{theme.description}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{theme.theme_type || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{theme.decorator || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{theme.rating || '—'}</td>
                    <td className="px-4 py-3 font-medium text-velvet-burgundy">{formatPrice(theme.price)}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        theme.verified ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {theme.verified ? 'Verified' : 'Unverified'}
                      </span>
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
