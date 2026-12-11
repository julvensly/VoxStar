import pool from '../config/database.js'

function getUserId(req) {
  return req.user?.id ?? req.user?.userId
}

async function uploadToUploadcare(file) {
  const publicKey = process.env.UPLOADCARE_PUBLIC_KEY

  if (!publicKey) {
    throw new Error('UPLOADCARE_PUBLIC_KEY pa konfigire.')
  }

  const form = new FormData()

  form.append('UPLOADCARE_PUB_KEY', publicKey)
  form.append('UPLOADCARE_STORE', '1')

  const blob = new Blob(
    [file.buffer],
    { type: file.mimetype }
  )

  form.append('file', blob, file.originalname)

  const response = await fetch(
    'https://upload.uploadcare.com/base/',
    {
      method: 'POST',
      body: form
    }
  )

  const data = await response.json()

  if (!response.ok || !data.file) {
    console.error('Uploadcare error:', data)
    throw new Error('Upload foto echwe.')
  }

  return `https://47z9ktu6of.ucarecd.net/${data.file}/`
}

async function canManageEvent(eventId, userId) {
  const result = await pool.query(
    `
    SELECT e.organisateur_id, u.role
    FROM public.evenements e
    JOIN public.users u ON u.id = $2
    WHERE e.id = $1
    `,
    [eventId, userId]
  )

  if (result.rows.length === 0) {
    return { found: false, allowed: false }
  }

  const event = result.rows[0]

  return {
    found: true,
    allowed:
      event.role === 'admin' ||
      String(event.organisateur_id) === String(userId)
  }
}

// GET: Tout evènman yo
export async function getEvenements(req, res) {
  try {
    const result = await pool.query(`
      SELECT
        e.*,
        c.nom AS categorie_nom,
        u.full_name AS organisateur_nom,
        (
          SELECT COUNT(*)
          FROM public.inscriptions_evenements i
          WHERE i.evenement_id = e.id
        ) AS nombre_inscrits
      FROM public.evenements e
      LEFT JOIN public.categories_evenements c
        ON c.id = e.categorie_id
      LEFT JOIN public.users u
        ON u.id = e.organisateur_id
      ORDER BY e.created_at DESC
    `)

    return res.json({
      success: true,
      evenements: result.rows
    })
  } catch (error) {
    console.error('Erreur getEvenements:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement des événements.'
    })
  }
}

// GET: Tout kategori yo
export async function getCategoriesEvenements(req, res) {
  try {
    const result = await pool.query(`
      SELECT *
      FROM public.categories_evenements
      ORDER BY nom ASC
    `)

    return res.json({
      success: true,
      categories: result.rows
    })
  } catch (error) {
    console.error('Erreur catégories:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement des catégories.'
    })
  }
}

// GET: Detay yon evènman
export async function getEvenementById(req, res) {
  try {
    const { id } = req.params

    const result = await pool.query(
      `
      SELECT
        e.*,
        c.nom AS categorie_nom,
        u.full_name AS organisateur_nom,
        (
          SELECT COUNT(*)
          FROM public.inscriptions_evenements i
          WHERE i.evenement_id = e.id
        ) AS nombre_inscrits
      FROM public.evenements e
      LEFT JOIN public.categories_evenements c
        ON c.id = e.categorie_id
      LEFT JOIN public.users u
        ON u.id = e.organisateur_id
      WHERE e.id = $1
      `,
      [id]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Événement introuvable.'
      })
    }

    return res.json({
      success: true,
      evenement: result.rows[0]
    })
  } catch (error) {
    console.error('Erreur getEvenementById:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement de cet événement.'
    })
  }
}

// POST: Kreye yon evènman
export async function createEvenement(req, res) {
  try {
    const userId = getUserId(req)

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Utilisateur non identifié.'
      })
    }

    const {
      nom,
      description,
      categorie_id,
      date_debut,
      date_fin,
      localisation
    } = req.body

    if (!nom || !nom.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Nom de l’événement obligatoire.'
      })
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'L’affiche de l’événement est obligatoire.'
      })
    }

    if (
      date_debut &&
      date_fin &&
      new Date(date_fin) < new Date(date_debut)
    ) {
      return res.status(400).json({
        success: false,
        message: 'La date de fin doit être après la date de début.'
      })
    }

    if (categorie_id) {
      const category = await pool.query(
        'SELECT id FROM public.categories_evenements WHERE id = $1',
        [categorie_id]
    )

      if (category.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Catégorie introuvable.'
        })
      }
    }

    const imageUrl = await uploadToUploadcare(req.file)

    const result = await pool.query(
      `
      INSERT INTO public.evenements (
        nom,
        description,
        image_url,
        categorie_id,
        date_debut,
        date_fin,
        localisation,
        organisateur_id,
        statut
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'brouillon')
      RETURNING *
      `,
      [
        nom.trim(),
        description || null,
        imageUrl,
        categorie_id || null,
        date_debut || null,
        date_fin || null,
        localisation || null,
        userId
      ]
    )

    return res.status(201).json({
      success: true,
      message: 'Événement créé avec succès.',
      evenement: result.rows[0]
    })
  } catch (error) {
    console.error('Erreur createEvenement:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la création de l’événement.'
    })
  }
}

// PUT: Modifye yon evènman
export async function updateEvenement(req, res) {
  try {
    const userId = getUserId(req)
    const { id } = req.params

    const permission = await canManageEvent(id, userId)

    if (!permission.found) {
      return res.status(404).json({
        success: false,
        message: 'Événement introuvable.'
      })
    }

    if (!permission.allowed) {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez pas modifier cet événement.'
      })
    }

    const allowedFields = {
      nom: 'nom',
      description: 'description',
      categorie_id: 'categorie_id',
      date_debut: 'date_debut',
      date_fin: 'date_fin',
      localisation: 'localisation',
      statut: 'statut'
    }

    const updates = []
    const values = []

    for (const [field, column] of Object.entries(allowedFields)) {
      if (req.body[field] !== undefined) {
        if (field === 'statut') {
          const allowedStatuses = [
            'brouillon',
            'publie',
            'annule',
            'termine'
          ]

          if (!allowedStatuses.includes(req.body[field])) {
            return res.status(400).json({
              success: false,
              message: 'Statut invalide.'
            })
          }
        }

        if (field === 'nom' && !String(req.body[field]).trim()) {
          return res.status(400).json({
            success: false,
            message: 'Le nom est obligatoire.'
          })
        }

        values.push(
          field === 'nom' ? String(req.body[field]).trim() : req.body[field]
        )

        updates.push(`${column} = $${values.length}`)
      }
    }

    if (req.file) {
      const imageUrl = await uploadToUploadcare(req.file)
      values.push(imageUrl)
      updates.push(`image_url = $${values.length}`)
    }

    if (req.body.categorie_id) {
      const category = await pool.query(
        'SELECT id FROM public.categories_evenements WHERE id = $1',
        [req.body.categorie_id]
      )

      if (category.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Catégorie introuvable.'
        })
      }
    }
if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Aucune modification fournie.'
      })
    }

    updates.push('updated_at = CURRENT_TIMESTAMP')
    values.push(id)

    const result = await pool.query(
      `
      UPDATE public.evenements
      SET ${updates.join(', ')}
      WHERE id = $${values.length}
      RETURNING *
      `,
      values
    )

    return res.json({
      success: true,
      message: 'Événement modifié avec succès.',
      evenement: result.rows[0]
    })
  } catch (error) {
    console.error('Erreur updateEvenement:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la modification de l’événement.'
    })
  }
}

// DELETE: Efase yon evènman
export async function deleteEvenement(req, res) {
  const client = await pool.connect()

  try {
    const userId = getUserId(req)
    const { id } = req.params

    const permission = await canManageEvent(id, userId)

    if (!permission.found) {
      return res.status(404).json({
        success: false,
        message: 'Événement introuvable.'
      })
    }

    if (!permission.allowed) {
      return res.status(403).json({
        success: false,
        message: 'Vous ne pouvez pas supprimer cet événement.'
      })
    }

    await client.query('BEGIN')

    await client.query(
      'DELETE FROM public.inscriptions_evenements WHERE evenement_id = $1',
      [id]
    )

    await client.query(
      'DELETE FROM public.evenements WHERE id = $1',
      [id]
    )

    await client.query('COMMIT')

    return res.json({
      success: true,
      message: 'Événement supprimé avec succès.'
    })
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('Erreur deleteEvenement:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression de l’événement.'
    })
  } finally {
    client.release()
  }
}

// POST: Enskri nan yon evènman
export async function inscrireEvenement(req, res) {
  try {
    const userId = getUserId(req)
    const { id } = req.params

    const event = await pool.query(
      'SELECT id, statut FROM public.evenements WHERE id = $1',
      [id]
    )

    if (event.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Événement introuvable.'
      })
    }
if (event.rows[0].statut !== 'publie') {
      return res.status(400).json({
        success: false,
        message: 'Les inscriptions ne sont pas ouvertes pour cet événement.'
      })
    }

    const result = await pool.query(
      `
      INSERT INTO public.inscriptions_evenements (
        evenement_id,
        user_id
      )
      VALUES ($1, $2)
      ON CONFLICT (evenement_id, user_id) DO NOTHING
      RETURNING *
      `,
      [id, userId]
    )

    if (result.rows.length === 0) {
      return res.status(409).json({
        success: false,
        message: 'Vous êtes déjà inscrit à cet événement.'
      })
    }

    return res.status(201).json({
      success: true,
      message: 'Inscription réussie.',
      inscription: result.rows[0]
    })
  } catch (error) {
    console.error('Erreur inscrireEvenement:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors de votre inscription.'
    })
  }
}

// GET: Lis moun ki enskri nan yon evènman
export async function getInscritsEvenement(req, res) {
  try {
    const userId = getUserId(req)
    const { id } = req.params

    const permission = await canManageEvent(id, userId)

    if (!permission.found) {
      return res.status(404).json({
        success: false,
        message: 'Événement introuvable.'
      })
    }

    if (!permission.allowed) {
      return res.status(403).json({
        success: false,
        message: 'Accès réservé à l’organisateur ou à un administrateur.'
      })
    }

    const result = await pool.query(
      `
      SELECT
        i.id,
        i.evenement_id,
        i.user_id,
        i.statut,
        i.created_at,
        u.full_name,
        u.phone
      FROM public.inscriptions_evenements i
      JOIN public.users u ON u.id = i.user_id
      WHERE i.evenement_id = $1
      ORDER BY i.created_at DESC
      `,
      [id]
    )

    return res.json({
      success: true,
      nombre_inscrits: result.rows.length,
      inscrits: result.rows
    })
  } catch (error) {
    console.error('Erreur getInscritsEvenement:', error)

    return res.status(500).json({
      success: false,
      message: 'Erreur lors du chargement des inscrits.'
    })
  }
}
