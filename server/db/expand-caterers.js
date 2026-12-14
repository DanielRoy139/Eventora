/**
 * Ensure multiple Karachi caterers + packages exist.
 * Keeps existing packages; adds missing caterers by business_name.
 *
 * Run: npm run db:expand-caterers
 */
import dotenv from 'dotenv'
import pool from './pool.js'
import { migrate } from './migrate.js'
import { CATERERS } from './caterers-data.js'

dotenv.config()

async function ensureBusinessUser(client) {
  const existing = await client.query(
    `SELECT id FROM users WHERE role = 'business' ORDER BY id LIMIT 1`
  )
  if (existing.rows.length) return existing.rows[0].id
  throw new Error('No business user found. Run npm run db:setup first.')
}

export async function expandCaterers() {
  await migrate()
  const client = await pool.connect()
  let businessesAdded = 0
  let packagesAdded = 0

  try {
    await client.query('BEGIN')
    const userId = await ensureBusinessUser(client)

    for (const caterer of CATERERS) {
      let biz = await client.query(
        `SELECT id FROM businesses
         WHERE business_type = 'caterer' AND lower(business_name) = lower($1)
         LIMIT 1`,
        [caterer.business_name]
      )

      let businessId
      if (biz.rows.length) {
        businessId = biz.rows[0].id
      } else {
        const inserted = await client.query(
          `INSERT INTO businesses (
             user_id, business_name, business_type, description, city, area,
             verified, years_experience, completed_events
           ) VALUES ($1,$2,'caterer',$3,$4,$5,true,$6,$7)
           RETURNING id`,
          [
            userId,
            caterer.business_name,
            caterer.description,
            caterer.city,
            caterer.area,
            caterer.years_experience || 5,
            caterer.completed_events || 100,
          ]
        )
        businessId = inserted.rows[0].id
        businessesAdded += 1
      }

      for (const pkg of caterer.packages) {
        const exists = await client.query(
          `SELECT id FROM catering_packages
           WHERE business_id = $1 AND lower(name) = lower($2)
           LIMIT 1`,
          [businessId, pkg.name]
        )
        if (exists.rows.length) continue

        await client.query(
          `INSERT INTO catering_packages (
             business_id, name, package_type, per_head_price, min_guests,
             dishes, image_url, rating
           ) VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8)`,
          [
            businessId,
            pkg.name,
            pkg.package_type,
            pkg.per_head_price,
            pkg.min_guests,
            JSON.stringify(pkg.dishes),
            pkg.image_url,
            pkg.rating,
          ]
        )
        packagesAdded += 1
      }
    }

    await client.query('COMMIT')

    const { rows: totals } = await client.query(`
      SELECT
        (SELECT COUNT(*)::int FROM businesses WHERE business_type='caterer') AS caterers,
        (SELECT COUNT(*)::int FROM catering_packages) AS packages
    `)
    console.log(`Added ${businessesAdded} caterers, ${packagesAdded} packages.`)
    console.log(`Totals — caterers: ${totals[0].caterers}, packages: ${totals[0].packages}`)
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

if (process.argv[1]?.includes('expand-caterers.js')) {
  expandCaterers()
    .then(() => process.exit(0))
    .catch((e) => {
      console.error(e)
      process.exit(1)
    })
}
