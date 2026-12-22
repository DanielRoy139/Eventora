import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { db } from '../db/queries.js'
import { query } from '../db/pool.js'

const router = Router()

function conversationTitle(c, viewerRole) {
  if (viewerRole === 'customer') {
    if (c.type === 'admin_customer') return c.admin_name || 'Eventora Support'
    return c.business_name_user || 'Business'
  }
  if (viewerRole === 'business') {
    if (c.type === 'admin_business') return c.admin_name || 'Eventora Admin'
    return c.customer_name || 'Customer'
  }
  if (c.type === 'admin_customer') return c.customer_name || 'Customer'
  if (c.type === 'admin_business') return c.business_name_user || 'Business'
  return c.customer_name || c.business_name_user || c.admin_name || 'Chat'
}

async function getFirstAdminId() {
  const { rows } = await query(
    `SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1`
  )
  return rows[0]?.id || null
}

function conversationSenderName(conversation, senderId) {
  if (Number(conversation.customer_id) === Number(senderId) && conversation.customer_name) {
    return conversation.customer_name
  }
  if (Number(conversation.business_user_id) === Number(senderId) && conversation.business_name_user) {
    return conversation.business_name_user
  }
  if (Number(conversation.admin_id) === Number(senderId) && conversation.admin_name) {
    return conversation.admin_name
  }
  return null
}

async function notifyChatParticipants(conversation, senderId, preview) {
  const full =
    conversation.customer_name || conversation.business_name_user || conversation.admin_name
      ? conversation
      : (await db.getConversationById(conversation.id)) || conversation

  const recipients = []
  const ids = [full.customer_id, full.business_user_id, full.admin_id]
  for (const id of ids) {
    if (id && Number(id) !== Number(senderId)) recipients.push(id)
  }
  const from = conversationSenderName(full, senderId) || 'Someone'
  await Promise.all(
    recipients.map((user_id) =>
      db.addNotification({
        user_id,
        title: 'New message',
        message: `${from}: ${preview.slice(0, 120)}`,
        type: 'chat',
        conversation_id: full.id,
      })
    )
  )
}

router.get('/conversations', authenticate, async (req, res) => {
  try {
    const conversations = await db.getConversationsForUser(req.user.id, req.user.role)
    res.json({
      conversations: conversations.map((c) => ({
        ...c,
        title: conversationTitle(c, req.user.role),
      })),
    })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load conversations' })
  }
})

router.get('/conversations/:id', authenticate, async (req, res) => {
  try {
    const conversation = await db.getConversationById(req.params.id)
    const allowed = await db.userCanAccessConversation(conversation, req.user.id, req.user.role)
    if (!allowed) return res.status(404).json({ error: 'Conversation not found' })

    await db.markConversationRead(conversation.id, req.user.id)
    const messages = await db.getMessages(conversation.id)
    res.json({
      conversation: {
        ...conversation,
        title: conversationTitle(conversation, req.user.role),
      },
      messages,
    })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load conversation' })
  }
})

router.post('/conversations/:id/messages', authenticate, async (req, res) => {
  try {
    const body = String(req.body?.body || '').trim()
    if (!body) return res.status(400).json({ error: 'Message cannot be empty' })
    if (body.length > 2000) return res.status(400).json({ error: 'Message is too long' })

    const conversation = await db.getConversationById(req.params.id)
    const allowed = await db.userCanAccessConversation(conversation, req.user.id, req.user.role)
    if (!allowed) return res.status(404).json({ error: 'Conversation not found' })

    // Attach admin when they first reply
    if (req.user.role === 'admin' && !conversation.admin_id) {
      await query('UPDATE conversations SET admin_id = $2 WHERE id = $1', [
        conversation.id,
        req.user.id,
      ])
      conversation.admin_id = req.user.id
    }

    const message = await db.sendMessage({
      conversationId: conversation.id,
      senderId: req.user.id,
      body,
    })

    await notifyChatParticipants(conversation, req.user.id, body).catch(() => {})

    const messages = await db.getMessages(conversation.id)
    res.status(201).json({ message, messages })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to send message' })
  }
})

/** Customer starts chat with a venue/business */
router.post('/start/venue', authenticate, authorize('customer'), async (req, res) => {
  try {
    const venueId = Number(req.body?.venueId)
    if (!venueId) return res.status(400).json({ error: 'venueId is required' })

    const owner = await db.getBusinessOwnerUserIdByVenue(venueId)
    if (!owner) return res.status(404).json({ error: 'Venue not found' })

    const conversation = await db.findOrCreateCustomerBusinessChat({
      customerId: req.user.id,
      businessUserId: owner.user_id,
      venueId,
      subject: `About ${owner.venue_name}`,
    })

    const initial = String(req.body?.message || '').trim()
    if (initial) {
      await db.sendMessage({
        conversationId: conversation.id,
        senderId: req.user.id,
        body: initial,
      })
      await notifyChatParticipants(conversation, req.user.id, initial).catch(() => {})
    }

    const full = await db.getConversationById(conversation.id)
    res.status(201).json({
      conversation: {
        ...full,
        title: conversationTitle(full, req.user.role),
      },
    })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to start chat' })
  }
})

/** Customer or business starts support chat with admin */
router.post('/start/support', authenticate, authorize('customer', 'business'), async (req, res) => {
  try {
    const adminId = await getFirstAdminId()
    if (!adminId) return res.status(503).json({ error: 'No admin available' })

    const conversation = await db.findOrCreateAdminChat({
      adminId,
      targetUserId: req.user.id,
      targetRole: req.user.role,
      subject: req.body?.subject || 'Support chat',
    })

    const initial = String(req.body?.message || '').trim()
    if (initial) {
      await db.sendMessage({
        conversationId: conversation.id,
        senderId: req.user.id,
        body: initial,
      })
      await notifyChatParticipants(conversation, req.user.id, initial).catch(() => {})
    }

    const full = await db.getConversationById(conversation.id)
    const starterName =
      req.user.role === 'business' ? full?.business_name_user : full?.customer_name

    db.notifyAdmins({
      title: 'New Support Chat',
      message: `${starterName || 'A user'} (${req.user.role}) started a support conversation.`,
      type: 'chat',
      exceptUserId: adminId,
      conversation_id: conversation.id,
    }).catch(() => {})
    res.status(201).json({
      conversation: {
        ...full,
        title: conversationTitle(full, req.user.role),
      },
    })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to start support chat' })
  }
})

/** Admin starts chat with a customer or business user */
router.post('/start/admin', authenticate, authorize('admin'), async (req, res) => {
  try {
    const targetUserId = Number(req.body?.userId)
    const targetRole = req.body?.role
    if (!targetUserId || !['customer', 'business'].includes(targetRole)) {
      return res.status(400).json({ error: 'userId and role (customer|business) are required' })
    }

    const conversation = await db.findOrCreateAdminChat({
      adminId: req.user.id,
      targetUserId,
      targetRole,
      subject: req.body?.subject || 'Admin support',
    })

    const initial = String(req.body?.message || '').trim()
    if (initial) {
      await db.sendMessage({
        conversationId: conversation.id,
        senderId: req.user.id,
        body: initial,
      })
      await notifyChatParticipants(conversation, req.user.id, initial).catch(() => {})
    }

    const full = await db.getConversationById(conversation.id)
    res.status(201).json({
      conversation: {
        ...full,
        title: conversationTitle(full, 'admin'),
      },
    })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to start chat' })
  }
})

router.get('/contacts', authenticate, authorize('admin'), async (req, res) => {
  try {
    const contacts = await db.getChatContactsForAdmin()
    res.json(contacts)
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load contacts' })
  }
})

export default router
