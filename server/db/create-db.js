import pg from 'pg'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })

const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/eventora'
const DB_NAME = 'eventora'

function getAdminUrl(url) {
  const match = url.match(/^(postgresql:\/\/[^/]+)\//)
  if (!match) throw new Error('Invalid DATABASE_URL format')
  return `${match[1]}/postgres`
}

export async function createDatabase() {
  // Hosted providers (Neon, Render, Supabase) already give you a database — skip CREATE DATABASE
  if (
    process.env.SKIP_DB_CREATE === 'true' ||
    /neon\.tech|render\.com|supabase\.co|amazonaws\.com/.test(DATABASE_URL)
  ) {
    console.log('Skipping CREATE DATABASE (using hosted Postgres)')
    return
  }

  const isLocal = /localhost|127\.0\.0\.1/.test(DATABASE_URL)
  const adminPool = new pg.Pool({
    connectionString: getAdminUrl(DATABASE_URL),
    ssl: isLocal ? false : { rejectUnauthorized: false },
  })

  try {
    const exists = await adminPool.query('SELECT 1 FROM pg_database WHERE datname = $1', [DB_NAME])
    if (exists.rows.length > 0) {
      console.log(`Database "${DB_NAME}" already exists`)
      return
    }

    await adminPool.query(`CREATE DATABASE ${DB_NAME}`)
    console.log(`Database "${DB_NAME}" created successfully`)
  } finally {
    await adminPool.end()
  }
}

if (process.argv[1]?.includes('create-db.js')) {
  createDatabase()
    .then(() => process.exit(0))
    .catch((e) => { console.error('Failed to create database:', e.message); process.exit(1) })
}
