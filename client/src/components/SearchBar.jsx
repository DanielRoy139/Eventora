import { Search, MapPin, Calendar, Users, Wallet } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { venueTypes, eventTypes } from '../constants'
import { api } from '../services/api'

const emptyFilters = {
  city: '',
  area: '',
  venueType: '',
  eventType: '',
  date: '',
  guests: '',
  budget: '',
}

export default function SearchBar({ className = '', compact = false, areaOptions = [] }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [loadedAreas, setLoadedAreas] = useState([])
  const [filters, setFilters] = useState(() => ({
    city: searchParams.get('city') || 'Karachi',
    area: searchParams.get('area') || '',
    venueType: searchParams.get('venueType') || '',
    eventType: searchParams.get('eventType') || '',
    date: searchParams.get('date') || '',
    guests: searchParams.get('guests') || '',
    budget: searchParams.get('budget') || '',
  }))

  // Keep form in sync when URL changes (e.g. after search or clear)
  useEffect(() => {
    setFilters({
      city: searchParams.get('city') || (searchParams.toString() ? '' : 'Karachi'),
      area: searchParams.get('area') || '',
      venueType: searchParams.get('venueType') || '',
      eventType: searchParams.get('eventType') || '',
      date: searchParams.get('date') || '',
      guests: searchParams.get('guests') || '',
      budget: searchParams.get('budget') || '',
    })
  }, [searchParams])

  // Load areas from venues when parent does not pass options (e.g. Home page)
  useEffect(() => {
    if (areaOptions.length > 0) return
    api.getVenues()
      .then((d) => {
        const areas = [...new Set((d.venues || []).map((v) => v.area).filter(Boolean))].sort()
        setLoadedAreas(areas)
      })
      .catch(() => setLoadedAreas([]))
  }, [areaOptions.length])

  const areas = useMemo(
    () => (areaOptions.length > 0 ? areaOptions : loadedAreas),
    [areaOptions, loadedAreas]
  )

  const handleSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== '' && val != null) params.set(key, String(val).trim())
    })
    navigate(`/venues?${params.toString()}`)
  }

  if (compact) {
    return (
      <form onSubmit={handleSearch} className={`flex gap-2 ${className}`}>
        <input
          type="text"
          placeholder="Search venues..."
          className="input-velvet flex-1"
          value={filters.city}
          onChange={(e) => setFilters({ ...filters, city: e.target.value })}
        />
        <button type="submit" className="btn-primary px-4">
          <Search className="h-5 w-5" />
        </button>
      </form>
    )
  }

  return (
    <form onSubmit={handleSearch} className={`glass-panel p-6 ${className}`}>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-velvet-burgundy/60" />
          <input
            type="text"
            placeholder="City"
            className="input-velvet pl-11"
            value={filters.city}
            onChange={(e) => setFilters({ ...filters, city: e.target.value })}
          />
        </div>
        <div className="relative">
          <MapPin className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-velvet-burgundy/40" />
          <select
            className="input-velvet pl-11"
            value={filters.area}
            onChange={(e) => setFilters({ ...filters, area: e.target.value })}
          >
            <option value="" disabled hidden>Area</option>
            {areas.map((area) => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>
        </div>
        <div className="relative">
          <select
            className="input-velvet"
            value={filters.venueType}
            onChange={(e) => setFilters({ ...filters, venueType: e.target.value })}
          >
            <option value="" disabled hidden>Venue Type</option>
            {venueTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="relative">
          <select
            className="input-velvet"
            value={filters.eventType}
            onChange={(e) => setFilters({ ...filters, eventType: e.target.value })}
          >
            <option value="" disabled hidden>Event Type</option>
            {eventTypes.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-velvet-burgundy/60" />
          <input
            type="date"
            className="input-velvet pl-11"
            value={filters.date}
            onChange={(e) => setFilters({ ...filters, date: e.target.value })}
          />
        </div>
        <div className="relative">
          <Users className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-velvet-burgundy/60" />
          <input
            type="number"
            min="1"
            placeholder="Guest Count"
            className="input-velvet pl-11"
            value={filters.guests}
            onChange={(e) => setFilters({ ...filters, guests: e.target.value })}
          />
        </div>
        <div className="relative lg:col-span-2">
          <Wallet className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-velvet-burgundy/60" />
          <input
            type="number"
            min="0"
            placeholder="Max Budget (Rs.)"
            className="input-velvet pl-11"
            value={filters.budget}
            onChange={(e) => setFilters({ ...filters, budget: e.target.value })}
          />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="submit" className="btn-primary">
          <Search className="h-5 w-5" />
          Search Venues
        </button>
        <button
          type="button"
          className="btn-ghost text-sm"
          onClick={() => {
            setFilters({ ...emptyFilters, city: 'Karachi' })
            navigate('/venues')
          }}
        >
          Clear Search
        </button>
      </div>
    </form>
  )
}
