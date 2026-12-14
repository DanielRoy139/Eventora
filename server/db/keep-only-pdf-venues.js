/**
 * Keep only PDF catalog venues; delete everything else.
 * Run: npm run db:keep-pdf-venues
 */
import dotenv from 'dotenv'
import path from 'path'
import { fileURLToPath } from 'url'
import pool from './pool.js'
import { buildPdfKarachiVenues } from './pdf-karachi-venues-data.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.join(__dirname, '../.env') })

async function keepOnlyPdfVenues() {
  const keepNames = buildPdfKarachiVenues().map((v) => v.name.toLowerCase())
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const { rows: before } = await client.query('SELECT COUNT(*)::int AS c FROM venues')

    const deleted = await client.query(
      `DELETE FROM venues
       WHERE lower(name) <> ALL($1::text[])
       RETURNING id, name`,
      [keepNames]
    )

    const { rows: after } = await client.query('SELECT COUNT(*)::int AS c FROM venues')

    await client.query('COMMIT')

    console.log(`Before: ${before[0].c}`)
    console.log(`Deleted ${deleted.rowCount} old venues:`)
    for (const row of deleted.rows) console.log(`  - ${row.name}`)
    console.log(`Remaining (PDF list): ${after[0].c}`)
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

keepOnlyPdfVenues()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
