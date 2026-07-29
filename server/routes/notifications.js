import { Router } from 'express'
import { authenticate } from '../middleware/auth.js'
import { db } from '../db/queries.js'

const router = Router()

router.get('/', authenticate, async (req, res) => {
  try {
    const notifications = await db.getNotifications(req.user.id)
    const unread = notifications.filter((n) => !n.read).length
    res.json({ notifications, total: notifications.length, unread })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load notifications' })
  }
})

router.patch('/read-all', authenticate, async (req, res) => {
  try {
    const updated = await db.markAllNotificationsRead(req.user.id)
    const notifications = await db.getNotifications(req.user.id)
    res.json({
      message: 'All notifications marked as read',
      updated: updated.length,
      notifications,
      unread: 0,
    })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to mark all as read' })
  }
})

router.patch('/:id/read', authenticate, async (req, res) => {
  try {
    const notification = await db.markNotificationRead(req.params.id, req.user.id)
    if (!notification) return res.status(404).json({ error: 'Notification not found' })
    res.json({ notification })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to mark as read' })
  }
})

export default router
