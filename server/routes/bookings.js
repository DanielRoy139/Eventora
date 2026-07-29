import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { db } from '../db/queries.js'

const router = Router()

router.get('/', authenticate, async (req, res) => {
  try {
    const bookings = await db.getBookings(req.user.id, req.user.role)
    res.json({ bookings, userId: req.user.id, role: req.user.role, total: bookings.length })
  } catch (err) {
    console.error('GET /bookings error:', err)
    res.status(500).json({ error: err.message || 'Failed to load bookings' })
  }
})

router.post('/', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'customer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only customers can send booking requests. Please login as customer.' })
    }

    const { venueId, eventDate, timeSlot, guestCount, eventType, notes, cateringPackageId, decorationThemeId, addonIds, estimatedCost } = req.body

    if (!venueId || !eventDate || !timeSlot || !guestCount) {
      return res.status(400).json({
        error: 'Please select venue, event date, time slot, and guest count.',
        received: { venueId, eventDate, timeSlot, guestCount },
      })
    }

    const booking = await db.createBooking({
      customer_id: req.user.id,
      venue_id: Number(venueId),
      event_date: eventDate,
      time_slot: timeSlot,
      guest_count: Number(guestCount),
      event_type: eventType || 'Wedding',
      notes: notes || '',
      catering_package_id: cateringPackageId,
      decoration_theme_id: decorationThemeId,
      addon_ids: addonIds || [],
      estimated_cost: estimatedCost,
    })

    console.log(`Booking created #${booking.id} by user ${req.user.id} for venue ${venueId}`)
    res.status(201).json({ booking, message: 'Booking request submitted successfully' })
  } catch (err) {
    console.error('POST /bookings error:', err)
    const msg = err.message || 'Failed to create booking'
    const isValidation =
      /capacity|guest count|required|select venue|time slot|already booked|blocked/i.test(msg)
    res.status(isValidation ? 400 : 500).json({ error: msg })
  }
})

router.patch('/:id/status', authenticate, authorize('business', 'admin'), async (req, res) => {
  try {
    const { status } = req.body
    const valid = ['pending', 'under_review', 'contacted', 'visit_scheduled', 'accepted', 'rejected', 'completed', 'cancelled']
    if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' })

    const booking = await db.updateBookingStatus(req.params.id, status)
    if (!booking) return res.status(404).json({ error: 'Booking not found' })
    res.json({ booking })
  } catch (err) {
    console.error('PATCH /bookings status error:', err)
    res.status(500).json({ error: err.message || 'Failed to update status' })
  }
})

export default router
