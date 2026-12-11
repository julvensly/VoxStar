import express from 'express'

import { authenticateToken } from '../middleware/authMiddleware.js'
import { uploadConcoursAffiche } from '../middleware/concoursUploadMiddleware.js'

import {
  getEvenements,
  getCategoriesEvenements,
  getEvenementById,
  createEvenement,
  updateEvenement,
  deleteEvenement,
  inscrireEvenement,
  getInscritsEvenement
} from '../controllers/evenementsController.js'

const router = express.Router()

// Routes publiques
router.get('/', getEvenements)
router.get('/categories', getCategoriesEvenements)

// Routes ki mande koneksyon
router.post(
  '/',
  authenticateToken,
  uploadConcoursAffiche.single('affiche'),
  createEvenement
)

router.post(
  '/:id/inscrire',
  authenticateToken,
  inscrireEvenement
)

router.get(
  '/:id/inscrits',
  authenticateToken,
  getInscritsEvenement
)

router.put(
  '/:id',
  authenticateToken,
  uploadConcoursAffiche.single('affiche'),
  updateEvenement
)

router.delete(
  '/:id',
  authenticateToken,
  deleteEvenement
)

// Detay yon evènman
router.get('/:id', getEvenementById)

export default router
