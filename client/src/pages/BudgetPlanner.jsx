import { useState, useMemo, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Calculator, Sparkles, Users, Wallet, UtensilsCrossed,
  Palette, Building2, PartyPopper, Check, ArrowRight,
} from 'lucide-react'
import { api } from '../services/api'
import { formatPrice } from '../utils/format'

export default function BudgetPlanner() {
  const [budget, setBudget] = useState(1000000)
  const [guests, setGuests] = useState(500)
  const [eventType, setEventType] = useState('Wedding')
  const [includeCatering, setIncludeCatering] = useState(true)
  const [includeDecoration, setIncludeDecoration] = useState(true)
  const [venues, setVenues] = useState([])
  const [cateringPackages, setCateringPackages] = useState([])
  const [decorationThemes, setDecorationThemes] = useState([])

  useEffect(() => {
    Promise.all([api.getVenues(), api.getCatering(), api.getDecoration()])
      .then(([v, c, d]) => {
        setVenues(v.venues)
        setCateringPackages(c.packages)
        setDecorationThemes(d.themes)
      }).catch(() => {})
  }, [])

  const recommendations = useMemo(() => {
    // Simple plan: keep 5% for extras, then add affordable services in order.
    const addonsBudget = budget * 0.05
    const spendableBudget = Math.max(0, budget - addonsBudget)

    // Venue must fit every guest and be affordable. Cheapest matching venue is selected.
    const suggestedVenues = [...venues]
      .filter((v) => Number(v.price_min) <= spendableBudget && Number(v.capacity) >= guests)
      .sort((a, b) => Number(a.price_min) - Number(b.price_min))
      .slice(0, 3)
    const venueCost = suggestedVenues[0] ? Number(suggestedVenues[0].price_min) : 0
    const hasVenue = venueCost > 0
    const afterVenue = hasVenue ? Math.max(0, spendableBudget - venueCost) : 0

    // Catering is calculated for the entered guest count.
    const suggestedCatering = includeCatering
      ? [...cateringPackages]
          .filter((c) => Number(c.per_head_price) * guests <= afterVenue)
          .sort((a, b) => Number(a.per_head_price) - Number(b.per_head_price))
          .slice(0, 2)
      : []
    const cateringCost = suggestedCatering[0]
      ? Number(suggestedCatering[0].per_head_price) * guests
      : 0
    const afterCatering = Math.max(0, afterVenue - cateringCost)

    // Decoration is added only when it still fits in the remaining budget.
    const suggestedDecoration = includeDecoration
      ? [...decorationThemes]
          .filter((d) => Number(d.price) <= afterCatering)
          .sort((a, b) => Number(a.price) - Number(b.price))
          .slice(0, 2)
      : []
    const decorationCost = suggestedDecoration[0] ? Number(suggestedDecoration[0].price) : 0
    const extrasCost = hasVenue ? addonsBudget : 0
    const total = venueCost + cateringCost + decorationCost + extrasCost

    return {
      venueBudget: spendableBudget,
      cateringBudget: includeCatering ? afterVenue : 0,
      decorationBudget: includeDecoration ? afterCatering : 0,
      addonsBudget: extrasCost,
      suggestedVenues,
      suggestedCatering,
      suggestedDecoration,
      venueCost,
      cateringCost,
      decorationCost,
      total,
      perPerson: guests > 0 ? Math.round(total / guests) : 0,
    }
  }, [budget, guests, eventType, includeCatering, includeDecoration, venues, cateringPackages, decorationThemes])

  const budgetUsed = budget > 0 ? Math.min(100, Math.round((recommendations.total / budget) * 100)) : 0
  const remaining = budget - recommendations.total
  const breakdown = [
    { label: 'Venue', value: recommendations.venueCost, budget: recommendations.venueBudget, icon: Building2, color: 'bg-velvet-burgundy' },
    { label: 'Catering', value: recommendations.cateringCost, budget: recommendations.cateringBudget, icon: UtensilsCrossed, color: 'bg-velvet-gold' },
    { label: 'Decoration', value: recommendations.decorationCost, budget: recommendations.decorationBudget, icon: Palette, color: 'bg-velvet-sage' },
    { label: 'Extras reserve', value: recommendations.addonsBudget, budget: recommendations.addonsBudget, icon: Sparkles, color: 'bg-velvet-burgundy-light' },
  ].filter((item) => item.label === 'Venue' || item.label === 'Extras reserve' || item.budget > 0)

  return (
    <div className="min-h-screen bg-gradient-to-b from-velvet-cream via-white to-velvet-cream/60 px-4 py-10 lg:px-8 lg:py-14">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-velvet-burgundy/10 bg-white px-4 py-1.5 text-sm font-medium text-velvet-burgundy">
            <Sparkles className="h-4 w-4" /> Smart Budget Planner
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold text-velvet-charcoal md:text-5xl">
            Design Your Event, <span className="text-velvet-burgundy">Stay on Budget</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-gray-500">
            Adjust your budget and preferences to instantly discover matching venues, catering and decoration from Eventora.
          </p>
        </div>

        <div className="mt-12 grid items-start gap-7 lg:grid-cols-[380px_minmax(0,1fr)]">
          <aside className="overflow-hidden rounded-3xl border border-velvet-gold/20 bg-white lg:sticky lg:top-24">
            <div className="bg-velvet-burgundy px-6 py-5 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                  <Calculator className="h-5 w-5 text-velvet-gold-light" />
                </div>
                <div>
                  <h2 className="font-display text-xl font-semibold">Event Details</h2>
                  <p className="text-xs text-white/65">Build your ideal plan</p>
                </div>
              </div>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <Wallet className="h-4 w-4 text-velvet-burgundy" /> Total budget
                  </label>
                  <span className="rounded-full bg-velvet-burgundy/10 px-3 py-1 text-sm font-bold text-velvet-burgundy">
                    {formatPrice(budget)}
                  </span>
                </div>
                <input
                  type="range"
                  min={200000}
                  max={5000000}
                  step={50000}
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                  className="mt-5 w-full cursor-pointer accent-velvet-burgundy"
                />
                <div className="mt-2 flex justify-between text-[11px] text-gray-400">
                  <span>Rs. 200K</span><span>Rs. 5M</span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[500000, 1000000, 2000000].map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setBudget(amount)}
                      className={`rounded-lg border px-2 py-2 text-xs font-medium transition ${
                        budget === amount
                          ? 'border-velvet-burgundy bg-velvet-burgundy text-white'
                          : 'border-velvet-gold/20 bg-velvet-cream/50 text-gray-600 hover:border-velvet-burgundy/30'
                      }`}
                    >
                      {amount >= 1000000 ? `${amount / 1000000}M` : `${amount / 1000}K`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label>
                  <span className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <Users className="h-4 w-4 text-velvet-burgundy" /> Guests
                  </span>
                  <input
                    type="number"
                    min="1"
                    className="input-velvet mt-2"
                    value={guests}
                    onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))}
                  />
                </label>
                <label>
                  <span className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <PartyPopper className="h-4 w-4 text-velvet-burgundy" /> Event
                  </span>
                  <select className="input-velvet mt-2" value={eventType} onChange={(e) => setEventType(e.target.value)}>
                    <option disabled>Event Type</option>
                    <option>Wedding</option>
                    <option>Walima</option>
                    <option>Mehndi</option>
                    <option>Birthday</option>
                    <option>Corporate</option>
                  </select>
                </label>
              </div>

              <div>
                <p className="text-sm font-semibold text-gray-700">Include services</p>
                <div className="mt-3 grid gap-3">
                  {[
                    { label: 'Catering', value: includeCatering, set: setIncludeCatering, icon: UtensilsCrossed },
                    { label: 'Decoration', value: includeDecoration, set: setIncludeDecoration, icon: Palette },
                  ].map((service) => {
                    const Icon = service.icon
                    return (
                      <button
                        key={service.label}
                        type="button"
                        onClick={() => service.set(!service.value)}
                        className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                          service.value
                            ? 'border-velvet-burgundy/30 bg-velvet-burgundy/[0.06]'
                            : 'border-gray-200 bg-gray-50'
                        }`}
                      >
                        <span className="flex items-center gap-3 text-sm font-medium">
                          <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${service.value ? 'bg-velvet-burgundy text-white' : 'bg-gray-200 text-gray-500'}`}>
                            <Icon className="h-4 w-4" />
                          </span>
                          {service.label}
                        </span>
                        <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${service.value ? 'border-velvet-burgundy bg-velvet-burgundy text-white' : 'border-gray-300'}`}>
                          {service.value && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </aside>

          <main className="space-y-7">
            <section className="relative overflow-hidden rounded-3xl bg-velvet-burgundy p-6 text-white sm:p-8">
              <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full border-[38px] border-white/[0.04]" />
              <div className="relative">
                <div className="flex flex-wrap items-start justify-between gap-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-velvet-gold-light">Your live estimate</p>
                    <h2 className="mt-2 font-display text-3xl font-bold sm:text-4xl">{formatPrice(recommendations.total)}</h2>
                    <p className="mt-1 text-sm text-white/65">{formatPrice(recommendations.perPerson)} per guest</p>
                  </div>
                  <div className={`rounded-2xl border px-4 py-3 text-right ${remaining >= 0 ? 'border-white/15 bg-white/10' : 'border-red-300/30 bg-red-400/15'}`}>
                    <p className="text-xs text-white/60">{remaining >= 0 ? 'Budget remaining' : 'Over budget by'}</p>
                    <p className="mt-1 font-display text-xl font-semibold text-velvet-gold-light">{formatPrice(Math.abs(remaining))}</p>
                  </div>
                </div>
                <div className="mt-7">
                  <div className="mb-2 flex justify-between text-xs text-white/60">
                    <span>{budgetUsed}% of budget used</span>
                    <span>{formatPrice(budget)}</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-black/20">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${remaining >= 0 ? 'bg-gradient-to-r from-velvet-gold to-velvet-gold-light' : 'bg-red-300'}`}
                      style={{ width: `${budgetUsed}%` }}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="rounded-3xl border border-velvet-gold/20 bg-white p-6 sm:p-8">
              <div>
                <h2 className="font-display text-xl font-semibold">Cost Allocation</h2>
                <p className="mt-1 text-sm text-gray-500">How your recommended event budget is distributed.</p>
              </div>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {breakdown.map((item) => {
                  const Icon = item.icon
                  const percent = budget > 0 ? Math.round((item.value / budget) * 100) : 0
                  return (
                    <div key={item.label} className="rounded-2xl border border-velvet-gold/15 bg-velvet-cream/40 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                          <Icon className="h-4 w-4 text-velvet-burgundy" /> {item.label}
                        </span>
                        <span className="text-xs text-gray-400">{percent}%</span>
                      </div>
                      <p className="mt-3 font-display text-xl font-bold text-velvet-burgundy">{formatPrice(item.value)}</p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-gray-200">
                        <div className={`h-full rounded-full ${item.color}`} style={{ width: `${Math.min(100, percent)}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>

            <section>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold">Recommended for You</h2>
                  <p className="mt-1 text-sm text-gray-500">Best matches selected from the Eventora database.</p>
                </div>
                <Link to="/venues" className="btn-ghost hidden text-sm sm:inline-flex">
                  Browse all <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {recommendations.suggestedVenues.length > 0 ? (
                <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {recommendations.suggestedVenues.map((venue, index) => (
                    <Link
                      key={venue.id}
                      to={`/venues/${venue.id}`}
                      className="group overflow-hidden rounded-2xl border border-velvet-gold/20 bg-white transition-colors hover:border-velvet-burgundy/30"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-velvet-cream">
                        {(venue.image_url || venue.image) && (
                          <img
                            src={venue.image_url || venue.image}
                            alt={venue.name}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        )}
                        {index === 0 && (
                          <span className="absolute left-3 top-3 rounded-full bg-velvet-burgundy px-3 py-1 text-[11px] font-semibold text-white">Best match</span>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-display font-semibold">{venue.name}</h3>
                        <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                          <span className="text-gray-500">Up to {venue.capacity} guests</span>
                          <span className="font-semibold text-velvet-burgundy">{formatPrice(venue.price_min)}+</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-dashed border-velvet-gold/40 bg-white p-8 text-center">
                  <Building2 className="mx-auto h-8 w-8 text-velvet-burgundy/50" />
                  <p className="mt-3 font-medium">No matching venue found</p>
                  <p className="mt-1 text-sm text-gray-500">Increase your budget or reduce the guest count to see recommendations.</p>
                </div>
              )}

              {(recommendations.suggestedCatering.length > 0 || recommendations.suggestedDecoration.length > 0) && (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {recommendations.suggestedCatering[0] && (
                    <Link to="/catering" className="group flex items-center gap-4 rounded-2xl border border-velvet-gold/20 bg-white p-4 hover:border-velvet-burgundy/30">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-velvet-burgundy/10 text-velvet-burgundy">
                        <UtensilsCrossed className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs uppercase tracking-wide text-gray-400">Catering match</p>
                        <h3 className="truncate font-semibold">{recommendations.suggestedCatering[0].name}</h3>
                        <p className="text-sm text-velvet-burgundy">{formatPrice(recommendations.suggestedCatering[0].per_head_price)} / head</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-1" />
                    </Link>
                  )}
                  {recommendations.suggestedDecoration[0] && (
                    <Link to="/decoration" className="group flex items-center gap-4 rounded-2xl border border-velvet-gold/20 bg-white p-4 hover:border-velvet-burgundy/30">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-velvet-gold/15 text-velvet-burgundy">
                        <Palette className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs uppercase tracking-wide text-gray-400">Decoration match</p>
                        <h3 className="truncate font-semibold">{recommendations.suggestedDecoration[0].name}</h3>
                        <p className="text-sm text-velvet-burgundy">{formatPrice(recommendations.suggestedDecoration[0].price)}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-1" />
                    </Link>
                  )}
                </div>
              )}
            </section>
          </main>
        </div>
      </div>
    </div>
  )
}
