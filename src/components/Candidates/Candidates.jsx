import { useEffect, useState } from 'react'
import { voteCandidate } from '../../services/api.js'
import './Candidates.css'
import { useNavigate } from 'react-router-dom'
  
const API_URL = 'https://voxstar.onrender.com'
const SERVEUR_URL = 'https://voxstar.onrender.com'

function Candidates() {
  
  const navigate = useNavigate()
  const [candidates, setCandidates] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadCandidates = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await fetch(
          `${API_URL}/api/candidates`
        )

        if (!response.ok) {
          throw new Error(
            'Erreur lors du chargement des candidats'
          )
        }

        const data = await response.json()

        if (!data.success) {
          throw new Error(
            data.message ||
            'Impossible de charger les candidats'
          )
        }

        setCandidates(data.candidates || [])
      } catch (error) {
        console.error(
          'Candidates error:',
          error
        )

        setError(
          error.message ||
          'Impossible de charger les candidats'
        )
      } finally {
        setLoading(false)
      }
    }

    loadCandidates()
  }, [])

  const filteredCandidates = candidates.filter(
    (candidate) => {
      const name =
        candidate.full_name?.toLowerCase() || ''

      const className =
        candidate.class_name?.toLowerCase() || ''

      const searchValue =
        search.trim().toLowerCase()

      return (
        name.includes(searchValue) ||
        className.includes(searchValue)
      )
    }
  )

  const handleVote = async (candidateId) => {
    try {
      const result = await voteCandidate(candidateId)

      setCandidates((currentCandidates) =>
        currentCandidates.map((candidate) =>
          candidate.id === candidateId
            ? { ...candidate, total_votes: result.vote.total_votes }
            : candidate
        )
      )

      window.alert(result.message || "Vote enregistré avec succès")
    } catch (error) {
      console.error("Vote error:", error)
      window.alert(error.message || "Erreur lors du vote")
    }
  }
const shareCandidate = async (candidateId, candidateName) => {
    const url = "https://voxstar.onrender.com/share/candidate/" + candidateId

    try {
      if (navigator.share) {
        await navigator.share({
          title: candidateName,
          text: `Découvrez ${candidateName} sur VoxStar.`,
          url
        })
      } else {
        await navigator.clipboard.writeText(url)
        window.alert("Lien du candidat copié avec succès!")
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        window.alert("Impossible de partager ce candidat.")
      }
    }
  }
  if (loading) {
    return (
      <section className="candidates">
        <div className="candidates-header">
          <p>VOXSTAR</p>
          <h2>Nos candidats</h2>
        </div>

        <div className="candidates-search">
          <input
            type="search"
            placeholder="Rechercher un candidat..."
            disabled
          />
        </div>

        <div className="candidates-slider">
          <div className="candidate-card">
            <div className="candidate-photo">
              <span>...</span>
            </div>

            <div className="candidate-info">
              <h3>Chargement...</h3>
              <p>Chargement des candidats...</p>
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="candidates">
        <div className="candidates-header">
          <p>VOXSTAR</p>
          <h2>Nos candidats</h2>
        </div>

        <div className="candidate-card">
          <div className="candidate-info">
            <h3>Erreur</h3>
            <p>{error}</p>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="candidates">
      <div className="candidates-header">
        <p>VOXSTAR</p>
        <h2>Nos candidats</h2>
      </div>

      <div className="candidates-search">
        <input
          type="search"
          placeholder="Rechercher un candidat..."
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />
      </div>

      {filteredCandidates.length === 0 ? (
        <div className="candidate-card">
          <div className="candidate-info">
            <h3>Aucun candidat</h3>

            <p>
              Aucun candidat ne correspond à
              votre recherche.
            </p>
          </div>
        </div>
      ) : (
        <div className="candidates-slider">
          {filteredCandidates.map(
            (candidate, index) => (
              <div
                className="candidate-card"
                id={`candidate-${candidate.id}`}
                key={candidate.id}
              >
                <div className="candidate-photo">
                  <span>
                    #{index + 1}
                  </span>

                  {candidate.photo_url && (
                    <img
                      src={candidate.photo_url.startsWith('http') ? candidate.photo_url : `${API_URL.replace('/api', '')}${candidate.photo_url}`}
                      alt={candidate.full_name}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover'
                      }}
                    />
                  )}
                </div>

                <div className="candidate-info">
                  <h3>
                    {candidate.full_name}
                  </h3>

                  <p>
                    {candidate.total_votes} votes
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      handleVote(candidate.id)
                    }
                  >
                    Voter
                  </button>
               <button
                    type="button"
                    className="concours-share-button"
                    onClick={() => shareCandidate(Candidate.id, candidate.full_name)}
                  >
                    PARTAGER
                  </button>
                
                </div>
              </div>
            )
          )}
        </div>
      )}
    </section>
  )
}

export default Candidates
