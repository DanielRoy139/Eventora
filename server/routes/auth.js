import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { generateToken, authenticate } from '../middleware/auth.js'
import { db } from '../db/queries.js'
import { emailBusinessRegisteredToAdmins } from '../services/email.js'

const router = Router()

router.post('/register', async (req, res) => {
  const { name, email, password, role = 'customer', businessName, phone, businessType } = req.body
  const allowedTypes = ['venue', 'caterer', 'decorator', 'photographer']
  const business_type = allowedTypes.includes(businessType) ? businessType : 'venue'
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

  if (role === 'business' && businessName) {
    await db.createBusiness({ user_id: user.id, business_name: businessName, business_type })
  }

  try {
    if (role === 'business' && businessName) {
      await db.notifyAdmins({
        title: 'New Business Registration',
        message: `${businessName} registered and is waiting for verification. They cannot list venues until approved.`,
        type: 'verification',
      })
      const admins = await db.getUsersByRole('admin')
      emailBusinessRegisteredToAdmins({
        adminEmails: admins.map((a) => a.email).filter(Boolean),
        businessName,
        ownerName: name,
        ownerEmail: email,
      }).catch(() => {})
    } else if (role === 'customer') {
      await db.notifyAdmins({
        title: 'New Customer Registration',
        message: `${name} (${email}) created a customer account.`,
        type: 'user',
      })
    }
  } catch {
    /* non-blocking */
  }

  if (role === 'business' && businessName) {
    try {
      await db.addNotification({
        user_id: user.id,
        title: 'Verification Pending',
        message: 'Your business account is waiting for admin approval. You can list venues after approval.',
        type: 'verification',
      })
    } catch {
      /* ignore */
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
