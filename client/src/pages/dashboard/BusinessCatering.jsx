import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ChefHat, Pencil, Plus, Save, Trash2, Users, X } from 'lucide-react'
import { api } from '../../services/api'
import { formatPrice } from '../../utils/format'

const emptyForm = {
  business_id: '',
  name: '',
  per_head_price: '',
  min_guests: '100',
  dishes: '',
  image_url: '',
}

function dishesToText(dishes) {
  return (Array.isArray(dishes) ? dishes : []).join('\n')
}

export default function BusinessCatering() {
  const [businesses, setBusinesses] = useState([])
  const [packages, setPackages] = useState([])
  const [reason, setReason] = useState(null)
  const [canManage, setCanManage] = useState(false)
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
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  const loadPackages = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api.getBusinessCatering()
      setBusinesses(data.businesses || [])
      setPackages(data.packages || [])
      setCanManage(Boolean(data.canManage))
      setReason(data.reason || null)
    } catch (err) {
      setError(err.message || 'Could not load catering packages')
      setBusinesses([])
      setPackages([])
      setCanManage(false)
      setReason(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPackages()
  }, [])

  const closeForm = () => setShowForm(false)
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
    if (!showForm && !showDelete) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (showDelete) closeDelete()
        else closeForm()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [showForm, showDelete, deleting])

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

  const openAddForm = () => {
    if (!canManage) return
    setEditingId(null)
    setForm({
      ...emptyForm,
      business_id: businesses[0] ? String(businesses[0].id) : '',
    })
    setError('')
    setShowForm(true)
  }

  const startEdit = (pkg) => {
    if (!canManage) return
    setEditingId(pkg.id)
    setForm({
      business_id: String(pkg.business_id),
      name: pkg.name || '',
      per_head_price: String(pkg.per_head_price || ''),
      min_guests: String(pkg.min_guests || ''),
      dishes: dishesToText(pkg.dishes),
      image_url: pkg.image_url || '',
    })
    setError('')
    setShowForm(true)
  }

  const uploadImage = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      const url = await api.uploadImage(file)
      setForm((current) => ({ ...current, image_url: url }))
    } catch (err) {
      setError(err.message || 'Image upload failed')
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!canManage) return
    setSaving(true)
    setError('')
    try {
      const payload = {
        business_id: form.business_id,
        name: form.name,
        per_head_price: Number(form.per_head_price),
        min_guests: Number(form.min_guests),
        dishes: form.dishes,
        image_url: form.image_url,
      }
      if (editingId) await api.updateBusinessCatering(editingId, payload)
      else await api.createBusinessCatering(payload)
      setShowForm(false)
      await loadPackages()
    } catch (err) {
      setError(err.message || 'Could not save this package')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!pendingDelete) return
    setDeleting(true)
    setError('')
    try {
      await api.deleteBusinessCatering(pendingDelete.id)
      setShowDelete(false)
      await loadPackages()
    } catch (err) {
      setError(err.message || 'Could not delete this package')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold">My Catering</h2>
          <p className="text-sm text-gray-500">
            Add package name, per-head price, minimum guests, dishes, and image.
          </p>
        </div>
        <button type="button" onClick={openAddForm} className="btn-primary text-sm" disabled={!canManage}>
          <Plus className="h-4 w-4" /> Add package
        </button>
      </div>

      {reason === 'not_caterer' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Catering packages require business type Caterer. Open Settings, set Business Type to Caterer, then add packages here after admin approval.
          {' '}
          <Link to="/business/settings" className="font-medium underline">Open Settings</Link>
        </div>
      )}

      {reason === 'pending' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Your business is waiting for admin approval. You cannot add catering packages until the admin approves your account.
        </div>
      )}

      {error && !showForm && (
        <div className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</div>
      )}

      <section className="card-velvet overflow-hidden">
        <div className="flex items-center justify-between border-b border-velvet-gold/15 px-5 py-4">
          <div>
            <h3 className="font-display font-semibold">Packages</h3>
            <p className="text-xs text-gray-500">{packages.length} package{packages.length === 1 ? '' : 's'}</p>
          </div>
          <ChefHat className="h-5 w-5 text-velvet-gold" />
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-gray-500">Loading packages...</p>
        ) : packages.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm text-gray-500">
              {reason === 'not_caterer'
                ? 'No catering profile yet.'
                : 'No packages yet. Add the first catering package.'}
            </p>
            {canManage && (
              <button type="button" onClick={openAddForm} className="btn-primary mt-4 text-sm">
                <Plus className="h-4 w-4" /> Add package
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <article key={pkg.id} className="overflow-hidden rounded-2xl border border-velvet-gold/15 bg-white">
                <div className="aspect-[16/9] bg-velvet-cream">
                  {pkg.image_url ? (
                    <img src={pkg.image_url} alt={pkg.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-gray-400">No image</div>
                  )}
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-display font-semibold text-velvet-charcoal">{pkg.name}</h4>
                      {businesses.length > 1 && (
                        <p className="text-xs text-gray-500">{pkg.caterer}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => startEdit(pkg)}
                        disabled={!canManage}
                        className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:bg-velvet-cream hover:text-velvet-burgundy disabled:cursor-not-allowed disabled:opacity-40"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!canManage) return
                          setError('')
                          setPendingDelete(pkg)
                          setShowDelete(true)
                        }}
                        disabled={!canManage}
                        className="flex h-11 w-11 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 font-display text-xl font-bold text-velvet-burgundy">
                    {formatPrice(pkg.per_head_price)}
                    <span className="ml-1 text-sm font-normal text-gray-500">/ head</span>
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
                    <Users className="h-4 w-4" /> Min {pkg.min_guests} guests
                  </p>
                  <ul className="mt-3 space-y-1">
                    {(pkg.dishes || []).map((dish) => (
                      <li key={dish} className="flex items-center gap-2 text-sm text-gray-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-velvet-gold" />
                        {dish}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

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
            aria-labelledby="catering-form-title"
          >
            <div className="flex items-start justify-between gap-3 border-b border-velvet-gold/15 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-velvet-gold">
                  {editingId ? 'Edit package' : 'New package'}
                </p>
                <h3 id="catering-form-title" className="mt-1 font-display text-xl font-semibold text-velvet-charcoal">
                  {editingId ? 'Edit catering package' : 'Add catering package'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-2 text-gray-400 hover:bg-velvet-cream hover:text-velvet-charcoal"
                aria-label="Close catering form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submit} className="space-y-4 overflow-y-auto p-5">
              {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</div>}

              {businesses.length > 1 && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Caterer</label>
                  <select
                    className="input-velvet"
                    value={form.business_id}
                    onChange={(event) => setForm((current) => ({ ...current, business_id: event.target.value }))}
                    disabled={Boolean(editingId)}
                    required
                  >
                    {businesses.map((business) => (
                      <option key={business.id} value={business.id}>{business.business_name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Package name</label>
                <input
                  className="input-velvet"
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                  placeholder="e.g. Deluxe Wedding Package"
                  required
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Per-head price (Rs.)</label>
                  <input
                    className="input-velvet"
                    type="number"
                    min="1"
                    step="1"
                    value={form.per_head_price}
                    onChange={(event) => setForm((current) => ({ ...current, per_head_price: event.target.value }))}
                    placeholder="2200"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Minimum guests</label>
                  <input
                    className="input-velvet"
                    type="number"
                    min="1"
                    step="1"
                    value={form.min_guests}
                    onChange={(event) => setForm((current) => ({ ...current, min_guests: event.target.value }))}
                    placeholder="100"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Dishes</label>
                <textarea
                  className="input-velvet min-h-[120px] resize-y"
                  value={form.dishes}
                  onChange={(event) => setForm((current) => ({ ...current, dishes: event.target.value }))}
                  placeholder={'Biryani\nBBQ\nDessert'}
                  required
                />
                <p className="mt-1 text-xs text-gray-500">Write one dish on each line.</p>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Package image</label>
                <label className={`btn-secondary inline-flex cursor-pointer items-center gap-2 text-sm ${uploading ? 'opacity-60' : ''}`}>
                  {uploading ? 'Uploading...' : form.image_url ? 'Replace image' : 'Upload image'}
                  <input type="file" accept="image/*" className="hidden" onChange={uploadImage} disabled={uploading} />
                </label>
                {form.image_url && (
                  <img src={form.image_url} alt="Package preview" className="mt-3 h-36 w-full rounded-xl object-cover" />
                )}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={closeForm} className="btn-secondary text-sm">Cancel</button>
                <button type="submit" disabled={saving || uploading} className="btn-primary text-sm">
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add package'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {deleteMounted && createPortal(
        <div
          className={`fixed inset-0 z-[95] flex items-end justify-center bg-velvet-charcoal/55 p-0 backdrop-blur-[2px] transition-opacity duration-200 ease-out sm:items-center sm:p-4 ${
            deleteActive ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={closeDelete}
        >
          <div
            className={`w-full max-w-md rounded-t-3xl bg-white p-5 shadow-velvet transition-all duration-200 ease-out sm:rounded-3xl sm:p-6 ${
              deleteActive ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-6 scale-95 opacity-0'
            }`}
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="catering-delete-title"
          >
            <h3 id="catering-delete-title" className="font-display text-lg font-semibold text-velvet-charcoal">
              Delete this package?
            </h3>
            <p className="mt-2 text-sm text-gray-600">
              {pendingDelete?.name} will be removed from your catering list and the public catering page.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={closeDelete} className="btn-secondary text-sm" disabled={deleting}>
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={deleting}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
