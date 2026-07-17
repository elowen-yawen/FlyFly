import express from 'express'
import authMiddleware from '../middleware/authMiddleware.js'
import { getTrafficReport } from '../services/trafficRepository.js'
import { writeAudit } from '../utils/auditLogger.js'

const router = express.Router()

router.get('/user/traffic', authMiddleware, async (req, res) => {
  try {
    const month = req.query.month ? String(req.query.month) : undefined
    if (month && !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({
        success: false,
        message: 'month must use YYYY-MM format'
      })
    }

    // hy2UserName maps the platform account to its PostgreSQL traffic rows.
    const report = await getTrafficReport(req.user.hy2UserName, { month })

    return res.json({
      success: true,
      data: {
        user: req.user,
        ...report
      }
    })
  } catch (error) {
    writeAudit('traffic_report_failed', {
      userId: req.user?.id,
      error: error.message
    })
    return res.status(500).json({
      success: false,
      message: 'failed to load traffic report'
    })
  }
})

export default router
