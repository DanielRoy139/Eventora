import { useState, useMemo, useEffect } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { SlidersHorizontal, Grid3X3, List } from 'lucide-react'
import VenueCard from '../components/VenueCard'
import SearchBar from '../components/SearchBar'
import { venueTypes, facilities } from '../constants'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function Venues() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { toastWishlist, toastInfo, toastError } = useToast()
  const [allVenues, setAllVenues] = useState([])
  const [loadError, setLoadError] = useState('')
  const [wishlistIds, setWishlistIds] = useState([])
  const [showFilters, setShowFilters] = useState(false)
  const [viewMode, setViewMode] = useState('grid')
  const [filters, setFilters] = useState({
    city: '',
    area: '',
    type: '',
    eventType: '',
    date: '',
    minCapacity: '',
    maxBudget: '',
    indoor: '',
    verified: false,
    selectedFacilities: [],
  })

  // Apply search box URL params to the venue list
  useEffect(() => {
    setFilters((prev) => ({
      ...prev,
      city: searchParams.get('city') || '',
      area: searchParams.get('area') || '',
      type: searchParams.get('venueType') || '',
      eventType: searchParams.get('eventType') || '',
      date: searchParams.get('date') || '',
      minCapacity: searchParams.get('guests') || '',
      maxBudget: searchParams.get('budget') || '',
    }))
  }, [searchParams])

  useEffect(() => {
    api.getVenues()
      .then((d) => { setAllVenues(d.venues || []); setLoadError('') })
      .catch(() => setLoadError('Could not load venues. Make sure the server is running and database is seeded (npm run db:setup).'))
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

  const filtered = useMemo(() => {
    const cityQ = (filters.city || '').trim().toLowerCase()
    const areaQ = (filters.area || '').trim().toLowerCase()
    const typeQ = (filters.type || '').trim().toLowerCase()
    const minGuests = Number(filters.minCapacity) || 0
    const maxBudget = Number(filters.maxBudget) || 0

    return allVenues.filter((v) => {
      if (cityQ) {
        const cityHay = `${v.city || ''}`.toLowerCase()
        if (!cityHay.includes(cityQ)) return false
      }

      if (areaQ) {
        const areaHay = `${v.area || ''} ${v.address || ''}`.toLowerCase()
        if (!areaHay.includes(areaQ)) return false
      }

      // Venue type
      if (typeQ) {
        const vt = String(v.venue_type || v.type || '').toLowerCase()
        if (vt !== typeQ) return false
      }

      // Guest capacity — hall must fit at least this many guests
      if (minGuests > 0 && Number(v.capacity) < minGuests) return false

      // Max budget — hall starting price should be within budget
      if (maxBudget > 0) {
        const priceMin = Number(v.price_min ?? v.priceMin ?? 0)
        if (priceMin > maxBudget) return false
      }

      if (filters.indoor === 'indoor' && !v.indoor) return false
      if (filters.indoor === 'outdoor' && v.indoor) return false
      if (filters.verified && !v.verified) return false

      if (filters.selectedFacilities.length > 0) {
        const hasAll = filters.selectedFacilities.every((f) => (v.facilities || []).includes(f))
        if (!hasAll) return false
      }

      return true
    })
  }, [filters, allVenues])

  const clearAllFilters = () => {
    setFilters({
      city: '',
      area: '',
      type: '',
      eventType: '',
      date: '',
      minCapacity: '',
      maxBudget: '',
      indoor: '',
      verified: false,
      selectedFacilities: [],
    })
    setSearchParams({})
  }

  const areaOptions = useMemo(
    () => [...new Set(allVenues.map((v) => v.area).filter(Boolean))].sort(),
    [allVenues]
  )

  const activeSearchChips = [
    filters.city && `City: ${filters.city}`,
    filters.area && `Area: ${filters.area}`,
    filters.type && `Type: ${filters.type}`,
    filters.eventType && `Event: ${filters.eventType}`,
    filters.date && `Date: ${filters.date}`,
    filters.minCapacity && `Guests: ${filters.minCapacity}+`,
    filters.maxBudget && `Budget: Rs. ${Number(filters.maxBudget).toLocaleString()}`,
  ].filter(Boolean)

  const toggleWishlist = async (id) => {
    if (!user) {
      navigate('/login')
      return
    }
    if (user.role !== 'customer') {
      toastInfo('Customer account needed', 'Please login with a customer account to save halls to wishlist.')
      return
    }
    const hall = allVenues.find((v) => v.id === id)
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
      toastError('Wishlist update failed', err.message || 'Could not update wishlist. Please login again.')
    }
  }

  const toggleFacility = (f) => {
    setFilters((prev) => ({
      ...prev,
      selectedFacilities: prev.selectedFacilities.includes(f)
        ? prev.selectedFacilities.filter((x) => x !== f)
        : [...prev.selectedFacilities, f],
    }))
  }

  return (
    <div className="px-4 py-8 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="section-title">Find Your Venue</h1>
          <p className="mt-2 text-gray-500">
            {filtered.length} venue{filtered.length !== 1 ? 's' : ''} available
            {allVenues.length > 0 && filtered.length !== allVenues.length
              ? ` (filtered from ${allVenues.length})`
              : ''}
          </p>
          {activeSearchChips.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {activeSearchChips.map((chip) => (
                <span
                  key={chip}
                  className="rounded-full bg-velvet-burgundy/10 px-3 py-1 text-xs font-medium text-velvet-burgundy"
                >
                  {chip}
                </span>
              ))}
            </div>
          )}
          {loadError && (
            <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-600">{loadError}</div>
          )}
        </div>

        <SearchBar className="mb-8" areaOptions={areaOptions} />

        <div className="flex flex-col gap-6 lg:flex-row lg:gap-8">
          {/* Sidebar Filters */}
          {showFilters && (
            <button
              type="button"
              aria-label="Close filters"
              onClick={() => setShowFilters(false)}
              className="fixed inset-0 z-40 bg-velvet-charcoal/50 backdrop-blur-sm lg:hidden"
            />
          )}
          <aside
            className={`fixed inset-y-0 left-0 z-50 w-[min(100vw,20rem)] flex-shrink-0 overflow-y-auto bg-velvet-cream p-4 shadow-2xl transition-transform duration-300 ease-out lg:static lg:z-auto lg:w-72 lg:overflow-visible lg:bg-transparent lg:p-0 lg:shadow-none ${
              showFilters ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
            } ${showFilters ? 'block' : 'hidden lg:block'}`}
          >
            <div className="card-velvet lg:sticky lg:top-24 p-5 sm:p-6">
              <div className="mb-1 flex items-center justify-between gap-3">
                <h3 className="font-display text-lg font-semibold">Filters</h3>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="btn-ghost px-3 py-2 text-sm lg:hidden"
                >
                  Close
                </button>
              </div>

              <div className="mt-5">
                <label className="text-sm font-medium text-gray-600">City</label>
                <input
                  type="text"
                  className="input-velvet mt-1"
                  placeholder="e.g. Karachi"
                  value={filters.city}
                  onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                />
              </div>

              <div className="mt-4">
                <label className="text-sm font-medium text-gray-600">Area</label>
                <select
                  className="input-velvet mt-1"
                  value={filters.area}
                  onChange={(e) => setFilters({ ...filters, area: e.target.value })}
                >
                  <option disabled>Area</option>
                  <option value="">All Areas</option>
                  {areaOptions.map((area) => (
                    <option key={area} value={area}>{area}</option>
                  ))}
                </select>
              </div>

              <div className="mt-4">
                <label className="text-sm font-medium text-gray-600">Venue Type</label>
                <select
                  className="input-velvet mt-1"
                  value={filters.type}
                  onChange={(e) => setFilters({ ...filters, type: e.target.value })}
                >
                  <option disabled>Venue Type</option>
                  <option value="">All Types</option>
                  {venueTypes.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="mt-4">
                <label className="text-sm font-medium text-gray-600">Min Capacity</label>
                <input
                  type="number"
                  className="input-velvet mt-1"
                  placeholder="e.g. 500"
                  value={filters.minCapacity}
                  onChange={(e) => setFilters({ ...filters, minCapacity: e.target.value })}
                />
              </div>

              <div className="mt-4">
                <label className="text-sm font-medium text-gray-600">Max Budget (Rs.)</label>
                <input
                  type="number"
                  className="input-velvet mt-1"
                  placeholder="e.g. 1000000"
                  value={filters.maxBudget}
                  onChange={(e) => setFilters({ ...filters, maxBudget: e.target.value })}
                />
              </div>

              <div className="mt-4">
                <label className="text-sm font-medium text-gray-600">Setting</label>
                <select
                  className="input-velvet mt-1"
                  value={filters.indoor}
                  onChange={(e) => setFilters({ ...filters, indoor: e.target.value })}
                >
                  <option disabled>Setting</option>
                  <option value="">Indoor & Outdoor</option>
                  <option value="indoor">Indoor Only</option>
                  <option value="outdoor">Outdoor Only</option>
                </select>
              </div>

              <label className="mt-4 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={filters.verified}
                  onChange={(e) => setFilters({ ...filters, verified: e.target.checked })}
                  className="rounded border-velvet-gold/40 text-velvet-burgundy focus:ring-velvet-burgundy"
                />
                <span className="text-sm">Verified Only</span>
              </label>

              <div className="mt-4">
                <label className="text-sm font-medium text-gray-600">Facilities</label>
                <div className="mt-2 max-h-48 space-y-2 overflow-y-auto">
                  {facilities.slice(0, 8).map((f) => (
                    <label key={f} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={filters.selectedFacilities.includes(f)}
                        onChange={() => toggleFacility(f)}
                        className="rounded border-velvet-gold/40 text-velvet-burgundy focus:ring-velvet-burgundy"
                      />
                      <span className="text-sm">{f}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                onClick={clearAllFilters}
                className="btn-ghost mt-4 w-full text-sm"
              >
                Clear Filters
              </button>
            </div>
          </aside>

          {/* Results */}
          <div className="min-w-0 flex-1">
            <div className="mb-6 flex items-center justify-between gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="btn-ghost min-h-11 px-4 lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Filters
              </button>
              <div className="ml-auto flex gap-1 rounded-xl border border-velvet-gold/20 p-1">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${viewMode === 'grid' ? 'bg-velvet-burgundy text-white' : ''}`}
                  aria-label="Grid view"
                >
                  <Grid3X3 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg ${viewMode === 'list' ? 'bg-velvet-burgundy text-white' : ''}`}
                  aria-label="List view"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="card-velvet p-12 text-center">
                <p className="text-lg text-gray-500">No venues match your search.</p>
                <p className="mt-1 text-sm text-gray-400">Try a different city, type, guest count, or budget.</p>
                <button
                  onClick={clearAllFilters}
                  className="btn-primary mt-4"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className={viewMode === 'grid' ? 'grid gap-6 sm:grid-cols-2' : 'space-y-4'}>
                {filtered.map((venue) => (
                  <VenueCard
                    key={venue.id}
                    venue={venue}
                    onWishlist={toggleWishlist}
                    isWishlisted={wishlistIds.includes(venue.id)}
                    viewMode={viewMode}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
