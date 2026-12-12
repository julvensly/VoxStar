import express from 'express'
import { authenticateToken, requireAdmin } from '../middleware/authMiddleware.js'

import {
  getCategoriesQuestions,
  getQuestionsByCategorie,
  createQuestion,
  configurerQuestionsEvenement,
  getQuestionsEvenement
} from '../controllers/questionsEvenementsController.js'

const router = express.Router()

// Kategori kesyon yo
router.get(
  '/categories',
  authenticateToken,
  getCategoriesQuestions
)

// Kesyon yon kategori
router.get(
  '/categories/:categorieId/questions',
  authenticateToken,
  getQuestionsByCategorie
)

// Admin ajoute kesyon nan bank lan
router.post(
  '/',
  authenticateToken,
  requireAdmin,
  createQuestion
)

// Òganizatè konfigire kesyon yon evènman
router.post(
  '/evenements/:evenementId/configurer',
  authenticateToken,
  configurerQuestionsEvenement
)

// Chaje kesyon yon evènman pou patisipan
router.get(
  '/evenements/:evenementId',
  authenticateToken,
  getQuestionsEvenement
)

export default router
