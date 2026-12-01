import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import pool from '../config/database.js'

function normalizePhone(value) {
  if (!value) return null

  let phone = String(value).trim().replace(/[\s().-]/g, '')

  if (/^\d{8}$/.test(phone)) {
    phone = `+509${phone}`
  } else if (/^509\d{8}$/.test(phone)) {
    phone = `+${phone}`
  }

  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    return null
  }

  return phone
}

function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase()
}

export async function register(req, res) {
  try {
    const { full_name, phone, password } = req.body

    const normalizedPhone = normalizePhone(phone)

    if (!full_name?.trim() || !normalizedPhone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nom, numéro de téléphone valide et mot de passe obligatoires'
      })
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe doit contenir au moins 6 caractères'
      })
    }

    const existingUser = await pool.query(
      'SELECT id FROM users WHERE phone = $1',
      [normalizedPhone]
    )

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Ce numéro de téléphone est déjà utilisé'
      })
    }

    const passwordHash = await bcrypt.hash(password, 12)

    const result = await pool.query(
      `INSERT INTO users (full_name, phone, password_hash, role)
       VALUES ($1, $2, $3, 'voteur')
       RETURNING id, full_name, email, phone, role, created_at`,
      [full_name.trim(), normalizedPhone, passwordHash]
    )

    return res.status(201).json({
      success: true,
      message: 'Compte créé avec succès',
      user: result.rows[0]
    })
  } catch (error) {
    console.error('Register error:', error)

    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Ce numéro de téléphone est déjà utilisé'
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    })
  }
}

export async function login(req, res) {
  try {
    const { identifier, email, phone, password } = req.body

    const loginIdentifier = String(identifier || email || phone || '').trim()

    if (!loginIdentifier || !password) {
      return res.status(400).json({
        success: false,
        message: 'Numéro de téléphone ou e-mail et mot de passe obligatoires'
      })
    }

    const normalizedEmail = normalizeEmail(loginIdentifier)
    const normalizedPhone = normalizePhone(loginIdentifier)

    const result = await pool.query(
      `SELECT id, full_name, email, phone, password_hash, role
       FROM users
       WHERE email = $1 OR phone = $2`,
      [normalizedEmail, normalizedPhone]
    )

    if (result.rows.length !== 1) {
      return res.status(401).json({
        success: false,
        message: 'Identifiant ou mot de passe incorrect'
      })
    }

    const user = result.rows[0]

    const passwordValid = await bcrypt.compare(
      password,
      user.password_hash
    )

    if (!passwordValid) {
      return res.status(401).json({
        success: false,
        message: 'Identifiant ou mot de passe incorrect'
      })
    }

    // L'administrateur doit utiliser son e-mail.
    if (user.role === 'admin' && normalizedEmail !== user.email) {
      return res.status(401).json({
        success: false,
        message: 'L’administrateur doit utiliser son adresse e-mail'
      })
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: '7d'
      }
    )

    return res.json({
      success: true,
      message: 'Connexion réussie',
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    })
  } catch (error) {
    console.error('Login error:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    })
  }
}

export async function registerCandidate(req, res) {
  try {
    const { full_name, email, phone, password } = req.body

    const normalizedEmail = normalizeEmail(email)
    const normalizedPhone = normalizePhone(phone)

    if (!full_name?.trim() || !normalizedEmail || !normalizedPhone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Tous les champs sont obligatoires'
      })
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Adresse e-mail invalide'
      })
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Le mot de passe doit contenir au moins 6 caractères'
      })
    }

    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1 OR phone = $2',
      [normalizedEmail, normalizedPhone]
    )

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Cette adresse e-mail ou ce numéro de téléphone est déjà utilisé'
      })
    }

    const passwordHash = await bcrypt.hash(password, 12)

    const result = await pool.query(
      `INSERT INTO users (
        full_name,
        email,
        phone,
        password_hash,
        role
      )
      VALUES ($1, $2, $3, $4, 'candidat')
      RETURNING id, full_name, email, phone, role, created_at`,
      [full_name.trim(), normalizedEmail, normalizedPhone, passwordHash]
    )

    return res.status(201).json({
      success: true,
      message: 'Compte candidat créé avec succès',
      user: result.rows[0]
    })
  } catch (error) {
    console.error('Register candidate error:', error)

    if (error.code === '23505') {
      return res.status(409).json({
        success: false,
        message: 'Cette adresse e-mail ou ce numéro de téléphone est déjà utilisé'
      })
    }

    return res.status(500).json({
      success: false,
      message: 'Erreur serveur'
    })
  }
}
