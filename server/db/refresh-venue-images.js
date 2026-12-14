/**
 * Refresh all venue primary + gallery images (max 5 total per venue).
 * Uses high-quality Unsplash event/wedding venue photos.
 *
 * Run: node db/refresh-venue-images.js
 */
import dotenv from 'dotenv'
import pool from './pool.js'

dotenv.config()

const u = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`

// Curated real-life event venue photos (Unsplash)
const BY_TYPE = {
  'Marriage Hall': [
    u('photo-1519167758481-83f29da8c2f0'),
    u('photo-1464366400600-7168b8af9bc3'),
    u('photo-1519225421980-715cb0215aed'),
    u('photo-1478144592103-25e218a50043'),
    u('photo-1511285560929-80b456fea0bc'),
  ],
  'Event Lawn': [
    u('photo-1464366400600-7168b8af9bc3'),
    u('photo-1507504031003-b417219a0fdd'),
    u('photo-1520854221256-54751f90000f'),
    u('photo-1465495976277-4387d4b0b4c6'),
    u('photo-1519741497674-611481863552'),
  ],
  Ballroom: [
    u('photo-1478146896981-b80fe463b330'),
    u('photo-1519167758481-83f29da8c2f0'),
    u('photo-1511795409834-ef04bbd61622'),
    u('photo-1505236858219-8359eb29e329'),
    u('photo-1465495976277-4387d4b0b4c6'),
  ],
  Farmhouse: [
    u('photo-1519225421980-715cb0215aed'),
    u('photo-1520854221256-54751f90000f'),
    u('photo-1507504031003-b417219a0fdd'),
    u('photo-1464366400600-7168b8af9bc3'),
    u('photo-1519741497674-611481863552'),
  ],
  'Banquet Hall': [
    u('photo-1591604129939-f1efa4d9f7fa'),
    u('photo-1478146896981-b80fe463b330'),
    u('photo-1519167758481-83f29da8c2f0'),
    u('photo-1505236858219-8359eb29e329'),
    u('photo-1511285560929-80b456fea0bc'),
  ],
  'Rooftop Venue': [
    u('photo-1511795409834-ef04bbd61622'),
    u('photo-1505236858219-8359eb29e329'),
    u('photo-1478144592103-25e218a50043'),
    u('photo-1519741497674-611481863552'),
    u('photo-1465495976277-4387d4b0b4c6'),
  ],
  'Conference Hall': [
    u('photo-1540575467063-178a50c2df87'),
    u('photo-1511578314322-379afb476865'),
    u('photo-1475721027785-f74eccf877e2'),
    u('photo-1505373877841-8d25f7d46678'),
    u('photo-1497366216548-37526070297c'),
  ],
  Marquee: [
    u('photo-1519741497674-611481863552'),
    u('photo-1464366400600-7168b8af9bc3'),
    u('photo-1520854221256-54751f90000f'),
    u('photo-1507504031003-b417219a0fdd'),
    u('photo-1519225421980-715cb0215aed'),
  ],
}

// Unique galleries per known venue name (primary first, then up to 4 more = 5 max)
const BY_NAME = {
  'Emerald Lawn & Events': [
    u('photo-1464366400600-7168b8af9bc3'),
    u('photo-1507504031003-b417219a0fdd'),
    u('photo-1520854221256-54751f90000f'),
    u('photo-1519741497674-611481863552'),
    u('photo-1465495976277-4387d4b0b4c6'),
  ],
  'Grand Ballroom Karachi': [
    u('photo-1478146896981-b80fe463b330'),
    u('photo-1519167758481-83f29da8c2f0'),
    u('photo-1505236858219-8359eb29e329'),
    u('photo-1511795409834-ef04bbd61622'),
    u('photo-1511285560929-80b456fea0bc'),
  ],
  'Sunset Farmhouse': [
    u('photo-1519225421980-715cb0215aed'),
    u('photo-1520854221256-54751f90000f'),
    u('photo-1464366400600-7168b8af9bc3'),
    u('photo-1507504031003-b417219a0fdd'),
    u('photo-1519741497674-611481863552'),
  ],
  'Pearl Banquet Complex': [
    u('photo-1591604129939-f1efa4d9f7fa'),
    u('photo-1478146896981-b80fe463b330'),
    u('photo-1519167758481-83f29da8c2f0'),
    u('photo-1478144592103-25e218a50043'),
    u('photo-1505236858219-8359eb29e329'),
  ],
  'Skyline Rooftop Venue': [
    u('photo-1511795409834-ef04bbd61622'),
    u('photo-1505236858219-8359eb29e329'),
    u('photo-1478144592103-25e218a50043'),
    u('photo-1519741497674-611481863552'),
    u('photo-1465495976277-4387d4b0b4c6'),
  ],
  'Courtyard Venues': [
    u('photo-1519741497674-611481863552'),
    u('photo-1464366400600-7168b8af9bc3'),
    u('photo-1520854221256-54751f90000f'),
    u('photo-1519225421980-715cb0215aed'),
    u('photo-1507504031003-b417219a0fdd'),
  ],
  'The Corum Banquet': [
    u('photo-1519167758481-83f29da8c2f0'),
    u('photo-1591604129939-f1efa4d9f7fa'),
    u('photo-1478146896981-b80fe463b330'),
    u('photo-1511285560929-80b456fea0bc'),
    u('photo-1505236858219-8359eb29e329'),
  ],
  'The Mansion Marquee': [
    u('photo-1464366400600-7168b8af9bc3'),
    u('photo-1519741497674-611481863552'),
    u('photo-1520854221256-54751f90000f'),
    u('photo-1465495976277-4387d4b0b4c6'),
    u('photo-1507504031003-b417219a0fdd'),
  ],
  'Majestic Banquet': [
    u('photo-1478146896981-b80fe463b330'),
    u('photo-1591604129939-f1efa4d9f7fa'),
    u('photo-1519167758481-83f29da8c2f0'),
    u('photo-1478144592103-25e218a50043'),
    u('photo-1511795409834-ef04bbd61622'),
  ],
  'Royal Garden Marriage Hall': [
    u('photo-1519167758481-83f29da8c2f0'),
    u('photo-1511285560929-80b456fea0bc'),
    u('photo-1478144592103-25e218a50043'),
    u('photo-1465495976277-4387d4b0b4c6'),
    u('photo-1505236858219-8359eb29e329'),
  ],
}

const FALLBACK = [
  u('photo-1519167758481-83f29da8c2f0'),
  u('photo-1464366400600-7168b8af9bc3'),
  u('photo-1478146896981-b80fe463b330'),
  u('photo-1519225421980-715cb0215aed'),
  u('photo-1511795409834-ef04bbd61622'),
]

function imagesFor(venue) {
  const named = BY_NAME[venue.name]
  if (named?.length) return named.slice(0, 5)
  const byType = BY_TYPE[venue.venue_type]
  if (byType?.length) return byType.slice(0, 5)
  return FALLBACK.slice(0, 5)
}

async function refresh() {
  const { rows: venues } = await pool.query(
    'SELECT id, name, venue_type FROM venues ORDER BY id'
  )

  if (!venues.length) {
    console.log('No venues found.')
    await pool.end()
    return
  }

  for (const venue of venues) {
    const urls = imagesFor(venue)
    await pool.query('DELETE FROM venue_images WHERE venue_id = $1', [venue.id])

    for (let i = 0; i < urls.length; i++) {
      await pool.query(
        'INSERT INTO venue_images (venue_id, image_url, is_primary) VALUES ($1,$2,$3)',
        [venue.id, urls[i], i === 0]
      )
    }
    console.log(`✓ ${venue.name}: ${urls.length} images (1 primary + ${urls.length - 1} gallery)`)
  }

  console.log(`\nDone. Updated ${venues.length} venues.`)
  await pool.end()
}

refresh().catch(async (err) => {
  console.error(err)
  await pool.end()
  process.exit(1)
})
