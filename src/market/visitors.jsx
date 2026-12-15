// DEM Market — compteur de visiteurs du jour (vrai chiffre, réglé dans
// Admin › DEM Market › Visiteurs : affiché ou non, seuil, texte). Le serveur
// ne renvoie rien à afficher si le compteur est éteint ou sous le seuil.
import { useEffect, useRef, useState } from 'react'
import { API_URL } from '../shop/ui.jsx'
import './visitors.css'

const VID_KEY = 'dem_mk_vid'

// Identifiant au hasard de ce navigateur (rien de personnel)
export function visitorId() {
  try {
    let id = localStorage.getItem(VID_KEY)
    if (!id || !/^[A-Za-z0-9-]{16,64}$/.test(id)) {
      id = crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`
      localStorage.setItem(VID_KEY, id)
    }
    return id
  } catch {
    return null
  }
}

// Une seule visite par chargement de page, partagée entre les écrans
let pending = null
function registerVisit() {
  pending ??= fetch(`${API_URL}/public/market/visit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: visitorId() }),
  }).then(r => (r.ok ? r.json() : { show: false })).catch(() => ({ show: false }))
  return pending
}

const fmt = n => new Intl.NumberFormat('fr-FR').format(n).replace(/ | /g, ' ')

/** Le chiffre monte de 0 à sa valeur (coupé si l'appareil réduit les animations) */
function useCountUp(target) {
  const [n, setN] = useState(0)
  const raf = useRef(0)
  useEffect(() => {
    if (!target) return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduce) { setN(target); return undefined }
    const start = performance.now()
    const dur = 1100
    const step = t => {
      const p = Math.min(1, (t - start) / dur)
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))))
      if (p < 1) raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
  }, [target])
  return n
}

export function VisitorsBadge({ className = '' }) {
  const [data, setData] = useState(null)
  useEffect(() => {
    let alive = true
    registerVisit().then(d => { if (alive) setData(d) })
    return () => { alive = false }
  }, [])
  const n = useCountUp(data?.show ? data.count : 0)
  if (!data?.show) return null
  return (
    <div className={`mk-visitors ${className}`} role="status" aria-label={`${fmt(data.count)} ${data.label}`}>
      <span className="dot" aria-hidden="true"><i /></span>
      <span className="txt" aria-hidden="true"><b className="num">{fmt(n)}</b> {data.label}</span>
    </div>
  )
}
