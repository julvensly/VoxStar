import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { voteCandidate } from '../../services/api.js'
import './VoteConcours.css'

const API_URL = 'https://voxstar.onrender.com/api'
const SERVER_URL = 'https://voxstar.onrender.com'

export default function VoteConcours() {
  const { concoursId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  const [concours, setConcours] = useState(null)
  const [candidates, setCandidates] = useState([])
  const [phase, setPhase] = useState(null)
  const [canVote, setCanVote] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [votingId, setVotingId] = useState(null)

  useEffect(() => {
    let cancelled = false

    const loadData = async () => {
      try {
        setLoading(true)
        setError('')

        const [concoursResponse, candidatesResponse] = await Promise.all([
          fetch(`${API_URL}/concours/${concoursId}`),
          fetch(`${API_URL}/candidates?concours_id=${concoursId}`)
        ])

        const concoursData = await concoursResponse.json()
        const candidatesData = await candidatesResponse.json()

        if (!concoursResponse.ok || !concoursData.success) {
          throw new Error(concoursData.message || 'Concours introuvable')
        }

        if (!candidatesResponse.ok || !candidatesData.success) {
          throw new Error(candidatesData.message || 'Erreur lors du chargement des candidats')
        }

        if (cancelled) return

        setConcours(concoursData.concours)
        setCandidates(candidatesData.candidates || [])
        setPhase(candidatesData.phase)
        setCanVote(Boolean(candidatesData.canVote))
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Impossible de charger ce concours')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadData()

    return () => {
      cancelled = true
    }
  }, [concoursId])

  const handleVote = async (candidateId) => {
    const token = localStorage.getItem('voxstar_token')

    if (!token) {
      navigate('/connexion', {
        state: { from: location.pathname }
      })
      return
    }

    if (!canVote) {
      window.alert('Le vote n’est pas ouvert pour ce concours.')
      return
    }

    try {
      setVotingId(candidateId)

      const result = await voteCandidate(candidateId)

      setCandidates((current) =>
        current.map((candidate) =>
          candidate.id === candidateId
            ? {
                ...candidate,
                total_votes: result.vote.total_votes
              }
            : candidate
        )
      )

      window.alert(result.message || 'Vote enregistré avec succès')
    } catch (err) {
      window.alert(err.message || 'Erreur lors du vote')
    } finally {
      setVotingId(null)
    }
  }

  const shareLink = async (candidateId = null) => {
    const url = `https://voxstar.onrender.com/share/concours/${concoursId}${
      candidateId ? `?candidate=${candidateId}` : ''
    }`

    try {
      if (navigator.share) {
        await navigator.share({
          title: concours?.name || 'Concours VoxStar',
          text: candidateId
            ? 'Découvrez ce candidat et votez sur VoxStar.'
            : 'Découvrez ce concours et votez sur VoxStar.',
          url
        })
      } else {
        await navigator.clipboard.writeText(url)
        window.alert('Lien copié avec succès !')
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        window.alert('Impossible de partager ce lien.')
      }
    }
  }

  const getPhaseLabel = () => {
    if (phase === 'finished') return 'Concours terminé'
    if (phase === 'registration') return 'Inscription'
    if (phase === 'round_1') return 'Premier tour'
    if (phase === 'round_2') return 'Deuxième tour'
    if (phase === 'round_3') return 'Troisième tour'
    return 'Phase du concours'
  }

  const imageUrl = concours?.photo_url
    ? concours.photo_url.startsWith('http')
      ? concours.photo_url
      : `${SERVER_URL}${concours.photo_url}`
    : null

  if (loading) {
    return (
      <main className="vote-concours">
        <div className="vote-message">Chargement du concours...</div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="vote-concours">
        <div className="vote-message vote-error">
          <h2>Une erreur est survenue</h2>
          <p>{error}</p>
          <button onClick={() => window.location.reload()}>
            Réessayer
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="vote-concours">
      <header className="vote-header">
        {imageUrl && (
          <img
            src={imageUrl}
            alt={`Affiche ${concours.name}`}
            className="vote-poster"
          />
        )}

     <p>VOXSTAR • CONCOURS</p>
        <h1>{concours.name}</h1>

        <span className="vote-phase">
          {getPhaseLabel()}
        </span>

        <button
          type="button"
          className="vote-share-main"
          onClick={() => shareLink()}
        >
          Partager ce concours
        </button>
      </header>

      <section className="vote-candidates">
        <div className="vote-section-heading">
          <h2>Les candidats</h2>
          <span>{candidates.length} candidat(s)</span>
        </div>

        {!canVote && concours.status === 'active' && (
          <p className="vote-notice">
            Le vote n’est pas ouvert actuellement.
          </p>
        )}

        {candidates.length === 0 ? (
          <div className="vote-message">
            Aucun candidat disponible pour ce concours.
          </div>
        ) : (
          <div className="vote-grid">
            {candidates.map((candidate, index) => {
              const photoUrl = candidate.photo_url
                ? candidate.photo_url.startsWith('http')
                  ? candidate.photo_url
                  : `${SERVER_URL}${candidate.photo_url}`
                : null

              return (
                <article
                  className="vote-candidate-card"
                  id={`candidate-${candidate.id}`}
                  key={candidate.id}
                >
                  <div className="vote-candidate-photo">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt={candidate.full_name}
                      />
                    ) : (
                      <span>VOXSTAR</span>
                    )}

                    <span className="vote-candidate-number">
                      #{index + 1}
                    </span>
                  </div>

                  <div className="vote-candidate-info">
                    <h3>{candidate.full_name}</h3>

                    <p>
                      {candidate.total_votes || 0} votes
                    </p>

                    <button
                      type="button"
                      className="vote-button"
                      disabled={!canVote || votingId !== null}
                      onClick={() => handleVote(candidate.id)}
                    >
                      {votingId === candidate.id
                        ? 'Vote en cours...'
                        : 'Voter'}
                    </button>

                    <button
                      type="button"
                      className="vote-share-candidate"
                      onClick={() => shareLink(candidate.id)}
                    >
                      Partager ce candidat
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}
