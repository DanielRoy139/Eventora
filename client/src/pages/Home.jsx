import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight, Sparkles, Shield, Clock, BarChart3,
  Building2, UtensilsCrossed, Palette, PartyPopper,
} from 'lucide-react'
import SearchBar from '../components/SearchBar'
import VenueCard from '../components/VenueCard'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const features = [
  { icon: Sparkles, title: 'Smart Budget Planner', description: 'Get venue, catering, and decoration recommendations within your budget.' },
  { icon: Shield, title: 'Verified Businesses', description: 'Every listing is verified by our admin team for your peace of mind.' },
  { icon: Clock, title: 'Real-Time Availability', description: 'Check morning, lunch, and evening slots instantly before booking.' },
  { icon: BarChart3, title: 'Compare & Decide', description: 'Side-by-side venue comparison with pricing, facilities, and ratings.' },
]

const cateringShowcase = [
  { name: 'Basic Package', image: '/uploads/Basic-Package.png', label: 'Classic favourites' },
  { name: 'Premium BBQ Package', image: '/uploads/Premium-BBQ-Package.png', label: 'Live BBQ experience' },
  { name: 'Deluxe Wedding Package', image: '/uploads/Deluxe-Wedding-Package.png', label: 'A complete wedding feast' },
  { name: 'Hi-Tea Package', image: '/uploads/Hi-Tea-Package.png', label: 'Elegant afternoon bites' },
]

export default function Home() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toastWishlist, toastInfo, toastError } = useToast()
  const [venues, setVenues] = useState([])
  const [decorationThemes, setDecorationThemes] = useState([])
  const [wishlistIds, setWishlistIds] = useState([])
  const [stats, setStats] = useState({ venues: 0, caterers: 0, decorators: 0 })

  useEffect(() => {
    api.getVenues().then((d) => {
      setVenues(d.venues.slice(0, 3))
      setStats((s) => ({ ...s, venues: d.total }))
    }).catch(() => {})
    api.getCatering().then((d) => setStats((s) => ({ ...s, caterers: d.packages.length }))).catch(() => {})
    api.getDecoration().then((d) => {
      setDecorationThemes((d.themes || []).slice(0, 4))
      setStats((s) => ({ ...s, decorators: d.themes.length }))
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (!user || user.role !== 'customer') {
      setWishlistIds([])
      return
    }
    api.getWishlist()
      .then((d) => setWishlistIds((d.wishlist || []).map((v) => v.id)))
      .catch(() => setWishlistIds([]))
  }, [user])

  const handleWishlist = async (id) => {
    if (!user) {
      navigate('/login')
      return
    }
    if (user.role !== 'customer') {
      toastInfo('Customer account needed', 'Please login with a customer account to save halls.')
      return
    }
    const hall = venues.find((v) => v.id === id)
    try {
      const result = await api.toggleWishlist(id)
      setWishlistIds((prev) =>
        result.added ? [...new Set([...prev, id])] : prev.filter((v) => v !== id)
      )
      if (result.added) {
        toastWishlist(
          'Saved to Wishlist',
          `${hall?.name || 'Hall'} has been added to your wishlist.`,
          {
            actionLabel: 'View Wishlist',
            onAction: () => navigate('/wishlist'),
          }
        )
      } else {
        toastInfo('Removed from Wishlist', `${hall?.name || 'Hall'} was removed from your wishlist.`)
      }
    } catch (err) {
      toastError('Wishlist update failed', err.message || 'Could not update wishlist')
    }
  }

  return (
    <div>
      <section className="relative overflow-hidden bg-velvet-gradient px-4 py-20 lg:py-28">
        <div className="relative mx-auto max-w-7xl text-center">
          <span data-scroll-reveal className="inline-block rounded-full border border-velvet-gold/40 bg-velvet-gold/10 px-4 py-1.5 text-sm font-medium text-velvet-gold-light">Smart Event Planning Platform</span>
          <h1 data-scroll-reveal className="mt-6 font-display text-4xl font-bold leading-tight text-white md:text-6xl">
            Plan Your Perfect <span className="block text-velvet-gold">Event in One Place</span>
          </h1>
          <p data-scroll-reveal className="mx-auto mt-6 max-w-2xl text-lg text-white/70">Search venues, compare catering packages, explore decoration themes, and estimate your budget — all through Eventora.</p>
          <div data-scroll-reveal className="mx-auto mt-10 max-w-4xl"><SearchBar /></div>
        </div>
      </section>

      <section className="relative overflow-hidden border-y border-velvet-gold/20 bg-gradient-to-br from-white via-velvet-cream to-white py-14">
        <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full border-[45px] border-velvet-burgundy/[0.03]" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-velvet-gold/[0.1] blur-3xl" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(#7B1E3A 1px, transparent 1px)', backgroundSize: '22px 22px' }} />

        <div className="relative mx-auto max-w-7xl px-4 lg:px-8">
          <div className="mb-8 flex items-center justify-center gap-3">
            <span className="h-px w-10 bg-velvet-gold/60" />
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-velvet-burgundy">
              Eventora at a glance
            </p>
            <span className="h-px w-10 bg-velvet-gold/60" />
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
            {[
              { value: `${stats.venues}+`, label: 'Venues Listed', icon: Building2, number: '01' },
              { value: `${stats.caterers}+`, label: 'Catering Packages', icon: UtensilsCrossed, number: '02' },
              { value: `${stats.decorators}+`, label: 'Decoration Themes', icon: Palette, number: '03' },
              { value: '10K+', label: 'Events Planned', icon: PartyPopper, number: '04' },
            ].map((stat) => {
              const Icon = stat.icon
              return (
                <div
                  key={stat.label}
                  className="group relative overflow-hidden rounded-2xl border border-velvet-gold/20 bg-white/80 p-5 backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-velvet-gold/60 hover:bg-white sm:p-6"
                >
                  <span className="absolute right-3 top-2 font-display text-4xl font-bold text-velvet-burgundy/[0.05] sm:text-5xl">
                    {stat.number}
                  </span>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-velvet-burgundy/10 bg-velvet-burgundy/[0.07] text-velvet-burgundy transition-transform duration-300 group-hover:rotate-3 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="mt-5 font-display text-3xl font-bold text-velvet-burgundy sm:text-4xl">{stat.value}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-velvet-gold" />
                    <p className="text-xs text-gray-500 sm:text-sm">{stat.label}</p>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-velvet-gold to-velvet-gold-light transition-transform duration-300 group-hover:scale-x-100" />
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between">
            <div>
              <h2 className="section-title">Featured Venues</h2>
              <p className="mt-2 text-gray-500">From database — add more via Business Dashboard</p>
            </div>
            <Link to="/venues" className="btn-ghost hidden sm:flex">View All <ArrowRight className="h-4 w-4" /></Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {venues.map((venue) => (
              <VenueCard
                key={venue.id}
                venue={venue}
                onWishlist={handleWishlist}
                isWishlisted={wishlistIds.includes(venue.id)}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-velvet-gold/15 bg-white px-4 py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-velvet-gold">
                Curated menus
              </span>
              <h2 className="section-title mt-2">Catering for Every Celebration</h2>
              <p className="mt-2 max-w-2xl text-gray-500">
                From traditional favourites to premium wedding feasts, discover a package made for your event.
              </p>
            </div>
            <Link to="/catering" className="btn-secondary text-sm">
              Explore All Packages <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {cateringShowcase.map((pkg) => (
              <Link
                key={pkg.name}
                to="/catering"
                className="group relative block overflow-hidden rounded-2xl border border-velvet-gold/20 bg-velvet-charcoal"
              >
                <div className="aspect-[16/9] overflow-hidden">
                  <img
                    src={pkg.image}
                    alt={pkg.name}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-6 pb-5 pt-16 text-white">
                  <p className="text-xs font-medium uppercase tracking-[0.16em] text-velvet-gold-light">
                    {pkg.label}
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <h3 className="font-display text-xl font-semibold">{pkg.name}</h3>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-velvet-burgundy transition-transform duration-300 group-hover:translate-x-1">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-velvet-cream px-4 py-16 lg:px-8 lg:py-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-velvet-gold">
                Styled for your moment
              </span>
              <h2 className="section-title mt-2">Decoration Themes</h2>
              <p className="mt-2 max-w-2xl text-gray-500">
                Explore elegant settings for Mehndi, Barat, Walima and corporate celebrations.
              </p>
            </div>
            <Link to="/decoration" className="btn-secondary text-sm">
              View All Themes <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {decorationThemes.map((theme) => (
              <Link
                key={theme.id}
                to="/decoration"
                className="group relative block overflow-hidden rounded-2xl border border-velvet-gold/20 bg-white"
              >
                <div className="aspect-[16/10] overflow-hidden sm:aspect-[3/4]">
                  <img
                    src={theme.image_url || theme.image}
                    alt={theme.name}
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent px-4 pb-4 pt-14 text-white sm:px-5 sm:pb-5">
                  <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-velvet-gold-light sm:text-xs">
                    {theme.theme_type || theme.type}
                  </p>
                  <h3 className="mt-1 line-clamp-2 font-display text-base font-semibold sm:text-lg">{theme.name}</h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white px-4 py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <h2 className="section-title">Why Choose Eventora?</h2>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.title} className="card-velvet p-6 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-velvet-burgundy/10">
                  <f.icon className="h-7 w-7 text-velvet-burgundy" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-gray-500">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
