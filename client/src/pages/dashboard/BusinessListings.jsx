import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { ImagePlus, Upload, X, Images, Trash2, Plus, MapPin } from 'lucide-react'
import { api } from '../../services/api'
import { facilities as FACILITY_OPTIONS } from '../../constants'
import MapView from '../../components/MapView'

const KARACHI_AREAS = [
  'Gulshan-e-Iqbal',
  'North Nazimabad',
  'Clifton',
  'DHA',
  'DHA Phase 6',
  'DHA Phase 8',
  'Bahadurabad',
  'Scheme 33',
  'Super Highway',
  'Malir',
  'Korangi',
  'PECHS',
  'Saddar',
  'Gulistan-e-Johar',
  'Nazimabad',
  'Tariq Road',
  'University Road',
  'Baldia Town',
  'F.B. Area',
  'Shahrah-e-Faisal',
  'Kemari',
  'Lalazar',
  'Tipu Sultan Road',
]

const emptyForm = {
  name: '',
  venue_type: 'Marriage Hall',
  capacity: '',
  price_min: '',
  price_max: '',
  description: '',
  city: 'Karachi',
  area: '',
  address: '',
  latitude: '',
  longitude: '',
  image_url: '',
}

function Field({ label, children, className = '' }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-sm font-medium text-gray-700">{label}</label>
      {children}
    </div>
  )
}

export default function BusinessListings() {
  const [venues, setVenues] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [selectedFacilities, setSelectedFacilities] = useState([])
  const [coordPaste, setCoordPaste] = useState('')
  const [gallery, setGallery] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [modalMounted, setModalMounted] = useState(false)
  const [modalActive, setModalActive] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [areaFilter, setAreaFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [customArea, setCustomArea] = useState('')
  const [loadError, setLoadError] = useState('')
  const [business, setBusiness] = useState(null)
  const approvalKnown = business != null
  const isApproved = business?.verified === true || business?.verification_status === 'approved'

  const load = () => {
    api.getBusinessDashboard()
      .then((d) => {
        setVenues(d.venues || [])
        setBusiness(d.business || null)
        setLoadError('')
      })
      .catch(() => {
        setVenues([])
        setLoadError('Could not load venues. Make sure you are logged in as business and the API is running.')
      })
  }

  useEffect(() => { load() }, [])

  const closeForm = () => {
    setShowForm(false)
  }

  useEffect(() => {
    if (showForm) {
      setModalMounted(true)
      let secondFrame = 0
      const firstFrame = requestAnimationFrame(() => {
        secondFrame = requestAnimationFrame(() => setModalActive(true))
      })
      return () => {
        cancelAnimationFrame(firstFrame)
        cancelAnimationFrame(secondFrame)
      }
    }

    setModalActive(false)
    const timer = window.setTimeout(() => {
      setModalMounted(false)
      setEditingId(null)
      setForm(emptyForm)
      setSelectedFacilities([])
      setCoordPaste('')
      setGallery([])
      setCustomArea('')
      setError('')
    }, 240)
    return () => window.clearTimeout(timer)
  }, [showForm])

  useEffect(() => {
    if (!modalMounted) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') closeForm()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [modalMounted])

  const areaOptions = useMemo(() => {
    const fromVenues = venues.map((v) => v.area).filter(Boolean)
    return [...new Set([...fromVenues, ...KARACHI_AREAS])].sort((a, b) => a.localeCompare(b))
  }, [venues])

  // Areas that actually have venues (for filter chips)
  const venueAreas = useMemo(() => {
    return [...new Set(venues.map((v) => v.area).filter(Boolean))].sort()
  }, [venues])

  const venueTypes = useMemo(() => {
    return [...new Set(venues.map((v) => v.venue_type).filter(Boolean))].sort()
  }, [venues])

  const filteredVenues = useMemo(() => {
    return venues.filter((v) => {
      const matchesArea =
        areaFilter === 'all'
        || (areaFilter === 'Unspecified' && !v.area)
        || (v.area || '').toLowerCase() === areaFilter.toLowerCase()
      const matchesType =
        typeFilter === 'all'
        || (typeFilter === 'Unspecified' && !v.venue_type)
        || (v.venue_type || '').toLowerCase() === typeFilter.toLowerCase()
      return matchesArea && matchesType
    })
  }, [venues, areaFilter, typeFilter])

  const areaCounts = useMemo(() => {
    const counts = {}
    for (const v of venues) {
      const key = v.area || 'Unspecified'
      counts[key] = (counts[key] || 0) + 1
    }
    return counts
  }, [venues])

  const typeCounts = useMemo(() => {
    const counts = {}
    for (const v of venues) {
      const key = v.venue_type || 'Unspecified'
      counts[key] = (counts[key] || 0) + 1
    }
    return counts
  }, [venues])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const toggleFacility = (name) => {
    setSelectedFacilities((prev) =>
      prev.includes(name) ? prev.filter((f) => f !== name) : [...prev, name]
    )
  }

  const uploadMainImage = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const url = await api.uploadImage(file)
      setForm((f) => ({ ...f, image_url: url }))
    } catch (err) {
      setError(err.message || 'Main image upload failed')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const uploadGalleryImages = async (e) => {
    const files = e.target.files
    if (!files?.length) return
    const remaining = 5 - gallery.length
    if (remaining <= 0) {
      setError('Maximum 5 gallery images allowed')
      e.target.value = ''
      return
    }
    const selected = Array.from(files).slice(0, remaining)
    setUploading(true)
    setError('')
    try {
      const urls = await api.uploadImages(selected)
      setGallery((g) => [...g, ...urls].slice(0, 5))
    } catch (err) {
      setError(err.message || 'Gallery upload failed')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const removeGalleryImage = (url) => {
    setGallery((g) => g.filter((u) => u !== url))
  }

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const selectedArea = form.area === '__custom__' ? customArea.trim() : form.area
      const payload = {
        ...form,
        area: selectedArea,
        capacity: Number(form.capacity),
        price_min: Number(form.price_min),
        price_max: Number(form.price_max),
        latitude: form.latitude !== '' ? Number(form.latitude) : null,
        longitude: form.longitude !== '' ? Number(form.longitude) : null,
        image_url: form.image_url || '',
        gallery_urls: gallery.slice(0, 5),
        facilities: selectedFacilities,
      }

      if (editingId) {
        await api.updateVenue(editingId, payload)
      } else {
        await api.createVenue(payload)
      }

      load()
      setShowForm(false)
      if (selectedArea) setAreaFilter(selectedArea)
      if (form.venue_type) setTypeFilter(form.venue_type)
    } catch (err) {
      setError(err.message || 'Failed to save venue')
    } finally {
      setSaving(false)
    }
  }

  const startEdit = async (v) => {
    if (!isApproved) {
      setError('Your business is pending admin approval. You can edit venues after approval.')
      return
    }
    setEditingId(v.id)
    setForm({
      name: v.name || '',
      venue_type: v.venue_type || 'Marriage Hall',
      capacity: String(v.capacity || ''),
      price_min: String(v.price_min || ''),
      price_max: String(v.price_max || ''),
      description: v.description || '',
      city: v.city || 'Karachi',
      area: v.area || '',
      address: v.address || '',
      latitude: v.latitude != null ? String(v.latitude) : '',
      longitude: v.longitude != null ? String(v.longitude) : '',
      image_url: v.image_url || v.image || '',
    })
    setSelectedFacilities(Array.isArray(v.facilities) ? v.facilities : [])
    setCoordPaste(
      v.latitude != null && v.longitude != null ? `${v.latitude}, ${v.longitude}` : ''
    )
    setCustomArea('')
    setShowForm(true)
    setError('')
    try {
      const { images } = await api.getVenueImages(v.id)
      const primary = images.find((i) => i.is_primary)?.image_url
      const others = images.filter((i) => !i.is_primary).map((i) => i.image_url)
      setGallery(others.slice(0, 5))
      if (primary) setForm((f) => ({ ...f, image_url: primary }))
    } catch {
      setGallery([])
    }
  }

  const handleDelete = async (v) => {
    if (!isApproved) {
      setError('Your business is pending admin approval. You can edit venues after approval.')
      return
    }
    const ok = window.confirm(`Delete "${v.name}"? This cannot be undone.`)
    if (!ok) return
    setDeletingId(v.id)
    setError('')
    try {
      await api.deleteVenue(v.id)
      if (editingId === v.id) {
        setShowForm(false)
      }
      load()
    } catch (err) {
      setError(err.message || 'Failed to delete venue')
    } finally {
      setDeletingId(null)
    }
  }

  const openAddForm = () => {
    if (!isApproved) {
      setError('Your business is pending admin approval. You can list venues after approval.')
      return
    }
    setShowForm(true)
    setEditingId(null)
    setForm({
      ...emptyForm,
      area: areaFilter !== 'all' ? areaFilter : '',
      venue_type: typeFilter !== 'all' && typeFilter !== 'Unspecified'
        ? typeFilter
        : emptyForm.venue_type,
    })
    setSelectedFacilities([])
    setCoordPaste('')
    setGallery([])
    setCustomArea('')
    setError('')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">My Venue Listings</h2>
          <p className="text-sm text-gray-500">
            {filteredVenues.length} of {venues.length} venue{venues.length !== 1 ? 's' : ''}
            {areaFilter !== 'all' ? ` in ${areaFilter}` : ''}
            {typeFilter !== 'all' ? ` · ${typeFilter}` : ''}
          </p>
        </div>
        <button onClick={openAddForm} className="btn-primary text-sm" disabled={!approvalKnown || !isApproved}>
          <Plus className="h-4 w-4" /> Add Venue
        </button>
      </div>

      {approvalKnown && !isApproved && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Your business is waiting for admin approval. You cannot list venues until the admin approves your account.
        </div>
      )}

      {/* Area and venue type filters */}
      <div className="card-velvet p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 w-full flex-1 sm:min-w-[220px]">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Filter venues by Area</label>
            <select
              className="input-velvet"
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
            >
              <option disabled>Area</option>
              <option value="all">All Areas ({venues.length})</option>
              {venueAreas.map((area) => (
                <option key={area} value={area}>
                  {area} ({areaCounts[area] || 0})
                </option>
              ))}
              {venues.some((v) => !v.area) && (
                <option value="Unspecified">Unspecified ({areaCounts.Unspecified || 0})</option>
              )}
            </select>
          </div>
          <div className="min-w-0 w-full flex-1 sm:min-w-[220px]">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Filter venues by Type</label>
            <select
              className="input-velvet"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option disabled>Venue Type</option>
              <option value="all">All Venue Types ({venues.length})</option>
              {venueTypes.map((type) => (
                <option key={type} value={type}>
                  {type} ({typeCounts[type] || 0})
                </option>
              ))}
              {venues.some((v) => !v.venue_type) && (
                <option value="Unspecified">Unspecified ({typeCounts.Unspecified || 0})</option>
              )}
            </select>
          </div>
          <button type="button" onClick={openAddForm} className="btn-secondary text-sm" disabled={!approvalKnown || !isApproved}>
            <Plus className="h-4 w-4" /> Add Venue
            {areaFilter !== 'all' && areaFilter !== 'Unspecified' ? ` in ${areaFilter}` : ''}
          </button>
          {(areaFilter !== 'all' || typeFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setAreaFilter('all')
                setTypeFilter('all')
              }}
              className="btn-ghost text-sm"
            >
              Clear Filters
            </button>
          )}
        </div>

        {/* Quick chips from areas that have venues */}
        <div className="mt-3">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">Your venue areas</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAreaFilter('all')}
                className={`min-h-10 rounded-full px-3.5 py-2 text-xs font-medium transition-colors ${
                  areaFilter === 'all'
                    ? 'bg-velvet-burgundy text-white'
                    : 'bg-velvet-cream text-gray-600 hover:bg-velvet-burgundy/10'
                }`}
              >
                All ({venues.length})
              </button>
              {venueAreas.map((area) => (
                <button
                  key={area}
                  type="button"
                  onClick={() => setAreaFilter(area)}
                  className={`min-h-10 rounded-full px-3.5 py-2 text-xs font-medium transition-colors ${
                    areaFilter === area
                      ? 'bg-velvet-burgundy text-white'
                      : 'bg-velvet-cream text-gray-600 hover:bg-velvet-burgundy/10'
                  }`}
                >
                {area} ({areaCounts[area] || 0})
              </button>
            ))}
          </div>
        </div>

        {/* Quick chips from venue types that have listings */}
        <div className="mt-4 border-t border-velvet-gold/15 pt-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">Your venue types</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
                className={`min-h-10 rounded-full px-3.5 py-2 text-xs font-medium transition-colors ${
                  typeFilter === 'all'
                    ? 'bg-velvet-burgundy text-white'
                    : 'bg-velvet-cream text-gray-600 hover:bg-velvet-burgundy/10'
                }`}
              >
                All ({venues.length})
              </button>
              {venueTypes.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`min-h-10 rounded-full px-3.5 py-2 text-xs font-medium transition-colors ${
                    typeFilter === type
                      ? 'bg-velvet-burgundy text-white'
                      : 'bg-velvet-cream text-gray-600 hover:bg-velvet-burgundy/10'
                  }`}
                >
                {type} ({typeCounts[type] || 0})
              </button>
            ))}
          </div>
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{loadError}</div>
      )}
      {error && !showForm && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</div>
      )}

      {/* Existing venues heading */}
      <div className="flex items-center justify-between">
        <h3 className="font-display text-base font-semibold text-velvet-charcoal">
          Existing Venues
          {areaFilter !== 'all' ? ` — ${areaFilter}` : ''}
          {typeFilter !== 'all' ? ` · ${typeFilter}` : ''}
        </h3>
        <span className="text-sm text-gray-500">{filteredVenues.length} shown</span>
      </div>

      {modalMounted && createPortal(
        <div
          className={`fixed inset-0 z-[90] flex items-end justify-center bg-velvet-charcoal/55 p-0 backdrop-blur-[2px] transition-opacity duration-200 ease-out sm:items-center sm:p-4 ${
            modalActive ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={closeForm}
        >
          <div
            className={`flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-velvet transition-all duration-200 ease-out sm:rounded-3xl ${
              modalActive ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-6 scale-95 opacity-0'
            }`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="venue-form-title"
          >
            <div className="flex items-start justify-between gap-3 border-b border-velvet-gold/15 px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-velvet-gold">
                  {editingId ? 'Edit listing' : 'New listing'}
                </p>
                <h3 id="venue-form-title" className="mt-1 font-display text-xl font-semibold text-velvet-charcoal">
                  {editingId ? 'Edit Venue' : 'Add Venue'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-2 text-gray-400 hover:bg-velvet-cream hover:text-velvet-charcoal"
                aria-label="Close venue form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
        <form onSubmit={submit} className="grid gap-4 overflow-y-auto p-5 sm:grid-cols-2 sm:p-6">
          <Field label="Venue Name">
            <input className="input-velvet" value={form.name} onChange={set('name')} required />
          </Field>

          <Field label="Venue Type">
            <select className="input-velvet" value={form.venue_type} onChange={set('venue_type')}>
              <option disabled>Venue Type</option>
              {['Marriage Hall', 'Banquet Hall', 'Ballroom', 'Event Lawn', 'Farmhouse', 'Conference Hall', 'Rooftop Venue'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>

          <Field label="Guest Capacity">
            <input className="input-velvet" type="number" min="1" value={form.capacity} onChange={set('capacity')} required />
          </Field>

          <Field label="Minimum Price (Rs.)">
            <input className="input-velvet" type="number" min="0" value={form.price_min} onChange={set('price_min')} required />
          </Field>

          <Field label="Maximum Price (Rs.)">
            <input className="input-velvet" type="number" min="0" value={form.price_max} onChange={set('price_max')} required />
          </Field>

          <Field label="City">
            <input className="input-velvet" value={form.city} onChange={set('city')} required />
          </Field>

          <Field label="Area / Locality">
            <select
              className="input-velvet"
              value={form.area === '__custom__' || (!areaOptions.includes(form.area) && form.area) ? (areaOptions.includes(form.area) ? form.area : '__custom__') : form.area}
              onChange={(e) => {
                if (e.target.value === '__custom__') {
                  setForm((f) => ({ ...f, area: '__custom__' }))
                } else {
                  setForm((f) => ({ ...f, area: e.target.value }))
                  setCustomArea('')
                }
              }}
              required
            >
              <option value="" disabled hidden>Select area</option>
              {areaOptions.map((area) => (
                <option key={area} value={area}>{area}</option>
              ))}
              <option value="__custom__">Other / Custom area...</option>
            </select>
            {(form.area === '__custom__' || (form.area && !areaOptions.includes(form.area))) && (
              <input
                className="input-velvet mt-2"
                placeholder="Enter custom area name"
                value={form.area === '__custom__' ? customArea : form.area}
                onChange={(e) => {
                  setCustomArea(e.target.value)
                  setForm((f) => ({ ...f, area: '__custom__' }))
                }}
                required
              />
            )}
          </Field>

          <Field label="Full Address" className="sm:col-span-2">
            <input
              className="input-velvet"
              value={form.address}
              onChange={set('address')}
              placeholder="Street, block, landmark, city"
            />
          </Field>

          <div className="sm:col-span-2 rounded-xl border border-velvet-gold/20 p-4">
            <div className="mb-3 flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 text-velvet-burgundy" />
              <div>
                <p className="text-sm font-medium text-gray-700">Hall Location (Exact Map Pin)</p>
                <p className="text-xs text-gray-500">
                  Paste latitude & longitude so the public hall page shows the exact pin.
                  In Google Maps: right-click the building → click the coordinates to copy → paste below
                  (or paste both as <code className="text-velvet-burgundy">24.9207, 67.0822</code>).
                </p>
              </div>
            </div>
            <div className="mb-3">
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Paste coordinates</label>
              <input
                className="input-velvet"
                placeholder="24.9207, 67.0822"
                value={coordPaste}
                onChange={(e) => {
                  const raw = e.target.value
                  setCoordPaste(raw)
                  const match = raw.match(/(-?\d+\.?\d*)\s*[, ]\s*(-?\d+\.?\d*)/)
                  if (match) {
                    setForm((f) => ({
                      ...f,
                      latitude: match[1],
                      longitude: match[2],
                    }))
                  }
                }}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Latitude">
                <input
                  className="input-velvet"
                  type="number"
                  step="any"
                  placeholder="e.g. 24.9207"
                  value={form.latitude}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, latitude: e.target.value }))
                    setCoordPaste('')
                  }}
                />
              </Field>
              <Field label="Longitude">
                <input
                  className="input-velvet"
                  type="number"
                  step="any"
                  placeholder="e.g. 67.0822"
                  value={form.longitude}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, longitude: e.target.value }))
                    setCoordPaste('')
                  }}
                />
              </Field>
            </div>
            {Number.isFinite(Number(form.latitude)) && Number.isFinite(Number(form.longitude)) && (
              <div className="mt-4">
                <MapView
                  lat={Number(form.latitude)}
                  lng={Number(form.longitude)}
                  name={form.name || 'Hall location'}
                  address={form.address || [form.area, form.city].filter(Boolean).join(', ')}
                />
              </div>
            )}
          </div>

          <Field label="Description" className="sm:col-span-2">
            <textarea
              className="input-velvet"
              rows={3}
              value={form.description}
              onChange={set('description')}
              placeholder="Describe ambiance and best event types..."
            />
          </Field>

          <div className="sm:col-span-2 rounded-xl border border-velvet-gold/20 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-gray-700">Facilities</p>
                <p className="text-xs text-gray-500">Select what this hall offers (shown on venue page)</p>
              </div>
              <span className="rounded-full bg-velvet-cream px-3 py-1 text-xs font-medium text-velvet-burgundy">
                {selectedFacilities.length} selected
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {FACILITY_OPTIONS.map((f) => {
                const checked = selectedFacilities.includes(f)
                return (
                  <label
                    key={f}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
                      checked
                        ? 'border-velvet-burgundy bg-velvet-burgundy/5 text-velvet-charcoal'
                        : 'border-velvet-gold/20 text-gray-600 hover:bg-velvet-cream'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="rounded text-velvet-burgundy focus:ring-velvet-burgundy"
                      checked={checked}
                      onChange={() => toggleFacility(f)}
                    />
                    {f}
                  </label>
                )
              })}
            </div>
          </div>

          <div className="sm:col-span-2 rounded-xl border border-velvet-gold/20 p-4">
            <label className="mb-1 flex items-center gap-2 text-sm font-medium text-gray-700">
              <ImagePlus className="h-4 w-4" /> Main venue image
            </label>
            <p className="mb-3 text-xs text-gray-500">
              Upload the cover photo customers see on venue cards and the detail page (from your computer).
            </p>
            <label className={`btn-secondary inline-flex cursor-pointer items-center gap-2 text-sm ${uploading ? 'opacity-60' : ''}`}>
              <Upload className="h-4 w-4" />
              {uploading ? 'Uploading...' : form.image_url ? 'Replace main image' : 'Upload main image'}
              <input type="file" accept="image/*" className="hidden" onChange={uploadMainImage} disabled={uploading} />
            </label>
            {form.image_url ? (
              <div className="relative mt-3">
                <img src={form.image_url} alt="Cover preview" className="h-44 w-full rounded-xl border border-velvet-gold/20 object-cover" />
                <button type="button" onClick={() => setForm((f) => ({ ...f, image_url: '' }))} className="absolute right-2 top-2 rounded-full bg-white/90 p-1.5 shadow" title="Remove">
                  <X className="h-4 w-4 text-red-600" />
                </button>
              </div>
            ) : (
              <p className="mt-3 text-xs text-amber-700">No main image yet — upload one so your listing looks complete.</p>
            )}
          </div>

          <div className="sm:col-span-2 rounded-xl border border-velvet-gold/20 p-4">
            <label className="mb-1 flex items-center gap-2 text-sm font-medium text-gray-700">
              <Images className="h-4 w-4" /> Event gallery
            </label>
            <p className="mb-3 text-xs text-gray-500">
              Upload up to 5 extra photos of events or spaces at this venue ({gallery.length}/5).
            </p>
            <label
              className={`btn-secondary inline-flex cursor-pointer items-center gap-2 text-sm ${uploading || gallery.length >= 5 ? 'pointer-events-none opacity-60' : ''}`}
            >
              <Upload className="h-4 w-4" />
              {uploading ? 'Uploading...' : gallery.length >= 5 ? 'Gallery full (5/5)' : 'Upload gallery photos'}
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={uploadGalleryImages}
                disabled={uploading || gallery.length >= 5}
              />
            </label>
            {gallery.length > 0 ? (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {gallery.map((url) => (
                  <div key={url} className="relative">
                    <img src={url} alt="Gallery" className="aspect-square w-full rounded-lg object-cover" />
                    <button type="button" onClick={() => removeGalleryImage(url)} className="absolute right-1 top-1 rounded-full bg-white/90 p-1 shadow" title="Remove">
                      <X className="h-3.5 w-3.5 text-red-600" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-gray-500">No gallery photos yet. Add photos from past events or different rooms.</p>
            )}
          </div>

          {error && <p className="sm:col-span-2 text-sm text-red-600">{error}</p>}

          <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
            <button type="button" onClick={closeForm} className="btn-ghost text-sm">
              Cancel
            </button>
            <button type="submit" disabled={saving || uploading} className="btn-primary">
              {saving ? 'Saving...' : editingId ? 'Update Venue' : 'Upload Listing'}
            </button>
          </div>
        </form>
          </div>
        </div>,
        document.body
      )}

      {filteredVenues.length === 0 ? (
        <div className="card-velvet p-10 text-center">
          <p className="text-gray-500">
            {areaFilter === 'all' && typeFilter === 'all'
              ? (isApproved
                ? 'No venues yet. Click Add Venue to create one.'
                : 'No venues yet. Listings stay locked until an admin approves your business.')
              : 'No venues match the selected filters.'}
          </p>
          <button type="button" onClick={openAddForm} className="btn-primary mt-4 text-sm" disabled={!approvalKnown || !isApproved}>
            <Plus className="h-4 w-4" /> Add Venue
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          {filteredVenues.map((v) => (
            <div key={v.id} className="card-velvet overflow-hidden">
              {(v.image_url || v.image) ? (
                <img src={v.image_url || v.image} alt={v.name} className="h-40 w-full object-cover" />
              ) : (
                <div className="flex h-40 items-center justify-center bg-velvet-cream text-sm text-gray-400">
                  No cover image
                </div>
              )}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{v.name}</p>
                    <p className="text-sm text-gray-500">{v.venue_type} · {v.capacity} guests</p>
                  </div>
                  {v.area && (
                    <span className="shrink-0 rounded-full bg-velvet-burgundy/10 px-2.5 py-0.5 text-xs font-medium text-velvet-burgundy">
                      {v.area}
                    </span>
                  )}
                </div>
                {(v.address || v.city) && (
                  <p className="mt-1 text-xs text-gray-400">
                    {v.address || [v.area, v.city].filter(Boolean).join(', ')}
                  </p>
                )}
                {(v.facilities || []).length > 0 && (
                  <p className="mt-2 text-xs text-gray-500">
                    {(v.facilities || []).slice(0, 3).join(' · ')}
                    {(v.facilities || []).length > 3 ? ` +${v.facilities.length - 3} more` : ''}
                  </p>
                )}
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className={`inline-block rounded-full px-2 py-0.5 text-xs ${v.verified ? 'bg-velvet-gold/15 text-velvet-burgundy' : 'bg-gray-100 text-gray-500'}`}>
                    {v.verified ? 'Verified' : 'Pending Verification'}
                  </span>
                  <div className="flex items-center gap-3">
                    <button onClick={() => startEdit(v)} disabled={!isApproved} className="text-sm text-velvet-burgundy hover:underline disabled:cursor-not-allowed disabled:opacity-40">
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(v)}
                      disabled={!isApproved || deletingId === v.id}
                      className="inline-flex items-center gap-1 text-sm text-red-600 hover:underline disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {deletingId === v.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
