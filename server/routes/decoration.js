import { Router } from 'express'
import { db } from '../db/queries.js'

const router = Router()

router.get('/', async (_req, res) => {
  const themes = await db.getDecorationThemes()
  res.json({ themes })
})

export default router
