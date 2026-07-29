import pg from 'pg'
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })

const { Pool } = pg

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/eventora'
const isLocal = /localhost|127\.0\.0\.1/.test(connectionString)

const pool = new Pool({
  connectionString,
  // Hosted Postgres (Neon, Render, Supabase) requires SSL
  ssl: isLocal ? false : { rejectUnauthorized: false },
})

pool.on('error', (err) => {
  console.error('PostgreSQL pool error:', err.message)
})

export async function query(text, params) {
  return pool.query(text, params)
}

export async function testConnection() {
  const res = await pool.query('SELECT NOW()')
  return res.rows[0]
}

export default pool
