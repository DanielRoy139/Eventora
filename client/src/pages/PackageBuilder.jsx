import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Package, MapPin, UtensilsCrossed, Palette, Users,
  Sparkles, Calculator, Check, ArrowRight, Plus,
} from 'lucide-react'
import { api } from '../services/api'
import { formatPrice } from '../utils/format'

export default function PackageBuilder() {
  const [venues, setVenues] = useState([])
  const [catering, setCatering] = useState([])
  const [decoration, setDecoration] = useState([])
  const [addons, setAddons] = useState([])
  const [sel, setSel] = useState({ venueId: '', cateringId: '', decorationId: '', addonIds: [], guests: 500 })
  const [result, setResult] = useState(null)
  const [calculating, setCalculating] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([api.getVenues(), api.getCatering(), api.getDecoration()])
      .then(([v, c, d]) => {
        setVenues(v.venues)
        setCatering(c.packages)
        setDecoration(d.themes)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!sel.venueId) {
      setAddons([])
      return
    }
    api.getAddons(sel.venueId)
      .then((data) => setAddons(data.addons || []))
      .catch(() => setAddons([]))
  }, [sel.venueId])

  const toggleAddon = (id) => {
    setSel((s) => ({
      ...s,
      addonIds: s.addonIds.includes(id) ? s.addonIds.filter((x) => x !== id) : [...s.addonIds, id],
    }))
  }

  const estimate = async () => {
    setCalculating(true)
    setError('')
    try {
      const data = await api.estimatePackage({
        venueId: sel.venueId,
        cateringId: sel.cateringId,
        decorationId: sel.decorationId,
        addonIds: sel.addonIds,
        guests: sel.guests,
      })
      setResult(data)
    } catch (err) {
      setError(err.message || 'Could not calculate this package')
    } finally {
      setCalculating(false)
    }
  }

  const selectedVenue = venues.find((v) => String(v.id) === String(sel.venueId))
  const selectedCatering = catering.find((c) => String(c.id) === String(sel.cateringId))
  const selectedDecoration = decoration.find((d) => String(d.id) === String(sel.decorationId))
  const selectedAddons = addons.filter((a) => sel.addonIds.includes(a.id))
  const completedSteps = [selectedVenue, selectedCatering, selectedDecoration].filter(Boolean).length

  return (
    <div className="min-h-screen bg-gradient-to-b from-velvet-cream via-white to-velvet-cream/50 px-4 py-10 lg:px-8 lg:py-14">
      <div className="mx-auto max-w-7xl">
        <div className="relative overflow-hidden rounded-3xl bg-velvet-burgundy px-6 py-9 text-white sm:px-10 sm:py-11">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full border-[42px] border-white/[0.04]" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-velvet-gold/10 blur-3xl" />
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-velvet-gold-light">
                <Sparkles className="h-3.5 w-3.5" /> Build it your way
              </span>
              <h1 className="mt-4 font-display text-3xl font-bold sm:text-5xl">Event Package Builder</h1>
              <p className="mt-3 text-sm leading-relaxed text-white/65 sm:text-base">
                Combine your venue, menu, decoration and extra services into one personalised event package.
              </p>
            </div>
            <div className="min-w-[190px] rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="flex items-center justify-between text-xs text-white/65">
                <span>Package progress</span><span>{completedSteps}/3</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-black/20">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-velvet-gold to-velvet-gold-light transition-all duration-500"
                  style={{ width: `${(completedSteps / 3) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_390px]">
          <main className="order-2 space-y-5 lg:order-1">
            {[
              {
                number: '01',
                title: 'Choose your venue',
                description: 'Select the setting for your celebration.',
                icon: MapPin,
                value: sel.venueId,
                onChange: (value) => {
                  setSel({ ...sel, venueId: value, addonIds: [] })
                  setResult(null)
                },
                placeholder: 'Choose a venue...',
                options: venues.map((v) => ({ id: v.id, label: `${v.name} — ${formatPrice(v.price_min)}+` })),
                selected: selectedVenue,
                image: selectedVenue?.image_url || selectedVenue?.image,
              },
              {
                number: '02',
                title: 'Choose catering',
                description: 'Pick a menu package for your guests.',
                icon: UtensilsCrossed,
                value: sel.cateringId,
                onChange: (value) => setSel({ ...sel, cateringId: value }),
                placeholder: 'Choose catering...',
                options: catering.map((c) => ({ id: c.id, label: `${c.name} — ${formatPrice(c.per_head_price)}/head` })),
                selected: selectedCatering,
                image: selectedCatering?.image_url,
              },
              {
                number: '03',
                title: 'Choose decoration',
                description: 'Set the visual theme and atmosphere.',
                icon: Palette,
                value: sel.decorationId,
                onChange: (value) => setSel({ ...sel, decorationId: value }),
                placeholder: 'Choose decoration...',
                options: decoration.map((d) => ({ id: d.id, label: `${d.name} — ${formatPrice(d.price)}` })),
                selected: selectedDecoration,
                image: selectedDecoration?.image_url || selectedDecoration?.image,
              },
            ].map((step) => {
              const Icon = step.icon
              return (
                <section key={step.number} className="overflow-hidden rounded-3xl border border-velvet-gold/20 bg-white">
                  <div className="grid sm:grid-cols-[1fr_180px]">
                    <div className="p-5 sm:p-6">
                      <div className="flex items-start gap-4">
                        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${step.selected ? 'bg-velvet-burgundy text-white' : 'bg-velvet-burgundy/[0.07] text-velvet-burgundy'}`}>
                          {step.selected ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-velvet-gold">Step {step.number}</span>
                          </div>
                          <h2 className="mt-1 font-display text-xl font-semibold">{step.title}</h2>
                          <p className="mt-1 text-sm text-gray-500">{step.description}</p>
                        </div>
                      </div>
                      <select
                        className="input-velvet mt-5"
                        value={step.value}
                        onChange={(e) => step.onChange(e.target.value)}
                      >
                        <option value="" disabled hidden>{step.placeholder}</option>
                        {step.options.map((option) => (
                          <option key={option.id} value={option.id}>{option.label}</option>
                        ))}
                      </select>
                    </div>
                    <div className="relative hidden min-h-44 overflow-hidden bg-velvet-cream sm:block">
                      {step.image ? (
                        <img src={step.image} alt={step.selected?.name || ''} className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center text-velvet-burgundy/30">
                          <Icon className="h-8 w-8" />
                          <span className="mt-2 text-xs">Preview</span>
                        </div>
                      )}
                      {step.selected && <div className="absolute inset-0 bg-gradient-to-l from-transparent to-black/10" />}
                    </div>
                  </div>
                </section>
              )
            })}

            <section className="rounded-3xl border border-velvet-gold/20 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-velvet-burgundy/[0.07] text-velvet-burgundy">
                    <Users className="h-5 w-5" />
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-velvet-gold">Guest details</span>
                    <h2 className="font-display text-xl font-semibold">How many guests?</h2>
                  </div>
                </div>
                <div className="flex items-center overflow-hidden rounded-xl border border-velvet-gold/25 bg-velvet-cream/40">
                  <button type="button" onClick={() => setSel({ ...sel, guests: Math.max(1, sel.guests - 50) })} className="px-4 py-3 text-lg text-velvet-burgundy hover:bg-velvet-burgundy/5">−</button>
                  <input
                    type="number"
                    min="1"
                    value={sel.guests}
                    onChange={(e) => setSel({ ...sel, guests: Math.max(1, Number(e.target.value)) })}
                    className="w-24 border-x border-velvet-gold/20 bg-transparent py-3 text-center font-semibold outline-none"
                  />
                  <button type="button" onClick={() => setSel({ ...sel, guests: sel.guests + 50 })} className="px-4 py-3 text-lg text-velvet-burgundy hover:bg-velvet-burgundy/5">+</button>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-velvet-gold/20 bg-white p-5 sm:p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-velvet-gold/15 text-velvet-burgundy">
                  <Plus className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-velvet-gold">Optional</span>
                  <h2 className="font-display text-xl font-semibold">Enhance with add-ons</h2>
                  <p className="mt-1 text-sm text-gray-500">Select any additional services for your event.</p>
                </div>
              </div>
              <div className="mt-5 grid max-h-72 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
                {addons.map((addon) => {
                  const selected = sel.addonIds.includes(addon.id)
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                        selected
                          ? 'border-velvet-burgundy/30 bg-velvet-burgundy/[0.06]'
                          : 'border-gray-200 bg-gray-50/70 hover:border-velvet-gold/50'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${selected ? 'border-velvet-burgundy bg-velvet-burgundy text-white' : 'border-gray-300 bg-white'}`}>
                          {selected && <Check className="h-3 w-3" />}
                        </span>
                        <span className="truncate text-sm font-medium">{addon.name}</span>
                      </span>
                      <span className="shrink-0 text-xs font-semibold text-velvet-burgundy">{formatPrice(addon.price)}</span>
                    </button>
                  )
                })}
                {addons.length === 0 && (
                  <p className="col-span-full rounded-xl bg-velvet-cream/60 p-4 text-center text-sm text-gray-500">
                    {sel.venueId
                      ? 'This venue owner has not enabled any add-on services.'
                      : 'Choose a venue first to see its available services and prices.'}
                  </p>
                )}
                {addons.length === 0 && (
                  <p className="col-span-full rounded-xl bg-velvet-cream/60 p-4 text-center text-sm text-gray-500">
                    {sel.venueId
                      ? 'This venue owner has not enabled any add-on services.'
                      : 'Choose a venue first to see its available services and prices.'}
                  </p>
                )}
              </div>
            </section>
          </main>

          <aside className="order-1 lg:sticky lg:top-24 lg:order-2">
            <div className="overflow-hidden rounded-3xl border border-velvet-gold/20 bg-white">
              <div className="border-b border-velvet-gold/15 bg-velvet-cream/50 p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-velvet-burgundy text-white">
                    <Package className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-semibold">Your Package</h2>
                    <p className="text-xs text-gray-500">Live selection summary</p>
                  </div>
                </div>
              </div>

              <div className="p-6">
                <div className="space-y-4">
                  {[
                    { label: 'Venue', value: selectedVenue?.name, icon: MapPin },
                    { label: 'Catering', value: selectedCatering?.name, icon: UtensilsCrossed },
                    { label: 'Decoration', value: selectedDecoration?.name, icon: Palette },
                    { label: 'Guests', value: `${sel.guests} guests`, icon: Users },
                  ].map((item) => {
                    const Icon = item.icon
                    return (
                      <div key={item.label} className="flex items-start gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-velvet-burgundy/[0.07] text-velvet-burgundy">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] uppercase tracking-wide text-gray-400">{item.label}</p>
                          <p className={`truncate text-sm font-medium ${item.value ? 'text-gray-800' : 'text-gray-400'}`}>{item.value || 'Not selected'}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {selectedAddons.length > 0 && (
                  <div className="mt-5 border-t border-velvet-gold/15 pt-5">
                    <p className="text-[11px] uppercase tracking-wide text-gray-400">Add-ons ({selectedAddons.length})</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedAddons.map((addon) => (
                        <span key={addon.id} className="rounded-full bg-velvet-cream px-2.5 py-1 text-xs text-gray-600">{addon.name}</span>
                      ))}
                    </div>
                  </div>
                )}

                {result && (
                  <div className="mt-6 border-t border-velvet-gold/20 pt-5">
                    <p className="text-xs font-semibold uppercase tracking-[0.15em] text-velvet-gold">Cost breakdown</p>
                    <div className="mt-4 space-y-3 text-sm">
                      {[
                        ['Venue', result.breakdown.venue],
                        ['Catering', result.breakdown.catering],
                        ['Decoration', result.breakdown.decoration],
                        ['Add-ons', result.breakdown.addons],
                      ].map(([label, value]) => (
                        <div key={label} className="flex justify-between gap-3">
                          <span className="text-gray-500">{label}</span>
                          <span className="font-medium">{formatPrice(value)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-5 rounded-2xl bg-velvet-burgundy p-5 text-white">
                      <div className="flex items-end justify-between gap-3">
                        <span className="text-sm text-white/65">Package total</span>
                        <span className="font-display text-2xl font-bold">{formatPrice(result.breakdown.total)}</span>
                      </div>
                      <p className="mt-1 text-right text-xs text-velvet-gold-light">{formatPrice(result.breakdown.perPerson)} per guest</p>
                    </div>
                  </div>
                )}

                {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

                <button
                  type="button"
                  onClick={estimate}
                  disabled={calculating}
                  className="btn-primary mt-6 w-full disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Calculator className="h-4 w-4" />
                  {calculating ? 'Calculating...' : result ? 'Recalculate Cost' : 'Calculate Package Cost'}
                </button>

                {result && (
                  <Link to="/venues" className="btn-secondary mt-3 flex w-full text-sm">
                    Continue to Booking <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
