import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { db } from '../db/queries.js'
import { emailVenueAddedToAdmins, emailVenueAddedToBusiness } from '../services/email.js'

const router = Router()

router.get('/my', authenticate, authorize('business'), async (req, res) => {
  const business = await db.getBusinessByUserId(req.user.id)
  const venues = await db.getVenuesByUserId(req.user.id)
  const areas = [...new Set(venues.map((v) => v.area).filter(Boolean))].sort()
  res.json({ business, venues, areas, total: venues.length })
})

router.post('/venues', authenticate, authorize('business'), async (req, res) => {
  const business = await db.getBusinessByUserId(req.user.id)
  if (!business) return res.status(404).json({ error: 'Business profile not found' })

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
    res.json({ addon })
  } catch (err) {
    const message = err.code === '23505'
      ? 'This service already exists for the selected venue'
      : err.message || 'Failed to update service'
    res.status(err.code === '23505' ? 409 : 500).json({ error: message })
  }
})

router.delete('/venues/:venueId/addons/:addonId', authenticate, authorize('business'), async (req, res) => {
  const owned = await db.assertVenueOwnedByUser(req.params.venueId, req.user.id)
  if (!owned) return res.status(404).json({ error: 'Venue not found or not owned by your business' })
  const deleted = await db.deleteVenueAddon(req.params.addonId, req.params.venueId)
  if (!deleted) return res.status(404).json({ error: 'Service not found for this venue' })
  res.json({ success: true })
})

router.delete('/venues/:id', authenticate, authorize('business'), async (req, res) => {
  const deleted = await db.deleteVenue(req.params.id, req.user.id)
  if (!deleted) return res.status(404).json({ error: 'Venue not found or not owned by your business' })

  res.json({ success: true, message: 'Venue deleted successfully' })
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
    res.json({ business, message: 'Business profile updated' })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update business profile' })
  }
})

export default router
