import { Router } from 'express'
import { authenticate } from '../middleware/auth.js'
import { db } from '../db/queries.js'

const router = Router()

router.post('/toggle', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'customer' && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Only customers can save halls to wishlist' })
    }
    const { venueId } = req.body
    if (!venueId) return res.status(400).json({ error: 'venueId required' })
    const result = await db.toggleWishlist(req.user.id, Number(venueId))
    const wishlist = await db.getWishlist(req.user.id)
    res.json({ ...result, wishlist, total: wishlist.length })
  } catch (err) {
    console.error('Wishlist toggle error:', err)
    res.status(500).json({ error: err.message || 'Failed to update wishlist' })
  }
})

router.get('/', authenticate, async (req, res) => {
  try {
    const wishlist = await db.getWishlist(req.user.id)
    res.json({ wishlist, total: wishlist.length })
  } catch (err) {
    console.error('Wishlist get error:', err)
    res.status(500).json({ error: err.message || 'Failed to load wishlist' })
  }
})

export default router
