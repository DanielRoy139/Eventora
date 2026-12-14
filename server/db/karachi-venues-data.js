/**
 * Full Karachi venue catalog: every area × every venue type.
 * Used by seed.js (fresh DB) and expand-karachi-venues.js (existing DB).
 */

const u = (id, w = 1200) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=80`

export const KARACHI_AREAS = [
  { name: 'Gulshan-e-Iqbal', lat: 24.9207, lng: 67.0822, priceFactor: 1.0 },
  { name: 'North Nazimabad', lat: 24.9324, lng: 67.0356, priceFactor: 0.95 },
  { name: 'Clifton', lat: 24.8138, lng: 67.029, priceFactor: 1.35 },
  { name: 'DHA', lat: 24.8059, lng: 67.0756, priceFactor: 1.4 },
  { name: 'DHA Phase 6', lat: 24.8, lng: 67.05, priceFactor: 1.45 },
  { name: 'Bahadurabad', lat: 24.88, lng: 67.07, priceFactor: 1.05 },
  { name: 'Scheme 33', lat: 24.95, lng: 67.1, priceFactor: 0.9 },
  { name: 'Super Highway', lat: 24.98, lng: 67.15, priceFactor: 0.85 },
  { name: 'Malir', lat: 24.8934, lng: 67.1843, priceFactor: 0.8 },
  { name: 'Korangi', lat: 24.85, lng: 67.12, priceFactor: 0.82 },
  { name: 'PECHS', lat: 24.87, lng: 67.055, priceFactor: 1.15 },
  { name: 'Saddar', lat: 24.8607, lng: 67.0011, priceFactor: 1.1 },
  { name: 'Gulistan-e-Johar', lat: 24.915, lng: 67.125, priceFactor: 0.92 },
  { name: 'Nazimabad', lat: 24.915, lng: 67.03, priceFactor: 0.9 },
  { name: 'Tariq Road', lat: 24.875, lng: 67.06, priceFactor: 1.08 },
  { name: 'University Road', lat: 24.91, lng: 67.09, priceFactor: 0.95 },
  { name: 'Baldia Town', lat: 24.923, lng: 66.966, priceFactor: 0.78 },
]

export const VENUE_TYPE_META = {
  'Marriage Hall': {
    indoor: true,
    catering_included: true,
    decoration_included: false,
    capacity: [650, 1100],
    price: [420000, 900000],
    facilities: ['Air Conditioning', 'Parking', 'Bridal Room', 'Groom Room', 'Prayer Area', 'CCTV', 'Backup Generator'],
    images: [
      u('photo-1519167758481-83f29da8c2f0'),
      u('photo-1464366400600-7168b8af9bc3'),
      u('photo-1519225421980-715cb0215aed'),
      u('photo-1478144592103-25e218a50043'),
      u('photo-1511285560929-80b456fea0bc'),
    ],
    blurb: 'Elegant marriage hall with bridal suites, chandeliers, and full wedding seating.',
  },
  'Banquet Hall': {
    indoor: true,
    catering_included: true,
    decoration_included: false,
    capacity: [450, 850],
    price: [350000, 780000],
    facilities: ['Air Conditioning', 'Parking', 'Stage', 'Bridal Room', 'Prayer Area', 'CCTV'],
    images: [
      u('photo-1591604129939-f1efa4d9f7fa'),
      u('photo-1478146896981-b80fe463b330'),
      u('photo-1519167758481-83f29da8c2f0'),
      u('photo-1505236858219-8359eb29e329'),
      u('photo-1511285560929-80b456fea0bc'),
    ],
    blurb: 'Modern banquet hall with flexible seating for walimas, birthdays, and corporate dinners.',
  },
  Ballroom: {
    indoor: true,
    catering_included: true,
    decoration_included: true,
    capacity: [350, 700],
    price: [650000, 1500000],
    facilities: ['Air Conditioning', 'Parking', 'Wi-Fi', 'Stage', 'Professional Lighting', 'Reception Area'],
    images: [
      u('photo-1478146896981-b80fe463b330'),
      u('photo-1519167758481-83f29da8c2f0'),
      u('photo-1511795409834-ef04bbd61622'),
      u('photo-1505236858219-8359eb29e329'),
      u('photo-1465495976277-4387d4b0b4c6'),
    ],
    blurb: 'Luxurious ballroom with premium décor, stage lighting, and city-facing ambience.',
  },
  'Event Lawn': {
    indoor: false,
    catering_included: false,
    decoration_included: false,
    capacity: [800, 1500],
    price: [480000, 1250000],
    facilities: ['Parking', 'Kids Area', 'Stage', 'Backup Generator', 'Drinking Water Station'],
    images: [
      u('photo-1464366400600-7168b8af9bc3'),
      u('photo-1507504031003-b417219a0fdd'),
      u('photo-1520854221256-54751f90000f'),
      u('photo-1465495976277-4387d4b0b4c6'),
      u('photo-1519741497674-611481863552'),
    ],
    blurb: 'Open lawn venue ideal for mehndi, barat, and large outdoor celebrations.',
  },
  Farmhouse: {
    indoor: false,
    catering_included: false,
    decoration_included: false,
    capacity: [300, 650],
    price: [280000, 700000],
    facilities: ['Parking', 'Kids Area', 'Stage', 'Clean Washrooms', 'Backup Generator'],
    images: [
      u('photo-1519225421980-715cb0215aed'),
      u('photo-1520854221256-54751f90000f'),
      u('photo-1507504031003-b417219a0fdd'),
      u('photo-1464366400600-7168b8af9bc3'),
      u('photo-1519741497674-611481863552'),
    ],
    blurb: 'Spacious farmhouse surrounded by greenery for intimate and mid-size events.',
  },
  'Conference Hall': {
    indoor: true,
    catering_included: false,
    decoration_included: false,
    capacity: [120, 400],
    price: [180000, 450000],
    facilities: ['Air Conditioning', 'Wi-Fi', 'Stage', 'Parking', 'Basic Sound System', 'Reception Area'],
    images: [
      u('photo-1540575467063-178a50c2df87'),
      u('photo-1511578314322-379afb476865'),
      u('photo-1475721027785-f74eccf877e2'),
      u('photo-1505373877841-8d25f7d46678'),
      u('photo-1497366216548-37526070297c'),
    ],
    blurb: 'Professional conference hall for seminars, corporate meets, and product launches.',
  },
  'Rooftop Venue': {
    indoor: false,
    catering_included: false,
    decoration_included: true,
    capacity: [180, 420],
    price: [420000, 980000],
    facilities: ['Air Conditioning', 'Parking', 'Wi-Fi', 'Professional Lighting', 'Comfortable Seating & Tables'],
    images: [
      u('photo-1511795409834-ef04bbd61622'),
      u('photo-1505236858219-8359eb29e329'),
      u('photo-1478144592103-25e218a50043'),
      u('photo-1519741497674-611481863552'),
      u('photo-1465495976277-4387d4b0b4c6'),
    ],
    blurb: 'Rooftop venue with skyline views, evening lighting, and stylish outdoor seating.',
  },
}

/** Keep classic demo names for the original combos */
const LEGACY_NAMES = {
  'Gulshan-e-Iqbal|Marriage Hall': 'Royal Garden Marriage Hall',
  'Scheme 33|Event Lawn': 'Emerald Lawn & Events',
  'Clifton|Ballroom': 'Grand Ballroom Karachi',
  'Super Highway|Farmhouse': 'Sunset Farmhouse',
  'North Nazimabad|Banquet Hall': 'Pearl Banquet Complex',
  'DHA Phase 6|Rooftop Venue': 'Skyline Rooftop Venue',
}

const BRANDS = [
  'Royal', 'Pearl', 'Emerald', 'Crystal', 'Grand', 'Imperial', 'Velvet', 'Golden',
  'Crown', 'Opal', 'Sapphire', 'Heritage', 'Prestige', 'Majestic', 'Aurora', 'Nova',
]

function lerp(min, max, t) {
  return Math.round(min + (max - min) * t)
}

function roundToThousand(n) {
  return Math.round(n / 1000) * 1000
}

function venueName(area, type, index) {
  const legacy = LEGACY_NAMES[`${area}|${type}`]
  if (legacy) return legacy
  const brand = BRANDS[index % BRANDS.length]
  return `${brand} ${type} — ${area}`
}

/**
 * Build one venue per Karachi area × venue type (16 × 7 = 112).
 */
export function buildKarachiVenues() {
  const types = Object.keys(VENUE_TYPE_META)
  const list = []
  let i = 0

  for (const area of KARACHI_AREAS) {
    for (const type of types) {
      const meta = VENUE_TYPE_META[type]
      const t = (i % 7) / 6
      const capacity = lerp(meta.capacity[0], meta.capacity[1], t)
      const priceMin = roundToThousand(meta.price[0] * area.priceFactor)
      const priceMax = roundToThousand(meta.price[1] * area.priceFactor)
      const images = meta.images
      const jitter = ((i % 5) - 2) * 0.002

      list.push({
        name: venueName(area.name, type, i),
        venue_type: type,
        description: `${meta.blurb} Located in ${area.name}, Karachi.`,
        capacity,
        price_min: priceMin,
        price_max: Math.max(priceMax, priceMin + 50000),
        indoor: meta.indoor,
        catering_included: meta.catering_included,
        decoration_included: meta.decoration_included,
        city: 'Karachi',
        area: area.name,
        address: `${area.name}, Karachi`,
        latitude: Number((area.lat + jitter).toFixed(6)),
        longitude: Number((area.lng + jitter * 0.8).toFixed(6)),
        image: images[0],
        gallery: images.slice(1, 5),
        facilities: meta.facilities,
      })
      i += 1
    }
  }

  return list
}

export const DEFAULT_FAQS = [
  { question: 'Is outside catering allowed?', answer: 'Outside catering is allowed with a nominal kitchen usage fee of Rs. 25,000.' },
  { question: 'Is parking available?', answer: 'Yes, on-site parking is available for guests and vendors.' },
  { question: 'What is the cancellation policy?', answer: '50% refund if cancelled 30 days before the event.' },
  { question: 'Is advance payment required?', answer: 'Yes, 30% advance is required to confirm booking.' },
]
