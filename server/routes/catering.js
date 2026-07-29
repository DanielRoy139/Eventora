import { Router } from 'express'
import { db } from '../db/queries.js'

const router = Router()

router.get('/', async (_req, res) => {
  const packages = await db.getCateringPackages()
  res.json({ packages })
})

router.get('/compare', async (req, res) => {
  const guestCount = Number(req.query.guests || 500)
  const venue = req.query.venueId ? await db.getVenueById(req.query.venueId) : null
  const packages = await db.getCateringPackages()

  const hallCatering = venue?.catering_included
    ? { type: 'Hall Catering', cost: Math.round(guestCount * 1800), note: 'Included with venue package estimate' }
    : null

  const externalPackages = packages.map((p) => ({
    id: p.id,
    name: p.name,
    caterer: p.caterer,
    perHead: p.per_head_price,
    totalCost: p.per_head_price * guestCount,
    dishes: p.dishes,
  }))

  res.json({ hallCatering, externalPackages, guestCount })
})

export default router
