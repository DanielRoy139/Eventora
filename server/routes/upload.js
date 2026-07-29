import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'

const router = Router()

router.post(
  '/',
  authenticate,
  authorize('business', 'admin'),
  upload.array('images', 5),
  (req, res) => {
    if (!req.files?.length) {
      return res.status(400).json({ error: 'No images uploaded' })
    }
    if (req.files.length > 5) {
      return res.status(400).json({ error: 'Maximum 5 gallery images allowed' })
    }
    const urls = req.files.map((f) => `/uploads/${f.filename}`)
    res.json({ urls, count: urls.length })
  }
)

router.post(
  '/single',
  authenticate,
  authorize('business', 'admin'),
  upload.single('image'),
  (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' })
    }
    res.json({ url: `/uploads/${req.file.filename}` })
  }
)

export default router
