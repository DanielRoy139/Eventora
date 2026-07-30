import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
export const uploadsDir = path.join(__dirname, '../uploads')

if (!process.env.VERCEL && !fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

const diskStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg'
    cb(null, `venue-${unique}${ext}`)
  },
})

// Vercel has no persistent disk. Keep the upload in memory, then send it
// directly to Cloudinary in the route handler.
const storage = process.env.VERCEL ? multer.memoryStorage() : diskStorage

function fileFilter(_req, file, cb) {
  if (file.mimetype.startsWith('image/')) cb(null, true)
  else cb(new Error('Only image files are allowed'))
}

export const upload = multer({
  storage,
  fileFilter,
  // Stay below Vercel's request payload limit in production.
  limits: { fileSize: (process.env.VERCEL ? 4 : 5) * 1024 * 1024 },
})
