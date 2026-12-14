import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { appProfile, inApp, offerApp, openInApp, storeUrl } from './appBridge.js'
import './app.css'

// Bandeau « Vous avez l'app DEM », fenêtre « Continuez dans l'app » et choix
// après la commande (maquette validée le 14/12, planche 4).

const SEEN = 'dem.app.banner.ferme'
const ss = {
  get(k) { try { return sessionStorage.getItem(k) } catch { return null } },
  set(k, v) { try { sessionStorage.setItem(k, v) } catch { /* navigation privée */ } },
}

const Tick = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#166534" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
)

/** Haut des pages du Market, téléphone dans un navigateur seulement. */
export function AppBanner() {
  const { pathname, search } = useLocation()
  const [shown, setShown] = useState(() => offerApp() && ss.get(SEEN) !== '1')
  const [sheet, setSheet] = useState(false)
  if (!shown) return null
  return (
    <>
      <div className="dap-banner" role="region" aria-label="Application DEM">
        <span className="dap-logo" aria-hidden="true">DEM</span>
        <span className="dap-txt"><strong>Vous avez l’app DEM</strong><span>Vos infos y sont déjà remplies</span></span>
        <button type="button" className="dap-open" onClick={() => setSheet(true)}>Ouvrir</button>
        <button type="button" className="dap-x" aria-label="Fermer" onClick={() => { ss.set(SEEN, '1'); setShown(false) }}>×</button>
      </div>
      {sheet && (
        <AppSheet
          title="Continuez dans l’app DEM"
          rows={['Votre panier vous suit, rien à refaire.', 'Nom, numéro et adresses déjà remplis.', 'Le suivi de la commande dans l’app.']}
          primary="Ouvrir l’app DEM"
          path={pathname + search}
          stay="Continuer sur le site"
          onClose={() => setSheet(false)}
        />
      )}
    </>
  )
}

/** Après la commande : suivre dans l'app, rester sur le site, télécharger. */
export function AfterOrderSheet({ path }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!offerApp()) return undefined
    const t = window.setTimeout(() => setOpen(true), 700)
    return () => window.clearTimeout(t)
  }, [])
  if (!open) return null
  return (
    <AppSheet
      done
      title="Suivez-la dans l’app DEM"
      rows={['Le suivi en direct, dans l’app.', 'Nom, numéro et adresses déjà remplis la prochaine fois.', 'Toutes les boutiques DEM Market à portée de main.']}
      primary="Suivre dans l’app"
      path={path}
      download
      stay="Rester sur le site"
      onClose={() => setOpen(false)}
    />
  )
}

function AppSheet({ done, title, rows, primary, path, download, stay, onClose }) {
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.classList.add('dap-lock')
    return () => { document.removeEventListener('keydown', onKey); document.body.classList.remove('dap-lock') }
  }, [onClose])
  return (
    <div className="dap-layer">
      <button type="button" className="dap-scrim" aria-label="Fermer" onClick={onClose} />
      <div className="dap-sheet" role="dialog" aria-modal="true" aria-labelledby="dap-title">
        <span className="dap-grip" aria-hidden="true" />
        {done
          ? <span className="dap-done" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12l5 5L20 7" /></svg></span>
          : <span className="dap-tile" aria-hidden="true">DEM</span>}
        {done && <span className="dap-sent">Commande envoyée</span>}
        <strong id="dap-title" className="dap-title">{title}</strong>
        {missing ? (
          <p className="dap-miss">L’app DEM ne s’est pas ouverte : elle n’est peut-être pas encore sur ce téléphone.</p>
        ) : (
          <ol className="dap-rows">{rows.map((r, i) => <li key={r}><span>{i + 1}</span>{r}</li>)}</ol>
        )}
        {missing ? (
          <a className="dap-primary" href={storeUrl()}>Télécharger l’app DEM</a>
        ) : (
          <button type="button" className="dap-primary" onClick={() => openInApp(path, () => setMissing(true))}>{primary}</button>
        )}
        {download && !missing && <a className="dap-second" href={storeUrl()}>Télécharger l’app</a>}
        <button type="button" className="dap-stay" onClick={onClose}>{stay}</button>
      </div>
    </div>
  )
}

/** Commande dans l'app : pastille « Depuis votre compte » et adresses. */
export function AccountPill() {
  if (!inApp() || !appProfile()) return null
  return <span className="dap-pill"><Tick />Depuis votre compte</span>
}

export function AccountAddresses({ current, onPick }) {
  const p = inApp() ? appProfile() : null
  if (!p?.addresses?.length) return null
  return (
    <div className="dap-addrs" role="group" aria-label="Adresses de votre compte">
      {p.addresses.map(a => {
        const on = current && Math.abs(current.lat - a.lat) < 1e-5 && Math.abs(current.lng - a.lng) < 1e-5
        const short = a.address.split(',')[0]
        return (
          <button key={`${a.lat},${a.lng}`} type="button" aria-pressed={!!on} className="dap-addr" onClick={() => onPick(a)}>
            {a.label ? `${a.label} · ${short}` : short}
          </button>
        )
      })}
    </div>
  )
}
