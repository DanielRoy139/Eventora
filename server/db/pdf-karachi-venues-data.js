/**
 * Venues compiled from user's Karachi Wedding Venues Complete List PDF.
 * Prices/capacities are approximate planning figures from that document.
 */

const u = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`

const BY_TYPE = {
  'Banquet Hall': [
    u('photo-1591604129939-f1efa4d9f7fa'),
    u('photo-1478146896981-b80fe463b330'),
    u('photo-1519167758481-83f29da8c2f0'),
    u('photo-1505236858219-8359eb29e329'),
  ],
  'Marriage Hall': [
    u('photo-1519167758481-83f29da8c2f0'),
    u('photo-1464366400600-7168b8af9bc3'),
    u('photo-1519225421980-715cb0215aed'),
    u('photo-1478144592103-25e218a50043'),
  ],
  'Event Lawn': [
    u('photo-1464366400600-7168b8af9bc3'),
    u('photo-1507504031003-b417219a0fdd'),
    u('photo-1520854221256-54751f90000f'),
    u('photo-1519741497674-611481863552'),
  ],
  Ballroom: [
    u('photo-1478146896981-b80fe463b330'),
    u('photo-1511795409834-ef04bbd61622'),
    u('photo-1505236858219-8359eb29e329'),
    u('photo-1465495976277-4387d4b0b4c6'),
  ],
  Farmhouse: [
    u('photo-1519225421980-715cb0215aed'),
    u('photo-1520854221256-54751f90000f'),
    u('photo-1464366400600-7168b8af9bc3'),
    u('photo-1507504031003-b417219a0fdd'),
  ],
  'Rooftop Venue': [
    u('photo-1511795409834-ef04bbd61622'),
    u('photo-1505236858219-8359eb29e329'),
    u('photo-1478144592103-25e218a50043'),
    u('photo-1519741497674-611481863552'),
  ],
  'Conference Hall': [
    u('photo-1540575467063-178a50c2df87'),
    u('photo-1511578314322-379afb476865'),
    u('photo-1475721027785-f74eccf877e2'),
    u('photo-1505373877841-8d25f7d46678'),
  ],
}

const AREA_COORDS = {
  DHA: [24.8059, 67.0756],
  'DHA Phase 6': [24.8, 67.05],
  'DHA Phase 8': [24.79, 67.06],
  Clifton: [24.8138, 67.029],
  'Gulistan-e-Johar': [24.915, 67.125],
  PECHS: [24.87, 67.055],
  Bahadurabad: [24.88, 67.07],
  'Shahrah-e-Faisal': [24.875, 67.08],
  'North Nazimabad': [24.9324, 67.0356],
  Nazimabad: [24.915, 67.03],
  'Gulshan-e-Iqbal': [24.9207, 67.0822],
  'Scheme 33': [24.95, 67.1],
  'Super Highway': [24.98, 67.15],
  Korangi: [24.85, 67.12],
  'F.B. Area': [24.935, 67.075],
  'University Road': [24.91, 67.09],
  Kemari: [24.82, 66.98],
  Lalazar: [24.84, 67.01],
  'Tipu Sultan Road': [24.87, 67.07],
  Saddar: [24.8607, 67.0011],
  Malir: [24.8934, 67.1843],
}

const FAQS = [
  { question: 'Is outside catering allowed?', answer: 'Confirm with the venue — many offer in-house catering; some allow outside with a kitchen fee.' },
  { question: 'Is parking available?', answer: 'Most venues provide on-site or valet parking. Confirm capacity when booking.' },
  { question: 'What is the cancellation policy?', answer: 'Advance is often 20–50% and may be non-refundable. Confirm policy before paying.' },
  { question: 'Is advance payment required?', answer: 'Yes — typically an advance is required to confirm the date, then balance near the event.' },
]

/**
 * Only two public price bands (Premium/Luxury removed):
 * Affordable  50,000 – 150,000
 * Mid-range   80,000 – 250,000
 */
const AFFORDABLE = { price_min: 50000, price_max: 150000 }
const MID_RANGE = { price_min: 80000, price_max: 250000 }

function bandPrices(band) {
  const b = (band || 'mid').toLowerCase()

  // Former premium / luxury / mid-premium → Mid-range only
  if (
    b.includes('luxury')
    || b.includes('premium')
    || b.includes('mid-premium')
    || b.includes('mid premium')
  ) {
    return { ...MID_RANGE }
  }
  if (b.includes('budget-mid') || b.includes('budget mid') || b.includes('value')) {
    return { price_min: 70000, price_max: 200000 }
  }
  if (b.includes('budget') || b.includes('affordable')) {
    return { ...AFFORDABLE }
  }
  // Mid-range (default)
  return { ...MID_RANGE }
}

/** Explicit PDF quotes kept only if they fit Affordable / Mid-range. */
function resolvePrices(entry) {
  const band = bandPrices(entry.band)
  const b = (entry.band || '').toLowerCase()
  const isAffordable = b.includes('budget') || b.includes('affordable') || b.includes('value')
  const cap = isAffordable && !b.includes('mid') ? AFFORDABLE : MID_RANGE

  if (entry.price_min == null || entry.price_max == null) return band

  let min = Number(entry.price_min)
  let max = Number(entry.price_max)
  if (!Number.isFinite(min) || !Number.isFinite(max)) return band
  if (max < min) [min, max] = [max, min]

  // If quote was above the allowed band (old premium/luxury), use the band itself
  if (min > cap.price_max) return { ...cap }

  min = Math.max(cap.price_min, Math.min(min, cap.price_max))
  max = Math.max(min, Math.min(max, cap.price_max))
  if (max <= min) {
    min = cap.price_min
    max = cap.price_max
  }
  return { price_min: min, price_max: max }
}

function parseCapacity(text) {
  if (!text) return 500
  const nums = String(text).match(/\d[\d,]*/g)?.map((n) => Number(n.replace(/,/g, ''))) || []
  if (!nums.length) return 500
  return Math.max(...nums)
}

function mapType(raw) {
  const t = (raw || '').toLowerCase()
  if (t.includes('ballroom') || t.includes('hotel')) return 'Ballroom'
  if (t.includes('cruise') || t.includes('unique')) return 'Rooftop Venue'
  if (t.includes('lawn') || t.includes('garden') || t.includes('marquee') || t.includes('outdoor')) return 'Event Lawn'
  if (t.includes('marriage') || t.includes('hall') && !t.includes('banquet') && !t.includes('event')) return 'Marriage Hall'
  if (t.includes('club') && t.includes('aero')) return 'Conference Hall'
  if (t.includes('banquet') || t.includes('palace') || t.includes('event hall')) return 'Banquet Hall'
  if (t.includes('farm')) return 'Farmhouse'
  return 'Banquet Hall'
}

function normalizeArea(location) {
  const loc = location || 'Karachi'
  const lower = loc.toLowerCase()
  if (lower.includes('dha phase 8') || lower.includes('phase 8')) return 'DHA Phase 8'
  if (lower.includes('dha phase 6')) return 'DHA Phase 6'
  if (lower.includes('dha')) return 'DHA'
  if (lower.includes('clifton') || lower.includes('sea view') || lower.includes('bilawal')) return 'Clifton'
  if (lower.includes('jauhar') || lower.includes('johar')) return 'Gulistan-e-Johar'
  if (lower.includes('pechs') || lower.includes('baloch colony') || lower.includes('smchs')) return 'PECHS'
  if (lower.includes('bahadurabad') || lower.includes('kokan')) return 'Bahadurabad'
  if (lower.includes('shahrah-e-faisal') || lower.includes('shahrah e faisal')) return 'Shahrah-e-Faisal'
  if (lower.includes('sakhi hassan') || lower.includes('north nazimabad')) return 'North Nazimabad'
  if (lower.includes('nazimabad')) return 'Nazimabad'
  if (lower.includes('gulshan')) return 'Gulshan-e-Iqbal'
  if (lower.includes('scheme 33')) return 'Scheme 33'
  if (lower.includes('super highway') || lower.includes('jamali')) return 'Super Highway'
  if (lower.includes('korangi')) return 'Korangi'
  if (lower.includes('f.b') || lower.includes('fb area') || lower.includes('federal b')) return 'F.B. Area'
  if (lower.includes('university')) return 'University Road'
  if (lower.includes('kemari')) return 'Kemari'
  if (lower.includes('lalazar') || lower.includes('m.t. khan')) return 'Lalazar'
  if (lower.includes('tipu sultan')) return 'Tipu Sultan Road'
  if (lower.includes('memon') || lower.includes('jinnah avenue')) return 'Shahrah-e-Faisal'
  if (lower.includes('askari') || lower.includes('daud pota') || lower.includes('sabzi')) return 'University Road'
  return loc.split(',')[0].trim().slice(0, 80) || 'Karachi'
}

function venueFrom(entry) {
  const venue_type = mapType(entry.type)
  const area = normalizeArea(entry.location)
  const capacity = parseCapacity(entry.capacity)
  const prices = resolvePrices(entry)
  const [lat0, lng0] = AREA_COORDS[area] || [24.86, 67.01]
  const images = BY_TYPE[venue_type] || BY_TYPE['Banquet Hall']
  const indoor = !/lawn|garden|marquee|cruise|outdoor/i.test(entry.type || '')
  const notes = [entry.notes, entry.contact && entry.contact !== 'Confirm' && entry.contact !== 'N/A' && entry.contact !== 'Confirm online' && entry.contact !== 'Hotel direct' && entry.contact !== 'Search by name'
    ? `Contact: ${entry.contact}`
    : null].filter(Boolean).join(' ')

  return {
    name: entry.name,
    venue_type,
    description: notes || `${entry.name} is a ${venue_type.toLowerCase()} in ${area}, Karachi. Approximate planning data — confirm packages directly with the venue.`,
    capacity,
    ...prices,
    indoor,
    catering_included: /internal catering|in-house catering|in-house/i.test(entry.notes || ''),
    decoration_included: false,
    city: 'Karachi',
    area,
    address: entry.location || `${area}, Karachi`,
    latitude: lat0,
    longitude: lng0,
    image: images[0],
    gallery: images.slice(1),
    facilities: indoor
      ? ['Air Conditioning', 'Parking', 'Bridal Room', 'Stage', 'Backup Generator', 'CCTV']
      : ['Parking', 'Stage', 'Kids Area', 'Backup Generator', 'Clean Washrooms'],
  }
}

/** Raw entries from the PDF (structured). */
const RAW = [
  { name: 'Redisson Banquet', type: 'Banquet', location: 'DHA', capacity: '700', band: 'Mid-Premium', contact: '0321-2713383', notes: 'Call for packages, in-house catering common' },
  { name: 'The Venue Banquet', type: 'Banquet', location: 'Gulistan-e-Jauhar', capacity: '1000', band: 'Mid-Premium', contact: '021-34635544', notes: 'Large capacity, book early for peak season' },
  { name: 'The Clifton Marquee', type: 'Marquee/Banquet', location: 'Clifton, F-69 Block 4, near Russian Consulate', capacity: '1000', band: 'Premium', price_min: 650000, price_max: 1200000, contact: '0300-8237357', notes: 'Premium location, AC, parking ~200, internal catering' },
  { name: 'Akacia Banquet', type: 'Banquet', location: '97-B Shahrah-e-Faisal, SMCHS (near Embassy Inn)', capacity: '1000', band: 'Premium', contact: '021-34310040', notes: 'Central location, easy access' },
  { name: 'The Mansion Marquee', type: 'Marquee', location: 'PECHS / Shahrah-e-Faisal', capacity: '1000', band: 'Premium', contact: '0300-8242869', notes: 'Valet, basement parking, customizable staging' },
  { name: 'Sadabahar Banquet', type: 'Banquet/Lawn', location: '53/54 Kokan Society, Hyder Ali Rd, Bahadurabad area', capacity: '1500', band: 'Premium', contact: '0300-3500002', notes: 'Very large capacity, central' },
  { name: 'RT Royale', type: 'Banquet', location: 'Khayaban-e-Saadi, Block 3/7 Clifton (near Bilawal House)', capacity: '1500', band: 'Luxury', contact: 'Confirm', notes: 'Grand entrance, water features, high ceilings' },
  { name: 'Grand Palace Banquet', type: 'Banquet', location: 'Main Shahrah-e-Faisal, Block 6 PECHS', capacity: '1000', band: 'Premium', contact: 'Confirm', notes: 'Convenient main road location' },
  { name: 'Askari Event Palace', type: 'Banquet & Lawns', location: 'Old Sabzi Mandi / University Rd, Askari Park', capacity: '800', band: 'Mid-Premium', price_min: 250000, price_max: 450000, contact: 'Confirm', notes: 'Versatile indoor/outdoor, internal catering; hall quotes vary — confirm packages' },
  { name: 'Stars Lawn', type: 'Lawn', location: 'Askari Park / Daud Pota Rd', capacity: '750', band: 'Mid', contact: 'Confirm', notes: 'Outdoor lawn option near Askari Event Palace' },
  { name: 'Caspia Banquet', type: 'Banquet', location: 'D-8 Block L, North Nazimabad (near 5 Star Chowrangi)', capacity: '650', band: 'Mid', contact: '021-38279449', notes: 'Bridal room, customizable stage, internal catering' },
  { name: 'Modern Palace Banquet', type: 'Banquet', location: 'Sakhi Hassan / North Nazimabad area', capacity: '1200', band: 'Mid', price_min: 150000, price_max: 250000, contact: 'Confirm', notes: 'AC, bridal suite, DJ, valet' },
  { name: 'Roop Banquet', type: 'Banquet', location: 'North Nazimabad', capacity: '1000', band: 'Mid-Premium', contact: '021-36643319', notes: 'Large capacity' },
  { name: 'Bella Vista Banquet', type: 'Banquet', location: 'Gulistan-e-Jauhar', capacity: '1000', band: 'Mid-Premium', contact: '0336-1220240', notes: 'Good for large events' },
  { name: 'The City Banquet', type: 'Banquet', location: 'Shahrah-e-Faisal / SMCHS', capacity: '700', band: 'Mid', contact: '0305-9989102', notes: 'Central' },
  { name: 'The Corum Banquet', type: 'Banquet', location: 'Shahrah-e-Faisal', capacity: '650', band: 'Mid-Premium', contact: '0322-8232829', notes: 'Popular banquet on Shahrah-e-Faisal' },
  { name: 'Sarah Palace', type: 'Banquet/Lawn', location: 'Super Highway / Scheme 33 area', capacity: '600', band: 'Mid-Premium', price_min: 250000, price_max: 450000, contact: '0336-9297666', notes: 'Outdoor options; hall from ~PKR 400k depending on package' },
  { name: 'Taj Mahal Banquet', type: 'Banquet', location: 'Super Highway', capacity: '700', band: 'Mid', contact: '0332-3650948', notes: 'Super Highway banquet' },
  { name: 'Khan Saab Marquee', type: 'Marquee', location: 'Super Highway', capacity: '700', band: 'Mid', contact: '0311-1122677', notes: 'Marquee venue on Super Highway' },
  { name: 'Largesse Banquet', type: 'Banquet/Marquee', location: 'Main Super Highway near Jamali Bridge', capacity: '500', band: 'Mid-Premium', price_min: 250000, price_max: 450000, contact: '0301-1137662', notes: 'Parking ~300 cars, internal catering' },
  { name: 'Candles Banquet', type: 'Banquet', location: 'Gulistan-e-Jauhar', capacity: '800', band: 'Mid', contact: '0312-2438059', notes: 'Gulistan-e-Jauhar banquet' },
  { name: 'The Meadows Banquet', type: 'Banquet', location: 'Gulistan-e-Jauhar', capacity: '550', band: 'Mid', contact: '0317-4741992', notes: 'Mid-size banquet' },
  { name: 'The Heavens Banquet', type: 'Banquet', location: 'Gulistan-e-Jauhar', capacity: '450', band: 'Mid', contact: '0335-6663130', notes: 'Intimate to mid-size events' },
  { name: 'Aura Banquet Hall', type: 'Banquet', location: 'Gulshan-e-Iqbal', capacity: '700', band: 'Mid', contact: 'N/A', notes: 'Gulshan-e-Iqbal banquet hall' },
  { name: 'Kababjees Banquet', type: 'Banquet', location: 'Super Highway', capacity: '700', band: 'Mid-Premium', contact: '021-111-666-111', notes: 'Known brand' },
  { name: 'Marhaba Marquee', type: 'Marquee', location: 'Nawab Siddique Ali Khan Rd, Nazimabad No.4', capacity: '500', band: 'Mid', contact: 'Confirm', notes: 'Custom packages, mehndi/barat/walima friendly' },
  { name: 'Casamento', type: 'Event Hall', location: 'North Nazimabad', capacity: '600', band: 'Mid', contact: 'Confirm', notes: 'Weddings + corporate' },
  { name: 'Emperial Banquet', type: 'Banquet', location: 'F.B. Area', capacity: '450', band: 'Mid', contact: 'Confirm', notes: 'Medium gatherings' },
  { name: 'Royal Club', type: 'Hall', location: 'Rashid Minhas Rd, Gulshan-e-Iqbal', capacity: '500', band: 'Mid', contact: 'Confirm', notes: 'Covered hall' },
  { name: 'Four Seasons Banquet', type: 'Banquet', location: 'Block 10-A Gulshan-e-Iqbal / Jauhar Mor', capacity: '800', band: 'Mid', contact: 'Confirm', notes: 'Spacious' },
  { name: 'Hilton Grand Banquet', type: 'Banquet', location: 'Gulshan-e-Iqbal Block 10-A', capacity: '600', band: 'Mid', contact: 'Confirm', notes: 'Modern, spotlight, ramp' },
  { name: 'Divine Banquet', type: 'Banquet', location: 'Block 10-A Gulshan-e-Iqbal, Main Rashid Minhas', capacity: '500', band: 'Mid', contact: 'Confirm', notes: 'AC, bridal room, sound' },
  { name: 'The Royal Court', type: 'Banquet', location: 'Block 7 Gulshan-e-Iqbal', capacity: '600', band: 'Mid', contact: 'Confirm', notes: 'Ramp, spotlight, kitchen, dressing' },
  { name: 'Kulsoom Banquet', type: 'Banquet', location: 'Gulshan-e-Iqbal', capacity: '700', band: 'Mid value', contact: 'Confirm', notes: 'Stylish, reasonable' },
  { name: 'Rani Mahal Banquets', type: 'Banquet', location: 'Sector 49, Korangi', capacity: '550', band: 'Budget-Mid', price_min: 220000, price_max: 280000, contact: 'Confirm', notes: 'In-house catering & decor' },
  { name: 'Royal Marquee', type: 'Marquee', location: 'Korangi', capacity: '1800', band: 'Mid', contact: 'Confirm', notes: 'AC, bridal room, DJ, flower decor' },
  { name: 'Comish Garden', type: 'Lawn/Garden', location: 'Korangi', capacity: '1000', band: 'Budget-Mid', contact: '021-35051540', notes: 'Outdoor' },
  { name: 'Ahbab Garden', type: 'Garden', location: 'Korangi', capacity: '600', band: 'Budget-Mid', contact: '021-35050285', notes: 'Garden venue in Korangi' },
  { name: 'Al-Raba', type: 'Hall', location: 'Korangi', capacity: '500', band: 'Budget-Mid', contact: '021-35050264', notes: 'Korangi hall' },
  { name: 'Badar Garden', type: 'Garden', location: 'Korangi', capacity: '700', band: 'Budget-Mid', contact: '021-35056588', notes: 'Outdoor garden' },
  { name: 'Basant Bahar', type: 'Garden', location: 'Main Korangi Road', capacity: '900', band: 'Budget-Mid', contact: '021-35050479', notes: 'Garden on Main Korangi Road' },
  { name: 'Golden Garden (Diamond Hall)', type: 'Hall/Garden', location: 'Sakhi Hassan area', capacity: '1000', band: 'Affordable', price_min: 130000, price_max: 150000, contact: 'Confirm', notes: 'Parking 500 cars, external catering allowed' },
  { name: 'Crown Banquet', type: 'Banquet', location: 'Sakhi Hassan / North Nazimabad', capacity: '1500', band: 'Affordable', price_min: 50000, price_max: 150000, contact: 'Confirm', notes: 'Valet, spotlight, dressing, generator' },
  { name: 'Al-Hamd Marquee', type: 'Marquee', location: 'B-85 Block 1 Gulistan-e-Jauhar near Samama Mall', capacity: '450', band: 'Mid-Premium', price_min: 450000, price_max: 650000, contact: 'Confirm', notes: 'Two halls, parking, custom decor' },
  { name: 'Hamra’s Marquee', type: 'Marquee', location: 'Plot C-19 Block 12, Munawar Chorangi, Gulistan-e-Johar', capacity: '600', band: 'Affordable', price_min: 100000, price_max: 150000, contact: 'Confirm', notes: 'Bridal room, DJ, generator, valet, theme' },
  { name: 'Sensational Marquee', type: 'Marquee/Banquet', location: 'Block S, North Nazimabad', capacity: '400', band: 'Mid-Premium', price_min: 200000, price_max: 400000, contact: 'Confirm', notes: 'AC, valet, DJ, flexible catering' },
  { name: 'Majestic Banquet Hall', type: 'Banquet', location: '12/A M.A.M.C.H Society, next to Lal Qila, Shahrah-e-Faisal', capacity: '1200', band: 'Mid', contact: '0321-2442027', notes: 'Central, near popular restaurant' },
  { name: 'Al-Safaa Banquet', type: 'Banquet', location: 'Street 1 Block 16 Gulistan-e-Jauhar, opp Samama Mall', capacity: '600', band: 'Mid', contact: '021-34026003', notes: 'Near Samama Mall' },
  { name: 'Carnation Banquet', type: 'Banquet', location: 'Plot 41 Darul Aman Society Block 7, near Baloch Colony, Shahrah-e-Faisal', capacity: '600', band: 'Mid', contact: '021-34322353', notes: 'Shahrah-e-Faisal banquet' },
  { name: 'The Palm Banquet', type: 'Banquet', location: 'Clifton / Sea View area', capacity: '550', band: 'Premium', contact: 'Confirm', notes: 'Luxury feel, elegant lighting & stage' },
  { name: 'Pearl Cruise', type: 'Cruise/Unique', location: 'Kemari Port', capacity: '200', band: 'Premium', contact: 'Confirm', notes: 'Unique water experience, live music options' },
  { name: 'DHA Creek Club', type: 'Lawns + Halls', location: 'DHA Phase 8', capacity: '1000', band: 'Premium', contact: '0300-8280182', notes: 'Scenic waterfront options (Rockery Lawn, Pearl Marquee, Mehran Hall); book via club' },
  { name: 'Beach Luxury Hotel', type: 'Hotel Lawns + Banquet', location: 'M.T. Khan Road / Lalazar', capacity: '900', band: 'Premium', contact: 'Confirm', notes: 'Waterfront, full packages with decor & catering' },
  { name: 'Pearl Continental Karachi', type: 'Hotel Ballroom', location: 'Club Road, Karachi', capacity: '1200', band: 'Luxury', contact: 'Hotel direct', notes: 'Grand hotel ballroom — in-house packages often required' },
  { name: 'Mövenpick Hotel Karachi', type: 'Hotel Ballroom', location: 'Club Road / Clifton area', capacity: '800', band: 'Luxury', contact: 'Hotel direct', notes: 'Luxury hotel events' },
  { name: 'Marriott Hotel Karachi', type: 'Hotel Ballroom', location: 'Abdullah Haroon Road', capacity: '1000', band: 'Luxury', contact: 'Hotel direct', notes: 'Luxury hotel ballroom' },
  { name: 'Avari Towers Karachi', type: 'Hotel Ballroom', location: 'Fatima Jinnah Road', capacity: '900', band: 'Luxury', contact: 'Hotel direct', notes: 'Hotel banquet & ballroom options' },
  { name: 'Bagh-O-Bahar Marriage Garden', type: 'Garden', location: 'Jinnah Avenue / Memon Society area', capacity: '800', band: 'Budget-Mid', price_min: 60000, price_max: 250000, contact: '021-34505276', notes: 'Outdoor' },
  { name: 'Alig Lawns', type: 'Lawn', location: 'University Road', capacity: '400', band: 'Budget-Mid', contact: '021-34972626', notes: 'University Road lawn' },
  { name: 'Aero Club', type: 'Club/Hall', location: 'Gulshan-e-Iqbal', capacity: '500', band: 'Mid', contact: '021-34981117', notes: 'Club hall in Gulshan-e-Iqbal' },
  { name: 'City Lawn', type: 'Lawn', location: 'Tipu Sultan Road', capacity: '800', band: 'Mid', contact: '021-34547402', notes: 'Outdoor options' },
  { name: 'Chandi Lawn', type: 'Lawn', location: 'Nazimabad', capacity: '700', band: 'Budget-Mid', contact: '021-36683582', notes: 'Nazimabad lawn' },
  { name: 'Bana Palace Marriage Hall', type: 'Marriage Hall', location: 'F.B. Area', capacity: '750', band: 'Budget-Mid', contact: '021-3675831', notes: 'Marriage hall in F.B. Area' },
  { name: 'Shan Banquet', type: 'Banquet', location: 'Gulshan-e-Iqbal', capacity: '500', band: 'Budget', contact: 'Search by name', notes: 'Budget-friendly banquet' },
  { name: 'Grace Banquet', type: 'Banquet', location: 'F.B. Area', capacity: '450', band: 'Budget', contact: 'Search by name', notes: 'Budget-friendly banquet' },
  { name: 'Khursheed Banquet', type: 'Banquet', location: 'North Nazimabad', capacity: '500', band: 'Budget', contact: 'Search by name', notes: 'Budget-friendly banquet' },
  { name: 'Al-Madina Banquet', type: 'Banquet', location: 'Korangi', capacity: '550', band: 'Budget', contact: 'Search by name', notes: 'Budget-friendly banquet' },
  { name: 'Silver Spoon Banquet', type: 'Banquet', location: 'Gulistan-e-Jauhar', capacity: '500', band: 'Budget', contact: 'Search by name', notes: 'Budget-friendly banquet' },
]

export const PDF_VENUE_FAQS = FAQS

export function buildPdfKarachiVenues() {
  return RAW.map(venueFrom)
}

export const PDF_AREA_LIST = [
  ...new Set(buildPdfKarachiVenues().map((v) => v.area)),
].sort()
