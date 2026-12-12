import pool from '../config/database.js'

// GET: Lis kategori kesyon yo
export async function getCategoriesQuestions(req, res) {
  try {
    const result = await pool.query(`
      SELECT id, nom
      FROM public.categories_questions_evenements
      ORDER BY id ASC
    `)

    return res.json({
      success: true,
      categories: result.rows
    })
  } catch (error) {
    console.error('Erreur catégories questions:', error)

    return res.status(500).json({
      success: false,
      message: 'Impossible de charger les catégories.'
    })
  }
}

// GET: Kesyon yon kategori san bon repons yo
export async function getQuestionsByCategorie(req, res) {
  try {
    const categorieId = Number(req.params.categorieId)

    if (!Number.isInteger(categorieId) || categorieId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Catégorie invalide.'
      })
    }

    const result = await pool.query(
      `
      SELECT id, categorie_id, question
      FROM public.questions_evenements
      WHERE categorie_id = $1
      AND actif = TRUE
      ORDER BY id DESC
      `,
      [categorieId]
    )

    return res.json({
      success: true,
      questions: result.rows
    })
  } catch (error) {
    console.error('Erreur questions:', error)

    return res.status(500).json({
      success: false,
      message: 'Impossible de charger les questions.'
    })
  }
}

// POST: Admin ajoute une question dans la banque
export async function createQuestion(req, res) {
  try {
    const { categorie_id, question, reponse_correcte } = req.body

    const categorieId = Number(categorie_id)

    if (
      !Number.isInteger(categorieId) ||
      categorieId <= 0 ||
      !question?.trim() ||
      !reponse_correcte?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Catégorie, question et bonne réponse obligatoires.'
      })
    }

    const category = await pool.query(
      `
      SELECT id
      FROM public.categories_questions_evenements
      WHERE id = $1
      `,
      [categorieId]
    )

    if (category.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Catégorie introuvable.'
      })
    }

    const result = await pool.query(
      `
      INSERT INTO public.questions_evenements (
        categorie_id,
        question,
        reponse_correcte
      )
      VALUES ($1, $2, $3)
      RETURNING id, categorie_id, question, actif
      `,
      [
        categorieId,
        question.trim(),
        reponse_correcte.trim()
      ]
    )

    return res.status(201).json({
      success: true,
      message: 'Question ajoutée avec succès.',
      question: result.rows[0]
    })
  } catch (error) {
    console.error('Erreur création question:', error)

    return res.status(500).json({
      success: false,
      message: 'Impossible d’ajouter cette question.'
    })
  }
}

// POST: Konfigire 5 kesyon ak kesyon espesyal yon evènman
export async function configurerQuestionsEvenement(req, res) {
  const client = await pool.connect()

  try {
    const userId = req.user?.id ?? req.user?.userId
    const evenementId = Number(req.params.evenementId)

    const { question_ids, question_speciale } = req.body

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Utilisateur non identifié.'
      })
    }

    if (!Number.isInteger(evenementId) || evenementId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Événement invalide.'
      })
    }

    if (
      !Array.isArray(question_ids) ||
      question_ids.length !== 5 ||
      !question_ids.every(id => Number.isInteger(Number(id)) && Number(id) > 0) ||
      new Set(question_ids.map(Number)).size !== 5
    ) {
      return res.status(400).json({
        success: false,
        message: 'Ou dwe chwazi egzakteman 5 kesyon diferan.'
      })
    }

    if (
      typeof question_speciale !== 'string' ||
      !question_speciale.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Kesyon espesyal la obligatwa.'
      })
    }

    await client.query('BEGIN')

    // Verifye pwopriyetè evènman an oswa admin
    const eventResult = await client.query(
      `
      SELECT e.id, e.organisateur_id, u.role
      FROM public.evenements e
      JOIN public.users u ON u.id = $2
      WHERE e.id = $1
      FOR UPDATE
      `,
      [evenementId, userId]
    )

    if (eventResult.rows.length === 0) {
      await client.query('ROLLBACK')

      return res.status(404).json({
        success: false,
        message: 'Événement introuvable.'
      })
    }

    const event = eventResult.rows[0]

    const allowed =
      event.role === 'admin' ||
      String(event.organisateur_id) === String(userId)

    if (!allowed) {
      await client.query('ROLLBACK')

      return res.status(403).json({
        success: false,
        message: 'Ou pa gen dwa konfigire evènman sa a.'
      })
    }

    // Verifye si kesyon yo egziste epi yo aktif
    const questionsResult = await client.query(
      `
      SELECT id
      FROM public.questions_evenements
      WHERE id = ANY($1::int[])
      AND actif = TRUE
      `,
      [question_ids.map(Number)]
    )

    if (questionsResult.rows.length !== 5) {
      await client.query('ROLLBACK')

      return res.status(400).json({
        success: false,
        message: 'Gen kesyon ki pa egziste oswa ki pa aktif.'
      })
    }

    // Pa pèmèt chanje kesyon yo apre premye repons
    const answersResult = await client.query(
      `
      SELECT COUNT(*) AS total
      FROM public.reponses_evenements
      WHERE evenement_id = $1
      `,
      [evenementId]
    )

    if (Number(answersResult.rows[0].total) > 0) {
      await client.query('ROLLBACK')

      return res.status(409).json({
        success: false,
        message: 'Kesyon yo pa kapab chanje paske patisipan deja reponn.'
      })
    }

    // Retire ansyen konfigirasyon an
    await client.query(
      `
      DELETE FROM public.evenements_questions
      WHERE evenement_id = $1
      `,
      [evenementId]
    )

    await client.query(
      `
      DELETE FROM public.questions_speciales_evenements
      WHERE evenement_id = $1
      `,
      [evenementId]
    )

    // Anrejistre 5 kesyon yo nan lòd yo
    for (let i = 0; i < question_ids.length; i++) {
      await client.query(
        `
        INSERT INTO public.evenements_questions (
          evenement_id,
          question_id,
          ordre
        )
        VALUES ($1, $2, $3)
        `,
        [evenementId, Number(question_ids[i]), i + 1]
      )
    }

    // Anrejistre kesyon espesyal la
    await client.query(
      `
      INSERT INTO public.questions_speciales_evenements (
        evenement_id,
        question
      )
      VALUES ($1, $2)
      `,
      [evenementId, question_speciale.trim()]
    )

    await client.query('COMMIT')

    return res.status(201).json({
      success: true,
      message: 'Kesyon evènman an konfigire avèk siksè.'
    })
  } catch (error) {
    await client.query('ROLLBACK')

    console.error('Erreur configuration questions événement:', error)

    return res.status(500).json({
      success: false,
      message: 'Impossible de configurer les questions.'
    })
  } finally {
    client.release()
  }

  }

// GET: Chaje kesyon yon evènman pou patisipan
export async function getQuestionsEvenement(req, res) {
  try {
    const evenementId = Number(req.params.evenementId)

    if (!Number.isInteger(evenementId) || evenementId <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Événement invalide.'
      })
    }

    const eventResult = await pool.query(
      `SELECT id, nom, image_url, description
       FROM public.evenements
       WHERE id = $1 AND statut = 'publie'`,
      [evenementId]
    )

    if (eventResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Événement introuvable ou indisponible.'
      })
    }

    const questionsResult = await pool.query(
      `SELECT eq.id AS evenement_question_id, eq.ordre, q.question
       FROM public.evenements_questions eq
       JOIN public.questions_evenements q ON q.id = eq.question_id
       WHERE eq.evenement_id = $1
       ORDER BY eq.ordre ASC`,
      [evenementId]
    )

    const specialResult = await pool.query(
      `SELECT id, question
       FROM public.questions_speciales_evenements
       WHERE evenement_id = $1`,
      [evenementId]
    )

    if (
      questionsResult.rows.length !== 5 ||
      specialResult.rows.length !== 1
    ) {
      return res.status(409).json({
        success: false,
        message: 'Kesyon evènman sa a poko konfigire nèt.'
      })
    }

    return res.json({
      success: true,
      evenement: eventResult.rows[0],
      questions: questionsResult.rows,
      question_speciale: specialResult.rows[0]
    })
  } catch (error) {
    console.error('Erreur chargement questions événement:', error)

    return res.status(500).json({
      success: false,
      message: 'Impossible de charger les questions.'
    })
  }
}
