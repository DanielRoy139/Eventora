import { Router } from 'express'
import { authenticate, authorize } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'
import { uploadedFileUrl } from '../services/imageStorage.js'

const router = Router()

router.post(
  '/',
  authenticate,
  authorize('business', 'admin'),
  upload.array('images', 5),
  async (req, res, next) => {
    if (!req.files?.length) {
      return res.status(400).json({ error: 'No images uploaded' })
    }
    if (req.files.length > 5) {
      return res.status(400).json({ error: 'Maximum 5 gallery images allowed' })
    }
    try {
      const urls = await Promise.all(req.files.map(uploadedFileUrl))
      res.json({ urls, count: urls.length })
    } catch (error) {
      next(error)
    }
  }
)

router.post(
  '/single',
  authenticate,
  authorize('business', 'admin'),
  upload.single('image'),
  async (req, res, next) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' })
    }
    try {
      res.json({ url: await uploadedFileUrl(req.file) })
    } catch (error) {
      next(error)
    }
  }
)

export default router
