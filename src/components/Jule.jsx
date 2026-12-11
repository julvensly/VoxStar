import { useLocation, useNavigate } from 'react-router-dom'

import {
  House,
  CalendarDays,
  Menu as MenuIcon,
  UserRound
} from 'lucide-react'

import './Jule.css'

function Jule() {
  const location = useLocation()
  const navigate = useNavigate()

  const openPage = (path) => {
    navigate(path)
  }

  const openProfile = () => {
    const token = localStorage.getItem('voxstar_token')

    if (token) {
      navigate('/profile')
    } else {
      navigate('/mon-compte')
    }
  }

  return (
    <div className="julefoot">
      <div className="jules">

        <button
          type="button"
          className={`jule-item ${location.pathname === '/menu' ? 'active' : ''}`}
          onClick={() => openPage('/menu')}
        >
          <MenuIcon size={21} />
          <span>Menu</span>
        </button>

        <button
          type="button"
          className={`jule-item ${location.pathname === '/' ? 'active' : ''}`}
          onClick={() => openPage('/')}
        >
          <House size={21} />
          <span>Home</span>
        </button>

        <button
          type="button"
          className={`jule-item ${location.pathname.startsWith('/evenements') ? 'active' : ''}`}
          onClick={() => openPage('/evenements')}
        >
          <CalendarDays size={21} />
          <span>Événements</span>
        </button>

        <button
          type="button"
          className={`jule-item ${
            location.pathname === '/profile' ||
            location.pathname === '/mon-compte' ||
            location.pathname.startsWith('/parametres')
              ? 'active'
              : ''
          }`}
          onClick={openProfile}
        >
          <UserRound size={21} />
          <span>Profile</span>
        </button>

      </div>
    </div>
  )
}

export default Jule
