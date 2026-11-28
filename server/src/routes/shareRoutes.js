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

    if (result.rows.length === 0) {
      return res.status(404).send('Concours introuvable.')
    }

    const concours = result.rows[0]

    const title = `Concours ${concours.name} | VoxStar`
    const description = `Découvrez le concours ${concours.name} sur VoxStar et participez au vote.`
    const image = concours.photo_url
    const candidateId = Number(req.query.candidate)
    const validCandidateId = Number.isSafeInteger(candidateId) && candidateId > 0
    const shareUrl = `${BACKEND_URL}/share/concours/${id}` + (validCandidateId ? `?candidate=${candidateId}` : "")
    const voteUrl = `${FRONTEND_URL}/vote/${id}` + (validCandidateId ? `#candidate-${candidateId}` : "")

    const html = `<!DOCTYPE html>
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
  <meta property="og:image:alt" content="${escapeHtml(concours.name)}">
  <meta property="og:url" content="${escapeHtml(shareUrl)}">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(image)}">

  <meta http-equiv="refresh" content="0;url=${escapeHtml(voteUrl)}">
  <script>
    window.location.replace(${JSON.stringify(voteUrl)})
  </script>
</head>
<body>
  <p>Redirection vers VoxStar...</p>
  <a href="${escapeHtml(voteUrl)}">Accéder au concours</a>
</body>
</html>`

    res.setHeader(
      'Cache-Control',
      'public, max-age=300, s-maxage=300'
    )

    res.type('html').send(html)

  } catch (error) {
    console.error('Share concours error:', error)
    res.status(500).send('Erreur lors du partage du concours.')
  }
})

export default router
