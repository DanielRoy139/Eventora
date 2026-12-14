import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Plus, X, Star, Scale, MapPin, Users, BadgeCheck,
  UtensilsCrossed, Car, ArrowRight, Building2, Check, Minus, Send,
} from 'lucide-react'
import { api } from '../services/api'
import { formatPriceRange } from '../utils/format'

function YesNo({ value }) {
  return value ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
      <Check className="h-3.5 w-3.5" /> Yes
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-500">
      <Minus className="h-3.5 w-3.5" /> No
    </span>
  )
}

export default function Compare() {
  const [allVenues, setAllVenues] = useState([])
  const [selected, setSelected] = useState([])

  useEffect(() => {
    api.getVenues().then((d) => {
      setAllVenues(d.venues || [])
      setSelected((d.venues || []).slice(0, 2))
    }).catch(() => {})
  }, [])

  const addVenue = (venue) => {
    if (selected.length >= 3 || selected.find((v) => v.id === venue.id)) return
    setSelected([...selected, venue])
  }

  const removeVenue = (id) => {
    setSelected(selected.filter((v) => v.id !== id))
  }

  const availableToAdd = allVenues.filter((v) => !selected.find((s) => s.id === v.id))

  const rows = [
    {
      label: 'Price Range',
      icon: Scale,
      get: (v) => formatPriceRange(v.price_min || v.priceMin, v.price_max || v.priceMax),
      highlight: true,
    },
    {
      label: 'Capacity',
      icon: Users,
      get: (v) => `${v.capacity} guests`,
    },
    {
      label: 'Venue Type',
      icon: Building2,
      get: (v) => v.venue_type || v.type,
    },
    {
      label: 'Location',
      icon: MapPin,
      get: (v) => `${v.area || '—'}, ${v.city || ''}`.replace(/,\s*$/, ''),
    },
    {
      label: 'Rating',
      icon: Star,
      get: (v) => (
        <span className="inline-flex items-center justify-center gap-1 font-semibold text-velvet-burgundy">
          <Star className="h-3.5 w-3.5 fill-velvet-gold text-velvet-gold" />
          {Number(v.rating || 0).toFixed(1)}
        </span>
      ),
    },
    {
      label: 'Verified',
      icon: BadgeCheck,
      get: (v) => <YesNo value={!!v.verified} />,
    },
    {
      label: 'Catering Included',
      icon: UtensilsCrossed,
      get: (v) => <YesNo value={!!(v.catering_included || v.cateringIncluded)} />,
    },
    {
      label: 'Parking',
      icon: Car,
      get: (v) => <YesNo value={(v.facilities || []).includes('Parking')} />,
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-velvet-cream via-white to-velvet-cream/50 px-4 py-10 lg:px-8 lg:py-14">
      <div className="mx-auto max-w-7xl">
        <div className="relative overflow-hidden rounded-3xl bg-velvet-burgundy px-6 py-9 text-white sm:px-10 sm:py-11">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border-[42px] border-white/[0.04]" />
          <div className="pointer-events-none absolute -bottom-16 left-1/4 h-48 w-48 rounded-full bg-velvet-gold/10 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-velvet-gold-light">
                <Scale className="h-3.5 w-3.5" /> Side-by-side
              </span>
              <h1 className="mt-4 font-display text-3xl font-bold sm:text-5xl">Compare Venues</h1>
              <p className="mt-3 text-sm leading-relaxed text-white/65 sm:text-base">
                Compare up to 3 venues at once — pricing, capacity, facilities, and more from the Eventora database.
              </p>
            </div>
            <div className="min-w-[170px] rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <p className="text-xs text-white/60">Selected</p>
              <p className="mt-1 font-display text-3xl font-bold text-velvet-gold-light">
                {selected.length}<span className="text-lg text-white/40"> / 3</span>
              </p>
            </div>
          </div>
        </div>

        <section className="mt-8 rounded-3xl border border-velvet-gold/20 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold">Add venues to compare</h2>
              <p className="mt-1 text-sm text-gray-500">
                {selected.length >= 3
                  ? 'Maximum of 3 venues selected. Remove one to add another.'
                  : 'Tap a venue below to add it to the comparison.'}
              </p>
            </div>
            <Link to="/venues" className="btn-ghost text-sm">
              Browse all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {selected.length < 3 && availableToAdd.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2.5">
              {availableToAdd.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => addVenue(v)}
                  className="group inline-flex max-w-full items-center gap-2 rounded-full border border-dashed border-velvet-gold/40 bg-velvet-cream/40 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:border-velvet-burgundy hover:bg-velvet-burgundy/[0.06] hover:text-velvet-burgundy"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-velvet-burgundy/10 text-velvet-burgundy transition group-hover:bg-velvet-burgundy group-hover:text-white">
                    <Plus className="h-3.5 w-3.5" />
                  </span>
                  <span className="truncate">{v.name}</span>
                </button>
              ))}
            </div>
          )}

          {selected.length === 0 && (
            <div className="mt-6 rounded-2xl border border-dashed border-velvet-gold/40 bg-velvet-cream/30 p-10 text-center">
              <Building2 className="mx-auto h-10 w-10 text-velvet-burgundy/40" />
              <p className="mt-3 font-display text-lg font-semibold">No venues selected</p>
              <p className="mt-1 text-sm text-gray-500">Add venues above or browse the full listings.</p>
              <Link to="/venues" className="btn-primary mt-5 inline-flex text-sm">Browse Venues</Link>
            </div>
          )}
        </section>

        {selected.length > 0 && (
          <section className="mt-7 overflow-hidden rounded-3xl border border-velvet-gold/20 bg-white">
            <div className="overflow-x-auto">
              <div
                className="grid min-w-[560px]"
                style={{ gridTemplateColumns: `120px repeat(${selected.length}, minmax(160px, 1fr))` }}
              >
                {/* Header row */}
                <div className="sticky left-0 z-10 border-b border-velvet-gold/15 bg-velvet-cream/95 p-4 backdrop-blur-sm" />
                {selected.map((v) => (
                  <div key={v.id} className="relative border-b border-l border-velvet-gold/15 bg-velvet-cream/30 p-4">
                    <button
                      type="button"
                      onClick={() => removeVenue(v.id)}
                      aria-label={`Remove ${v.name}`}
                      className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-gray-500 shadow-sm transition hover:bg-velvet-burgundy hover:text-white"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-velvet-cream">
                      {(v.image_url || v.image) ? (
                        <img
                          src={v.image_url || v.image}
                          alt={v.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-velvet-burgundy/30">
                          <Building2 className="h-8 w-8" />
                        </div>
                      )}
                    </div>
                    <h3 className="mt-4 line-clamp-2 font-display text-base font-semibold leading-snug text-velvet-charcoal sm:text-lg">
                      {v.name}
                    </h3>
                    <div className="mt-2 flex items-center gap-1 text-sm text-gray-500">
                      <Star className="h-3.5 w-3.5 fill-velvet-gold text-velvet-gold" />
                      {Number(v.rating || 0).toFixed(1)}
                      {v.verified && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-velvet-burgundy/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-velvet-burgundy">
                          <BadgeCheck className="h-3 w-3" /> Verified
                        </span>
                      )}
                    </div>
                    <Link
                      to={`/venues/${v.id}`}
                      className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-velvet-burgundy hover:underline"
                    >
                      View details <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}

                {/* Feature rows */}
                {rows.map((row, index) => {
                  const Icon = row.icon
                  return (
                    <div key={row.label} className="contents">
                      <div
                        className={`sticky left-0 z-10 flex items-center gap-2 border-b border-velvet-gold/10 px-3 py-4 text-xs font-semibold text-gray-600 backdrop-blur-sm sm:px-4 sm:text-sm ${
                          index % 2 === 0 ? 'bg-white/95' : 'bg-velvet-cream/95'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0 text-velvet-burgundy/70" />
                        {row.label}
                      </div>
                      {selected.map((v) => (
                        <div
                          key={`${v.id}-${row.label}`}
                          className={`border-b border-l border-velvet-gold/10 px-4 py-4 text-center text-sm ${
                            index % 2 === 0 ? 'bg-white' : 'bg-velvet-cream/25'
                          } ${row.highlight ? 'font-semibold text-velvet-burgundy' : 'text-gray-700'}`}
                        >
                          {row.get(v)}
                        </div>
                      ))}
                    </div>
                  )
                })}

                {/* Book Now row */}
                <div className="sticky left-0 z-10 flex items-center gap-2 border-b border-velvet-gold/10 bg-white/95 px-3 py-4 text-xs font-semibold text-gray-600 backdrop-blur-sm sm:px-4 sm:text-sm">
                  <Send className="h-4 w-4 shrink-0 text-velvet-burgundy/70" />
                  Book
                </div>
                {selected.map((v) => (
                  <div
                    key={`${v.id}-book`}
                    className="border-b border-l border-velvet-gold/10 bg-white px-3 py-4 text-center sm:px-4"
                  >
                    <Link
                      to={`/venues/${v.id}?book=1`}
                      className="btn-primary inline-flex w-full max-w-[200px] justify-center px-3 py-2.5 text-sm"
                    >
                      <Send className="h-4 w-4" /> Book Now
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
