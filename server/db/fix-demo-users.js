import bcrypt from 'bcryptjs'
import { query } from './pool.js'

const DEMO_USERS = [
  { name: 'Demo Customer', email: 'customer@eventora.pk', role: 'customer', phone: '+92 300 1111111' },
  { name: 'Royal Garden Owner', email: 'business@eventora.pk', role: 'business', phone: '+92 300 2222222' },
  { name: 'Admin User', email: 'admin@eventora.pk', role: 'admin', phone: '+92 300 3333333' },
]

const PASSWORD = 'password123'

async function fixDemoUsers() {
  const password_hash = bcrypt.hashSync(PASSWORD, 10)

  for (const user of DEMO_USERS) {
    const { rows } = await query('SELECT id FROM users WHERE email = $1', [user.email])

    if (rows.length) {
      await query(
        `UPDATE users
         SET name = $2, password_hash = $3, role = $4, phone = $5, updated_at = NOW()
         WHERE email = $1`,
        [user.email, user.name, password_hash, user.role, user.phone]
      )
      console.log(`Updated: ${user.email} (${user.role})`)
    } else {
      const inserted = await query(
        `INSERT INTO users (name, email, password_hash, role, phone)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [user.name, user.email, password_hash, user.role, user.phone]
      )
      console.log(`Created: ${user.email} (${user.role}) id=${inserted.rows[0].id}`)
    }
  }

  // Ensure business owner has a business profile
  const bizUser = await query(`SELECT id FROM users WHERE email = 'business@eventora.pk'`)
  if (bizUser.rows[0]) {
    const existing = await query(
      `SELECT id FROM businesses WHERE user_id = $1 LIMIT 1`,
      [bizUser.rows[0].id]
    )
    if (!existing.rows.length) {
      await query(
        `INSERT INTO businesses (user_id, business_name, business_type, description, city, area, verified)
         VALUES ($1, 'Royal Garden Marriage Hall', 'venue', 'Demo venue business', 'Karachi', 'Gulshan-e-Iqbal', true)`,
        [bizUser.rows[0].id]
      )
      console.log('Created business profile for business@eventora.pk')
    }
  }

  // Verify passwords work
  console.log('\nVerifying logins...')
  for (const user of DEMO_USERS) {
    const { rows } = await query('SELECT password_hash FROM users WHERE email = $1', [user.email])
    const ok = rows[0] && bcrypt.compareSync(PASSWORD, rows[0].password_hash)
    console.log(`${user.email}: ${ok ? 'OK' : 'FAILED'}`)
  }

  console.log('\nDemo logins ready:')
  console.log('  customer@eventora.pk / password123')
  console.log('  business@eventora.pk / password123')
  console.log('  admin@eventora.pk / password123')
}

fixDemoUsers()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error('Failed:', e.message)
    process.exit(1)
  })
