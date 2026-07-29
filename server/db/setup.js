import { createDatabase } from './create-db.js'
import { seed } from './seed.js'

async function setup() {
  console.log('Step 1: Creating database if needed...')
  await createDatabase()
  console.log('Step 2: Migrating tables and seeding data...')
  await seed()
  console.log('Setup complete! Run: npm run dev')
}

setup().catch((e) => {
  console.error('Setup failed:', e.message)
  process.exit(1)
})
