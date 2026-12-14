/**
 * Insert missing Karachi venues so every area × venue type exists.
 * Does NOT wipe existing venues — only adds gaps.
 *
 * Run: npm run db:expand-venues
 */
import dotenv from 'dotenv'
import pool from './pool.js'
import { migrate } from './migrate.js'
import {
  buildKarachiVenues,
  DEFAULT_FAQS,
} from './karachi-venues-data.js'

dotenv.config()

async function ensureVenueBusiness(client) {
  const existing = await client.query(
    `SELECT id FROM businesses WHERE business_type = 'venue' ORDER BY id LIMIT 1`
  )
  if (existing.rows.length) return existing.rows[0].id

  const user = await client.query(
    `SELECT id FROM users WHERE role = 'business' ORDER BY id LIMIT 1`
  )
  if (!user.rows.length) {
    throw new Error('No business user found. Run npm run db:setup first.')
  }

  const biz = await client.query(
    `INSERT INTO businesses (user_id, business_name, business_type, description, city, area, verified, years_experience, completed_events)
     VALUES ($1, 'Eventora Karachi Venues', 'venue', 'Karachi venue listings', 'Karachi', 'Gulshan-e-Iqbal', true, 10, 200)
     RETURNING id`,
    [user.rows[0].id]
  )
  return biz.rows[0].id
}

async function insertVenue(client, businessId, venue, availabilityDays = 21) {
  const { facilities, image, gallery = [], ...row } = venue
  const vr = await client.query(
    `INSERT INTO venues (
       business_id, name, venue_type, description, capacity, price_min, price_max,
       indoor, catering_included, decoration_included, city, area, address, latitude, longitude
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
     RETURNING id`,
    [
      businessId,
      row.name,
      row.venue_type,
      row.description,
      row.capacity,
      row.price_min,
      row.price_max,
      row.indoor,
      row.catering_included,
      row.decoration_included,
      row.city,
      row.area,
      row.address || '',
      row.latitude,
      row.longitude,
    ]
  )
  const venueId = vr.rows[0].id

  await client.query(
    'INSERT INTO venue_images (venue_id, image_url, is_primary) VALUES ($1,$2,true)',
    [venueId, image]
  )
  for (const url of gallery.slice(0, 4)) {
    await client.query(
      'INSERT INTO venue_images (venue_id, image_url, is_primary) VALUES ($1,$2,false)',
      [venueId, url]
    )
  }
  for (const f of facilities) {
    await client.query(
      'INSERT INTO venue_facilities (venue_id, facility_name) VALUES ($1,$2)',
      [venueId, f]
    )
  }
  for (const faq of DEFAULT_FAQS) {
    await client.query(
      'INSERT INTO venue_faqs (venue_id, question, answer) VALUES ($1,$2,$3)',
      [venueId, faq.question, faq.answer]
    )
  }
  for (let d = 0; d < availabilityDays; d++) {
    const date = new Date()
    date.setDate(date.getDate() + d)
    const dateStr = date.toISOString().split('T')[0]
    for (const slot of ['morning', 'lunch', 'night']) {
      const status = Math.random() > 0.28 ? 'available' : 'booked'
      await client.query(
        `INSERT INTO venue_availability (venue_id, event_date, time_slot, status)
         VALUES ($1,$2,$3,$4)
         ON CONFLICT (venue_id, event_date, time_slot) DO NOTHING`,
        [venueId, dateStr, slot, status]
      )
    }
  }

  return venueId
}

export async function expandKarachiVenues() {
  await migrate()

  const catalog = buildKarachiVenues()
  const client = await pool.connect()
  let added = 0

  try {
    await client.query('BEGIN')
    const businessId = await ensureVenueBusiness(client)

    const { rows: existing } = await client.query(
      `SELECT lower(area) AS area, lower(venue_type) AS venue_type, name
       FROM venues
       WHERE lower(city) = 'karachi'`
    )
    const keys = new Set(existing.map((r) => `${r.area}|${r.venue_type}`))
    const names = new Set(existing.map((r) => r.name.toLowerCase()))

    for (const venue of catalog) {
      const key = `${venue.area.toLowerCase()}|${venue.venue_type.toLowerCase()}`
      if (keys.has(key) || names.has(venue.name.toLowerCase())) continue

      await insertVenue(client, businessId, venue)
      keys.add(key)
      names.add(venue.name.toLowerCase())
      added += 1
      if (added % 20 === 0) console.log(`  … inserted ${added} venues`)
    }

    // Copy global addon templates onto any venue still missing them
    await client.query(`
      INSERT INTO addon_services (venue_id, name, category, price, active)
      SELECT v.id, template.name, template.category, template.price, true
      FROM venues v
      CROSS JOIN addon_services template
      WHERE template.venue_id IS NULL
      ON CONFLICT (venue_id, name) WHERE venue_id IS NOT NULL DO NOTHING
    `)

    await client.query('COMMIT')

    const { rows: totals } = await client.query(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE lower(city)='karachi')::int AS karachi
       FROM venues`
    )
    console.log(`Added ${added} new Karachi venues.`)
    console.log(`Totals — all: ${totals[0].total}, Karachi: ${totals[0].karachi}`)
    console.log(`Catalog target: ${catalog.length} area×type combinations`)
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

if (process.argv[1]?.includes('expand-karachi-venues.js')) {
  expandKarachiVenues()
    .then(() => process.exit(0))
    .catch((e) => {
      console.error(e)
      process.exit(1)
    })
}
