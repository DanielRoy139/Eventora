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
  await pool.query(`ALTER TABLE catering_packages ADD COLUMN IF NOT EXISTS package_type VARCHAR(50)`)
  await pool.query(`ALTER TABLE addon_services ADD COLUMN IF NOT EXISTS venue_id INTEGER REFERENCES venues(id) ON DELETE CASCADE`)
  await pool.query(`ALTER TABLE addon_services ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT TRUE`)
  await pool.query(`ALTER TABLE addon_services ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP`)
  await pool.query(`ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS addon_snapshot JSONB DEFAULT '[]'`)
  await pool.query(`ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS venue_cost DECIMAL(12, 2)`)
  await pool.query(`ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS addon_cost DECIMAL(12, 2) DEFAULT 0`)
  await pool.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_addon_services_venue_name
    ON addon_services(venue_id, name)
    WHERE venue_id IS NOT NULL
  `)
  // Ensure newer catalog services exist as global templates
  const newAddonTemplates = [
    ['Cold Fireworks', 'decoration', 35000],
    ['Flower Shower', 'decoration', 25000],
    ['Custom Stage Design', 'decoration', 80000],
    ['Live Streaming', 'media', 50000],
  ]
  for (const [name, category, price] of newAddonTemplates) {
    await pool.query(
      `INSERT INTO addon_services (name, category, price)
       SELECT $1::varchar, $2::varchar, $3::numeric
       WHERE NOT EXISTS (
         SELECT 1 FROM addon_services WHERE venue_id IS NULL AND name = $1::varchar
       )`,
      [name, category, price]
    )
  }
  // Turn the original global catalog into editable, independent defaults for
  // every existing venue. Global rows remain only as templates for new venues.
  await pool.query(`
    INSERT INTO addon_services (venue_id, name, category, price, active)
    SELECT v.id, template.name, template.category, template.price, true
    FROM venues v
    CROSS JOIN addon_services template
    WHERE template.venue_id IS NULL
    ON CONFLICT (venue_id, name) WHERE venue_id IS NOT NULL DO NOTHING
  `)
  // Keep amenities and paid add-ons separate: remove any facility that matches an add-on name
  await pool.query(`
    DELETE FROM venue_facilities vf
    WHERE EXISTS (
      SELECT 1 FROM addon_services a
      WHERE LOWER(TRIM(a.name)) = LOWER(TRIM(vf.facility_name))
    )
  `)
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
  await pool.query(`ALTER TABLE booking_requests ALTER COLUMN venue_id DROP NOT NULL`)
  await pool.query(`ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS business_id INTEGER REFERENCES businesses(id) ON DELETE SET NULL`)
  await pool.query(`ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS booking_type VARCHAR(20) DEFAULT 'venue'`)
  await pool.query(`ALTER TABLE booking_requests ADD COLUMN IF NOT EXISTS catering_snapshot JSONB DEFAULT '{}'::jsonb`)
  await pool.query(`UPDATE booking_requests SET booking_type = 'venue' WHERE booking_type IS NULL`)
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
  await pool.query(`ALTER TABLE notifications ADD COLUMN IF NOT EXISTS conversation_id INTEGER REFERENCES conversations(id) ON DELETE SET NULL`)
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
