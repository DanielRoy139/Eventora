/**
 * Sync venue price_min/price_max from PDF band rules.
 * Run: npm run db:sync-pdf-prices
 */
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import pool from './pool.js'
import { buildPdfKarachiVenues } from './pdf-karachi-venues-data.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })

async function syncPrices() {
  const catalog = buildPdfKarachiVenues()
  const client = await pool.connect()
  let updated = 0
  try {
    await client.query('BEGIN')
    for (const v of catalog) {
      const res = await client.query(
        `UPDATE venues
         SET price_min = $2, price_max = $3
         WHERE lower(name) = lower($1)
         RETURNING id, name, price_min, price_max`,
        [v.name, v.price_min, v.price_max]
      )
      if (res.rowCount) {
        updated += 1
        console.log(`${v.name}: ${v.price_min} – ${v.price_max}`)
      }
    }
    await client.query('COMMIT')
    console.log(`Updated prices for ${updated} venues.`)
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

syncPrices()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
