import { Router } from 'express'
import { db } from '../db/queries.js'

const router = Router()

router.get('/addons', async (_req, res) => {
  const addons = await db.getAddonServices()
  res.json({ addons })
})

router.post('/estimate', async (req, res) => {
  const { venueId, cateringId, decorationId, addonIds = [], guests = 500 } = req.body
  const venue = venueId ? await db.getVenueById(venueId) : null
  const cateringList = await db.getCateringPackages()
  const decorationList = await db.getDecorationThemes()
  const addons = await db.getAddonServices()

  const catering = cateringList.find((c) => c.id === Number(cateringId))
  const decoration = decorationList.find((d) => d.id === Number(decorationId))
  const selectedAddons = addons.filter((a) => addonIds.includes(a.id))

  const venueCost = venue ? Number(venue.price_min) : 0
  const cateringCost = catering ? catering.per_head_price * Number(guests) : 0
  const decorationCost = decoration ? decoration.price : 0
  const addonCost = selectedAddons.reduce((s, a) => s + a.price, 0)
  const total = venueCost + cateringCost + decorationCost + addonCost

  res.json({
    breakdown: { venue: venueCost, catering: cateringCost, decoration: decorationCost, addons: addonCost, total, perPerson: guests > 0 ? Math.round(total / guests) : 0 },
    selections: { venue, catering, decoration, addons: selectedAddons },
  })
})

export default router
