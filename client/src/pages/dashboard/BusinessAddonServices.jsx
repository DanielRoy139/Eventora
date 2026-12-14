import { useEffect, useState } from 'react'
import { Check, Pencil, Plus, Save, Sparkles, Trash2, X } from 'lucide-react'
import { api } from '../../services/api'
import { formatPrice } from '../../utils/format'

const emptyForm = { name: '', category: 'services', price: '', active: true }
const categories = ['media', 'entertainment', 'equipment', 'decoration', 'services']

export default function BusinessAddonServices() {
  const [venues, setVenues] = useState([])
  const [venueId, setVenueId] = useState('')
  const [addons, setAddons] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.getBusinessDashboard()
      .then((data) => {
        const nextVenues = data.venues || []
        setVenues(nextVenues)
        if (nextVenues[0]) setVenueId(String(nextVenues[0].id))
      })
      .catch((err) => setError(err.message || 'Could not load your venues'))
      .finally(() => setLoading(false))
  }, [])

  const loadAddons = async (id) => {
    if (!id) {
      setAddons([])
      return
    }
    setLoading(true)
    setError('')
    try {
      const data = await api.getBusinessVenueAddons(id)
      setAddons(data.addons || [])
    } catch (err) {
      setError(err.message || 'Could not load add-on services')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadAddons(venueId)
  }, [venueId])

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!venueId) return
    setSaving(true)
    setError('')
    try {
      if (editingId) {
        await api.updateBusinessVenueAddon(venueId, editingId, {
          ...form,
          price: Number(form.price),
        })
      } else {
        await api.createBusinessVenueAddon(venueId, {
          ...form,
          price: Number(form.price),
        })
      }
      resetForm()
      await loadAddons(venueId)
    } catch (err) {
      setError(err.message || 'Could not save this service')
    } finally {
      setSaving(false)
    }
  }

  const editAddon = (addon) => {
    setEditingId(addon.id)
    setForm({
      name: addon.name,
      category: addon.category || 'services',
      price: String(addon.price),
      active: addon.active !== false,
    })
  }

  const toggleActive = async (addon) => {
    setError('')
    try {
      await api.updateBusinessVenueAddon(venueId, addon.id, { active: !addon.active })
      await loadAddons(venueId)
    } catch (err) {
      setError(err.message || 'Could not update this service')
    }
  }

  const removeAddon = async (addon) => {
    if (!window.confirm(`Delete "${addon.name}" from this venue?`)) return
    setError('')
    try {
      await api.deleteBusinessVenueAddon(venueId, addon.id)
      if (editingId === addon.id) resetForm()
      await loadAddons(venueId)
    } catch (err) {
      setError(err.message || 'Could not delete this service')
    }
  }

  const selectedVenue = venues.find((venue) => String(venue.id) === venueId)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.16em] text-velvet-gold">Venue pricing</span>
          <h2 className="mt-1 font-display text-2xl font-semibold">Add-on Services</h2>
          <p className="mt-1 text-sm text-gray-500">
            Set independent services and prices for each of your venues.
          </p>
        </div>
        {venues.length > 0 && (
          <div className="w-full min-w-0 sm:min-w-[260px]">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Manage services for</label>
            <select
              className="input-velvet"
              value={venueId}
              onChange={(event) => {
                setVenueId(event.target.value)
                resetForm()
              }}
            >
              <option disabled>Select Venue</option>
              {venues.map((venue) => (
                <option key={venue.id} value={venue.id}>{venue.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</div>}

      {!loading && venues.length === 0 ? (
        <div className="card-velvet p-10 text-center text-gray-500">
          Add a venue listing before creating add-on services.
        </div>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
          <form onSubmit={submit} className="card-velvet space-y-4 p-5 xl:sticky xl:top-24">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-display text-lg font-semibold">
                  {editingId ? 'Edit service' : 'Add a service'}
                </p>
                <p className="text-xs text-gray-500">{selectedVenue?.name}</p>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-velvet-burgundy/10 text-velvet-burgundy">
                {editingId ? <Pencil className="h-4 w-4" /> : <Plus className="h-5 w-5" />}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Service name</label>
              <input
                className="input-velvet"
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                placeholder="e.g. Photography"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Category</label>
              <select
                className="input-velvet capitalize"
                value={form.category}
                onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              >
                <option disabled>Category</option>
                {categories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Price (Rs.)</label>
              <input
                className="input-velvet"
                type="number"
                min="0"
                step="1"
                value={form.price}
                onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))}
                placeholder="75000"
                required
              />
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-velvet-gold/20 p-3">
              <span>
                <span className="block text-sm font-medium">Available to customers</span>
                <span className="block text-xs text-gray-500">Show this service in Package Builder</span>
              </span>
              <input
                type="checkbox"
                checked={form.active}
                onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
                className="h-4 w-4 rounded text-velvet-burgundy focus:ring-velvet-burgundy"
              />
            </label>
            <div className="flex gap-2">
              <button type="submit" disabled={saving || !venueId} className="btn-primary flex-1 text-sm">
                <Save className="h-4 w-4" /> {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add service'}
              </button>
              {editingId && (
                <button type="button" onClick={resetForm} className="btn-ghost px-3" aria-label="Cancel edit">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>

          <section className="card-velvet overflow-hidden">
            <div className="flex items-center justify-between border-b border-velvet-gold/15 p-5">
              <div>
                <h3 className="font-display text-lg font-semibold">Services for {selectedVenue?.name || 'venue'}</h3>
                <p className="text-xs text-gray-500">{addons.length} service{addons.length !== 1 ? 's' : ''}</p>
              </div>
              <Sparkles className="h-5 w-5 text-velvet-gold" />
            </div>

            {loading ? (
              <p className="p-8 text-center text-sm text-gray-500">Loading services...</p>
            ) : addons.length === 0 ? (
              <p className="p-8 text-center text-sm text-gray-500">No services yet. Add the first one using the form.</p>
            ) : (
              <div className="divide-y divide-velvet-gold/10">
                {addons.map((addon) => (
                  <div key={addon.id} className={`flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 ${addon.active ? '' : 'bg-gray-50 opacity-65'}`}>
                    <button
                      type="button"
                      onClick={() => toggleActive(addon)}
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                        addon.active ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-200 text-gray-400'
                      }`}
                      title={addon.active ? 'Disable service' : 'Enable service'}
                    >
                      {addon.active ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-velvet-charcoal">{addon.name}</p>
                      <p className="text-xs capitalize text-gray-400">{addon.category || 'services'}</p>
                    </div>
                    <p className="min-w-0 text-left font-semibold text-velvet-burgundy sm:min-w-[110px] sm:text-right">
                      {formatPrice(addon.price)}
                    </p>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => editAddon(addon)} className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:bg-velvet-cream hover:text-velvet-burgundy" title="Edit">
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => removeAddon(addon)} className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
