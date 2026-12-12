import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PlusCircle, Users, MapPin } from 'lucide-react'
import './Evenements.css'

const API_URL = 'https://voxstar.onrender.com/api'

function Evenements() {
  const navigate = useNavigate()

  const [evenements, setEvenements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  function participer(event) {
    const token = localStorage.getItem('voxstar_token')

    if (!token) {
      navigate('/connexion', {
        state: {
          from: `/repondre-evenement/${event.id}`
        }
      })
      return
    }

    navigate(`/repondre-evenement/${event.id}`)
  }

  function creerEvenement() {
    const token = localStorage.getItem('voxstar_token')

    if (!token) {
      navigate('/connexion', {
        state: { from: '/creer-evenement' }
      })
      return
    }

    navigate('/creer-evenement')
  }

  return (
    <main className="events-page">

      <header style={{
        width: '100%',
        maxWidth: '700px',
        margin: '0 auto 22px',
        padding: '0 15px',
        boxSizing: 'border-box',
        display: 'flex',
        justifyContent: 'flex-end'
      }}>
        <button
          onClick={creerEvenement}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '9px',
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
      </header>

      {loading ? (
        <div className="events-loading">
          <div className="events-spinner"></div>
          <p>Chargement des événements...</p>
        </div>
      ) : error ? (
        <div className="events-empty">
          <p>{error}</p>
          <button onClick={loadEvenements}>Réessayer</button>
        </div>
      ) : evenements.length === 0 ? (
        <div className="events-empty">
          <h2>Aucun événement disponible</h2>
          <p>Les nouveaux événements apparaîtront ici.</p>
        </div>
      ) : (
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
                    <Users size={16} />
                    {event.nombre_inscrits || 0} participants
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
                      <MapPin size={16} />
                      {event.localisation}
                    </p>
                  )}

                  <button
                    className="event-participate"
                    onClick={() => participer(event)}
                  >
                    PARTICIPER
                  </button>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

    </main>
  )
}

export default Evenements
