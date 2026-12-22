import { query } from './pool.js'
import {
  emailBookingToOwner,
  emailBookingToCustomer,
  emailBookingSubmittedToCustomer,
  emailBusinessVerified,
} from '../services/email.js'

const VENUE_SELECT = `
  SELECT v.*,
    b.verified,
    MAX(b.business_name) AS business_name,
    MAX(b.phone) AS business_phone,
    MAX(b.email) AS business_email,
    COALESCE(ROUND(AVG(r.rating)::numeric, 1), 0) AS rating,
    COUNT(DISTINCT r.id)::int AS review_count,
    (SELECT image_url FROM venue_images WHERE venue_id = v.id AND is_primary = true LIMIT 1) AS image_url,
    COALESCE(array_agg(DISTINCT vf.facility_name) FILTER (WHERE vf.facility_name IS NOT NULL), '{}') AS facilities
  FROM venues v
  LEFT JOIN businesses b ON v.business_id = b.id
  LEFT JOIN reviews r ON r.venue_id = v.id
  LEFT JOIN venue_facilities vf ON vf.venue_id = v.id
`

function mapCateringPackage(row) {
  if (!row) return null
  let dishes = row.dishes
  if (typeof dishes === 'string') {
    try { dishes = JSON.parse(dishes) } catch { dishes = [] }
  }
  if (!Array.isArray(dishes)) dishes = []
  return {
    ...row,
    per_head_price: Number(row.per_head_price),
    perHead: Number(row.per_head_price),
    min_guests: Number(row.min_guests) || 0,
    minGuests: Number(row.min_guests) || 0,
    dishes,
  }
}

function mapVenue(row) {
  if (!row) return null
  return {
    ...row,
    price_min: Number(row.price_min),
    price_max: Number(row.price_max),
    priceMin: Number(row.price_min),
    priceMax: Number(row.price_max),
    rating: Number(row.rating) || 0,
    review_count: Number(row.review_count) || 0,
    reviewCount: Number(row.review_count) || 0,
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
    image: row.image_url,
    cateringIncluded: row.catering_included,
    decorationIncluded: row.decoration_included,
    facilities: row.facilities || [],
    business_name: row.business_name || null,
    business_phone: row.business_phone || null,
    business_email: row.business_email || null,
  }
}

function safeUser(row) {
  if (!row) return null
  const { password_hash, ...user } = row
  return user
}

/** Facilities are free amenities; exclude names that are sold as paid add-ons. */
async function filterAmenityFacilities(facilityNames = []) {
  const names = [...new Set((facilityNames || []).map((n) => String(n || '').trim()).filter(Boolean))]
  if (!names.length) return []
  const { rows } = await query(
    `SELECT LOWER(TRIM(name)) AS name
     FROM addon_services
     WHERE LOWER(TRIM(name)) = ANY($1::text[])`,
    [names.map((n) => n.toLowerCase())]
  )
  const blocked = new Set(rows.map((r) => r.name))
  return names.filter((n) => !blocked.has(n.toLowerCase()))
}

export const db = {
  async getUserByEmail(email) {
    const { rows } = await query('SELECT * FROM users WHERE email = $1', [email])
    return rows[0]
  },

  async getUserById(id) {
    const { rows } = await query('SELECT * FROM users WHERE id = $1', [id])
    return safeUser(rows[0])
  },

  async createUser({ name, email, password_hash, role, phone }) {
    const { rows } = await query(
      'INSERT INTO users (name, email, password_hash, role, phone) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [name, email, password_hash, role, phone || '']
    )
    return safeUser(rows[0])
  },

  async updateUser(id, { name, phone }) {
    const { rows } = await query(
      'UPDATE users SET name = COALESCE($2, name), phone = COALESCE($3, phone), updated_at = NOW() WHERE id = $1 RETURNING *',
      [id, name, phone]
    )
    return safeUser(rows[0])
  },

  async updateUserPassword(id, password_hash) {
    const { rows } = await query(
      'UPDATE users SET password_hash=$2, updated_at=NOW() WHERE id=$1 RETURNING id, email, role',
      [id, password_hash]
    )
    return rows[0]
  },

  async createBusiness({ user_id, business_name, business_type = 'venue' }) {
    const { rows } = await query(
      `INSERT INTO businesses (user_id, business_name, business_type, city, verified, verification_status)
       VALUES ($1,$2,$3,'Karachi', false, 'pending') RETURNING *`,
      [user_id, business_name, business_type]
    )
    return rows[0]
  },

  async updateBusiness(userId, data) {
    const business = await this.getBusinessByUserId(userId)
    if (!business) return null
    const { rows } = await query(
      `UPDATE businesses SET
         business_name = COALESCE($2, business_name),
         business_type = COALESCE($3, business_type),
         description = COALESCE($4, description),
         phone = COALESCE($5, phone),
         email = COALESCE($6, email),
         address = COALESCE($7, address),
         city = COALESCE($8, city),
         area = COALESCE($9, area)
       WHERE id = $1
       RETURNING *`,
      [
        business.id,
        data.business_name,
        data.business_type,
        data.description,
        data.phone,
        data.email,
        data.address,
        data.city,
        data.area,
      ]
    )
    return rows[0]
  },

  async getVenues(filters = {}) {
    const conditions = []
    const params = []
    let i = 1

    if (filters.city) { conditions.push(`v.city ILIKE $${i++}`); params.push(`%${filters.city}%`) }
    if (filters.venue_type) { conditions.push(`v.venue_type = $${i++}`); params.push(filters.venue_type) }
    if (filters.min_capacity) { conditions.push(`v.capacity >= $${i++}`); params.push(Number(filters.min_capacity)) }
    if (filters.max_budget) { conditions.push(`v.price_min <= $${i++}`); params.push(Number(filters.max_budget)) }
    if (filters.verified === 'true') { conditions.push('b.verified = true') }
    if (filters.indoor === 'true') { conditions.push('v.indoor = true') }
    if (filters.indoor === 'false') { conditions.push('v.indoor = false') }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''
    const { rows } = await query(
      `${VENUE_SELECT} ${where} GROUP BY v.id, b.verified ORDER BY v.id`,
      params
    )
    return rows.map(mapVenue)
  },

  async getVenueById(id) {
    const { rows } = await query(
      `${VENUE_SELECT} WHERE v.id = $1 GROUP BY v.id, b.verified`,
      [id]
    )
    const venue = mapVenue(rows[0])
    if (!venue) return null

    const [images, faqs, gallery, contact] = await Promise.all([
      query('SELECT image_url FROM venue_images WHERE venue_id = $1 AND is_primary = true LIMIT 1', [id]),
      query('SELECT question, answer FROM venue_faqs WHERE venue_id = $1', [id]),
      query(
        'SELECT image_url FROM venue_images WHERE venue_id = $1 AND is_primary = false ORDER BY id LIMIT 5',
        [id]
      ),
      query(
        `SELECT
           COALESCE(NULLIF(TRIM(b.phone), ''), u.phone) AS business_phone,
           COALESCE(NULLIF(TRIM(b.email), ''), u.email) AS business_email,
           b.business_name
         FROM venues v
         JOIN businesses b ON b.id = v.business_id
         JOIN users u ON u.id = b.user_id
         WHERE v.id = $1`,
        [id]
      ),
    ])
    venue.faqs = faqs.rows
    // Prefer primary cover; fall back to first gallery image if needed
    if (images.rows[0]?.image_url) {
      venue.image_url = images.rows[0].image_url
      venue.image = images.rows[0].image_url
    }
    venue.gallery = gallery.rows.map((r) => r.image_url)
    if (contact.rows[0]) {
      venue.business_name = contact.rows[0].business_name || venue.business_name
      venue.business_phone = contact.rows[0].business_phone || null
      venue.business_email = contact.rows[0].business_email || null
    }
    return venue
  },

  async getAvailability(venueId, date) {
    if (date) {
      const { rows } = await query(
        'SELECT * FROM venue_availability WHERE venue_id = $1 AND event_date = $2',
        [venueId, date]
      )
      return rows
    }
    const { rows } = await query(
      'SELECT * FROM venue_availability WHERE venue_id = $1 AND event_date >= CURRENT_DATE ORDER BY event_date LIMIT 90',
      [venueId]
    )
    return rows
  },

  async assertVenueOwnedByUser(venueId, userId) {
    const { rows } = await query(
      `SELECT v.id FROM venues v
       JOIN businesses b ON b.id = v.business_id
       WHERE v.id=$1 AND b.user_id=$2`,
      [venueId, userId]
    )
    return rows[0] || null
  },

  async setAvailabilitySlot(venueId, eventDate, timeSlot, status) {
    const validSlots = ['morning', 'lunch', 'night']
    const validStatus = ['available', 'booked', 'blocked']
    if (!validSlots.includes(timeSlot)) throw new Error('Invalid time slot')
    if (!validStatus.includes(status)) throw new Error('Invalid status')

    const { rows } = await query(
      `INSERT INTO venue_availability (venue_id, event_date, time_slot, status)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (venue_id, event_date, time_slot)
       DO UPDATE SET status = EXCLUDED.status
       RETURNING *`,
      [venueId, eventDate, timeSlot, status]
    )
    return rows[0]
  },

  async setAvailabilityForDate(venueId, eventDate, slots) {
    const results = []
    for (const s of slots) {
      results.push(await this.setAvailabilitySlot(venueId, eventDate, s.time_slot, s.status))
    }
    return results
  },

  async createVenue(data) {
    const lat = data.latitude != null && data.latitude !== '' ? Number(data.latitude) : null
    const lng = data.longitude != null && data.longitude !== '' ? Number(data.longitude) : null
    const { rows } = await query(
      `INSERT INTO venues (business_id, name, venue_type, description, capacity, price_min, price_max, indoor, catering_included, decoration_included, city, area, address, latitude, longitude)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
      [
        data.business_id, data.name, data.venue_type, data.description || '', data.capacity,
        data.price_min, data.price_max, data.indoor ?? true, data.catering_included ?? false,
        data.decoration_included ?? false, data.city || 'Karachi', data.area || '', data.address || '',
        Number.isFinite(lat) ? lat : null,
        Number.isFinite(lng) ? lng : null,
      ]
    )
    const venue = rows[0]

    if (data.image_url) {
      await query('INSERT INTO venue_images (venue_id, image_url, is_primary) VALUES ($1,$2,true)', [venue.id, data.image_url])
    }

    const gallery = (data.gallery_urls || []).filter(Boolean).slice(0, 5)
    for (const url of gallery) {
      if (url === data.image_url) continue
      await query('INSERT INTO venue_images (venue_id, image_url, is_primary) VALUES ($1,$2,false)', [venue.id, url])
    }

    if (data.facilities?.length) {
      const amenities = await filterAmenityFacilities(data.facilities)
      for (const f of amenities) {
        await query('INSERT INTO venue_facilities (venue_id, facility_name) VALUES ($1,$2)', [venue.id, f])
      }
    }
    // Give each new venue its own editable copy of the add-on templates.
    await query(
      `INSERT INTO addon_services (venue_id, name, category, price, active)
       SELECT $1, name, category, price, true
       FROM addon_services
       WHERE venue_id IS NULL
       ON CONFLICT (venue_id, name) WHERE venue_id IS NOT NULL DO NOTHING`,
      [venue.id]
    )
    return this.getVenueById(venue.id)
  },

  async updateVenue(id, data) {
    const lat = data.latitude != null && data.latitude !== '' ? Number(data.latitude) : undefined
    const lng = data.longitude != null && data.longitude !== '' ? Number(data.longitude) : undefined

    await query(
      `UPDATE venues SET
         name=COALESCE($2,name), venue_type=COALESCE($3,venue_type), capacity=COALESCE($4,capacity),
         price_min=COALESCE($5,price_min), price_max=COALESCE($6,price_max), description=COALESCE($7,description),
         city=COALESCE($8,city), area=COALESCE($9,area), address=COALESCE($10,address),
         latitude=COALESCE($11,latitude), longitude=COALESCE($12,longitude)
       WHERE id=$1`,
      [
        id, data.name, data.venue_type, data.capacity, data.price_min, data.price_max,
        data.description, data.city, data.area, data.address,
        Number.isFinite(lat) ? lat : null,
        Number.isFinite(lng) ? lng : null,
      ]
    )

    if (Object.prototype.hasOwnProperty.call(data, 'image_url')) {
      if (data.image_url) {
        const existing = await query('SELECT id FROM venue_images WHERE venue_id=$1 AND is_primary=true LIMIT 1', [id])
        if (existing.rows.length) {
          await query('UPDATE venue_images SET image_url=$2 WHERE id=$1', [existing.rows[0].id, data.image_url])
        } else {
          await query('INSERT INTO venue_images (venue_id, image_url, is_primary) VALUES ($1,$2,true)', [id, data.image_url])
        }
      } else {
        await query('DELETE FROM venue_images WHERE venue_id=$1 AND is_primary=true', [id])
      }
    }

    if (Array.isArray(data.gallery_urls)) {
      // Replace non-primary gallery images (max 5)
      await query('DELETE FROM venue_images WHERE venue_id=$1 AND is_primary=false', [id])
      const gallery = data.gallery_urls.filter(Boolean).slice(0, 5)
      for (const url of gallery) {
        if (url === data.image_url) continue
        await query('INSERT INTO venue_images (venue_id, image_url, is_primary) VALUES ($1,$2,false)', [id, url])
      }
    }

    if (Array.isArray(data.facilities)) {
      await query('DELETE FROM venue_facilities WHERE venue_id=$1', [id])
      const amenities = await filterAmenityFacilities(data.facilities)
      for (const f of amenities) {
        await query('INSERT INTO venue_facilities (venue_id, facility_name) VALUES ($1,$2)', [id, f])
      }
    }

    return this.getVenueById(id)
  },

  async getVenueImages(venueId) {
    const { rows } = await query(
      'SELECT id, image_url, is_primary FROM venue_images WHERE venue_id=$1 ORDER BY is_primary DESC, id',
      [venueId]
    )
    return rows
  },

  async getCateringPackages({ includeUnverified = false } = {}) {
    const { rows } = await query(`
      SELECT cp.*, b.business_name AS caterer, b.verified, b.verification_status
      FROM catering_packages cp
      JOIN businesses b ON cp.business_id = b.id
      ${includeUnverified ? '' : `WHERE b.verified = true OR b.verification_status = 'approved'`}
      ORDER BY cp.id
    `)
    return rows.map((r) => mapCateringPackage(r))
  },

  async getCateringPackageById(id) {
    const { rows } = await query(
      `SELECT cp.*, b.business_name AS caterer, b.user_id AS owner_user_id, b.email AS business_email, b.verified, b.verification_status
       FROM catering_packages cp
       JOIN businesses b ON cp.business_id = b.id
       WHERE cp.id = $1`,
      [id]
    )
    const row = rows[0]
    if (!row) return null
    return mapCateringPackage(row)
  },

  async getCateringBusinessesByUserId(userId) {
    const { rows } = await query(
      `SELECT * FROM businesses
       WHERE user_id = $1 AND business_type = 'caterer'
       ORDER BY CASE WHEN verified = true OR verification_status = 'approved' THEN 0 ELSE 1 END, id`,
      [userId]
    )
    return rows
  },

  async getCateringPackagesByUserId(userId) {
    const { rows } = await query(
      `SELECT cp.*, b.business_name AS caterer, b.verified, b.verification_status
       FROM catering_packages cp
       JOIN businesses b ON cp.business_id = b.id
       WHERE b.user_id = $1 AND b.business_type = 'caterer'
       ORDER BY cp.id DESC`,
      [userId]
    )
    return rows.map((r) => mapCateringPackage(r))
  },

  async getOwnedCateringPackage(packageId, userId) {
    const { rows } = await query(
      `SELECT cp.*, b.business_name AS caterer, b.verified, b.verification_status, b.user_id
       FROM catering_packages cp
       JOIN businesses b ON cp.business_id = b.id
       WHERE cp.id = $1 AND b.user_id = $2 AND b.business_type = 'caterer'`,
      [packageId, userId]
    )
    return rows[0] ? mapCateringPackage(rows[0]) : null
  },

  async createCateringPackage(businessId, data) {
    const { rows } = await query(
      `INSERT INTO catering_packages (
         business_id, name, package_type, per_head_price, min_guests, dishes, image_url
       ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7)
       RETURNING *`,
      [
        businessId,
        data.name,
        data.package_type || 'Dinner',
        data.per_head_price,
        data.min_guests,
        JSON.stringify(data.dishes || []),
        data.image_url || null,
      ]
    )
    return mapCateringPackage(rows[0])
  },

  async updateCateringPackage(packageId, data) {
    const { rows } = await query(
      `UPDATE catering_packages SET
         name = COALESCE($2, name),
         package_type = COALESCE($3, package_type),
         per_head_price = COALESCE($4, per_head_price),
         min_guests = COALESCE($5, min_guests),
         dishes = COALESCE($6::jsonb, dishes),
         image_url = COALESCE($7, image_url)
       WHERE id = $1
       RETURNING *`,
      [
        packageId,
        data.name,
        data.package_type,
        data.per_head_price,
        data.min_guests,
        data.dishes ? JSON.stringify(data.dishes) : null,
        data.image_url,
      ]
    )
    return rows[0] ? mapCateringPackage(rows[0]) : null
  },

  async deleteCateringPackage(packageId, userId) {
    const owned = await this.getOwnedCateringPackage(packageId, userId)
    if (!owned) return false
    await query(
      `UPDATE booking_requests SET catering_package_id = NULL WHERE catering_package_id = $1`,
      [packageId]
    )
    await query(`DELETE FROM catering_packages WHERE id = $1`, [packageId])
    return true
  },

  async getDecorationThemes() {
    const { rows } = await query(`
      SELECT dt.*, b.business_name AS decorator, b.verified
      FROM decoration_themes dt
      JOIN businesses b ON dt.business_id = b.id
      ORDER BY dt.id
    `)
    return rows.map((r) => ({ ...r, price: Number(r.price) }))
  },

  async getAddonServices(venueId, { includeInactive = false } = {}) {
    if (!venueId) return []
    const { rows } = await query(
      `SELECT id, venue_id, name, category, price, active, created_at
       FROM addon_services
       WHERE venue_id = $1 ${includeInactive ? '' : 'AND active = true'}
       ORDER BY category, name`,
      [venueId]
    )
    return rows.map((r) => ({ ...r, price: Number(r.price) }))
  },

  async createVenueAddon(venueId, data) {
    const { rows } = await query(
      `INSERT INTO addon_services (venue_id, name, category, price, active)
       VALUES ($1,$2,$3,$4,$5)
       RETURNING *`,
      [venueId, data.name.trim(), data.category || 'services', Number(data.price), data.active !== false]
    )
    return { ...rows[0], price: Number(rows[0].price) }
  },

  async updateVenueAddon(id, venueId, data) {
    const { rows } = await query(
      `UPDATE addon_services
       SET name = COALESCE($3, name),
           category = COALESCE($4, category),
           price = COALESCE($5, price),
           active = COALESCE($6, active)
       WHERE id = $1 AND venue_id = $2
       RETURNING *`,
      [
        id,
        venueId,
        data.name?.trim() || null,
        data.category || null,
        data.price != null ? Number(data.price) : null,
        typeof data.active === 'boolean' ? data.active : null,
      ]
    )
    return rows[0] ? { ...rows[0], price: Number(rows[0].price) } : null
  },

  async deleteVenueAddon(id, venueId) {
    const { rows } = await query(
      'DELETE FROM addon_services WHERE id=$1 AND venue_id=$2 RETURNING id',
      [id, venueId]
    )
    return rows[0] || null
  },

  async getReviews(venueId) {
    const { rows } = await query(`
      SELECT r.*, u.name AS user_name FROM reviews r
      JOIN users u ON r.user_id = u.id
      WHERE r.venue_id = $1 ORDER BY r.created_at DESC
    `, [venueId])
    return rows
  },

  async addReview({ user_id, venue_id, business_id, rating, comment }) {
    const { rows } = await query(
      `INSERT INTO reviews (user_id, venue_id, business_id, rating, comment) VALUES ($1,$2,$3,$4,$5)
       RETURNING *`,
      [user_id, venue_id, business_id, rating, comment]
    )
    const user = await this.getUserById(user_id)
    return { ...rows[0], user_name: user?.name }
  },

  async getWishlist(userId) {
    const { rows } = await query(`
      SELECT v.*, vi.image_url,
        COALESCE(ROUND(AVG(r.rating)::numeric,1),0) AS rating,
        b.verified
      FROM wishlists w
      JOIN venues v ON w.venue_id = v.id
      LEFT JOIN venue_images vi ON vi.venue_id = v.id AND vi.is_primary = true
      LEFT JOIN reviews r ON r.venue_id = v.id
      LEFT JOIN businesses b ON v.business_id = b.id
      WHERE w.user_id = $1
      GROUP BY v.id, vi.image_url, b.verified
    `, [userId])
    return rows.map(mapVenue)
  },

  async toggleWishlist(userId, venueId) {
    const { rows } = await query('SELECT id FROM wishlists WHERE user_id=$1 AND venue_id=$2', [userId, venueId])
    if (rows.length) {
      await query('DELETE FROM wishlists WHERE user_id=$1 AND venue_id=$2', [userId, venueId])
      return { added: false }
    }
    await query('INSERT INTO wishlists (user_id, venue_id) VALUES ($1,$2)', [userId, venueId])
    return { added: true }
  },

  async getNotifications(userId) {
    const { rows } = await query('SELECT * FROM notifications WHERE user_id=$1 ORDER BY created_at DESC', [userId])
    const chatMissing = rows.filter((n) => {
      if (n.conversation_id) return false
      const type = String(n.type || '').toLowerCase()
      const text = `${n.title || ''} ${n.message || ''}`.toLowerCase()
      return type === 'chat' || text.includes('new message') || text.includes('support chat')
    })
    if (!chatMissing.length) return rows

    const bodies = [
      ...new Set(
        chatMissing
          .map((n) => {
            const msg = String(n.message || '')
            const idx = msg.indexOf(': ')
            return idx > 0 ? msg.slice(idx + 2) : msg
          })
          .filter(Boolean)
      ),
    ]
    if (!bodies.length) return rows

    try {
      const { rows: matches } = await query(
        `SELECT DISTINCT ON (m.body) m.body, m.conversation_id
         FROM chat_messages m
         JOIN conversations c ON c.id = m.conversation_id
         WHERE (c.customer_id = $1 OR c.business_user_id = $1 OR c.admin_id = $1)
           AND m.body = ANY($2::text[])
         ORDER BY m.body, m.created_at DESC`,
        [userId, bodies]
      )
      const byBody = Object.fromEntries(matches.map((m) => [m.body, m.conversation_id]))
      return rows.map((n) => {
        if (n.conversation_id) return n
        const msg = String(n.message || '')
        const idx = msg.indexOf(': ')
        const body = idx > 0 ? msg.slice(idx + 2) : msg
        const convId = byBody[msg] || byBody[body]
        return convId ? { ...n, conversation_id: convId } : n
      })
    } catch {
      return rows
    }
  },

  async addNotification({ user_id, title, message, type, conversation_id }) {
    try {
      const { rows } = await query(
        'INSERT INTO notifications (user_id, title, message, type, conversation_id) VALUES ($1,$2,$3,$4,$5) RETURNING *',
        [user_id, title, message, type || 'info', conversation_id || null]
      )
      return rows[0]
    } catch (err) {
      if (!String(err.message || '').includes('conversation_id')) throw err
      const { rows } = await query(
        'INSERT INTO notifications (user_id, title, message, type) VALUES ($1,$2,$3,$4) RETURNING *',
        [user_id, title, message, type || 'info']
      )
      return rows[0]
    }
  },

  async notifyAdmins({ title, message, type, exceptUserId, conversation_id } = {}) {
    const admins = await this.getUsersByRole('admin')
    await Promise.all(
      admins
        .filter((admin) => !exceptUserId || Number(admin.id) !== Number(exceptUserId))
        .map((admin) => this.addNotification({
          user_id: admin.id,
          title,
          message,
          type: type || 'info',
          conversation_id: conversation_id || null,
        }))
    )
  },

  async markNotificationRead(id, userId) {
    const { rows } = await query(
      'UPDATE notifications SET read=true WHERE id=$1 AND user_id=$2 RETURNING *',
      [id, userId]
    )
    return rows[0]
  },

  async markAllNotificationsRead(userId) {
    const { rows } = await query(
      'UPDATE notifications SET read=true WHERE user_id=$1 AND read=false RETURNING *',
      [userId]
    )
    return rows
  },

  async getBookings(userId, role) {
    const selectSql = `
      SELECT br.*,
             v.name AS venue_name,
             u.name AS customer_name,
             b.business_name AS caterer_name,
             cp.name AS catering_package_name
      FROM booking_requests br
      LEFT JOIN venues v ON br.venue_id = v.id
      LEFT JOIN users u ON br.customer_id = u.id
      LEFT JOIN businesses b ON br.business_id = b.id
      LEFT JOIN catering_packages cp ON br.catering_package_id = cp.id
    `
    if (role === 'business') {
      const { rows } = await query(
        `${selectSql}
         WHERE v.business_id IN (SELECT id FROM businesses WHERE user_id = $1)
            OR br.business_id IN (SELECT id FROM businesses WHERE user_id = $1)
         ORDER BY br.created_at DESC`,
        [userId]
      )
      return rows
    }
    const { rows } = await query(
      `${selectSql}
       WHERE br.customer_id = $1
       ORDER BY br.created_at DESC`,
      [userId]
    )
    return rows
  },

  async createBooking(data) {
    const customerId = Number(data.customer_id)
    const venueId = Number(data.venue_id)
    const guestCount = Number(data.guest_count)
    const timeSlot = ['morning', 'lunch', 'night'].includes(data.time_slot) ? data.time_slot : 'night'
    const eventDate = data.event_date
    const addonIds = Array.isArray(data.addon_ids) ? data.addon_ids.map(Number).filter(Boolean) : []

    if (!customerId || !venueId || !eventDate || !guestCount) {
      throw new Error('Missing required booking fields')
    }

    const venue = await this.getVenueById(venueId)
    if (!venue) throw new Error('Venue not found')

    const maxCapacity = Number(venue.capacity) || 0
    if (!guestCount || guestCount < 1) {
      throw new Error('Please enter a valid guest count.')
    }
    if (maxCapacity > 0 && guestCount > maxCapacity) {
      throw new Error(
        `Guest count (${guestCount}) exceeds venue capacity (${maxCapacity}). Please enter ${maxCapacity} or fewer guests.`
      )
    }

    // Block booking on already booked/blocked slots
    const avail = await this.getAvailability(venueId, eventDate)
    const slotRow = (avail || []).find((a) => a.time_slot === timeSlot)
    if (slotRow && slotRow.status !== 'available') {
      throw new Error('This time slot is already booked or blocked. Please choose another slot.')
    }

    // Resolve prices on the server so customers cannot submit altered prices.
    const availableAddons = await this.getAddonServices(venueId)
    const selectedAddons = availableAddons.filter((addon) => addonIds.includes(addon.id))
    if (selectedAddons.length !== new Set(addonIds).size) {
      throw new Error('One or more selected add-ons are not available for this venue.')
    }
    const venueCost = Number(venue.price_min) || 0
    const addonCost = selectedAddons.reduce((total, addon) => total + Number(addon.price), 0)
    const estimatedCost = venueCost + addonCost
    const addonSnapshot = selectedAddons.map(({ id, name, category, price }) => ({
      id,
      name,
      category,
      price: Number(price),
    }))

    const { rows } = await query(
      `INSERT INTO booking_requests
         (customer_id, venue_id, event_date, time_slot, guest_count, event_type, notes,
          catering_package_id, decoration_theme_id, addon_ids, addon_snapshot,
          venue_cost, addon_cost, estimated_cost, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::int[],$11::jsonb,$12,$13,$14,'pending')
       RETURNING *`,
      [
        customerId,
        venueId,
        eventDate,
        timeSlot,
        guestCount,
        data.event_type || 'Wedding',
        data.notes || '',
        data.catering_package_id || null,
        data.decoration_theme_id || null,
        addonIds,
        JSON.stringify(addonSnapshot),
        venueCost,
        addonCost,
        estimatedCost,
      ]
    )

    try {
      await this.addNotification({
        user_id: customerId,
        title: 'Booking Request Submitted',
        message: `Your request for ${venue.name} is Pending. Waiting for venue owner response.`,
        type: 'booking',
      })

      const customer = await this.getUserById(customerId)

      // Notify business owner (in-app + email)
      const ownerRes = await query(
        `SELECT b.user_id, b.business_name, b.email AS business_email,
                u.name AS owner_name, u.email AS owner_email
         FROM businesses b
         JOIN users u ON u.id = b.user_id
         WHERE b.id = $1`,
        [venue.business_id]
      )
      const owner = ownerRes.rows[0]
      if (owner?.user_id) {
        await this.addNotification({
          user_id: owner.user_id,
          title: 'New Booking Request',
          message: `New request for ${venue.name} on ${eventDate} (${timeSlot}). Open Booking Requests to accept or reject.`,
          type: 'booking',
        })

        const ownerEmail = owner.business_email || owner.owner_email
        emailBookingToOwner({
          ownerEmail,
          ownerName: owner.owner_name,
          customerName: customer?.name,
          venueName: venue.name,
          eventDate,
          timeSlot,
          guestCount,
          eventType: data.event_type || 'Wedding',
          bookingId: rows[0].id,
        }).catch(() => {})
      }

      if (customer?.email) {
        emailBookingSubmittedToCustomer({
          customerEmail: customer.email,
          customerName: customer.name,
          venueName: venue.name,
          eventDate,
          timeSlot,
        }).catch(() => {})
      }

      await this.notifyAdmins({
        title: 'New Booking Request',
        message: `${customer?.name || 'A customer'} requested ${venue.name} on ${eventDate} (${timeSlot}).`,
        type: 'booking',
      })
    } catch (notifErr) {
      console.error('Notification failed (booking still saved):', notifErr.message)
    }

    return { ...rows[0], venue_name: venue.name }
  },

  async createCateringBooking(data) {
    const customerId = Number(data.customer_id)
    const guestCount = Number(data.guest_count)
    const timeSlot = ['morning', 'lunch', 'night'].includes(data.time_slot) ? data.time_slot : 'night'
    const eventDate = data.event_date
    const eventType = data.event_type || 'Wedding'
    const notes = data.notes || ''
    const groups = Array.isArray(data.groups) ? data.groups : []

    if (!customerId || !eventDate || !guestCount || guestCount < 1) {
      throw new Error('Please select event date, time slot, and guest count.')
    }
    if (!groups.length) {
      throw new Error('Please select a catering package or custom menu.')
    }

    const created = []
    for (const group of groups) {
      const businessId = Number(group.business_id)
      const packageId = group.catering_package_id ? Number(group.catering_package_id) : null
      const perHead = Number(group.per_head) || 0
      const minGuests = Number(group.min_guests) || 0
      const estimatedCost = Math.round(perHead * guestCount)
      const snapshot = group.snapshot || {}
      const label = snapshot.label || snapshot.package_name || snapshot.caterer || 'Catering'

      if (!businessId) throw new Error('Caterer not found for this booking.')
      if (minGuests > 0 && guestCount < minGuests) {
        throw new Error(`This catering option needs at least ${minGuests} guests.`)
      }

      const { rows } = await query(
        `INSERT INTO booking_requests
           (customer_id, venue_id, business_id, booking_type, event_date, time_slot, guest_count, event_type, notes,
            catering_package_id, catering_snapshot, venue_cost, addon_cost, estimated_cost, status)
         VALUES ($1, NULL, $2, 'catering', $3, $4, $5, $6, $7, $8, $9::jsonb, 0, 0, $10, 'pending')
         RETURNING *`,
        [
          customerId,
          businessId,
          eventDate,
          timeSlot,
          guestCount,
          eventType,
          notes,
          packageId,
          JSON.stringify(snapshot),
          estimatedCost,
        ]
      )

      const booking = {
        ...rows[0],
        venue_name: label,
        caterer_name: snapshot.caterer || null,
        catering_package_name: snapshot.package_name || null,
      }
      created.push(booking)

      try {
        await this.addNotification({
          user_id: customerId,
          title: 'Catering Request Submitted',
          message: `Your catering request for ${label} is Pending. Waiting for the caterer to respond.`,
          type: 'booking',
        })

        const customer = await this.getUserById(customerId)
        const ownerRes = await query(
          `SELECT b.user_id, b.business_name, b.email AS business_email,
                  u.name AS owner_name, u.email AS owner_email
           FROM businesses b
           JOIN users u ON u.id = b.user_id
           WHERE b.id = $1`,
          [businessId]
        )
        const owner = ownerRes.rows[0]
        if (owner?.user_id) {
          await this.addNotification({
            user_id: owner.user_id,
            title: 'New Catering Request',
            message: `New catering request for ${label} on ${eventDate} (${timeSlot}). Open Booking Requests to accept or reject.`,
            type: 'booking',
          })
          const ownerEmail = owner.business_email || owner.owner_email
          emailBookingToOwner({
            ownerEmail,
            ownerName: owner.owner_name,
            customerName: customer?.name,
            venueName: label,
            eventDate,
            timeSlot,
            guestCount,
            eventType,
            bookingId: rows[0].id,
          }).catch(() => {})
        }

        if (customer?.email) {
          emailBookingSubmittedToCustomer({
            customerEmail: customer.email,
            customerName: customer.name,
            venueName: label,
            eventDate,
            timeSlot,
          }).catch(() => {})
        }

        await this.notifyAdmins({
          title: 'New Catering Request',
          message: `${customer?.name || 'A customer'} requested ${label} on ${eventDate} (${timeSlot}).`,
          type: 'booking',
        })
      } catch (notifErr) {
        console.error('Catering notification failed (booking still saved):', notifErr.message)
      }
    }

    return created
  },

  async updateBookingStatus(id, status) {
    const { rows } = await query(
      'UPDATE booking_requests SET status=$2, updated_at=NOW() WHERE id=$1 RETURNING *',
      [id, status]
    )
    const booking = rows[0]
    if (booking) {
      let title = 'Booking Status Updated'
      let message = `Your booking request is now: ${status.replace(/_/g, ' ')}.`

      const isCatering = booking.booking_type === 'catering'
      if (status === 'accepted') {
        title = 'Booking Request Accepted'
        message = isCatering
          ? 'Great news! The caterer accepted your catering request. Check My Bookings for details.'
          : 'Great news! The hall owner accepted your booking request. Check My Bookings for details.'
      } else if (status === 'rejected') {
        title = 'Booking Request Declined'
        message = isCatering
          ? 'The caterer declined your catering request. You can browse other packages and try again.'
          : 'The hall owner declined your booking request. You can browse other venues and try again.'
      } else if (status === 'contacted') {
        title = isCatering ? 'Caterer Contacted You' : 'Hall Owner Contacted You'
        message = isCatering
          ? 'The caterer marked your request as contacted. They may reach out soon.'
          : 'The venue owner marked your request as contacted. They may reach out soon.'
      } else if (status === 'visit_scheduled') {
        title = isCatering ? 'Catering Follow-up Scheduled' : 'Venue Visit Scheduled'
        message = isCatering
          ? 'A follow-up has been scheduled for your catering request. Check My Bookings for updates.'
          : 'A visit has been scheduled for your booking request. Check My Bookings for updates.'
      }

      await this.addNotification({
        user_id: booking.customer_id,
        title,
        message,
        type: 'booking',
      })

      try {
        const venue = booking.venue_id ? await this.getVenueById(booking.venue_id) : null
        const snapshot = booking.catering_snapshot && typeof booking.catering_snapshot === 'object'
          ? booking.catering_snapshot
          : {}
        const bookingLabel = venue?.name || snapshot.label || snapshot.package_name || snapshot.caterer || (booking.booking_type === 'catering' ? 'Catering' : 'A venue')
        await this.notifyAdmins({
          title: 'Booking Status Updated',
          message: `${bookingLabel} booking #${booking.id} is now ${status.replace(/_/g, ' ')}.`,
          type: 'booking',
        })
      } catch (adminNotifErr) {
        console.error('Admin booking notification failed:', adminNotifErr.message)
      }

      try {
        const details = await query(
          `SELECT br.*, u.name AS customer_name, u.email AS customer_email,
                  COALESCE(v.name, cp.name, b.business_name, 'Catering') AS venue_name
           FROM booking_requests br
           JOIN users u ON u.id = br.customer_id
           LEFT JOIN venues v ON v.id = br.venue_id
           LEFT JOIN catering_packages cp ON cp.id = br.catering_package_id
           LEFT JOIN businesses b ON b.id = br.business_id
           WHERE br.id = $1`,
          [id]
        )
        const d = details.rows[0]
        if (d?.customer_email && ['accepted', 'rejected', 'contacted', 'visit_scheduled', 'completed', 'cancelled'].includes(status)) {
          emailBookingToCustomer({
            customerEmail: d.customer_email,
            customerName: d.customer_name,
            venueName: d.venue_name,
            status,
            eventDate: d.event_date,
            timeSlot: d.time_slot,
          }).catch(() => {})
        }
      } catch (emailErr) {
        console.error('Booking status email failed:', emailErr.message)
      }
    }
    return booking
  },

  async getBusinessByUserId(userId) {
    // Prefer venue business so listings show halls
    const { rows } = await query(
      `SELECT * FROM businesses
       WHERE user_id=$1
       ORDER BY CASE WHEN business_type='venue' THEN 0 ELSE 1 END, id
       LIMIT 1`,
      [userId]
    )
    return rows[0]
  },

  async getVenuesByUserId(userId) {
    const { rows } = await query(
      `${VENUE_SELECT}
       WHERE v.business_id IN (SELECT id FROM businesses WHERE user_id=$1)
       GROUP BY v.id, b.verified
       ORDER BY v.area NULLS LAST, v.id`,
      [userId]
    )
    return rows.map(mapVenue)
  },

  async getVenuesByBusinessId(businessId) {
    const { rows } = await query(`${VENUE_SELECT} WHERE v.business_id=$1 GROUP BY v.id, b.verified ORDER BY v.id`, [businessId])
    return rows.map(mapVenue)
  },

  async deleteVenue(id, userId) {
    const { rows } = await query(
      `SELECT v.id FROM venues v
       JOIN businesses b ON b.id = v.business_id
       WHERE v.id=$1 AND b.user_id=$2`,
      [id, userId]
    )
    if (!rows.length) return null
    await query('DELETE FROM venues WHERE id=$1', [id])
    return true
  },

  async getPendingBusinesses() {
    const { rows } = await query(
      `SELECT b.*,
              u.name AS owner_name,
              u.email AS owner_email,
              u.phone AS owner_phone,
              (
                SELECT COUNT(*)::int FROM booking_requests br
                JOIN venues v ON v.id = br.venue_id
                WHERE v.business_id = b.id AND br.status = 'pending'
              ) AS pending_bookings,
              (
                SELECT COUNT(*)::int FROM booking_requests br
                JOIN venues v ON v.id = br.venue_id
                WHERE v.business_id = b.id AND br.status = 'accepted'
              ) AS accepted_bookings,
              (
                SELECT COUNT(*)::int FROM booking_requests br
                JOIN venues v ON v.id = br.venue_id
                WHERE v.business_id = b.id
              ) AS total_bookings,
              (
                SELECT COUNT(*)::int FROM venues v WHERE v.business_id = b.id
              ) AS venue_count
       FROM businesses b
       LEFT JOIN users u ON u.id = b.user_id
       WHERE COALESCE(b.verification_status, CASE WHEN b.verified THEN 'approved' ELSE 'pending' END) = 'pending'
       ORDER BY b.created_at DESC NULLS LAST, b.id DESC`
    )
    return rows
  },

  async getAdminBookings() {
    const { rows } = await query(
      `SELECT br.*,
              v.name AS venue_name,
              u.name AS customer_name,
              u.email AS customer_email,
              COALESCE(vb.business_name, b.business_name) AS business_name,
              b.business_name AS caterer_name,
              cp.name AS catering_package_name
       FROM booking_requests br
       LEFT JOIN venues v ON br.venue_id = v.id
       LEFT JOIN businesses vb ON vb.id = v.business_id
       LEFT JOIN users u ON br.customer_id = u.id
       LEFT JOIN businesses b ON br.business_id = b.id
       LEFT JOIN catering_packages cp ON br.catering_package_id = cp.id
       ORDER BY br.created_at DESC, br.id DESC`
    )
    return rows
  },

  async getVerifiedBusinesses() {
    const { rows } = await query(
      `SELECT b.*,
              u.name AS owner_name,
              u.email AS owner_email,
              u.phone AS owner_phone,
              (
                SELECT COUNT(*)::int FROM booking_requests br
                JOIN venues v ON v.id = br.venue_id
                WHERE v.business_id = b.id AND br.status = 'pending'
              ) AS pending_bookings,
              (
                SELECT COUNT(*)::int FROM booking_requests br
                JOIN venues v ON v.id = br.venue_id
                WHERE v.business_id = b.id AND br.status = 'accepted'
              ) AS accepted_bookings,
              (
                SELECT COUNT(*)::int FROM booking_requests br
                JOIN venues v ON v.id = br.venue_id
                WHERE v.business_id = b.id
              ) AS total_bookings,
              (
                SELECT COUNT(*)::int FROM venues v WHERE v.business_id = b.id
              ) AS venue_count
       FROM businesses b
       LEFT JOIN users u ON u.id = b.user_id
       WHERE b.verified = true OR b.verification_status = 'approved'
       ORDER BY b.verified_at DESC NULLS LAST, b.id DESC`
    )
    return rows
  },

  async getUsersByRole(role) {
    if (role && ['customer', 'business', 'admin'].includes(role)) {
      const { rows } = await query(
        'SELECT id, name, email, role, phone, created_at FROM users WHERE role=$1 ORDER BY id',
        [role]
      )
      return rows
    }
    return this.getAllUsers()
  },

  async verifyBusiness(id, verified) {
    const status = verified ? 'approved' : 'rejected'
    const { rows } = await query(
      `UPDATE businesses
       SET verified = $2,
           verification_status = $3,
           verified_at = CASE WHEN $2 THEN NOW() ELSE NULL END
       WHERE id = $1
       RETURNING *`,
      [id, !!verified, status]
    )
    const business = rows[0]
    if (business?.user_id) {
      if (verified) {
        await this.addNotification({
          user_id: business.user_id,
          title: 'Business Request Accepted',
          message: `Congratulations! Your business "${business.business_name}" has been approved. You can now list venues on Eventora.`,
          type: 'verification',
        })
      } else {
        await this.addNotification({
          user_id: business.user_id,
          title: 'Business Request Declined',
          message: `Your verification request for "${business.business_name}" was not approved. Update your profile and contact support if needed.`,
          type: 'verification',
        })
      }

      try {
        const owner = await this.getUserById(business.user_id)
        const to = business.email || owner?.email
        if (to) {
          emailBusinessVerified({
            ownerEmail: to,
            ownerName: owner?.name,
            businessName: business.business_name,
            approved: !!verified,
          }).catch(() => {})
        }
      } catch (emailErr) {
        console.error('Verification email failed:', emailErr.message)
      }
    }
    return business
  },

  async getAllUsers() {
    const { rows } = await query('SELECT id, name, email, role, phone, created_at FROM users ORDER BY id')
    return rows
  },

  async getStats() {
    const { rows } = await query(`
      SELECT
        (SELECT COUNT(*)::int FROM users) AS total_users,
        (SELECT COUNT(*)::int FROM users WHERE role = 'customer') AS total_customers,
        (SELECT COUNT(*)::int FROM users WHERE role = 'business') AS total_business_owners,
        (SELECT COUNT(*)::int FROM venues) AS total_venues,
        (SELECT COUNT(*)::int FROM booking_requests) AS total_bookings,
        (SELECT COUNT(*)::int FROM booking_requests WHERE status = 'pending') AS pending_bookings,
        (SELECT COUNT(*)::int FROM booking_requests WHERE status = 'accepted') AS accepted_bookings,
        (SELECT COUNT(*)::int FROM booking_requests WHERE status = 'rejected') AS rejected_bookings,
        (SELECT COUNT(*)::int FROM businesses) AS total_businesses,
        (SELECT COUNT(*)::int FROM businesses WHERE verified = true OR verification_status = 'approved') AS verified_businesses,
        (SELECT COUNT(*)::int FROM businesses
          WHERE COALESCE(verification_status, CASE WHEN verified THEN 'approved' ELSE 'pending' END) = 'pending'
        ) AS pending_verifications,
        (SELECT COUNT(*)::int FROM businesses WHERE verification_status = 'rejected') AS rejected_businesses,
        (SELECT COUNT(*)::int FROM wishlists) AS total_wishlist_saves,
        (SELECT COUNT(DISTINCT customer_id)::int FROM booking_requests) AS users_with_bookings
    `)
    const s = rows[0]
    const totalBookings = s.total_bookings || 0
    const accepted = s.accepted_bookings || 0
    const totalBusinesses = s.total_businesses || 0
    const verified = s.verified_businesses || 0
    const totalUsers = s.total_users || 0

    const bookingConversion = totalBookings > 0 ? Math.round((accepted / totalBookings) * 100) : 0
    const verifiedPct = totalBusinesses > 0 ? Math.round((verified / totalBusinesses) * 100) : 0
    // Approximate "active" users as those who booked + business owners (capped by total)
    const activeUsers = Math.min(totalUsers, (s.users_with_bookings || 0) + (s.total_business_owners || 0))
    const activeUsersPct = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0

    return {
      totalUsers,
      totalCustomers: s.total_customers,
      totalBusinessOwners: s.total_business_owners,
      totalVenues: s.total_venues,
      totalBookings,
      pendingBookings: s.pending_bookings,
      acceptedBookings: accepted,
      rejectedBookings: s.rejected_bookings,
      totalBusinesses,
      verifiedBusinesses: verified,
      pendingVerifications: s.pending_verifications,
      rejectedBusinesses: s.rejected_businesses,
      openReports: s.pending_bookings, // use pending booking requests as open items needing attention
      totalWishlistSaves: s.total_wishlist_saves,
      activeUsers,
      activeUsersPct,
      bookingConversion,
      verifiedBusinessesPct: verifiedPct,
    }
  },

  // ─── Chat / Messaging ─────────────────────────────────────────

  async getConversationsForUser(userId, role) {
    let where = ''
    if (role === 'customer') where = 'c.customer_id = $1'
    else if (role === 'business') where = 'c.business_user_id = $1'
    else if (role === 'admin') where = '(c.admin_id = $1 OR c.type LIKE \'admin_%\')'
    else where = '(c.customer_id = $1 OR c.business_user_id = $1 OR c.admin_id = $1)'

    const { rows } = await query(
      `SELECT c.*,
         cu.name AS customer_name, cu.email AS customer_email,
         bu.name AS business_name_user, bu.email AS business_email,
         au.name AS admin_name,
         v.name AS venue_name,
         (
           SELECT body FROM chat_messages m
           WHERE m.conversation_id = c.id
           ORDER BY m.created_at DESC LIMIT 1
         ) AS last_message,
         (
           SELECT COUNT(*)::int FROM chat_messages m
           WHERE m.conversation_id = c.id AND m.read = false AND m.sender_id <> $1
         ) AS unread_count
       FROM conversations c
       LEFT JOIN users cu ON cu.id = c.customer_id
       LEFT JOIN users bu ON bu.id = c.business_user_id
       LEFT JOIN users au ON au.id = c.admin_id
       LEFT JOIN venues v ON v.id = c.venue_id
       WHERE ${where}
       ORDER BY c.last_message_at DESC NULLS LAST, c.id DESC`,
      [userId]
    )
    return rows
  },

  async getConversationById(id) {
    const { rows } = await query(
      `SELECT c.*,
         cu.name AS customer_name, cu.email AS customer_email,
         bu.name AS business_name_user, bu.email AS business_email,
         au.name AS admin_name,
         v.name AS venue_name
       FROM conversations c
       LEFT JOIN users cu ON cu.id = c.customer_id
       LEFT JOIN users bu ON bu.id = c.business_user_id
       LEFT JOIN users au ON au.id = c.admin_id
       LEFT JOIN venues v ON v.id = c.venue_id
       WHERE c.id = $1`,
      [id]
    )
    return rows[0] || null
  },

  async userCanAccessConversation(conversation, userId, role) {
    if (!conversation) return false
    if (role === 'admin') return true
    if (role === 'customer') return Number(conversation.customer_id) === Number(userId)
    if (role === 'business') return Number(conversation.business_user_id) === Number(userId)
    return (
      Number(conversation.customer_id) === Number(userId) ||
      Number(conversation.business_user_id) === Number(userId) ||
      Number(conversation.admin_id) === Number(userId)
    )
  },

  async findOrCreateCustomerBusinessChat({ customerId, businessUserId, venueId, subject }) {
    const params = [customerId, businessUserId]
    let sql = `
      SELECT * FROM conversations
      WHERE type = 'customer_business'
        AND customer_id = $1 AND business_user_id = $2`
    if (venueId) {
      sql += ' AND venue_id = $3'
      params.push(venueId)
    } else {
      sql += ' AND venue_id IS NULL'
    }
    sql += ' ORDER BY id DESC LIMIT 1'

    const existing = await query(sql, params)
    if (existing.rows[0]) return existing.rows[0]

    const { rows } = await query(
      `INSERT INTO conversations (type, customer_id, business_user_id, venue_id, subject)
       VALUES ('customer_business', $1, $2, $3, $4) RETURNING *`,
      [customerId, businessUserId, venueId || null, subject || 'Chat with venue']
    )
    return rows[0]
  },

  async findOrCreateAdminChat({ adminId, targetUserId, targetRole, subject }) {
    const type = targetRole === 'business' ? 'admin_business' : 'admin_customer'
    let existing
    if (type === 'admin_customer') {
      existing = await query(
        `SELECT * FROM conversations
         WHERE type = 'admin_customer' AND customer_id = $1
         ORDER BY id DESC LIMIT 1`,
        [targetUserId]
      )
    } else {
      existing = await query(
        `SELECT * FROM conversations
         WHERE type = 'admin_business' AND business_user_id = $1
         ORDER BY id DESC LIMIT 1`,
        [targetUserId]
      )
    }
    if (existing.rows[0]) {
      // attach admin if missing
      if (!existing.rows[0].admin_id) {
        const { rows } = await query(
          'UPDATE conversations SET admin_id = $2 WHERE id = $1 RETURNING *',
          [existing.rows[0].id, adminId]
        )
        return rows[0]
      }
      return existing.rows[0]
    }

    if (type === 'admin_customer') {
      const { rows } = await query(
        `INSERT INTO conversations (type, customer_id, admin_id, subject)
         VALUES ('admin_customer', $1, $2, $3) RETURNING *`,
        [targetUserId, adminId, subject || 'Support chat']
      )
      return rows[0]
    }

    const { rows } = await query(
      `INSERT INTO conversations (type, business_user_id, admin_id, subject)
       VALUES ('admin_business', $1, $2, $3) RETURNING *`,
      [targetUserId, adminId, subject || 'Admin support']
    )
    return rows[0]
  },

  async getMessages(conversationId) {
    const { rows } = await query(
      `SELECT m.*, u.name AS sender_name, u.role AS sender_role
       FROM chat_messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = $1
       ORDER BY m.created_at ASC`,
      [conversationId]
    )
    return rows
  },

  async sendMessage({ conversationId, senderId, body }) {
    const { rows } = await query(
      `INSERT INTO chat_messages (conversation_id, sender_id, body)
       VALUES ($1, $2, $3) RETURNING *`,
      [conversationId, senderId, body]
    )
    await query(
      'UPDATE conversations SET last_message_at = NOW() WHERE id = $1',
      [conversationId]
    )
    return rows[0]
  },

  async markConversationRead(conversationId, readerId) {
    await query(
      `UPDATE chat_messages SET read = true
       WHERE conversation_id = $1 AND sender_id <> $2 AND read = false`,
      [conversationId, readerId]
    )
  },

  async getBusinessOwnerUserIdByVenue(venueId) {
    const { rows } = await query(
      `SELECT b.user_id, b.business_name, v.name AS venue_name
       FROM venues v
       JOIN businesses b ON b.id = v.business_id
       WHERE v.id = $1`,
      [venueId]
    )
    return rows[0] || null
  },

  async getChatContactsForAdmin() {
    const customers = await query(
      `SELECT id, name, email, role FROM users WHERE role = 'customer' ORDER BY name`
    )
    const businesses = await query(
      `SELECT id, name, email, role FROM users WHERE role = 'business' ORDER BY name`
    )
    return { customers: customers.rows, businesses: businesses.rows }
  },
}
