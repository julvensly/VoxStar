import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './CreerEvenement.css'

const API_URL = 'https://voxstar.onrender.com/api'

function CreerEvenement() {
  const navigate = useNavigate()
  const token = localStorage.getItem('voxstar_token')

  const [categories, setCategories] = useState([])
  const [categoriesEvenements, setCategoriesEvenements] = useState([])
  const [questions, setQuestions] = useState([])
  const [selectedQuestions, setSelectedQuestions] = useState([])

  const [nom, setNom] = useState('')
  const [description, setDescription] = useState('')
  const [localisation, setLocalisation] = useState('')
  const [categorieId, setCategorieId] = useState('')
  const [questionSpeciale, setQuestionSpeciale] = useState('')
  const [affiche, setAffiche] = useState(null)
  const [preview, setPreview] = useState('')

  const [categorieActive, setCategorieActive] = useState('')
  const [loadingQuestions, setLoadingQuestions] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (!token) {
      navigate('/connexion', {
        state: { from: '/creer-evenement' }
      })
      return
    }

    chargerDonnees()
  }, [])

  async function chargerDonnees() {
    try {
      const headers = {
        Authorization: `Bearer ${token}`
      }

      const [catResponse, eventResponse] = await Promise.all([
        fetch(`${API_URL}/questions-evenements/categories`, { headers }),
        fetch(`${API_URL}/evenements/categories`)
      ])

      const catData = await catResponse.json()
      const eventData = await eventResponse.json()

      if (!catResponse.ok || !catData.success) {
        throw new Error(catData.message || 'Impossible de charger les catégories de questions.')
      }

      if (!eventResponse.ok || !eventData.success) {
        throw new Error(eventData.message || 'Impossible de charger les catégories d’événements.')
      }

      setCategories(catData.categories || [])
      setCategoriesEvenements(eventData.categories || [])
    } catch (err) {
      setError(err.message)
    }
  }

  async function chargerQuestions(id) {
    setCategorieActive(String(id))
    setLoadingQuestions(true)
    setError('')

    try {
      const response = await fetch(
        `${API_URL}/questions-evenements/categories/${id}/questions`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Impossible de charger les questions.')
      }

      setQuestions(data.questions || [])
    } catch (err) {
      setError(err.message)
      setQuestions([])
    } finally {
      setLoadingQuestions(false)
    }
  }

  function choisirQuestion(question) {
    setError('')

    setSelectedQuestions(prev => {
      const existe = prev.some(q => q.id === question.id)

      if (existe) {
        return prev.filter(q => q.id !== question.id)
      }

      if (prev.length >= 5) {
        setError('Ou ka chwazi sèlman 5 kesyon.')
        return prev
      }

      return [...prev, question]
    })
  }

  function changerAffiche(event) {
    const file = event.target.files?.[0]

    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Afich la dwe nan fòma JPG, PNG oswa WEBP.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Afich la pa dwe depase 5 MB.')
      return
    }

    setAffiche(file)
    setPreview(URL.createObjectURL(file))
    setError('')
  }

  async function soumet(event) {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (!token) {
      navigate('/connexion')
      return
    }

    if (!affiche) {
      setError('Ou dwe mete afich evènman an.')
      return
    }

    if (!nom.trim()) {
      setError('Non evènman an obligatwa.')
      return
    }

    if (selectedQuestions.length !== 5) {
      setError('Ou dwe chwazi egzakteman 5 kesyon.')
      return
    }

    if (!questionSpeciale.trim()) {
      setError('Ou dwe ekri kesyon espesyal la.')
      return
    }

    setLoading(true)

    try {
      // 1. Kreye evènman an
      const formData = new FormData()
      formData.append('affiche', affiche)
      formData.append('nom', nom.trim())
      formData.append('description', description.trim())
      formData.append('localisation', localisation.trim())

      if (categorieId) {
        formData.append('categorie_id', categorieId)
      }

      const createResponse = await fetch(`${API_URL}/evenements`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      })

      const createData = await createResponse.json()

      if (!createResponse.ok || !createData.success || !createData.evenement?.id) {
        throw new Error(createData.message || 'Kreyasyon evènman an echwe.')
      }

      const evenementId = createData.evenement.id

      // 2. Konfigire 5 kesyon yo ak kesyon espesyal la
      const configResponse = await fetch(
        `${API_URL}/questions-evenements/evenements/${evenementId}/configurer`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            question_ids: selectedQuestions.map(q => q.id),
            question_speciale: questionSpeciale.trim()
          })
        }
      )

      const configData = await configResponse.json()

      if (!configResponse.ok || !configData.success) {
        throw new Error(
          `Evènman an kreye, men kesyon yo pa anrejistre. ID evènman an: ${evenementId}. ${configData.message || ''}`
        )
      }

      setSuccess('Evènman an ak tout kesyon yo kreye avèk siksè!')

      setTimeout(() => {
        navigate('/mes-evenements')
      }, 1800)

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="create-event-page">
      <form className="create-event-form" onSubmit={soumet}>
        <header className="create-event-header">
          <h1>Kreye yon evènman</h1>
          <p>Prepare evènman ou epi chwazi kesyon patisipan yo pral reponn.</p>
        </header>

        {error && <div className="create-event-error">{error}</div>}
        {success && <div className="create-event-success">{success}</div>}

        <section className="create-event-section">
          <h2>1. Enfòmasyon evènman an</h2>

          <label className="event-poster-upload">
            {preview ? (
              <img src={preview} alt="Afich evènman an" />
            ) : (
              <div>
                <span>＋</span>
                <strong>Ajoute afich evènman an</strong>
                <small>JPG, PNG oswa WEBP · 5 MB maksimòm</small>
              </div>
            )}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={changerAffiche}
              hidden
            />
          </label>

          <label>
            Non evènman an
            <input
              type="text"
              value={nom}
              onChange={e => setNom(e.target.value)}
              placeholder="Antre non evènman an"
              maxLength={150}
              required
            />
          </label>

          <label>
            Kategori evènman an
            <select
              value={categorieId}
              onChange={e => setCategorieId(e.target.value)}
            >
              <option value="">Chwazi yon kategori</option>
              {categoriesEvenements.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.nom}
                </option>
              ))}
            </select>
          </label>

          <label>
            Deskripsyon
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Prezante evènman an..."
              rows="4"
            />
          </label>
<label>
            Lokalizasyon (opsyonèl)
            <input
              type="text"
              value={localisation}
              onChange={e => setLocalisation(e.target.value)}
              placeholder="Kote evènman an ap fèt"
              maxLength={255}
            />
          </label>
        </section>

        <section className="create-event-section">
          <h2>2. Chwazi 5 kesyon yo</h2>

          <p className="question-counter">
            {selectedQuestions.length} / 5 kesyon chwazi
          </p>

          <div className="question-category-list">
            {categories.map(cat => (
              <button
                type="button"
                key={cat.id}
                className={
                  String(cat.id) === categorieActive
                    ? 'question-category active'
                    : 'question-category'
                }
                onClick={() => chargerQuestions(cat.id)}
              >
                {cat.nom}
              </button>
            ))}
          </div>

          {loadingQuestions && (
            <p className="question-loading">Chargement des questions...</p>
          )}

          {!loadingQuestions && questions.length > 0 && (
            <div className="question-list">
              {questions.map(question => {
                const checked = selectedQuestions.some(
                  q => q.id === question.id
                )

                return (
                  <label
                    key={question.id}
                    className={checked ? 'question-option selected' : 'question-option'}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => choisirQuestion(question)}
                    />
                    <span>{question.question}</span>
                  </label>
                )
              })}
            </div>
          )}

          {!loadingQuestions && categorieActive && questions.length === 0 && (
            <p className="question-empty">
              Pa gen kesyon aktif nan kategori sa a.
            </p>
          )}

          {selectedQuestions.length > 0 && (
            <div className="selected-question-list">
              <h3>Kesyon ou chwazi yo</h3>
              {selectedQuestions.map((q, index) => (
                <div key={q.id}>
                  <span>{index + 1}. {q.question}</span>
                  <button
                    type="button"
                    onClick={() => choisirQuestion(q)}
                  >
                    Retire
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="create-event-section">
          <h2>3. Kesyon espesyal</h2>

          <p>
            Ekri yon kesyon pèsonèl ou vle poze tout patisipan yo.
          </p>

          <textarea
            value={questionSpeciale}
            onChange={e => setQuestionSpeciale(e.target.value)}
            placeholder="Ekri kesyon espesyal ou a..."
            rows="4"
            required
          />
        </section>

        <button
          type="submit"
          className="create-event-submit"
          disabled={loading}
        >
          {loading ? 'KREYASYON AN AP FÈT...' : 'KREYE EVÈNMAN AN'}
        </button>
      </form>
    </main>
  )
}

export default CreerEvenement
