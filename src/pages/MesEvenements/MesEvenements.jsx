import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  PlusCircle,
  Users,
  ArrowLeft,
  CalendarDays
} from 'lucide-react'
import './MesEvenements.css'

const API_URL = 'https://voxstar.onrender.com/api'

function MesEvenements() {
  const navigate = useNavigate()

  const [evenements, setEvenements] = useState([])
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [participants, setParticipants] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingParticipants, setLoadingParticipants] = useState(false)
  const [error, setError] = useState('')

  const token = localStorage.getItem('voxstar_token')

  useEffect(() => {
    loadMyEvents()
  }, [])

  async function loadMyEvents() {
    try {
      const savedUser = localStorage.getItem('voxstar_user')

      if (!token || !savedUser) {
        navigate('/connexion')
        return
      }

      const user = JSON.parse(savedUser)
      const userId = user.id || user.user_id || user.userId

      if (!userId) {
        throw new Error('Impossible d’identifier votre compte.')
      }

      const response = await fetch(`${API_URL}/evenements`)
      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error('Impossible de charger vos événements.')
      }

      const mine = (data.evenements || []).filter(
        event => String(event.organisateur_id) === String(userId)
      )

      setEvenements(mine)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function showParticipants(event) {
    setSelectedEvent(event)
    setParticipants([])
    setLoadingParticipants(true)
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/evenements/${event.id}/inscrits`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json'
          }
        }
      )

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || 'Impossible de charger les participants.'
        )
      }

      setParticipants(data.inscrits || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoadingParticipants(false)
    }
  }

  function creerEvenement() {
    navigate('/creer-evenement')
  }

  function formatDate(date) {
    if (!date) return 'Non précisée'

    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="my-events-loading">
        <div className="my-events-spinner"></div>
        <p>Chargement de vos événements...</p>
      </div>
    )
  }

  return (
    <main className="my-events-page">

      <header className="my-events-header">

        {selectedEvent && (
          <button
            className="my-events-back"
            onClick={() => {
              setSelectedEvent(null)
              setParticipants([])
              setError('')
            }}
          >
            <ArrowLeft size={17} />
            Retour
          </button>
        )}

        <h1>
          {selectedEvent ? 'Participants' : 'Mes événements'}
        </h1>

        <p>
          {selectedEvent
            ? selectedEvent.nom
            : 'Gérez les événements que vous avez créés.'}
        </p>

        {!selectedEvent && (
          <button
            onClick={creerEvenement}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '9px',
              marginTop: '18px',
              padding: '12px 18px',
              border: 'none',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #f0d36b, #b58b20)',
              color: '#111',
              fontWeight: 'bold',
              fontSize: '14px',
              cursor: 'pointer'
            }}
          >
            <PlusCircle size={19} />
            Créer un événement
          </button>
        )}

      </header>

      {error && (
        <div className="my-events-error">
          {error}
        </div>
      )}

      {!selectedEvent && (
        <section className="my-events-list">

          {evenements.length === 0 ? (
            <div className="my-events-empty">
              <h2>Aucun événement</h2>
              <p>Vous n'avez pas encore créé d'événement.</p>
            </div>
          ) : (
            evenements.map(event => (
              <article className="my-event-card" key={event.id}>

                <img
                  src={event.image_url}
                  alt={event.nom}
                  className="my-event-image"
                />

                <div className="my-event-info">

                 <span className="my-event-status">
                    {event.statut === 'publie'
                      ? 'Publié'
                      : event.statut === 'brouillon'
                      ? 'Brouillon'
                      : event.statut}
                  </span>

                  <h2>{event.nom}</h2>

                  <p>
                    <Users size={16} style={{ verticalAlign: 'middle' }} />
                    {' '}{event.nombre_inscrits || 0} participants
                  </p>

                  <button
                    className="my-event-button"
                    onClick={() => showParticipants(event)}
                  >
                    VOIR LES PARTICIPANTS
                  </button>

                </div>

              </article>
            ))
          )}

        </section>
      )}

      {selectedEvent && (
        <section className="my-participants-section">

          <div className="my-participants-summary">
            <strong>{participants.length}</strong>
            <span>Participants inscrits</span>
          </div>

          <div className="my-ranking-notice">
            Le classement et les scores seront disponibles
            après l'activation du système de questions.
          </div>

          {loadingParticipants ? (
            <div className="my-events-loading">
              <div className="my-events-spinner"></div>
              <p>Chargement des participants...</p>
            </div>
          ) : participants.length === 0 ? (
            <div className="my-events-empty">
              <h2>Aucun participant</h2>
              <p>Les inscriptions apparaîtront ici.</p>
            </div>
          ) : (
            <div className="my-participants-list">
              {participants.map((participant, index) => (
                <article
                  className="my-participant-card"
                  key={participant.id}
                >
                  <div className="my-participant-number">
                    {index + 1}
                  </div>

                  <div className="my-participant-info">
                    <h3>{participant.full_name}</h3>
                    <p>
                      Inscrit le {formatDate(participant.created_at)}
                    </p>
                  </div>

                  <button
                    className="my-discuss-button"
                    disabled
                    title="Messagerie bientôt disponible"
                  >
                    Discuter
                  </button>
                </article>
              ))}
            </div>
          )}

        </section>
      )}

    </main>
  )
}

export default MesEvenements
