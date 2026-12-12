import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Evenements.css'

const API_URL = 'https://voxstar.onrender.com/api'

function Evenements() {
  const navigate = useNavigate()

  const [evenements, setEvenements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [participating, setParticipating] = useState(null)
  const [messages, setMessages] = useState({})

  useEffect(() => {
    loadEvenements()
  }, [])

  async function loadEvenements() {
    try {
      const response = await fetch(`${API_URL}/evenements`)
      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error('Impossible de charger les événements.')
      }

      const publies = (data.evenements || []).filter(
        event => event.statut === 'publie'
      )

      setEvenements(publies)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function participer(event) {
    const token = localStorage.getItem('voxstar_token')

    if (!token) {
      navigate('/connexion', {
        state: { from: '/evenements' }
      })
      return
    }

    setParticipating(event.id)
    setMessages(prev => ({ ...prev, [event.id]: '' }))

    try {
      const response = await fetch(
        `${API_URL}/evenements/${event.id}/inscrire`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok || data.success === false) {
        throw new Error(data.message || 'Inscription impossible.')
      }

      setMessages(prev => ({
        ...prev,
        [event.id]: data.message || 'Inscription réussie !'
      }))

      await loadEvenements()
    } catch (err) {
      setMessages(prev => ({
        ...prev,
        [event.id]: err.message
      }))
    } finally {
      setParticipating(null)
    }
  }

  function formatDate(date) {
    if (!date) return 'Date non précisée'

    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="events-loading">
        <div className="events-spinner"></div>
        <p>Chargement des événements...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="events-empty">
        <p>{error}</p>
        <button onClick={loadEvenements}>Réessayer</button>
      </div>
    )
  }

  if (evenements.length === 0) {
    return (
      <div className="events-empty">
        <h2>Aucun événement disponible</h2>
        <p>Les nouveaux événements apparaîtront ici.</p>
      </div>
    )
  }

  return (
    <main className="events-page">
      <div className="events-feed">
        {evenements.map(event => (
          <section className="event-slide" key={event.id}>
            <img
              className="event-background"
              src={event.image_url}
              alt={event.nom}
            />

            <div className="event-overlay"></div>

            <div className="event-content">
              <div className="event-top">
                <span className="event-category">
                  {event.categorie_nom || 'Loisirs'}
                </span>

                <span className="event-participants">
                  👥 {event.nombre_inscrits || 0} participants
                </span>
              </div>

              <div className="event-information">
                <p className="event-organizer">
                  Organisé par {event.organisateur_nom || 'Organisateur'}
                </p>

                <h2>{event.nom}</h2>

                {event.description && (
                  <p className="event-description">
                    {event.description}
                  </p>
                )}

                {event.localisation && (
                  <p className="event-location">
                    📍 {event.localisation}
                  </p>
                )}

                <p className="event-date">
                  📅 Fin : {formatDate(event.date_fin)}
                </p>

                <button
                  className="event-participate"
                  onClick={() => participer(event)}
                  disabled={participating === event.id}
                >
                  {participating === event.id
                    ? 'Chargement...'
                    : 'PARTICIPER'}
                </button>

                {messages[event.id] && (
                  <p className="event-message">
                    {messages[event.id]}
                  </p>
                )}
              </div>
            </div>
          </section>
        ))}
      </div>
    </main>
  )
}

export default Evenements
