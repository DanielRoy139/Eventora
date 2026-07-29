import { seed } from './seed.js'
import { query } from './pool.js'

try {
  await seed()
  const { rows } = await query('SELECT id, name, venue_type, city FROM venues ORDER BY id')
  console.log('VENUES_COUNT:', rows.length)
  console.log(JSON.stringify(rows, null, 2))
  process.exit(0)
} catch (e) {
  console.error('ERROR:', e.message)
  process.exit(1)
}
