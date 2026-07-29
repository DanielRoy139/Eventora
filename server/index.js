import dotenv from 'dotenv'
import app, { ensureDbReady } from './app.js'

dotenv.config()

const PORT = process.env.PORT || 5000

async function start() {
  try {
    await ensureDbReady()
    console.log('PostgreSQL connected')
  } catch (err) {
    console.error('Database startup failed:', err.message)
    console.error('Make sure PostgreSQL is running and DATABASE_URL is set in server/.env')
    console.error('Run: npm run db:setup')
    process.exit(1)
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Eventora API v3 (PostgreSQL) running on http://localhost:${PORT}`)
  })
}

start()
