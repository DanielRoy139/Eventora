import { Router } from 'express'
import { db } from '../db/queries.js'

const router = Router()

router.get('/addons', async (req, res) => {
  const venueId = Number(req.query.venueId)
  if (!Number.isInteger(venueId) || venueId <= 0) {
    return res.status(400).json({ error: 'Select a venue to view its add-on services' })
  }
  const addons = await db.getAddonServices(venueId)
  res.json({ addons })
})

router.post('/estimate', async (req, res) => {
  const { venueId, cateringId, decorationId, addonIds = [], guests = 500 } = req.body
  const venue = venueId ? await db.getVenueById(venueId) : null
  const cateringList = await db.getCateringPackages()
  const decorationList = await db.getDecorationThemes()
  const addons = venue ? await db.getAddonServices(venue.id) : []

  const catering = cateringList.find((c) => c.id === Number(cateringId))
  const decoration = decorationList.find((d) => d.id === Number(decorationId))
  const requestedAddonIds = addonIds.map(Number).filter(Number.isInteger)
  const selectedAddons = addons.filter((a) => requestedAddonIds.includes(a.id))
  if (selectedAddons.length !== new Set(requestedAddonIds).size) {
    return res.status(400).json({ error: 'One or more add-ons are not available for the selected venue' })
  }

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
