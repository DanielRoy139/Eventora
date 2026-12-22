import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { db } from '../db/queries.js'

const router = Router()

router.use(authenticate, authorize('admin'))

router.get('/stats', async (_req, res) => {
  res.json(await db.getStats())
})

router.get('/users', async (req, res) => {
  try {
    const role = req.query.role
    const users = await db.getUsersByRole(role)
    res.json({ users, role: role || 'all', total: users.length })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load users' })
  }
})

router.get('/pending-verifications', async (_req, res) => {
  try {
    const businesses = await db.getPendingBusinesses()
    const stats = await db.getStats()
    res.json({
      businesses,
      total: businesses.length,
      bookingSummary: {
        accepted: stats.acceptedBookings,
        pending: stats.pendingBookings,
        total: stats.totalBookings,
      },
    })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load pending verifications' })
  }
})

router.get('/bookings', async (_req, res) => {
  try {
    const bookings = await db.getAdminBookings()
    res.json({ bookings, total: bookings.length })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load bookings' })
  }
})

router.get('/verified-businesses', async (_req, res) => {
  try {
    const businesses = await db.getVerifiedBusinesses()
    res.json({ businesses, total: businesses.length })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load verified businesses' })
  }
})

router.patch('/verify/:id', async (req, res) => {
  try {
    const business = await db.verifyBusiness(req.params.id, req.body.verified !== false)
    // Also notify admins of the action outcome (audit-style)
    try {
      const admins = await db.getUsersByRole('admin')
      for (const admin of admins) {
        if (admin.id === req.user.id) continue
        await db.addNotification({
          user_id: admin.id,
          title: req.body.verified !== false ? 'Business Approved' : 'Business Rejected',
          message: `${business?.business_name || 'A business'} was ${req.body.verified !== false ? 'approved' : 'rejected'}.`,
          type: 'verification',
        })
      }
    } catch {
      /* ignore */
    }
    res.json({ business })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update verification' })
  }
})

router.get('/reports', async (_req, res) => {
  try {
    const stats = await db.getStats()
    const pending = await db.getPendingBusinesses()
    res.json({
      reports: [
        ...pending.map((b) => ({
          id: `biz-${b.id}`,
          type: 'verification',
          target: b.business_name,
          reporter: b.owner_name || b.owner_email || 'System',
          status: 'open',
          detail: `${b.business_type} awaiting verification`,
        })),
      ],
      summary: {
        pendingVerifications: stats.pendingVerifications,
        pendingBookings: stats.pendingBookings,
        openReports: stats.openReports,
      },
    })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load reports' })
  }
})

export default router
