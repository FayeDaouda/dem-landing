// DEM Market — mode maintenance (allumé par le Super dans Admin › DEM
// Market). Les pages du Market lisent l'état au chargement ; en maintenance,
// elles laissent la place à cette page. Le suivi des commandes passées
// reste ouvert (/market/commandes, /market/suivi/:id).
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { API_URL } from '../shop/ui.jsx'
import { Moto } from './ui.jsx'
import './maintenance.css'

// Un seul appel par chargement de page, partagé entre les écrans
let pending = null
function fetchStatus() {
  pending ??= fetch(`${API_URL}/public/market/status`, { cache: 'no-store' })
    .then(r => (r.ok ? r.json() : { maintenance: false }))
    .catch(() => ({ maintenance: false }))
  return pending
}

/** Affiche la page du Market, ou la page de maintenance si elle est allumée. */
export function MarketGate({ children }) {
  const [status, setStatus] = useState(null)
  useEffect(() => {
    let alive = true
    // Serveur lent : on n'attend pas plus de 2,5 s pour ouvrir le Market
    const t = setTimeout(() => { if (alive) setStatus(s => s ?? { maintenance: false }) }, 2500)
    fetchStatus().then(s => { if (alive) setStatus(s) })
    return () => { alive = false; clearTimeout(t) }
  }, [])
  if (!status) return <div style={{ minHeight: '100vh', background: '#F5FAFC' }} />
  return status.maintenance ? <MaintenancePage status={status} /> : children
}

const fmtUntil = iso => {
  const d = new Date(iso)
  const dayLabel = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Dakar' })
  const hour = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Dakar' })
  return `${dayLabel} à ${hour}`
}
function left(iso, now) {
  const min = Math.ceil((new Date(iso).getTime() - now) / 60000)
  if (min <= 0) return 'd’un instant à l’autre'
  if (min < 60) return `dans ${min} min`
  const h = Math.floor(min / 60)
  if (h < 24) return `dans ${h} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`
  const days = Math.round(h / 24)
  return `dans ${days} jour${days > 1 ? 's' : ''}`
}

export function MaintenancePage({ status }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    document.title = 'DEM Market · Maintenance'
    const prev = document.body.style.background
    document.body.style.background = '#F5FAFC'
    // Toutes les minutes : le compte à rebours, et le Market rouvre tout seul
    const t = setInterval(() => {
      setNow(Date.now())
      fetch(`${API_URL}/public/market/status`, { cache: 'no-store' })
        .then(r => r.json()).then(s => { if (s && s.maintenance === false) window.location.reload() }).catch(() => {})
    }, 60_000)
    return () => { clearInterval(t); document.body.style.background = prev }
  }, [])
  const until = status.until && new Date(status.until).getTime() > now - 3600_000 ? status.until : null

  return (
    <main className="mkm">
      <header className="mkm-top">
        <Link to="/" className="mkm-logo" aria-label="DEM, accueil"><b>DEM</b><span>Market</span></Link>
      </header>

      <section className="mkm-card" aria-labelledby="mkm-title">
        <div className="mkm-art" aria-hidden="true">
          <span className="ring" />
          <span className="core"><Moto size={46} stroke="#FFFFFF" width={1.8} /></span>
        </div>
        <span className="mkm-pill"><i />Maintenance en cours</span>
        <h1 id="mkm-title">{status.title}</h1>
        <p className="mkm-msg">{status.message}</p>

        {until && (
          <div className="mkm-back">
            <span className="ic" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0077B6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
            </span>
            <span className="tx">
              <small>Retour prévu</small>
              <strong>{fmtUntil(until)}</strong>
              <span>{left(until, now)}</span>
            </span>
          </div>
        )}

        <div className="mkm-acts">
          <Link to="/market/commandes" className="mkm-btn">Suivre mes commandes</Link>
          <Link to="/" className="mkm-btn ghost">Faire livrer un colis avec DEM</Link>
        </div>
      </section>

      <ul className="mkm-facts" aria-label="Pendant la maintenance">
        <li><Moto size={18} stroke="#0077B6" width={2} /><span><strong>Vos livraisons continuent</strong>Les commandes déjà passées sont livrées normalement.</span></li>
        <li>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0077B6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9h18l-2 11H5zM8 9V6a4 4 0 0 1 8 0v3" /></svg>
          <span><strong>Votre panier est gardé</strong>Retrouvez-le dès la réouverture du Market.</span>
        </li>
      </ul>

      <footer className="mkm-foot">Livraison à moto dans tout Dakar</footer>
    </main>
  )
}
