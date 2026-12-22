import { Router } from 'express'
import { authenticate } from '../middleware/auth.js'
import { db } from '../db/queries.js'

const router = Router()

function dishList(pkg) {
  return Array.isArray(pkg?.dishes) ? pkg.dishes : []
}

function perDishPrice(pkg) {
  const count = dishList(pkg).length || 1
  return Math.max(50, Math.round(Number(pkg.per_head_price || 0) / count))
}

function todayIso() {
  const d = new Date()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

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

router.post('/book', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'customer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only customers can book catering. Please login as customer.' })
    }

    const eventDate = String(req.body?.eventDate || '').slice(0, 10)
    const timeSlot = req.body?.timeSlot
    const guestCount = Number(req.body?.guestCount)
    const eventType = req.body?.eventType || 'Wedding'
    const notes = String(req.body?.notes || '').trim()
    const packageId = req.body?.packageId ? Number(req.body.packageId) : null
    const customItems = Array.isArray(req.body?.customItems) ? req.body.customItems : []

    if (!eventDate || !timeSlot || !guestCount) {
      return res.status(400).json({ error: 'Please select event date, time slot, and guest count.' })
    }
    if (eventDate < todayIso()) {
      return res.status(400).json({ error: 'Please choose today or a future event date.' })
    }
    if (!['morning', 'lunch', 'night'].includes(timeSlot)) {
      return res.status(400).json({ error: 'Please select a valid time slot.' })
    }

    const groups = []

    if (packageId) {
      const pkg = await db.getCateringPackageById(packageId)
      if (!pkg) return res.status(404).json({ error: 'Catering package not found.' })
      if (!(pkg.verified === true || pkg.verification_status === 'approved')) {
        return res.status(403).json({ error: 'This caterer is not approved yet.' })
      }
      groups.push({
        business_id: pkg.business_id,
        catering_package_id: pkg.id,
        per_head: pkg.per_head_price,
        min_guests: pkg.min_guests,
        snapshot: {
          type: 'package',
          label: `${pkg.name} · ${pkg.caterer}`,
          package_name: pkg.name,
          caterer: pkg.caterer,
          dishes: dishList(pkg),
          per_head: pkg.per_head_price,
        },
      })
    } else if (customItems.length) {
      const byBusiness = new Map()
      for (const item of customItems) {
        const pkg = await db.getCateringPackageById(Number(item.packageId))
        const dish = String(item.dish || '').trim()
        if (!pkg || !dish) {
          return res.status(400).json({ error: 'One or more custom dishes are invalid.' })
        }
        if (!(pkg.verified === true || pkg.verification_status === 'approved')) {
          return res.status(403).json({ error: 'This caterer is not approved yet.' })
        }
        const allowed = dishList(pkg).some((d) => String(d).trim().toLowerCase() === dish.toLowerCase())
        if (!allowed) {
          return res.status(400).json({ error: `${dish} is not available in ${pkg.name}.` })
        }
        if (!byBusiness.has(pkg.business_id)) {
          byBusiness.set(pkg.business_id, {
            business_id: pkg.business_id,
            catering_package_id: pkg.id,
            per_head: 0,
            min_guests: 0,
            snapshot: {
              type: 'custom',
              caterer: pkg.caterer,
              dishes: [],
              items: [],
            },
          })
        }
        const group = byBusiness.get(pkg.business_id)
        const price = perDishPrice(pkg)
        group.per_head += price
        group.min_guests = Math.max(group.min_guests, pkg.min_guests || 0)
        group.snapshot.dishes.push(dish)
        group.snapshot.items.push({
          dish,
          package_id: pkg.id,
          package_name: pkg.name,
          per_head: price,
        })
      }

      for (const group of byBusiness.values()) {
        group.snapshot.per_head = group.per_head
        group.snapshot.package_name = 'Custom Catering Menu'
        group.snapshot.label = `Custom menu · ${group.snapshot.caterer}`
        groups.push(group)
      }
    } else {
      return res.status(400).json({ error: 'Please select a catering package or custom menu.' })
    }

    const bookings = await db.createCateringBooking({
      customer_id: req.user.id,
      event_date: eventDate,
      time_slot: timeSlot,
      guest_count: guestCount,
      event_type: eventType,
      notes,
      groups,
    })

    res.status(201).json({
      bookings,
      booking: bookings[0],
      message: bookings.length > 1
        ? 'Catering requests submitted to each selected caterer.'
        : 'Catering booking request submitted successfully',
    })
  } catch (err) {
    console.error('POST /catering/book error:', err)
    const msg = err.message || 'Failed to book catering'
    const isValidation = /guest|date|slot|select|cater|menu|invalid|future|package/i.test(msg)
    res.status(isValidation ? 400 : 500).json({ error: msg })
  }
})

export default router
