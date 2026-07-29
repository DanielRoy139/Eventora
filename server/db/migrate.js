import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import pool from './pool.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export async function migrate() {
  const schemaPath = path.join(__dirname, '../../database/schema.sql')
  const sql = fs.readFileSync(schemaPath, 'utf8')
  await pool.query(sql)
  // Safe upgrades for existing databases
  await pool.query(`ALTER TABLE venues ADD COLUMN IF NOT EXISTS address TEXT`)
  await pool.query(`ALTER TABLE catering_packages ADD COLUMN IF NOT EXISTS image_url TEXT`)
  await pool.query(`
    UPDATE catering_packages
    SET image_url = CASE name
      WHEN 'Basic Package' THEN 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=900&q=85'
      WHEN 'Premium BBQ Package' THEN 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=900&q=85'
      WHEN 'Deluxe Wedding Package' THEN 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=900&q=85'
      WHEN 'Hi-Tea Package' THEN 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=900&q=85'
      ELSE image_url
    END
    WHERE image_url IS NULL OR image_url = ''
  `)
  await pool.query(`ALTER TABLE businesses ADD COLUMN IF NOT EXISTS verification_status VARCHAR(20) DEFAULT 'pending'`)
  await pool.query(`
    UPDATE businesses
    SET verification_status = CASE
      WHEN verified = true THEN 'approved'
      ELSE COALESCE(NULLIF(verification_status, ''), 'pending')
    END
    WHERE verification_status IS NULL
       OR (verified = true AND verification_status <> 'approved')
       OR (verified = false AND verification_status = 'approved')
  `)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS conversations (
      id SERIAL PRIMARY KEY,
      type VARCHAR(30) NOT NULL DEFAULT 'customer_business'
        CHECK (type IN ('customer_business', 'admin_customer', 'admin_business')),
      customer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      business_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      admin_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      venue_id INTEGER REFERENCES venues(id) ON DELETE SET NULL,
      subject VARCHAR(200),
      last_message_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id SERIAL PRIMARY KEY,
      conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      read BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `)
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation ON chat_messages(conversation_id)`)
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_conversations_customer ON conversations(customer_id)`)
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_conversations_business ON conversations(business_user_id)`)
  await pool.query(`
    CREATE TABLE IF NOT EXISTS email_outbox (
      id SERIAL PRIMARY KEY,
      recipient VARCHAR(255) NOT NULL,
      subject VARCHAR(300) NOT NULL,
      title VARCHAR(300),
      body_text TEXT,
      body_html TEXT,
      status VARCHAR(30) DEFAULT 'dummy' CHECK (status IN ('dummy', 'sent', 'failed')),
      error_message TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `)
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_email_outbox_recipient ON email_outbox(recipient)`)
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_email_outbox_created ON email_outbox(created_at DESC)`)
  console.log('Database schema migrated successfully')
}
