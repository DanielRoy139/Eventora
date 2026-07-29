import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { generateToken, authenticate } from '../middleware/auth.js'
import { db } from '../db/queries.js'
import { emailBusinessRegisteredToAdmins } from '../services/email.js'

const router = Router()

router.post('/register', async (req, res) => {
  const { name, email, password, role = 'customer', businessName, phone } = req.body
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required' })
  }
  if (await db.getUserByEmail(email)) {
    return res.status(409).json({ error: 'Email already registered' })
  }

  const user = await db.createUser({
    name, email, phone,
    password_hash: bcrypt.hashSync(password, 10),
    role,
  })

  // Notify all admins about new business signup (in-app + email)
  if (role === 'business' && businessName) {
    await db.createBusiness({ user_id: user.id, business_name: businessName, business_type: 'venue' })
    try {
      const admins = await db.getUsersByRole('admin')
      for (const admin of admins) {
        await db.addNotification({
          user_id: admin.id,
          title: 'New Business Registration',
          message: `${businessName} registered and is waiting for verification.`,
          type: 'verification',
        })
      }
      emailBusinessRegisteredToAdmins({
        adminEmails: admins.map((a) => a.email).filter(Boolean),
        businessName,
        ownerName: name,
        ownerEmail: email,
      }).catch(() => {})
    } catch {
      /* non-blocking */
    }
  }

  const token = generateToken(user)
  res.status(201).json({ user, token })
})

router.post('/login', async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' })
  }

  const user = await db.getUserByEmail(email)
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' })
  }

  const { password_hash, ...safe } = user
  const token = generateToken(safe)
  res.json({ user: safe, token })
})

router.get('/me', authenticate, async (req, res) => {
  const user = await db.getUserById(req.user.id)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json(user)
})

router.put('/profile', authenticate, async (req, res) => {
  try {
    const user = await db.updateUser(req.user.id, req.body)
    res.json(user)
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update profile' })
  }
})

router.put('/password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password are required' })
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' })
    }

    const user = await db.getUserByEmail(req.user.email)
    if (!user || !bcrypt.compareSync(currentPassword, user.password_hash)) {
      return res.status(401).json({ error: 'Current password is incorrect' })
    }

    await db.updateUserPassword(req.user.id, bcrypt.hashSync(newPassword, 10))
    res.json({ message: 'Password updated successfully' })
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update password' })
  }
})

export default router
