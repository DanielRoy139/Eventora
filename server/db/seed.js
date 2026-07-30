import bcrypt from 'bcryptjs'
import pool, { query } from './pool.js'
import { migrate } from './migrate.js'

const hash = (pw) => bcrypt.hashSync(pw, 10)

const venues = [
  {
    name: 'Royal Garden Marriage Hall', venue_type: 'Marriage Hall',
    description: 'An elegant marriage hall with crystal chandeliers and premium bridal suites.',
    capacity: 800, price_min: 450000, price_max: 850000, indoor: true, catering_included: true, decoration_included: false,
    city: 'Karachi', area: 'Gulshan-e-Iqbal', latitude: 24.9207, longitude: 67.0822,
    image: 'https://images.unsplash.com/photo-1519167758481-83f29da8c2f0?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1478144592103-25e218a50043?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1200&q=80',
    ],
    facilities: ['Air Conditioning', 'Parking', 'Bridal Room', 'Groom Room', 'Prayer Area'],
  },
  {
    name: 'Emerald Lawn & Events', venue_type: 'Event Lawn',
    description: 'Sprawling outdoor lawn for grand weddings and mehndi events.',
    capacity: 1200, price_min: 600000, price_max: 1200000, indoor: false, catering_included: false, decoration_included: false,
    city: 'Karachi', area: 'Scheme 33', latitude: 24.95, longitude: 67.1,
    image: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1507504031003-b417219a0fdd?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1520854221256-54751f90000f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1200&q=80',
    ],
    facilities: ['Parking', 'Kids Area', 'Stage'],
  },
  {
    name: 'Grand Ballroom Karachi', venue_type: 'Ballroom',
    description: 'Luxurious ballroom with panoramic city views.',
    capacity: 500, price_min: 750000, price_max: 1500000, indoor: true, catering_included: true, decoration_included: true,
    city: 'Karachi', area: 'Clifton', latitude: 24.8138, longitude: 67.029,
    image: 'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1519167758481-83f29da8c2f0?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1200&q=80',
    ],
    facilities: ['Air Conditioning', 'Parking', 'Wi-Fi', 'Stage'],
  },
  {
    name: 'Sunset Farmhouse', venue_type: 'Farmhouse',
    description: 'Charming farmhouse surrounded by greenery.',
    capacity: 400, price_min: 350000, price_max: 650000, indoor: false, catering_included: false, decoration_included: false,
    city: 'Karachi', area: 'Super Highway', latitude: 24.98, longitude: 67.15,
    image: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1520854221256-54751f90000f?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1507504031003-b417219a0fdd?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
    ],
    facilities: ['Parking', 'Kids Area', 'Stage'],
  },
  {
    name: 'Pearl Banquet Complex', venue_type: 'Banquet Hall',
    description: 'Modern banquet hall with flexible seating.',
    capacity: 600, price_min: 400000, price_max: 750000, indoor: true, catering_included: true, decoration_included: false,
    city: 'Karachi', area: 'North Nazimabad', latitude: 24.94, longitude: 67.04,
    image: 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1519167758481-83f29da8c2f0?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1478144592103-25e218a50043?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1200&q=80',
    ],
    facilities: ['Air Conditioning', 'Parking', 'Bridal Room', 'Prayer Area', 'CCTV'],
  },
  {
    name: 'Skyline Rooftop Venue', venue_type: 'Rooftop Venue',
    description: 'Rooftop venue with skyline views.',
    capacity: 300, price_min: 500000, price_max: 900000, indoor: false, catering_included: false, decoration_included: true,
    city: 'Karachi', area: 'DHA Phase 6', latitude: 24.8, longitude: 67.05,
    image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1200&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1505236858219-8359eb29e329?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1478144592103-25e218a50043?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?auto=format&fit=crop&w=1200&q=80',
    ],
    facilities: ['Air Conditioning', 'Parking', 'Wi-Fi'],
  },
]

const faqs = [
  { question: 'Is outside catering allowed?', answer: 'Outside catering is allowed with a nominal kitchen usage fee of Rs. 25,000.' },
  { question: 'Is parking available?', answer: 'Yes, parking for up to 200 vehicles is available.' },
  { question: 'What is the cancellation policy?', answer: '50% refund if cancelled 30 days before the event.' },
  { question: 'Is advance payment required?', answer: 'Yes, 30% advance is required to confirm booking.' },
]

async function ensureDemoUsers(client) {
  const password_hash = hash('password123')
  const users = [
    ['Demo Customer', 'customer@eventora.pk', 'customer', '+92 300 1111111'],
    ['Royal Garden Owner', 'business@eventora.pk', 'business', '+92 300 2222222'],
    ['Admin User', 'admin@eventora.pk', 'admin', '+92 300 3333333'],
  ]
  const userIds = {}
  for (const [name, email, role, phone] of users) {
    const r = await client.query(
      `INSERT INTO users (name, email, password_hash, role, phone)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (email) DO UPDATE
         SET password_hash = EXCLUDED.password_hash,
             name = EXCLUDED.name,
             role = EXCLUDED.role
       RETURNING id, email`,
      [name, email, password_hash, role, phone]
    )
    userIds[r.rows[0].email] = r.rows[0].id
  }
  console.log('Demo users ensured (password: password123)')
  return userIds
}

export async function seed() {
  await migrate()

  // Always make sure demo logins work
  {
    const client = await pool.connect()
    try {
      await ensureDemoUsers(client)
    } finally {
      client.release()
    }
  }

  const { rows: venueCount } = await query('SELECT COUNT(*)::int AS count FROM venues')
  if (venueCount[0].count > 0) {
    console.log(`Database has ${venueCount[0].count} venues, skipping venue seed.`)
    return
  }

  const { rows: userCount } = await query('SELECT COUNT(*)::int AS count FROM users')
  const needsUsers = userCount[0].count === 0

  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    let userIds = await ensureDemoUsers(client)

    let bizVenueId
    const existingBiz = await client.query(`SELECT id FROM businesses WHERE business_type='venue' LIMIT 1`)
    if (existingBiz.rows.length) {
      bizVenueId = existingBiz.rows[0].id
    } else {
      const bizVenue = await client.query(
        `INSERT INTO businesses (user_id, business_name, business_type, description, city, area, verified, years_experience, completed_events)
         VALUES ($1,$2,'venue',$3,'Karachi','Gulshan-e-Iqbal',true,15,450) RETURNING id`,
        [userIds['business@eventora.pk'] || userIds[Object.keys(userIds)[0]], 'Royal Garden Marriage Hall', 'Premium marriage hall in Karachi']
      )
      bizVenueId = bizVenue.rows[0].id
    }

    let bizCatererId, bizDecoratorId
    const catererBiz = await client.query(`SELECT id FROM businesses WHERE business_type='caterer' LIMIT 1`)
    if (catererBiz.rows.length) {
      bizCatererId = catererBiz.rows[0].id
    } else {
      const r = await client.query(
        `INSERT INTO businesses (user_id, business_name, business_type, description, city, area, verified) VALUES ($1,$2,'caterer',$3,'Karachi','Gulshan-e-Iqbal',true) RETURNING id`,
        [userIds['business@eventora.pk'], 'Al-Madina Catering', 'Traditional catering']
      )
      bizCatererId = r.rows[0].id
    }
    const decorBiz = await client.query(`SELECT id FROM businesses WHERE business_type='decorator' LIMIT 1`)
    if (decorBiz.rows.length) {
      bizDecoratorId = decorBiz.rows[0].id
    } else {
      const r = await client.query(
        `INSERT INTO businesses (user_id, business_name, business_type, description, city, area, verified) VALUES ($1,$2,'decorator',$3,'Karachi','Clifton',true) RETURNING id`,
        [userIds['business@eventora.pk'], 'Blossom Events Decor', 'Decoration specialists']
      )
      bizDecoratorId = r.rows[0].id
    }

    const bizVenue = { rows: [{ id: bizVenueId }] }
    const bizCaterer = { rows: [{ id: bizCatererId }] }
    const bizDecorator = { rows: [{ id: bizDecoratorId }] }

    for (const v of venues) {
      const { facilities, image, gallery = [], ...venue } = v
      const vr = await client.query(
        `INSERT INTO venues (business_id, name, venue_type, description, capacity, price_min, price_max, indoor, catering_included, decoration_included, city, area, latitude, longitude)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id`,
        [bizVenue.rows[0].id, venue.name, venue.venue_type, venue.description, venue.capacity, venue.price_min, venue.price_max, venue.indoor, venue.catering_included, venue.decoration_included, venue.city, venue.area, venue.latitude, venue.longitude]
      )
      const venueId = vr.rows[0].id
      await client.query('INSERT INTO venue_images (venue_id, image_url, is_primary) VALUES ($1,$2,true)', [venueId, image])
      for (const url of gallery.slice(0, 4)) {
        await client.query('INSERT INTO venue_images (venue_id, image_url, is_primary) VALUES ($1,$2,false)', [venueId, url])
      }
      for (const f of facilities) {
        await client.query('INSERT INTO venue_facilities (venue_id, facility_name) VALUES ($1,$2)', [venueId, f])
      }
      for (const faq of faqs) {
        await client.query('INSERT INTO venue_faqs (venue_id, question, answer) VALUES ($1,$2,$3)', [venueId, faq.question, faq.answer])
      }
      for (let d = 0; d < 30; d++) {
        const date = new Date()
        date.setDate(date.getDate() + d)
        const dateStr = date.toISOString().split('T')[0]
        for (const slot of ['morning', 'lunch', 'night']) {
          const status = Math.random() > 0.25 ? 'available' : 'booked'
          await client.query(
            'INSERT INTO venue_availability (venue_id, event_date, time_slot, status) VALUES ($1,$2,$3,$4) ON CONFLICT (venue_id, event_date, time_slot) DO NOTHING',
            [venueId, dateStr, slot, status]
          )
        }
      }
    }

    const catering = [
      ['Basic Package', 'Dinner', 1200, 100, JSON.stringify(['Biryani', 'Salad', 'Sweet Dish', 'Cold Drink']), 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?auto=format&fit=crop&w=900&q=85', 4.5],
      ['Premium BBQ Package', 'BBQ', 2200, 150, JSON.stringify(['BBQ', 'Biryani', 'Chinese', 'Dessert', 'Ice Cream']), 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=900&q=85', 4.8],
      ['Deluxe Wedding Package', 'Dinner', 3500, 200, JSON.stringify(['BBQ', 'Karahi', 'Biryani', 'Chinese', 'Dessert Bar']), 'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=900&q=85', 4.9],
      ['Hi-Tea Package', 'Hi-Tea', 800, 50, JSON.stringify(['Sandwiches', 'Samosa', 'Pastries', 'Tea']), 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=900&q=85', 4.3],
    ]
    for (const c of catering) {
      await client.query(
        'INSERT INTO catering_packages (business_id, name, package_type, per_head_price, min_guests, dishes, image_url, rating) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        [bizCaterer.rows[0].id, ...c]
      )
    }

    const decorations = [
      ['Royal Mehndi Theme', 'Mehndi', 180000, 'https://images.unsplash.com/photo-1522673604730-dc2ffd0c4c4e?w=600&q=80', 4.7],
      ['Elegant Walima Setup', 'Walima', 250000, 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=600&q=80', 4.8],
      ['Floral Barat Theme', 'Barat', 320000, 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=600&q=80', 4.6],
      ['Corporate Event Theme', 'Corporate', 150000, 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600&q=80', 4.5],
    ]
    for (const d of decorations) {
      await client.query(
        'INSERT INTO decoration_themes (business_id, name, theme_type, price, image_url, rating) VALUES ($1,$2,$3,$4,$5,$6)',
        [bizDecorator.rows[0].id, ...d]
      )
    }

    const addons = [
      ['Photography', 'media', 75000], ['Videography', 'media', 120000], ['Drone Coverage', 'media', 45000],
      ['Live Streaming', 'media', 50000],
      ['DJ Services', 'entertainment', 35000], ['Live Music', 'entertainment', 80000], ['Sound System', 'equipment', 25000],
      ['LED Screens', 'equipment', 40000], ['Bridal Room Decoration', 'decoration', 50000],
      ['Cold Fireworks', 'decoration', 35000], ['Flower Shower', 'decoration', 25000], ['Custom Stage Design', 'decoration', 80000],
      ['Security Staff', 'services', 30000], ['Valet Parking', 'services', 20000], ['Generator Backup', 'equipment', 15000],
    ]
    for (const a of addons) {
      await client.query(
        `INSERT INTO addon_services (name, category, price)
         SELECT $1::varchar, $2::varchar, $3::numeric
         WHERE NOT EXISTS (
           SELECT 1 FROM addon_services WHERE venue_id IS NULL AND name = $1::varchar
         )`,
        a
      )
    }
    await client.query(`
      INSERT INTO addon_services (venue_id, name, category, price, active)
      SELECT v.id, template.name, template.category, template.price, true
      FROM venues v
      CROSS JOIN addon_services template
      WHERE template.venue_id IS NULL
      ON CONFLICT (venue_id, name) WHERE venue_id IS NOT NULL DO NOTHING
    `)

    if (userIds['customer@eventora.pk']) {
      const bookingCount = await client.query('SELECT COUNT(*)::int AS c FROM booking_requests')
      if (bookingCount.rows[0].c === 0) {
        await client.query(
          `INSERT INTO booking_requests (customer_id, venue_id, event_date, time_slot, guest_count, event_type, status, notes)
           VALUES ($1, 1, '2026-08-15', 'night', 600, 'Wedding', 'pending', 'Walima event')`,
          [userIds['customer@eventora.pk']]
        )
      }
    }

    await client.query('COMMIT')
    console.log('Database seeded successfully with', venues.length, 'venues')
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

if (process.argv[1]?.includes('seed.js')) {
  seed().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1) })
}
