import express from 'express'
import multer from 'multer'

import {
  updateProfileName,
  updateProfilePhoto
} from '../controllers/profileController.js'

import { authenticateToken } from '../middleware/authMiddleware.js'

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

router.put(
  '/name',
  authenticateToken,
  updateProfileName
)

router.put(
  '/photo',
  authenticateToken,
  upload.single('photo'),
  updateProfilePhoto
)

export default router
