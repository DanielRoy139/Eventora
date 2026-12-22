import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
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
  const [showForm, setShowForm] = useState(false)
  const [modalMounted, setModalMounted] = useState(false)
  const [modalActive, setModalActive] = useState(false)
  const [pendingDelete, setPendingDelete] = useState(null)
  const [showDelete, setShowDelete] = useState(false)
  const [deleteMounted, setDeleteMounted] = useState(false)
  const [deleteActive, setDeleteActive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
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

  const closeForm = () => {
    setShowForm(false)
  }

  const closeDelete = () => {
    if (deleting) return
    setShowDelete(false)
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
    }, 240)
    return () => window.clearTimeout(timer)
  }, [showForm])

  useEffect(() => {
    if (showDelete) {
      setDeleteMounted(true)
      let secondFrame = 0
      const firstFrame = requestAnimationFrame(() => {
        secondFrame = requestAnimationFrame(() => setDeleteActive(true))
      })
      return () => {
        cancelAnimationFrame(firstFrame)
        cancelAnimationFrame(secondFrame)
      }
    }

    setDeleteActive(false)
    const timer = window.setTimeout(() => {
      setDeleteMounted(false)
      setPendingDelete(null)
    }, 240)
    return () => window.clearTimeout(timer)
  }, [showDelete])

  useEffect(() => {
    if (!modalMounted && !deleteMounted) return undefined
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      if (deleteMounted) closeDelete()
      else closeForm()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [modalMounted, deleteMounted, deleting])

  const openAddForm = () => {
    setEditingId(null)
    setForm(emptyForm)
    setError('')
    setShowForm(true)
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
      closeForm()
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
    setError('')
    setShowForm(true)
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

  const askDelete = (addon) => {
    setError('')
    setPendingDelete(addon)
    setShowDelete(true)
  }

  const confirmDelete = async () => {
    if (!pendingDelete || !venueId) return
    setDeleting(true)
    setError('')
    try {
      await api.deleteBusinessVenueAddon(venueId, pendingDelete.id)
      if (editingId === pendingDelete.id) closeForm()
      setShowDelete(false)
      await loadAddons(venueId)
    } catch (err) {
      setError(err.message || 'Could not delete this service')
    } finally {
      setDeleting(false)
    }
  }

  const selectedVenue = venues.find((venue) => String(venue.id) === venueId)

  return (
    <div className="space-y-6">
      <div>
        <span className="text-xs font-semibold uppercase tracking-[0.16em] text-velvet-gold">Venue pricing</span>
        <h2 className="mt-1 font-display text-2xl font-semibold">Add-on Services</h2>
        <p className="mt-1 text-sm text-gray-500">
          Set independent services and prices for each of your venues.
        </p>
      </div>

      {venues.length > 0 && (
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="w-full min-w-0 sm:w-auto sm:min-w-[280px] sm:max-w-md">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Manage services for</label>
            <select
              className="input-velvet"
              value={venueId}
              onChange={(event) => {
                setVenueId(event.target.value)
                closeForm()
                setShowDelete(false)
              }}
            >
              <option disabled>Select Venue</option>
              {venues.map((venue) => (
                <option key={venue.id} value={venue.id}>{venue.name}</option>
              ))}
            </select>
          </div>
          <button type="button" onClick={openAddForm} className="btn-primary ml-auto text-sm">
            <Plus className="h-4 w-4" /> Add service
          </button>
        </div>
      )}

      {error && !modalMounted && !deleteMounted && <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</div>}

      {!loading && venues.length === 0 ? (
        <div className="card-velvet p-10 text-center text-gray-500">
          Add a venue listing before creating add-on services.
        </div>
      ) : (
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
            <div className="p-8 text-center">
              <p className="text-sm text-gray-500">No services yet. Add the first one for this venue.</p>
              <button type="button" onClick={openAddForm} className="btn-primary mt-4 text-sm">
                <Plus className="h-4 w-4" /> Add service
              </button>
            </div>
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
                    <button type="button" onClick={() => askDelete(addon)} className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600" title="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {modalMounted && createPortal(
        <div
          className={`fixed inset-0 z-[90] flex items-end justify-center bg-velvet-charcoal/55 p-0 backdrop-blur-[2px] transition-opacity duration-200 ease-out sm:items-center sm:p-4 ${
            modalActive ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={closeForm}
        >
          <div
            className={`flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-velvet transition-all duration-200 ease-out sm:rounded-3xl ${
              modalActive ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-6 scale-95 opacity-0'
            }`}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="addon-form-title"
          >
            <div className="flex items-start justify-between gap-3 border-b border-velvet-gold/15 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-velvet-gold">
                  {editingId ? 'Edit service' : 'New service'}
                </p>
                <h3 id="addon-form-title" className="mt-1 font-display text-xl font-semibold text-velvet-charcoal">
                  {editingId ? 'Edit service' : 'Add a service'}
                </h3>
                <p className="mt-1 text-xs text-gray-500">{selectedVenue?.name}</p>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-2 text-gray-400 hover:bg-velvet-cream hover:text-velvet-charcoal"
                aria-label="Close service form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submit} className="space-y-4 overflow-y-auto p-5">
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
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={closeForm} className="btn-ghost text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={saving || !venueId} className="btn-primary text-sm">
                  <Save className="h-4 w-4" /> {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add service'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {deleteMounted && pendingDelete && createPortal(
        <div
          className={`fixed inset-0 z-[90] flex items-end justify-center bg-velvet-charcoal/55 p-0 backdrop-blur-[2px] transition-opacity duration-200 ease-out sm:items-center sm:p-4 ${
            deleteActive ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={closeDelete}
        >
          <div
            className={`flex w-full max-w-md flex-col overflow-hidden rounded-t-3xl bg-white shadow-velvet transition-all duration-200 ease-out sm:rounded-3xl ${
              deleteActive ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-6 scale-95 opacity-0'
            }`}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="addon-delete-title"
          >
            <div className="flex items-start justify-between gap-3 border-b border-velvet-gold/15 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-velvet-gold">Delete service</p>
                <h3 id="addon-delete-title" className="mt-1 font-display text-xl font-semibold text-velvet-charcoal">
                  Delete this service?
                </h3>
                <p className="mt-1 text-xs text-gray-500">{selectedVenue?.name}</p>
              </div>
              <button
                type="button"
                onClick={closeDelete}
                disabled={deleting}
                className="rounded-lg p-2 text-gray-400 hover:bg-velvet-cream hover:text-velvet-charcoal disabled:opacity-50"
                aria-label="Close delete confirmation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 p-5">
              <p className="text-sm text-gray-600">
                <span className="font-semibold text-velvet-charcoal">{pendingDelete.name}</span>
                {' '}will be removed from this venue. This cannot be undone.
              </p>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={closeDelete} disabled={deleting} className="btn-ghost text-sm">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deleting}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" /> {deleting ? 'Deleting...' : 'Delete service'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
