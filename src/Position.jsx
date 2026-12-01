import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import './shop/shop.css'
import './shop/position.css'
import { API_URL, Icon, useLightPage, useNoZoom } from './shop/ui.jsx'
import { DAKAR, L, baseMap } from './shop/map.js'

// Plein écran de placement (Leaflet), seulement quand le destinataire le demande
const MapPicker = lazy(() => import('./shop/MapPicker.jsx'))

// « Il envoie sa position » — page ouverte depuis le SMS / WhatsApp DEM
// (api.dem.sn/p/:token → dem.sn/position/:token). Maquette validée le 30/11
// (lot 12) : bandeau bleu nuit avec le vrai logo DEM, carte adoucie aux
// couleurs DEM, trois états (accueil, position trouvée + repère, envoyée).
// Le destinataire, sans app ni compte, partage sa position GPS (ajustable sur
// la carte) et un repère ; le commerçant la reçoit en direct.
// La page ne montre que le prénom du client (ou le nom du commerce).

const PAGE_BG = '#F5FAFC'
const LOGO = '/dem-logo-192.png'

// Icônes de la maquette absentes du jeu commun (ui.jsx)
const D = {
  // Moto DEM : même dessin que l'app (dem_app/tool/dem_icons/shape.py)
  moto: 'M5.5 20a2.7 2.7 0 1 0 0-5.4a2.7 2.7 0 1 0 0 5.4zM18.5 20a2.7 2.7 0 1 0 0-5.4a2.7 2.7 0 1 0 0 5.4zM4.2 5.4H7.4a1.2 1.2 0 0 1 1.2 1.2V8.7a1.2 1.2 0 0 1-1.2 1.2H4.2a1.2 1.2 0 0 1-1.2-1.2V6.6a1.2 1.2 0 0 1 1.2-1.2zM5 9.9L5 12.2M3.3 14.7L5.6 12.2M5.6 12.2L11.8 12.2M8.4 17.3L13.2 17.3M13.2 17.3L16 10.3M15.6 6.8L18.5 17.3M14 6.8L17 6.8',
  tap: 'M9 11V5a2 2 0 0 1 4 0v6M13 11V9a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.7L3 15a2 2 0 0 1 3.2-2.4L9 15',
  app: 'M7 2h10v20H7zM11 18h2',
  phone: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.8 2z',
  target: 'M12 2v3M12 19v3M2 12h3M19 12h3M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
}
function Svg({ d, size = 18, sw = 1.9, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ flexShrink: 0 }}>
      <path d={d} />
    </svg>
  )
}

const CHIPS = ['Portail bleu', '2e étage', 'En face de la pharmacie']

async function reverse(lat, lng) {
  try {
    const res = await fetch(`${API_URL}/public/places/reverse-geocode?lat=${lat}&lng=${lng}`)
    if (!res.ok) return null
    const data = await res.json()
    return data.address || data.label || null
  } catch {
    return null
  }
}

function initials(name) {
  const words = (name || '').trim().split(/\s+/).filter(Boolean)
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || 'D').slice(0, 2)).toUpperCase()
}

export default function Position() {
  const { token } = useParams()
  useNoZoom()
  useLightPage(PAGE_BG)

  const [info, setInfo] = useState(null)      // { from, receiverName, shared }
  const [error, setError] = useState(null)    // message bloquant (lien expiré…)
  const [coords, setCoords] = useState(null)  // { lat, lng }
  const [accuracy, setAccuracy] = useState(null)
  const [address, setAddress] = useState('')
  const [landmark, setLandmark] = useState('')
  const [gps, setGps] = useState({ loading: false, error: null })
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState(null)
  const [sent, setSent] = useState(false)
  const [sheet, setSheet] = useState(false)

  useEffect(() => {
    let alive = true
    fetch(`${API_URL}/public/position/${encodeURIComponent(token)}`, { cache: 'no-store' })
      .then(async res => {
        const data = await res.json().catch(() => ({}))
        if (!alive) return
        if (!res.ok) setError(data.message || 'Lien introuvable.')
        else setInfo(data)
      })
      .catch(() => alive && setError('Connexion impossible. Vérifiez votre réseau puis rechargez la page.'))
    return () => { alive = false }
  }, [token])

  function locate() {
    if (!navigator.geolocation) {
      setGps({ loading: false, error: 'Votre téléphone ne donne pas sa position : placez-vous sur la carte.' })
      return
    }
    setGps({ loading: true, error: null })
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const { latitude: lat, longitude: lng, accuracy: acc } = pos.coords
        setCoords({ lat, lng })
        setAccuracy(acc ? Math.round(acc) : null)
        setGps({ loading: false, error: null })
        window.scrollTo({ top: 0, behavior: 'smooth' })
        setAddress((await reverse(lat, lng)) || '')
      },
      err => setGps({
        loading: false,
        error: err.code === err.PERMISSION_DENIED
          ? 'Localisation refusée. Autorisez-la dans votre navigateur, ou placez-vous sur la carte.'
          : 'Position introuvable. Sortez un instant à l\'extérieur, ou placez-vous sur la carte.',
      }),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    )
  }

  function onMapChange(lat, lng, _source, found) {
    setCoords({ lat, lng })
    setAccuracy(null)
    setAddress(found && found !== 'Point sélectionné sur la carte' ? found : '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function toggleChip(c) {
    const parts = landmark.split(',').map(p => p.trim()).filter(Boolean)
    const next = parts.includes(c) ? parts.filter(p => p !== c) : [...parts, c]
    setLandmark(next.join(', ').slice(0, 160))
  }

  async function send() {
    if (!coords || sending) return
    setSending(true)
    setSendError(null)
    try {
      const res = await fetch(`${API_URL}/public/position/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ latitude: coords.lat, longitude: coords.lng, accuracy: accuracy > 60 ? accuracy : undefined, landmark: landmark.trim() || undefined }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (res.status === 410) setError(data.message)
        else setSendError(data.message || 'Envoi impossible. Réessayez.')
        return
      }
      setSent(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setSendError('Connexion impossible. Vérifiez votre réseau puis réessayez.')
    } finally {
      setSending(false)
    }
  }

  const from = info?.from || 'Le commerçant'

  return (
    <div className="dp">
      {error ? (
        <ErrorView message={error} />
      ) : !info ? (
        <section className="dp-hero" aria-busy="true">
          <Header />
          <div className="dp-hero-body">
            <div className="dp-skel dp-skel-s" />
            <div className="dp-skel dp-skel-l" />
          </div>
        </section>
      ) : sent ? (
        <SentView from={from} onEdit={() => setSent(false)} />
      ) : coords ? (
        <>
          <section className="dp-hero dp-hero-compact">
            <Header />
            <div className="dp-hero-body">
              <div className="dp-bars" aria-hidden="true"><span className="is-on" /><span /></div>
              <h1 className="dp-h1 dp-h1-sm dp-rise">C’est bien ici ?</h1>
              <p className="dp-lead dp-rise" style={{ animationDelay: '.05s' }}>Touchez la carte pour déplacer le point si besoin.</p>
            </div>
          </section>
          <main className="dp-main">
            <div className="dp-rise">
              <PositionMap coords={coords} accuracy={accuracy} onAdjust={() => setSheet(true)} onRecenter={locate} locating={gps.loading} />
            </div>
            {gps.error && <p className="dp-error" role="alert">{gps.error}</p>}
            <AddressCard address={address} />
            <div className="dp-rise" style={{ animationDelay: '.12s' }}>
              <label className="dp-label" htmlFor="dp-landmark">Un repère pour le coursier <span>(facultatif)</span></label>
              <textarea
                id="dp-landmark"
                className="dp-input"
                rows={2}
                maxLength={160}
                placeholder="Ex. : portail vert, en face de la pharmacie"
                value={landmark}
                onChange={e => setLandmark(e.target.value)}
              />
              <div className="dp-chips">
                {CHIPS.map(c => {
                  const on = landmark.split(',').map(p => p.trim()).includes(c)
                  return (
                    <button key={c} type="button" className={`dp-chip-btn${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => toggleChip(c)}>
                      {on ? '✓' : '+'} {c}
                    </button>
                  )
                })}
              </div>
            </div>
            {sendError && <p className="dp-error" role="alert">{sendError}</p>}
            <button type="button" className="dp-cta dp-rise" style={{ animationDelay: '.16s' }} onClick={send} disabled={sending}>
              <span className="dp-shine" aria-hidden="true" />
              {sending
                ? <><span className="dp-spin" aria-hidden="true" /> Envoi…</>
                : <>Envoyer à {from} <Icon name="arrowRight" size={19} strokeWidth={2.4} /></>}
            </button>
            <button type="button" className="dp-link" onClick={locate} disabled={gps.loading}>
              <Icon name="refresh" size={15} strokeWidth={2.2} /> Reprendre ma position actuelle
            </button>
            <p className="dp-foot"><Icon name="lock" size={12} strokeWidth={2.2} /> Envoyée uniquement à {from}, pour cette livraison.</p>
          </main>
        </>
      ) : (
        <>
          <section className="dp-hero dp-hero-welcome">
            <Rings />
            <Header />
            <div className="dp-hero-body">
              <span className="dp-pill dp-rise"><Icon name="box" size={14} strokeWidth={2.2} /> Un colis arrive pour vous</span>
              <h1 className="dp-h1 dp-rise" style={{ animationDelay: '.06s' }}>
                {info.receiverName ? `${info.receiverName}, ` : ''}<span className="dp-hl">{from}</span> veut vous livrer.
              </h1>
              <p className="dp-lead dp-rise" style={{ animationDelay: '.12s' }}>
                Indiquez où vous êtes : le coursier DEM vient directement à vous. Sans application, en 1 clic.
              </p>
            </div>
          </section>
          <main className="dp-main dp-main-lift">
            <div className="dp-merchant dp-rise" style={{ animationDelay: '.18s' }}>
              <span className="dp-avatar">{initials(from)}</span>
              <span className="dp-merchant-text">
                <b>{from}</b>
                <small>Livraison DEM, à moto</small>
              </span>
              <span className="dp-tile"><Svg d={D.moto} size={20} sw={1.7} /></span>
            </div>
            <div className="dp-rise" style={{ animationDelay: '.24s' }}>
              <RadarMap />
            </div>
            <button type="button" className="dp-cta dp-rise" style={{ animationDelay: '.3s' }} onClick={locate} disabled={gps.loading}>
              <span className="dp-shine" aria-hidden="true" />
              {gps.loading
                ? <><span className="dp-spin" aria-hidden="true" /> Recherche de votre position…</>
                : <><Svg d={D.target} size={20} sw={2.2} /> Envoyer ma position</>}
            </button>
            {gps.error && <p className="dp-error" role="alert">{gps.error}</p>}
            <button type="button" className="dp-secondary dp-rise" style={{ animationDelay: '.34s' }} onClick={() => setSheet(true)}>
              <Svg d={D.tap} size={17} /> Je me place sur la carte
            </button>
            <div className="dp-trust dp-rise" style={{ animationDelay: '.4s' }}>
              {[[D.tap, '1 clic, c’est tout'], [D.app, 'Sans application'], [null, `Vue par ${from} seulement`]].map(([d, t]) => (
                <span key={t} className="dp-trust-item">
                  <span className="dp-tile dp-tile-sm">{d ? <Svg d={d} size={16} /> : <Icon name="lock" size={16} />}</span>
                  <span>{t}</span>
                </span>
              ))}
            </div>
            <p className="dp-sign">DEM · livraison à moto · Dakar</p>
          </main>
        </>
      )}

      {sheet && (
        <Suspense fallback={null}>
          <MapPicker
            value={coords}
            accuracy={accuracy}
            reverse={reverse}
            openOnMount
            hidePreview
            theme="dem"
            onOpenChange={v => { if (!v) setSheet(false) }}
            onChange={onMapChange}
          />
        </Suspense>
      )}
    </div>
  )
}

function Header() {
  return (
    <header className="dp-head">
      <a href="/" className="dp-brand" aria-label="DEM, accueil">
        <img src={LOGO} alt="" width="40" height="40" className="dp-logo-img" />
        <span>
          <b>DEM Livraison</b>
          <small>À moto, partout à Dakar</small>
        </span>
      </a>
      <span className="dp-secure"><Icon name="lock" size={12} strokeWidth={2.2} /> Sécurisé</span>
    </header>
  )
}

function Rings() {
  return (
    <svg className="dp-rings" viewBox="0 0 390 300" aria-hidden="true">
      <g fill="none" stroke="#90E0EF" strokeWidth="1.5"><circle cx="300" cy="120" r="60" /><circle cx="300" cy="120" r="110" /><circle cx="300" cy="120" r="160" /></g>
    </svg>
  )
}

function AddressCard({ address }) {
  const [main, ...rest] = (address || '').split(',').map(s => s.trim()).filter(Boolean)
  return (
    <div className="dp-addr dp-rise" style={{ animationDelay: '.08s' }}>
      <span className="dp-tile dp-tile-navy"><Icon name="pin" size={18} /></span>
      <span className="dp-addr-text">
        <b>{main || 'Position trouvée'}</b>
        <small>{rest.length ? rest.join(', ') : 'Le point exact est envoyé au coursier'}</small>
      </span>
    </div>
  )
}

// ── Cartes ──────────────────────────────────────────────────────────────────

// Repère DEM : bleu nuit, point cyan, halo qui respire à la pointe
const pinIcon = () => L.divIcon({
  className: '',
  iconSize: [42, 58],
  iconAnchor: [21, 56],
  html: `<div class="dp-pin">
    <span class="dp-pin-halo"></span>
    <svg class="dp-pin-svg" viewBox="0 0 42 58" width="42" height="58" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="21" cy="56" rx="7" ry="2.4" fill="#03045E" opacity=".25"/>
      <path d="M21 56C8 42 0 32 0 21a21 21 0 0 1 42 0c0 11-8 21-21 35z" fill="#03045E"/>
      <circle cx="21" cy="21" r="8" fill="#00B4D8"/><circle cx="21" cy="21" r="3.5" fill="#fff"/>
    </svg></div>`,
})

function useStaticMap(el, center, zoom) {
  const map = useRef(null)
  useEffect(() => {
    if (!el.current || map.current) return
    const m = baseMap(el.current, {
      zoomButtons: false, dragging: false, touchZoom: false, doubleClickZoom: false,
      scrollWheelZoom: false, boxZoom: false, keyboard: false, tap: false,
    })
    m.setView(center, zoom)
    map.current = m
    const ro = new ResizeObserver(() => m.invalidateSize())
    ro.observe(el.current)
    return () => { ro.disconnect(); m.remove(); map.current = null }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return map
}

// Accueil : Dakar, et un radar là où la position apparaîtra
function RadarMap() {
  const el = useRef(null)
  useStaticMap(el, DAKAR, 12)
  return (
    <div className="dp-map dp-map-radar">
      <div ref={el} className="dp-map-canvas" aria-hidden="true" />
      <span className="dp-radar" aria-hidden="true"><i /><i /><b /></span>
      <span className="dp-map-caption"><Icon name="pin" size={15} /> Votre position s’affichera ici</span>
    </div>
  )
}

// Position trouvée : repère + halo de précision ; un toucher ouvre le plein écran
function PositionMap({ coords, accuracy, onAdjust, onRecenter, locating }) {
  const el = useRef(null)
  const map = useStaticMap(el, [coords.lat, coords.lng], 17)
  useEffect(() => {
    const m = map.current
    if (!m) return
    const ll = [coords.lat, coords.lng]
    const marker = L.marker(ll, { icon: pinIcon(), interactive: false, keyboard: false }).addTo(m)
    let circle = null
    if (accuracy && accuracy > 15) {
      circle = L.circle(ll, { radius: accuracy, color: '#00B4D8', weight: 1, fillColor: '#00B4D8', fillOpacity: 0.14, interactive: false }).addTo(m)
      m.fitBounds(circle.getBounds(), { padding: [40, 40], maxZoom: 17 })
    } else {
      m.setView(ll, 17)
    }
    return () => { marker.remove(); circle?.remove() }
  }, [coords, accuracy, map])
  return (
    <div className="dp-map dp-map-found">
      <button type="button" className="dp-map-hit" onClick={onAdjust} aria-label="Ajuster ma position sur la carte">
        <div ref={el} className="dp-map-canvas" aria-hidden="true" />
      </button>
      {accuracy ? <span className="dp-map-acc">Précision ± {accuracy} m</span> : null}
      <button type="button" className="dp-map-round" onClick={onRecenter} disabled={locating} aria-label="Reprendre ma position actuelle">
        {locating ? <span className="dp-spin dp-spin-blue" aria-hidden="true" /> : <Svg d={D.target} size={18} sw={2} />}
      </button>
      <button type="button" className="dp-map-pill" onClick={onAdjust}><Svg d={D.tap} size={14} /> Toucher pour ajuster</button>
    </div>
  )
}

// ── Envoyée / lien expiré ───────────────────────────────────────────────────

function SentView({ from, onEdit }) {
  const steps = [
    ['box', 'is-green', `${from} prépare votre colis`, 'Vous êtes prévenu dès son départ'],
    ['moto', 'is-blue', 'Un coursier DEM vient à moto', 'Directement à votre position'],
    ['phone', 'is-amber', 'Gardez votre téléphone à portée', 'Le coursier peut vous appeler en arrivant'],
  ]
  return (
    <>
      <section className="dp-hero dp-hero-sent">
        <Header />
        <div className="dp-hero-body dp-center">
          <span className="dp-done" aria-hidden="true">
            <span className="dp-burst" />
            <span className="dp-done-check"><Icon name="check" size={44} strokeWidth={2.8} /></span>
          </span>
          <h1 className="dp-h1 dp-rise" style={{ animationDelay: '.25s' }}>Position envoyée.</h1>
          <p className="dp-lead dp-rise" style={{ animationDelay: '.3s' }}>{from} l’a reçue. Le coursier DEM saura où vous trouver.</p>
        </div>
      </section>
      <main className="dp-main">
        <div className="dp-road dp-rise" style={{ animationDelay: '.35s' }} aria-hidden="true">
          <span className="dp-road-line" />
          <span className="dp-ride"><Svg d={D.moto} size={28} sw={1.7} /></span>
          <span className="dp-road-end"><Icon name="pin" size={14} strokeWidth={2} /></span>
        </div>
        <div className="dp-steps dp-rise" style={{ animationDelay: '.4s' }}>
          {steps.map(([k, tone, t, s]) => (
            <div key={t} className="dp-steps-row">
              <span className={`dp-tile ${tone}`}>{k === 'box' ? <Icon name="box" size={16} /> : <Svg d={D[k]} size={16} sw={k === 'moto' ? 1.7 : 1.9} />}</span>
              <span><b>{t}</b><small>{s}</small></span>
            </div>
          ))}
        </div>
        <button type="button" className="dp-secondary dp-rise" style={{ animationDelay: '.45s' }} onClick={onEdit}>Corriger ma position</button>
        <a className="dp-promo dp-rise" style={{ animationDelay: '.5s' }} href="/download">
          <img src={LOGO} alt="" width="46" height="46" className="dp-logo-img dp-logo-lg" />
          <span><b>Suivez vos colis avec DEM</b><small>Envoyez aussi les vôtres, à moto</small></span>
          <span className="dp-promo-btn">L’app</span>
        </a>
      </main>
    </>
  )
}

function ErrorView({ message }) {
  return (
    <>
      <section className="dp-hero dp-hero-compact">
        <Header />
        <div className="dp-hero-body">
          <h1 className="dp-h1 dp-h1-sm">Lien plus valable</h1>
        </div>
      </section>
      <main className="dp-main">
        <div className="dp-card-err" role="alert">
          <span className="dp-tile"><Icon name="linkOff" size={20} /></span>
          <p>{message}</p>
        </div>
        <a className="dp-secondary" href="/">Découvrir DEM</a>
      </main>
    </>
  )
}
