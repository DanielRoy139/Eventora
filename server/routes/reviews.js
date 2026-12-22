import { Router } from 'express'
import { authenticate } from '../middleware/auth.js'
import { db } from '../db/queries.js'

const router = Router()

router.post('/', authenticate, async (req, res) => {
  const { venueId, rating, comment } = req.body
  if (!venueId || !rating) return res.status(400).json({ error: 'venueId and rating required' })

  const venue = await db.getVenueById(venueId)
  const review = await db.addReview({
    user_id: req.user.id,
    venue_id: Number(venueId),
    business_id: venue?.business_id,
    rating: Number(rating),
    comment: comment || '',
  })
  db.notifyAdmins({
    title: 'New Venue Review',
    message: `${req.user.name || 'A customer'} left a ${rating}-star review on ${venue?.name || 'a venue'}.`,
    type: 'review',
  }).catch(() => {})
  res.status(201).json({ review })
})

export default router
