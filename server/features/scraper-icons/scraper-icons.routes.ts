import { Router } from 'express'
import { z } from 'zod'
import { validate } from '../../middleware'
import { asyncHandler, requireConnected } from '../_shared'
import { scraperIcons } from './scraper-icons.service'

const router = Router()

const scraperIconsSchema = z.object({
  tokenId: z.string(),
  webhookUrl: z.string().url(),
  fileType: z.enum(['png', 'all']),
  searchMethod: z.enum(['channel', 'category']),
  targetId: z.string(),
  batchSize: z.number().min(1).max(10).default(5),
})

router.post('/scraper-icones', validate(scraperIconsSchema), asyncHandler(async (req, res) => {
  await requireConnected(req.body.tokenId)
  const result = await scraperIcons(req.body)
  res.status(201).json({ success: true, data: result, timestamp: new Date().toISOString() })
}))

export default router
