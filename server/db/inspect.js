/**
 * Quick DB inspector — lists every table with row count + sample rows.
 * Run: node db/inspect.js
 */
import pool from './pool.js'

async function inspect() {
  const tablesRes = await pool.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `)
  const tables = tablesRes.rows.map((r) => r.table_name)

  console.log(`\n=== Eventora DB — ${tables.length} tables ===\n`)

  for (const table of tables) {
    const countRes = await pool.query(`SELECT COUNT(*)::int AS c FROM "${table}"`)
    const count = countRes.rows[0].c
    console.log(`── ${table} (${count} rows) ──`)

    if (count === 0) {
      console.log('  (empty)\n')
      continue
    }

    const sample = await pool.query(`SELECT * FROM "${table}" ORDER BY 1 LIMIT 5`)
    console.table(sample.rows)
    if (count > 5) console.log(`  … and ${count - 5} more row(s)\n`)
    else console.log('')
  }

  await pool.end()
}

inspect().catch((e) => {
  console.error('Inspect failed:', e.message)
  process.exit(1)
})
