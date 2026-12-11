import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'

import './Navbar.css'

function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false)

  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 5)
    }

    window.addEventListener('scroll', handleScroll)
    handleScroll()

    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  const handleBack = () => {
    const currentPath = location.pathname

    if (currentPath === '/') return

    if (currentPath === '/profile') {
      navigate('/', { replace: true })
      return
    }

    if (window.history.length <= 1) {
      navigate('/', { replace: true })
      return
    }

    navigate(-1)
  }

  return (
    <div className="navbar-slot">
      <nav
        className={`navbar ${
          isScrolled ? 'navbar-scrolled' : ''
        }`}
      >
        <div className="navbar-christmas-lights">
          <span>●</span>
          <span>●</span>
          <span>●</span>
          <span>●</span>
          <span>●</span>
          <span>●</span>
          <span>●</span>
        </div>

        <div className="navbar-container">

          <button
            type="button"
            className="navbar-back"
            onClick={handleBack}
            aria-label="Retour"
          >
            <ArrowLeft size={22} strokeWidth={2.5} />
          </button>

          <div className="navbar-logo">
            <span className="navbar-logo-star">✦</span>
            VOXSTAR
          </div>

        </div>
      </nav>
    </div>
  )
}

export default Navbar
