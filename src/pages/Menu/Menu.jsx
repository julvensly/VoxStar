import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Menu.css'

import PublicMenu from './PublicMenu'
import VoteurMenu from './VoteurMenu'
import CandidatMenu from './CandidatMenu'
import AdminMenu from './AdminMenu'

const API_URL = 'https://voxstar.onrender.com/api'

function Menu() {
  const [menuType, setMenuType] = useState('public')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const loadMenu = async () => {
      try {
        const token = localStorage.getItem('voxstar_token')

        if (!token) {
          setMenuType('public')
          return
        }

        const response = await fetch(`${API_URL}/menu`, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json'
          },
          cache: 'no-store'
        })

        if (response.status === 401) {
          localStorage.removeItem('voxstar_token')
          localStorage.removeItem('voxstar_user')
          setMenuType('public')
          return
        }

        if (!response.ok) {
          throw new Error(`Erreur HTTP ${response.status}`)
        }

        const data = await response.json()

        if (!data.success) {
          throw new Error(data.message || 'Menu indisponible')
        }

        const type = data.menu

        if (['public', 'voteur', 'candidat', 'admin'].includes(type)) {
          setMenuType(type)
        } else {
          setMenuType('public')
        }

        if (data.user) {
          localStorage.setItem('voxstar_user', JSON.stringify(data.user))
        }

      } catch (error) {
        console.error('Erreur chargement menu:', error)
        setMenuType('public')
      } finally {
        setLoading(false)
      }
    }

    loadMenu()
  }, [])

  const goBack = () => navigate(-1)

  if (loading) {
    return (
      <main className="menu-page">
        <div className="menu-panel open">
          <div className="menu-header">
            <img src="/Start.png" alt="VoxStar" className="menu-logo" />
          </div>
          <div className="menu-content">
            <p>Chargement...</p>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="menu-page">
      {menuType === 'public' && <PublicMenu onClose={goBack} />}
      {menuType === 'voteur' && <VoteurMenu onClose={goBack} />}
      {menuType === 'candidat' && <CandidatMenu onClose={goBack} />}
      {menuType === 'admin' && <AdminMenu onClose={goBack} />}
    </main>
  )
}

export default Menu
