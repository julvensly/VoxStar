import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './TestPopup.css'

export default function TestPopup() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const alreadyShown = sessionStorage.getItem('voxstar_christmas_popup')

    if (!alreadyShown) {
      setVisible(true)
      sessionStorage.setItem('voxstar_christmas_popup', 'true')
    }
  }, [])

  const closePopup = () => {
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div className="test-popup-overlay">
      <div
        className="test-popup"
        role="dialog"
        aria-modal="true"
        aria-labelledby="test-popup-title"
      >
        <div className="christmas-decoration">
          <span>❄</span>
          <span>❄</span>
        </div>

        <button
          className="test-popup-close"
          onClick={closePopup}
          aria-label="Fermer"
        >
          ×
        </button>

        <div className="test-popup-content">

          <span className="test-popup-label">
             VOXSTAR CHRISTMAS EDITION 
          </span>

          <h2 id="test-popup-title">
            JOYEUSES FÊTES !
          </h2>

          <div className="christmas-divider">
            ✦ ❄ ✦
          </div>

          <p>
            Nous préparons le lancement officiel de VoxStar,
            une plateforme dédiée aux concours de beauté.
          </p>

          <div className="test-popup-date">
             Lancement officiel prévu pour 2027
          </div>

          <p>
            En attendant, vous pouvez participer à nos
            concours tests.
          </p>

          <h3>COMMENT PARTICIPER ?</h3>

          <div className="test-popup-step">
            <strong>1. Créez un compte</strong>
            <p>
              Lors de votre inscription, choisissez le statut
              <strong> Candidat.</strong>
            </p>
          </div>

          <div className="test-popup-step">
            <strong>2. Accédez aux concours</strong>
            <p>
              Après la création de votre compte, connectez-vous
              puis rendez-vous dans :
            </p>
            <div className="test-popup-path">
              Menu → Concours → Inscrits
            </div>
          </div>

          <div className="test-popup-step">
            <strong>3. Choisissez une photo</strong>
            <p>
              Sélectionnez une photo pour participer
              à notre concours test.
            </p>
          </div>

          <Link
            to="/inscription-candidat"
            className="test-popup-button"
            onClick={closePopup}
          >
            PARTICIPER AUX CONCOURS TESTS 
          </Link>

          <p className="test-popup-thanks">
            Joyeuses fêtes et merci d'avoir choisi VoxStar !
          </p>

        </div>

        <div className="christmas-bottom">
           JOYEUX NOËL • VOXSTAR 2026 
        </div>

      </div>
    </div>
  )
}
