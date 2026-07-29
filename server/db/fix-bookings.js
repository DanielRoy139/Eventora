import { query } from './pool.js'
import bcrypt from 'bcryptjs'

async function main() {
  console.log('=== Eventora Booking Diagnostics ===\n')

  const users = await query('SELECT id, email, role FROM users ORDER BY id')
  console.log('Users:')
  users.rows.forEach((u) => console.log(`  #${u.id} ${u.email} (${u.role})`))

  const businesses = await query('SELECT id, user_id, business_type, business_name FROM businesses ORDER BY id')
  console.log('\nBusinesses:')
  businesses.rows.forEach((b) => console.log(`  #${b.id} user=${b.user_id} ${b.business_type} — ${b.business_name}`))

  const venues = await query('SELECT id, business_id, name, area FROM venues ORDER BY id')
  console.log('\nVenues:')
  venues.rows.forEach((v) => console.log(`  #${v.id} biz=${v.business_id} ${v.name} (${v.area})`))

  const bookings = await query(
    `SELECT br.id, br.customer_id, br.venue_id, br.status, br.event_date, br.time_slot, v.name AS venue_name, u.email AS customer_email
     FROM booking_requests br
     LEFT JOIN venues v ON v.id = br.venue_id
     LEFT JOIN users u ON u.id = br.customer_id
     ORDER BY br.id DESC`
  )
  console.log('\nBookings:')
  if (!bookings.rows.length) console.log('  (none)')
  bookings.rows.forEach((b) =>
    console.log(`  #${b.id} ${b.customer_email} → ${b.venue_name} | ${b.status} | ${b.event_date} ${b.time_slot}`)
  )

  // Ensure demo customer exists
  const hash = bcrypt.hashSync('password123', 10)
  await query(
    `INSERT INTO users (name, email, password_hash, role, phone)
     VALUES ('Demo Customer', 'customer@eventora.pk', $1, 'customer', '+92 300 1111111')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'customer'`,
    [hash]
  )
  await query(
    `INSERT INTO users (name, email, password_hash, role, phone)
     VALUES ('Royal Garden Owner', 'business@eventora.pk', $1, 'business', '+92 300 2222222')
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = 'business'`,
    [hash]
  )

  const customer = (await query(`SELECT id FROM users WHERE email='customer@eventora.pk'`)).rows[0]
  const business = (await query(`SELECT id FROM users WHERE email='business@eventora.pk'`)).rows[0]
  let venueBiz = (await query(`SELECT id FROM businesses WHERE user_id=$1 AND business_type='venue' LIMIT 1`, [business.id])).rows[0]
  if (!venueBiz) {
    venueBiz = (await query(
      `INSERT INTO businesses (user_id, business_name, business_type, city, area, verified)
       VALUES ($1, 'Royal Garden Marriage Hall', 'venue', 'Karachi', 'Gulshan-e-Iqbal', true) RETURNING id`,
      [business.id]
    )).rows[0]
  }

  // Link all venues without owner business to this venue business
  await query(`UPDATE venues SET business_id=$1 WHERE business_id IS NULL OR business_id NOT IN (SELECT id FROM businesses)`, [venueBiz.id])
  // Prefer: attach all venues to the demo business owner's venue business
  await query(`UPDATE venues SET business_id=$1 WHERE id IN (SELECT id FROM venues)`, [venueBiz.id])

  // Create a sample booking if none exist for demo customer
  const existing = await query(`SELECT COUNT(*)::int AS c FROM booking_requests WHERE customer_id=$1`, [customer.id])
  if (existing.rows[0].c === 0) {
    const venue = (await query(`SELECT id, name FROM venues ORDER BY id LIMIT 1`)).rows[0]
    if (venue) {
      await query(
        `INSERT INTO booking_requests (customer_id, venue_id, event_date, time_slot, guest_count, event_type, notes, status)
         VALUES ($1, $2, CURRENT_DATE + 14, 'night', 400, 'Wedding', 'Sample booking for testing', 'pending')`,
        [customer.id, venue.id]
      )
      console.log(`\nCreated sample booking: customer → ${venue.name}`)
    }
  }

  const after = await query(
    `SELECT br.id, u.email, v.name, br.status FROM booking_requests br
     JOIN users u ON u.id=br.customer_id JOIN venues v ON v.id=br.venue_id
     WHERE u.email='customer@eventora.pk' ORDER BY br.id DESC`
  )
  console.log('\nCustomer bookings after fix:')
  after.rows.forEach((b) => console.log(`  #${b.id} ${b.name} — ${b.status}`))

  console.log('\nDone. Login as customer@eventora.pk / password123 and open Dashboard → My Bookings')
  process.exit(0)
}

main().catch((e) => {
  console.error('FAILED:', e.message)
  process.exit(1)
})
