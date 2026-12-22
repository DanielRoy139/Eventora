import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { db } from '../db/queries.js'
import { emailVenueAddedToAdmins, emailVenueAddedToBusiness } from '../services/email.js'

const router = Router()

function isApprovedBusiness(business) {
  return business?.verified === true || business?.verification_status === 'approved'
}

function parseDishes(input) {
  const list = Array.isArray(input)
    ? input
    : String(input || '').split(/\n|,/)
  return [...new Set(list.map((item) => String(item || '').trim()).filter(Boolean))]
}

async function requireVerifiedBusiness(req, res) {
  const business = await db.getBusinessByUserId(req.user.id)
  if (!business) {
    res.status(404).json({ error: 'Business profile not found' })
    return null
  }
  if (!isApprovedBusiness(business)) {
    res.status(403).json({
      error: 'Your business is pending admin approval. You cannot list or edit venues until approved.',
    })
    return null
  }
  return business
}

async function requireCatererBusiness(req, res, { requireApproved = true, businessId } = {}) {
  const businesses = await db.getCateringBusinessesByUserId(req.user.id)
  if (!businesses.length) {
    res.status(403).json({
      error: 'Set your business type to Caterer in Settings before managing catering packages.',
    })
    return null
  }
  const business = businessId
    ? businesses.find((item) => Number(item.id) === Number(businessId))
    : businesses[0]
  if (!business) {
    res.status(404).json({ error: 'Caterer profile not found for your account' })
    return null
  }
  if (requireApproved && !isApprovedBusiness(business)) {
    res.status(403).json({
      error: 'Your business is pending admin approval. You cannot add catering packages until approved.',
    })
    return null
  }
  return business
}

router.get('/my', authenticate, authorize('business'), async (req, res) => {
  const business = await db.getBusinessByUserId(req.user.id)
  const venues = await db.getVenuesByUserId(req.user.id)
  const areas = [...new Set(venues.map((v) => v.area).filter(Boolean))].sort()
  res.json({ business, venues, areas, total: venues.length })
})

router.post('/venues', authenticate, authorize('business'), async (req, res) => {
  const business = await requireVerifiedBusiness(req, res)
  if (!business) return

  const venue = await db.createVenue({
    business_id: business.id,
    name: req.body.name,
    venue_type: req.body.venue_type,
    description: req.body.description,
    capacity: Number(req.body.capacity),
    price_min: Number(req.body.price_min),
    price_max: Number(req.body.price_max),
    indoor: req.body.indoor,
    city: req.body.city || 'Karachi',
    area: req.body.area || '',
    address: req.body.address || '',
    latitude: req.body.latitude,
    longitude: req.body.longitude,
    image_url: req.body.image_url || req.body.image,
    gallery_urls: req.body.gallery_urls || [],
    facilities: req.body.facilities,
  })

  // Notify admins + business owner by email (and in-app for admins)
  try {
    const owner = await db.getUserById(req.user.id)
    const admins = await db.getUsersByRole('admin')
    for (const admin of admins) {
      await db.addNotification({
        user_id: admin.id,
        title: 'New Venue Added',
        message: `${business.business_name || owner?.name || 'A business'} added venue "${venue.name}".`,
        type: 'venue',
      })
    }
    emailVenueAddedToAdmins({
      adminEmails: admins.map((a) => a.email).filter(Boolean),
      businessName: business.business_name,
      venueName: venue.name,
      ownerName: owner?.name,
      ownerEmail: business.email || owner?.email,
    }).catch(() => {})

    emailVenueAddedToBusiness({
      ownerEmail: business.email || owner?.email,
      ownerName: owner?.name,
      venueName: venue.name,
    }).catch(() => {})
  } catch (err) {
    console.error('Venue email/notifications failed:', err.message)
  }

  res.status(201).json({ venue })
})

router.put('/venues/:id', authenticate, authorize('business'), async (req, res) => {
  const business = await requireVerifiedBusiness(req, res)
  if (!business) return
  const owned = await db.assertVenueOwnedByUser(req.params.id, req.user.id)
  if (!owned) return res.status(404).json({ error: 'Venue not found or not owned by your business' })

  const venue = await db.updateVenue(req.params.id, {
    name: req.body.name,
    venue_type: req.body.venue_type,
    capacity: req.body.capacity ? Number(req.body.capacity) : undefined,
    price_min: req.body.price_min ? Number(req.body.price_min) : undefined,
    price_max: req.body.price_max ? Number(req.body.price_max) : undefined,
    description: req.body.description,
    city: req.body.city,
    area: req.body.area,
    address: req.body.address,
    latitude: req.body.latitude,
    longitude: req.body.longitude,
    image_url: req.body.image_url || req.body.image,
    gallery_urls: req.body.gallery_urls,
    facilities: req.body.facilities,
  })
  try {
    await db.notifyAdmins({
      title: 'Venue Updated',
      message: `${business.business_name || 'A business'} updated venue "${venue?.name || req.body.name || req.params.id}".`,
      type: 'venue',
    })
  } catch {
    /* ignore */
  }
  res.json({ venue })
})

router.get('/venues/:id/availability', authenticate, authorize('business'), async (req, res) => {
  try {
    const owned = await db.assertVenueOwnedByUser(req.params.id, req.user.id)
    if (!owned) return res.status(404).json({ error: 'Venue not found or not owned by your business' })
    const availability = await db.getAvailability(req.params.id, req.query.date)
    res.json({ availability })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load availability' })
  }
})

router.put('/venues/:id/availability', authenticate, authorize('business'), async (req, res) => {
  try {
    const business = await requireVerifiedBusiness(req, res)
    if (!business) return
    const owned = await db.assertVenueOwnedByUser(req.params.id, req.user.id)
    if (!owned) return res.status(404).json({ error: 'Venue not found or not owned by your business' })

    const { eventDate, timeSlot, status, slots } = req.body
    if (!eventDate) return res.status(400).json({ error: 'eventDate is required' })

    if (Array.isArray(slots) && slots.length) {
      const availability = await db.setAvailabilityForDate(req.params.id, eventDate, slots)
      return res.json({ availability, message: 'Availability updated' })
    }

    if (!timeSlot || !status) {
      return res.status(400).json({ error: 'Provide timeSlot + status, or slots array' })
    }

    const slot = await db.setAvailabilitySlot(req.params.id, eventDate, timeSlot, status)
    res.json({ slot, message: 'Slot updated' })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update availability' })
  }
})

router.get('/venues/:id/images', authenticate, authorize('business'), async (req, res) => {
  const images = await db.getVenueImages(req.params.id)
  res.json({ images })
})

router.get('/venues/:id/addons', authenticate, authorize('business'), async (req, res) => {
  const owned = await db.assertVenueOwnedByUser(req.params.id, req.user.id)
  if (!owned) return res.status(404).json({ error: 'Venue not found or not owned by your business' })
  const addons = await db.getAddonServices(req.params.id, { includeInactive: true })
  res.json({ addons })
})

router.post('/venues/:id/addons', authenticate, authorize('business'), async (req, res) => {
  try {
    const business = await requireVerifiedBusiness(req, res)
    if (!business) return
    const owned = await db.assertVenueOwnedByUser(req.params.id, req.user.id)
    if (!owned) return res.status(404).json({ error: 'Venue not found or not owned by your business' })
    const name = String(req.body.name || '').trim()
    const price = Number(req.body.price)
    if (!name) return res.status(400).json({ error: 'Service name is required' })
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ error: 'Enter a valid service price' })
    const addon = await db.createVenueAddon(req.params.id, {
      name,
      category: req.body.category,
      price,
      active: req.body.active,
    })
    db.notifyAdmins({
      title: 'Venue Add-on Added',
      message: `${business.business_name || 'A business'} added add-on "${addon.name}".`,
      type: 'venue',
    }).catch(() => {})
    res.status(201).json({ addon })
  } catch (err) {
    const message = err.code === '23505'
      ? 'This service already exists for the selected venue'
      : err.message || 'Failed to add service'
    res.status(err.code === '23505' ? 409 : 500).json({ error: message })
  }
})

router.put('/venues/:venueId/addons/:addonId', authenticate, authorize('business'), async (req, res) => {
  try {
    const business = await requireVerifiedBusiness(req, res)
    if (!business) return
    const owned = await db.assertVenueOwnedByUser(req.params.venueId, req.user.id)
    if (!owned) return res.status(404).json({ error: 'Venue not found or not owned by your business' })
    const price = req.body.price != null ? Number(req.body.price) : undefined
    if (price != null && (!Number.isFinite(price) || price < 0)) {
      return res.status(400).json({ error: 'Enter a valid service price' })
    }
    const addon = await db.updateVenueAddon(req.params.addonId, req.params.venueId, {
      name: req.body.name,
      category: req.body.category,
      price,
      active: req.body.active,
    })
    if (!addon) return res.status(404).json({ error: 'Service not found for this venue' })
    db.notifyAdmins({
      title: 'Venue Add-on Updated',
      message: `${business.business_name || 'A business'} updated add-on "${addon.name}".`,
      type: 'venue',
    }).catch(() => {})
    res.json({ addon })
  } catch (err) {
    const message = err.code === '23505'
      ? 'This service already exists for the selected venue'
      : err.message || 'Failed to update service'
    res.status(err.code === '23505' ? 409 : 500).json({ error: message })
  }
})

router.delete('/venues/:venueId/addons/:addonId', authenticate, authorize('business'), async (req, res) => {
  const business = await requireVerifiedBusiness(req, res)
  if (!business) return
  const owned = await db.assertVenueOwnedByUser(req.params.venueId, req.user.id)
  if (!owned) return res.status(404).json({ error: 'Venue not found or not owned by your business' })
  const deleted = await db.deleteVenueAddon(req.params.addonId, req.params.venueId)
  if (!deleted) return res.status(404).json({ error: 'Service not found for this venue' })
  db.notifyAdmins({
    title: 'Venue Add-on Removed',
    message: `${business.business_name || 'A business'} removed an add-on service.`,
    type: 'venue',
  }).catch(() => {})
  res.json({ success: true })
})

router.delete('/venues/:id', authenticate, authorize('business'), async (req, res) => {
  const business = await requireVerifiedBusiness(req, res)
  if (!business) return
  const owned = await db.getVenueById(req.params.id)
  const deleted = await db.deleteVenue(req.params.id, req.user.id)
  if (!deleted) return res.status(404).json({ error: 'Venue not found or not owned by your business' })
  db.notifyAdmins({
    title: 'Venue Deleted',
    message: `${business.business_name || 'A business'} deleted venue "${owned?.name || req.params.id}".`,
    type: 'venue',
  }).catch(() => {})
  res.json({ success: true, message: 'Venue deleted successfully' })
})

router.get('/catering', authenticate, authorize('business'), async (req, res) => {
  try {
    const businesses = await db.getCateringBusinessesByUserId(req.user.id)
    const packages = businesses.length ? await db.getCateringPackagesByUserId(req.user.id) : []
    const approved = businesses.some(isApprovedBusiness)
    res.json({
      businesses,
      packages,
      canManage: businesses.length > 0 && approved,
      reason: !businesses.length ? 'not_caterer' : approved ? null : 'pending',
    })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load catering packages' })
  }
})

router.post('/catering', authenticate, authorize('business'), async (req, res) => {
  try {
    const business = await requireCatererBusiness(req, res, { businessId: req.body.business_id })
    if (!business) return

    const name = String(req.body.name || '').trim()
    const perHead = Number(req.body.per_head_price)
    const minGuests = Number(req.body.min_guests)
    const dishes = parseDishes(req.body.dishes)
    const imageUrl = String(req.body.image_url || req.body.image || '').trim()

    if (!name) return res.status(400).json({ error: 'Package name is required' })
    if (!Number.isFinite(perHead) || perHead <= 0) return res.status(400).json({ error: 'Enter a valid per-head price' })
    if (!Number.isFinite(minGuests) || minGuests < 1) return res.status(400).json({ error: 'Enter a valid minimum guest count' })
    if (!dishes.length) return res.status(400).json({ error: 'Add at least one dish' })
    if (!imageUrl) return res.status(400).json({ error: 'Upload a package image' })

    const pkg = await db.createCateringPackage(business.id, {
      name,
      package_type: String(req.body.package_type || 'Dinner').trim() || 'Dinner',
      per_head_price: perHead,
      min_guests: minGuests,
      dishes,
      image_url: imageUrl,
    })

    db.notifyAdmins({
      title: 'Catering Package Added',
      message: `${business.business_name || 'A caterer'} added package "${pkg.name}".`,
      type: 'package',
    }).catch(() => {})

    res.status(201).json({ package: { ...pkg, caterer: business.business_name, verified: business.verified, verification_status: business.verification_status } })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to add catering package' })
  }
})

router.put('/catering/:id', authenticate, authorize('business'), async (req, res) => {
  try {
    const owned = await db.getOwnedCateringPackage(req.params.id, req.user.id)
    if (!owned) return res.status(404).json({ error: 'Catering package not found' })
    const business = await requireCatererBusiness(req, res, { businessId: owned.business_id })
    if (!business) return

    const name = req.body.name != null ? String(req.body.name).trim() : undefined
    const perHead = req.body.per_head_price != null ? Number(req.body.per_head_price) : undefined
    const minGuests = req.body.min_guests != null ? Number(req.body.min_guests) : undefined
    const dishes = req.body.dishes != null ? parseDishes(req.body.dishes) : undefined
    const imageUrl = req.body.image_url != null || req.body.image != null
      ? String(req.body.image_url || req.body.image || '').trim()
      : undefined

    if (name === '') return res.status(400).json({ error: 'Package name is required' })
    if (perHead != null && (!Number.isFinite(perHead) || perHead <= 0)) {
      return res.status(400).json({ error: 'Enter a valid per-head price' })
    }
    if (minGuests != null && (!Number.isFinite(minGuests) || minGuests < 1)) {
      return res.status(400).json({ error: 'Enter a valid minimum guest count' })
    }
    if (dishes && !dishes.length) return res.status(400).json({ error: 'Add at least one dish' })
    if (imageUrl === '') return res.status(400).json({ error: 'Upload a package image' })

    const pkg = await db.updateCateringPackage(req.params.id, {
      name,
      package_type: req.body.package_type,
      per_head_price: perHead,
      min_guests: minGuests,
      dishes,
      image_url: imageUrl,
    })

    db.notifyAdmins({
      title: 'Catering Package Updated',
      message: `${business.business_name || 'A caterer'} updated package "${pkg?.name || owned.name}".`,
      type: 'package',
    }).catch(() => {})

    res.json({ package: { ...pkg, caterer: business.business_name } })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update catering package' })
  }
})

router.delete('/catering/:id', authenticate, authorize('business'), async (req, res) => {
  try {
    const owned = await db.getOwnedCateringPackage(req.params.id, req.user.id)
    if (!owned) return res.status(404).json({ error: 'Catering package not found' })
    const business = await requireCatererBusiness(req, res, { businessId: owned.business_id })
    if (!business) return

    const deleted = await db.deleteCateringPackage(req.params.id, req.user.id)
    if (!deleted) return res.status(404).json({ error: 'Catering package not found' })

    db.notifyAdmins({
      title: 'Catering Package Deleted',
      message: `${business.business_name || 'A caterer'} deleted package "${owned.name}".`,
      type: 'package',
    }).catch(() => {})

    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to delete catering package' })
  }
})

router.get('/bookings', authenticate, authorize('business'), async (req, res) => {
  const bookings = await db.getBookings(req.user.id, 'business')
  res.json({ bookings })
})

router.get('/analytics', authenticate, authorize('business'), async (req, res) => {
  const bookings = await db.getBookings(req.user.id, 'business')
  res.json({
    totalViews: 1247,
    bookingRequests: bookings.length,
    averageRating: 4.8,
    monthlyRevenue: 2400000,
    popularPackages: ['Premium BBQ', 'Walima Package'],
    acceptedRequests: bookings.filter((b) => b.status === 'accepted').length,
    rejectedRequests: bookings.filter((b) => b.status === 'rejected').length,
  })
})

router.put('/profile', authenticate, authorize('business'), async (req, res) => {
  try {
    const business = await db.updateBusiness(req.user.id, {
      business_name: req.body.business_name,
      business_type: req.body.business_type,
      description: req.body.description,
      phone: req.body.phone,
      email: req.body.email,
      address: req.body.address,
      city: req.body.city,
      area: req.body.area,
    })
    if (!business) return res.status(404).json({ error: 'Business profile not found' })
    db.notifyAdmins({
      title: 'Business Profile Updated',
      message: `${business.business_name || 'A business'} updated their profile.`,
      type: 'business',
    }).catch(() => {})
    res.json({ business, message: 'Business profile updated' })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update business profile' })
  }
})

export default router
