import { Router } from 'express'
import { db } from '../db/queries.js'

const router = Router()

router.get('/', async (req, res) => {
  const venues = await db.getVenues(req.query)
  res.json({ venues, total: venues.length })
})

router.get('/:id', async (req, res) => {
  const venue = await db.getVenueById(req.params.id)
  if (!venue) return res.status(404).json({ error: 'Venue not found' })
  res.json(venue)
})

router.get('/:id/availability', async (req, res) => {
  const slots = await db.getAvailability(req.params.id, req.query.date)
  res.json({ availability: slots })
})

router.get('/:id/reviews', async (req, res) => {
  const reviews = await db.getReviews(req.params.id)
  res.json({ reviews })
})

export default router
