import express from 'express'
import syncService from '../services/syncService.js'
import { writeAudit } from '../utils/auditLogger.js'

const router = express.Router()

router.post('/sync/run', async (req, res) => {
  try {
    const result = await syncService.syncAll()
    return res.json({
      success: true,
      data: result
    })
  } catch (error) {
    writeAudit('manual_sync_failed', { error: error.message })
    return res.status(500).json({
      success: false,
      message: 'sync failed'
    })
  }
})

export default router
