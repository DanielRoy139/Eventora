import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import authRoutes from './routes/auth.js'
import venueRoutes from './routes/venues.js'
import bookingRoutes from './routes/bookings.js'
import cateringRoutes from './routes/catering.js'
import decorationRoutes from './routes/decoration.js'
import packageRoutes from './routes/packages.js'
import wishlistRoutes from './routes/wishlist.js'
import notificationRoutes from './routes/notifications.js'
import reviewRoutes from './routes/reviews.js'
import businessRoutes from './routes/business.js'
import adminRoutes from './routes/admin.js'
import uploadRoutes from './routes/upload.js'
import chatRoutes from './routes/chat.js'
import { uploadsDir } from './middleware/upload.js'
import { testConnection } from './db/pool.js'
import { createDatabase } from './db/create-db.js'
import { seed } from './db/seed.js'

dotenv.config()

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use(express.json())
app.use('/uploads', express.static(uploadsDir))

app.get('/api/health', async (_req, res) => {
  try {
    const dbTime = await testConnection()
    res.json({ status: 'ok', service: 'Eventora API', version: '3.0.0', database: 'postgresql', dbTime })
  } catch (err) {
    res.status(503).json({ status: 'error', error: 'Database not connected', message: err.message })
  }
})

app.use('/api/auth', authRoutes)
app.use('/api/venues', venueRoutes)
app.use('/api/bookings', bookingRoutes)
app.use('/api/catering', cateringRoutes)
app.use('/api/decoration', decorationRoutes)
app.use('/api/packages', packageRoutes)
app.use('/api/wishlist', wishlistRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/business', businessRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/chat', chatRoutes)

// Production: serve React build from the same free domain (e.g. *.onrender.com)
const clientDist = path.join(__dirname, '../client/dist')
const serveClient = process.env.NODE_ENV === 'production' || process.env.SERVE_CLIENT === 'true'

if (serveClient) {
  app.use(express.static(clientDist))
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next()
    res.sendFile(path.join(clientDist, 'index.html'), (err) => {
      if (err) next()
    })
  })
}

app.use((req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Route not found' })
  }
  res.status(404).send('Not found')
})

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
})

async function start() {
  try {
    await createDatabase()
    await testConnection()
    console.log('PostgreSQL connected')
    await seed()
  } catch (err) {
    console.error('Database startup failed:', err.message)
    console.error('Make sure PostgreSQL is running and DATABASE_URL is set in server/.env')
    console.error('Run: npm run db:setup')
    process.exit(1)
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Eventora API v3 (PostgreSQL) running on http://localhost:${PORT}`)
    if (serveClient) console.log('Serving client from', clientDist)
  })
}

start()
