import { useNavigate } from 'react-router-dom'
import { X, ScrollText, Phone } from 'lucide-react'
import './Menu.css'

function PublicMenu({ onClose }) {
  const navigate = useNavigate()

  const openPage = (path) => {
    onClose()
    navigate(path)
  }

  return (
    <aside className="menu-panel open">

      <div className="menu-header">
        <img
          src="/Start.png"
          alt="VoxStar"
          className="menu-logo"
        />

        <button
          className="menu-close"
          onClick={onClose}
          aria-label="Fermer le menu"
        >
          <X size={23} />
        </button>
      </div>

      <nav className="menu-content">

        <button onClick={() => openPage('/reglement')}>
          <ScrollText size={23} />
          <span>Règlement du concours</span>
        </button>

        <button onClick={() => openPage('/contact')}>
          <Phone size={23} />
          <span>Contact</span>
        </button>

      </nav>
    </aside>
  )
}

export default PublicMenu
