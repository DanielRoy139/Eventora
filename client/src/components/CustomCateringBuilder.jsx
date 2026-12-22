import { useMemo, useState } from 'react'
import { Check, Plus, Trash2, UtensilsCrossed, Users } from 'lucide-react'
import { formatPrice } from '../utils/format'

function dishKey(caterer, dish) {
  return `${(caterer || '').toLowerCase()}::${dish.trim().toLowerCase()}`
}

function perDishPrice(pkg) {
  const count = (pkg.dishes || []).length || 1
  return Math.max(50, Math.round(Number(pkg.per_head_price || pkg.perHead || 0) / count))
}

export default function CustomCateringBuilder({ packages = [], selectedCaterer = '', onBook }) {
  const [mixCaterers, setMixCaterers] = useState(false)
  const [selected, setSelected] = useState({})
  const [guests, setGuests] = useState(100)

  const sourcePackages = useMemo(() => {
    if (mixCaterers) return packages
    if (!selectedCaterer) return []
    return packages.filter((p) => p.caterer === selectedCaterer)
  }, [packages, selectedCaterer, mixCaterers])

  const grouped = useMemo(() => {
    const byCaterer = new Map()
    for (const pkg of sourcePackages) {
      const caterer = pkg.caterer || 'Caterer'
      if (!byCaterer.has(caterer)) byCaterer.set(caterer, [])
      byCaterer.get(caterer).push(pkg)
    }
    return [...byCaterer.entries()]
  }, [sourcePackages])

  const items = Object.values(selected)
  const perHead = items.reduce((sum, item) => sum + item.perHead, 0)
  const minGuests = items.reduce((max, item) => Math.max(max, item.minGuests || 0), 50)
  const guestCount = Math.max(Number(guests) || minGuests, minGuests)
  const total = perHead * guestCount
  const catererCount = new Set(items.map((i) => i.caterer)).size

  const toggleDish = (pkg, dish) => {
    const key = dishKey(pkg.caterer, dish)
    setSelected((current) => {
      const existing = current[key]
      if (existing && existing.packageId === pkg.id) {
        const next = { ...current }
        delete next[key]
        return next
      }
      return {
        ...current,
        [key]: {
          key,
          dish,
          caterer: pkg.caterer,
          packageName: pkg.name,
          packageId: pkg.id,
          perHead: perDishPrice(pkg),
          minGuests: Number(pkg.min_guests || pkg.minGuests || 50),
        },
      }
    })
  }

  const addPackageDishes = (pkg) => {
    setSelected((current) => {
      const next = { ...current }
      for (const dish of pkg.dishes || []) {
        const key = dishKey(pkg.caterer, dish)
        next[key] = {
          key,
          dish,
          caterer: pkg.caterer,
          packageName: pkg.name,
          packageId: pkg.id,
          perHead: perDishPrice(pkg),
          minGuests: Number(pkg.min_guests || pkg.minGuests || 50),
        }
      }
      return next
    })
  }

  const removeItem = (key) => {
    setSelected((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  return (
    <section className="mt-10 overflow-hidden rounded-3xl border border-velvet-gold/20 bg-white">
      <div className="border-b border-velvet-gold/15 bg-velvet-cream/40 px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-velvet-gold">Build your own</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">Custom Catering Package</h2>
            <p className="mt-1 max-w-2xl text-sm text-gray-500">
              Default packages remain available above. Mix dishes from different packages
              {mixCaterers ? ' and caterers' : ` of ${selectedCaterer || 'this caterer'}`} to make your own menu.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 rounded-full border border-velvet-gold/30 bg-white px-4 py-2 text-sm font-medium text-velvet-charcoal">
            <input
              type="checkbox"
              checked={mixCaterers}
              onChange={(e) => setMixCaterers(e.target.checked)}
              className="rounded border-velvet-gold/40 text-velvet-burgundy focus:ring-velvet-burgundy"
            />
            Mix from all caterers
          </label>
        </div>
      </div>

      <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6 p-5 sm:p-6">
          {grouped.length === 0 && (
            <p className="rounded-2xl bg-velvet-cream p-6 text-center text-sm text-gray-500">
              Select a caterer above to start mixing dishes.
            </p>
          )}

          {grouped.map(([caterer, pkgs]) => (
            <div key={caterer}>
              <h3 className="font-display text-lg font-semibold">{caterer}</h3>
              <div className="mt-3 space-y-4">
                {pkgs.map((pkg) => (
                  <div key={pkg.id} className="rounded-2xl border border-velvet-gold/15 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-medium text-velvet-charcoal">{pkg.name}</p>
                        <p className="text-xs text-gray-500">
                          {pkg.package_type} · {formatPrice(pkg.per_head_price || pkg.perHead)} / head default
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => addPackageDishes(pkg)}
                        className="btn-ghost px-3 py-1.5 text-xs"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add all items
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(pkg.dishes || []).map((dish) => {
                        const key = dishKey(pkg.caterer, dish)
                        const active = Boolean(selected[key])
                        const fromOther = active && selected[key].packageId !== pkg.id
                        return (
                          <button
                            key={`${pkg.id}-${dish}`}
                            type="button"
                            onClick={() => toggleDish(pkg, dish)}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition ${
                              active
                                ? 'border-velvet-burgundy bg-velvet-burgundy text-white'
                                : 'border-velvet-gold/30 bg-velvet-cream/50 text-gray-700 hover:border-velvet-burgundy/40'
                            }`}
                            title={fromOther ? `Already added from ${selected[key].packageName}` : `${formatPrice(perDishPrice(pkg))} / head`}
                          >
                            {active ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                            {dish}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <aside className="border-t border-velvet-gold/15 bg-velvet-cream/30 p-5 lg:border-l lg:border-t-0 lg:sticky lg:top-24">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5 text-velvet-burgundy" />
            <h3 className="font-display text-lg font-semibold">Your custom menu</h3>
          </div>
          <p className="mt-1 text-xs text-gray-500">
            {items.length} {items.length === 1 ? 'item' : 'items'}
            {catererCount > 1 ? ` · ${catererCount} caterers` : ''}
          </p>

          <label className="mt-4 block text-sm font-medium text-gray-600">Guests</label>
          <div className="relative mt-1">
            <Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="number"
              min={minGuests}
              className="input-velvet pl-10"
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
            />
          </div>
          {items.length > 0 && (
            <p className="mt-1 text-xs text-gray-400">Minimum {minGuests} guests from selected items</p>
          )}

          <ul className="mt-4 max-h-64 space-y-2 overflow-y-auto">
            {items.length === 0 && (
              <li className="rounded-xl bg-white p-4 text-sm text-gray-500">
                Tap dishes from any package to build your menu.
              </li>
            )}
            {items.map((item) => (
              <li key={item.key} className="flex items-start justify-between gap-2 rounded-xl bg-white p-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-velvet-charcoal">{item.dish}</p>
                  <p className="truncate text-xs text-gray-500">
                    {item.caterer} · {item.packageName}
                  </p>
                  <p className="mt-0.5 text-xs text-velvet-burgundy">{formatPrice(item.perHead)} / head</p>
                </div>
                <button
                  type="button"
                  onClick={() => removeItem(item.key)}
                  className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                  aria-label={`Remove ${item.dish}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>

          <div className="mt-4 space-y-1 border-t border-velvet-gold/20 pt-4">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Per head</span>
              <span className="font-semibold text-velvet-burgundy">{formatPrice(perHead)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">For {guestCount} guests</span>
              <span className="font-display text-xl font-bold text-velvet-burgundy">{formatPrice(total)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => onBook?.({ items, guests: guestCount, perHead, minGuests })}
            className="btn-primary mt-4 w-full text-sm disabled:opacity-40"
          >
            Book custom menu
          </button>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={() => setSelected({})}
            className="btn-ghost mt-2 w-full text-sm disabled:opacity-40"
          >
            Clear custom menu
          </button>
        </aside>
      </div>
    </section>
  )
}
