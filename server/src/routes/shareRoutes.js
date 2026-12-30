
import express from 'express'
import pool from '../config/database.js'

const router = express.Router()

const FRONTEND_URL = 'https://vox-star.vercel.app'
const BACKEND_URL = 'https://voxstar.onrender.com'

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char])
}

function getImageUrl(photoUrl) {
  if (!photoUrl) return ''

  try {
    return new URL(photoUrl, BACKEND_URL).href
  } catch {
    return ''
  }
}

function createSharePage({
  title,
  description,
  image,
  shareUrl,
  destinationUrl,
  imageAlt
}) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="VoxStar">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(image)}">
  <meta property="og:image:secure_url" content="${escapeHtml(image)}">
  <meta property="og:image:alt" content="${escapeHtml(imageAlt)}">
  <meta property="og:url" content="${escapeHtml(shareUrl)}">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(image)}">

  <meta http-equiv="refresh" content="0;url=${escapeHtml(destinationUrl)}">

  <script>
    window.location.replace(${JSON.stringify(destinationUrl)})
  </script>
</head>
<body>
  <p>Redirection vers VoxStar...</p>
  <a href="${escapeHtml(destinationUrl)}">
    Accéder à VoxStar
  </a>
</body>
</html>`
}

// PARTAGER UN CONCOURS
router.get('/concours/:id', async (req, res) => {
  try {
    const id = Number(req.params.id)

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).send('Identifiant concours invalide.')
    }

    const result = await pool.query(
      `SELECT id, name, photo_url, status
       FROM public.concours
       WHERE id = $1`,
      [id]
    )

    if (!result.rows.length) {
      return res.status(404).send('Concours introuvable.')
    }

    const concours = result.rows[0]

    const candidateId = Number(req.query.candidate)

    const validCandidateId =
      Number.isSafeInteger(candidateId) && candidateId > 0

    const shareUrl =
      `${BACKEND_URL}/share/concours/${id}` +
      (validCandidateId ? `?candidate=${candidateId}` : '')

    const destinationUrl =
      `${FRONTEND_URL}/vote/${id}` +
      (validCandidateId ? `#candidate-${candidateId}` : '')

    const html = createSharePage({
      title: `Concours ${concours.name} | VoxStar`,
      description: `Découvrez le concours ${concours.name} sur VoxStar et participez au vote.`,
      image: getImageUrl(concours.photo_url),
      imageAlt: concours.name,
      shareUrl,
      destinationUrl
    })

    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300')
    return res.type('html').send(html)

  } catch (error) {
    console.error('Share concours error:', error)
    return res.status(500).send('Erreur lors du partage du concours.')
  }
})

// PARTAGER UN CANDIDAT
router.get('/candidate/:id', async (req, res) => {
  try {
    const candidateId = Number(req.params.id)

    if (!Number.isSafeInteger(candidateId) || candidateId <= 0) {
      return res.status(400).send('Identifiant candidat invalide.')
    }

    const result = await pool.query(
      `
      SELECT
        c.id,
        c.concours_id,
        c.photo_url,
        u.full_name,
        co.name AS concours_name
      FROM public.candidats c
      INNER JOIN public.users u
        ON u.id = c.user_id
      INNER JOIN public.concours co
        ON co.id = c.concours_id
      WHERE c.id = $1
      `,
      [candidateId]
    )

    if (!result.rows.length) {
      return res.status(404).send('Candidat introuvable.')
    }

    const candidate = result.rows[0]

    const shareUrl =
      `${BACKEND_URL}/share/candidate/${candidate.id}`

    const destinationUrl =
      `${FRONTEND_URL}/vote/${candidate.concours_id}` +
      `#candidate-${candidate.id}`

    const html = createSharePage({
      title: `${candidate.full_name} | VoxStar`,
      description:
        `Découvrez ${candidate.full_name} dans le concours ${candidate.concours_name} sur VoxStar et soutenez sa participation.`,
      image: getImageUrl(candidate.photo_url),
      imageAlt: candidate.full_name,
      shareUrl,
      destinationUrl
    })

    res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=300')
    return res.type('html').send(html)

  } catch (error) {
    console.error('Share candidate error:', error)
    return res.status(500).send('Erreur lors du partage du candidat.')
  }
})

export default router
