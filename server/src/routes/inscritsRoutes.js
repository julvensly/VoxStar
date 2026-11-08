import express from 'express'
import multer from 'multer'

import { inscrireCandidat } from '../controllers/inscritsController.js'
import { authenticateToken } from '../middleware/authMiddleware.js'
import { requireRegistrationPhase } from '../middleware/concoursPhaseMiddleware.js'

const router = express.Router()

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024
  },

  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('Seules les images sont autorisées'))
    }
  }
})

router.post(
  '/:concoursId',
  authenticateToken,
  requireRegistrationPhase,
  upload.single('photo'),
  inscrireCandidat
)

export default router
