// DEM Market — « Autour de moi » (dem.sn/market/autour-de-moi).
// Maquette validée le 13/12 : localisation désactivée par défaut ; on la
// demande au clic, radar pendant la recherche, puis carte + boutiques
// ouvertes les plus proches + leurs produits. La position n'est ni gardée
// ni envoyée ailleurs qu'à cette recherche.
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './market.css'
import { fetchNearby } from './api.js'
import { useCart, useFavorites, useStickyHeader } from './store.js'
import { PATHS, Svg, Avatar, ProductCard, price, universeIcon } from './ui.jsx'
import { initials, useLightPage } from '../shop/ui.jsx'
import { plural, formatKm } from '../shop/boutique/format.js'
import { reverseGeocode } from '../shop/boutique/api.js'

const MapPicker = lazy(() => import('../shop/MapPicker.jsx'))
const RADII = [1, 3, 5]
const MIN_RADAR_MS = 2200 // le radar tourne au moins ce temps (effet de recherche)

export default function AutourDeMoi() {
  useLightPage('#F5FAFC')
  useStickyHeader()
  const cart = useCart()
  const fav = useFavorites()
  const [step, setStep] = useState('off') // off | search | results
  const [error, setError] = useState(null)
  const [pos, setPos] = useState(null) // { lat, lng }
  const [place, setPlace] = useState(null) // libellé du quartier
  const [radius, setRadius] = useState(3)
  const [data, setData] = useState(null)
  const [sel, setSel] = useState(null)
  const [picking, setPicking] = useState(false)
  const run = useRef(0)

  useEffect(() => {
    const prev = document.title
    document.title = 'Autour de moi · DEM Market'
    return () => { document.title = prev }
  }, [])

  // Recherche (position + rayon) ; radar au moins MIN_RADAR_MS
  const search = async (p, km, { radar = true } = {}) => {
    const id = ++run.current
    if (radar) setStep('search')
    setError(null)
    const started = Date.now()
    try {
      const [res] = await Promise.all([
        fetchNearby({ lat: p.lat.toFixed(5), lng: p.lng.toFixed(5), radius: km }),
        radar ? new Promise(r => setTimeout(r, MIN_RADAR_MS)) : null,
      ])
      if (id !== run.current) return
      setData(res)
      setSel(null)
      setStep('results')
    } catch (e) {
      if (id !== run.current) return
      await new Promise(r => setTimeout(r, Math.max(0, 600 - (Date.now() - started))))
      setError(e.status === 429 ? 'Trop de recherches. Réessayez dans un instant.' : 'Connexion impossible. Vérifiez votre connexion internet.')
      setStep(s => (s === 'search' ? 'off' : s))
    }
  }

  const locate = () => {
    if (!navigator.geolocation) { setError('Votre navigateur ne donne pas la position. Saisissez votre adresse.'); return }
    setStep('search')
    setError(null)
    navigator.geolocation.getCurrentPosition(
      g => {
        const p = { lat: g.coords.latitude, lng: g.coords.longitude }
        setPos(p)
        setPlace(null)
        reverseGeocode(p.lat, p.lng).then(a => setPlace(a ? a.split(',')[0] : null))
        search(p, radius)
      },
      e => {
        run.current++
        setStep('off')
        setError(e.code === 1
          ? 'Localisation refusée. Autorisez-la dans les réglages du navigateur, ou saisissez votre adresse.'
          : 'Position introuvable pour le moment. Réessayez ou saisissez votre adresse.')
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    )
  }

  const onAddress = (lat, lng, _source, address) => {
    setPicking(false)
    const p = { lat, lng }
    setPos(p)
    setPlace(address ? address.split(',')[0] : null)
    search(p, radius)
  }

  const pickRadius = km => { setRadius(km); if (pos) search(pos, km, { radar: false }) }
  const reset = () => { run.current++; setStep('off'); setPos(null); setPlace(null); setData(null); setSel(null); setError(null) }

  const on = step === 'results'
  const where = place || 'Votre position'
  const shops = data?.shops ?? []
  const products = useMemo(() => (data?.products ?? []).filter(p => !sel || p.shop.id === sel), [data, sel])
  const byShop = useMemo(() => new Map(shops.map(s => [s.id, s])), [shops])
  const pick = useCallback(id => setSel(cur => (cur === id ? null : id)), [])
  const nextRadius = [3, 5, 10].find(k => k > radius)

  return (
    <div className={`mk ad${cart.count ? ' has-cart' : ''}`}>
      <header className="ad-head">
        <div className="wrap ad-head-row">
          <Link to="/market" className="mk-logo ad-desk" aria-label="DEM Market, accueil"><b>DEM</b><span>Market</span></Link>
          <Link to="/market" className="ad-back ad-desk"><Svg d={PATHS.left} size={16} stroke="#0077B6" width={2.2} />Retour au Market</Link>
          <Link to="/market" className="ad-back-m" aria-label="Retour au Market"><Svg d={PATHS.left} size={18} width={2} /></Link>
          <strong className="ad-title-m">Autour de moi</strong>
          <span className="ad-fill" />
          <span className={`ad-status${on ? ' on' : ''}`}><i /><span className="ad-desk">Localisation </span>{on ? 'activée' : 'désactivée'}</span>
        </div>
      </header>

      {step === 'off' && (
        <div className="ad-off-wrap">
          <div className="card ad-off">
            <div className="ad-orb">
              <span /><span />
              <span className="cta"><Svg d={PATHS.pin} size={50} stroke="#FFFFFF" width={1.7}><circle cx="12" cy="10" r="2.5" /></Svg></span>
            </div>
            <div className="ad-off-txt">
              <span className="ad-kicker">Autour de moi</span>
              <h1><span className="ad-desk">Les boutiques ouvertes autour de vous</span><span className="ad-mob">Les boutiques autour de vous</span></h1>
              <p>Activez votre localisation : nous cherchons les boutiques DEM Pro près de vous, avec la distance, le délai de livraison à moto et tous leurs produits.</p>
              <span className="ad-privacy"><Svg d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z" size={16} stroke="#0077B6" width={2} /><span className="ad-desk">Votre position sert seulement à cette recherche. Elle n’est ni gardée ni partagée.</span><span className="ad-mob">Votre position n’est ni gardée ni partagée.</span></span>
              {error && <p role="alert" className="ad-error">{error}</p>}
              <div className="ad-actions">
                <button type="button" className="cta" onClick={locate}>Activer ma localisation</button>
                <button type="button" className="ad-alt" onClick={() => setPicking(true)}>Saisir mon adresse<span className="ad-mob"> à la place</span></button>
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 'search' && (
        <div className="ad-search" role="status" aria-live="polite">
          <div className="ad-radar" aria-hidden="true">
            <span className="ad-ring" /><span className="ad-ring" style={{ animationDelay: '.8s' }} /><span className="ad-ring" style={{ animationDelay: '1.6s' }} />
            <span className="ad-sweep" />
            <span className="ad-blip" style={{ left: '30%', top: '32%', animationDelay: '.6s' }} />
            <span className="ad-blip" style={{ left: '70%', top: '40%', animationDelay: '1.2s' }} />
            <span className="ad-blip" style={{ left: '58%', top: '74%', animationDelay: '1.8s' }} />
            <span className="cta ad-me" />
          </div>
          <div className="ad-search-txt">
            <strong>Recherche autour de vous…</strong>
            <span>{pos ? `${where} · ` : ''}rayon de {radius} km · boutiques ouvertes</span>
          </div>
        </div>
      )}

      {on && data && (
        <div className="wrap ad-res">
          {!data.inZone ? (
            <div className="card mk-empty ad-rise">
              <Svg d={PATHS.pin} size={40} stroke="#0077B6" width={1.4} />
              <strong>Vous êtes hors de la zone DEM</strong>
              <p>DEM livre dans la région de Dakar. Saisissez une adresse à Dakar pour voir les boutiques.</p>
              <button type="button" className="more" onClick={() => setPicking(true)}>Saisir une adresse</button>
            </div>
          ) : (
            <>
              <div className="ad-res-head ad-rise">
                <span>
                  <h1>{shops.length ? `${plural(shops.length, 'boutique ouverte', 'boutiques ouvertes')} autour de vous` : 'Aucune boutique ouverte dans ce rayon'}</h1>
                  <small>{where} · les plus proches d’abord</small>
                </span>
                <span className="mk-tabs" role="group" aria-label="Rayon de recherche">
                  {RADII.map(k => (
                    <button key={k} type="button" aria-pressed={radius === k} onClick={() => pickRadius(k)}>{k} km</button>
                  ))}
                </span>
              </div>

              <div className="ad-split">
                <div className="card ad-map">
                  <NearMap pos={pos} radius={radius} shops={shops} sel={sel} onPick={pick} />
                  <span className="ad-map-tag">{where} · {radius} km</span>
                </div>
                {shops.length > 0 ? (
                  <ul className="ad-list">
                    {shops.map((s, i) => (
                      <li key={s.id}>
                        <button type="button" className={`ad-row ad-rise${sel === s.id ? ' on' : ''}`} style={{ animationDelay: `${0.1 + i * 0.08}s` }}
                          aria-pressed={sel === s.id} onClick={() => pick(s.id)}>
                          <Avatar name={s.name} logo={s.logo} />
                          <span className="ad-row-txt"><strong>{s.name}</strong><span>{[label(data, s), s.area, 'ouverte'].filter(Boolean).join(' · ')}</span></span>
                          <span className="ad-row-dist"><b>{distLabel(s.distanceKm)}</b><span>{etaLabel(s)}</span></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="card mk-empty ad-list-empty">
                    <strong>Rien d’ouvert si près</strong>
                    <p>Les boutiques sont peut-être fermées à cette heure, ou un peu plus loin.</p>
                    {nextRadius && <button type="button" className="cta ad-wider" onClick={() => pickRadius(nextRadius)}>Chercher à {nextRadius} km</button>}
                    <Link to="/market" className="more">Voir tout le Market</Link>
                  </div>
                )}
              </div>

              {shops.length > 0 && (
                <section className="mk-sec">
                  <div className="mk-sec-head">
                    <h2 className="h2">Leurs produits</h2>
                    <span className="ad-chips">
                      {[{ id: null, name: 'Toutes' }, ...shops].map(s => (
                        <button key={s.id ?? 'all'} type="button" className="mk-chip" aria-pressed={sel === s.id} onClick={() => setSel(s.id)}>{s.name}</button>
                      ))}
                    </span>
                    <span className="ad-scope">{sel ? byShop.get(sel)?.name : 'Toutes les boutiques'}</span>
                  </div>
                  <div className="mk-grid ad-grid">
                    {products.map(p => {
                      const s = byShop.get(p.shop.id)
                      return (
                        <ProductCard key={p.id} p={{ ...p, shop: { ...p.shop, area: s ? [distLabel(s.distanceKm), etaLabel(s)].filter(Boolean).join(' · ') : p.shop.area } }}
                          icon={universeIcon(p.shop.universe, data.universeIcons?.[p.shop.universe])} cart={cart} fav={fav} />
                      )
                    })}
                  </div>
                  {products.length === 0 && <p className="ad-scope">Cette boutique n’a pas de produit en vente pour le moment.</p>}
                </section>
              )}
            </>
          )}
          <button type="button" className="ad-reset" onClick={reset}>Désactiver ma localisation</button>

          <div className="mk-dock">
            {cart.pending && (
              <div role="alert" className="mk-conflict">
                <p><strong>Une boutique à la fois.</strong> Votre panier est chez {cart.shop?.name}. Le vider pour {cart.pending.shop.name} ?</p>
                <button type="button" onClick={cart.cancelSwitch}>Garder</button>
                <button type="button" className="dark" onClick={cart.confirmSwitch}>Vider et ajouter</button>
              </div>
            )}
            {cart.checkoutUrl && (
              <Link to={cart.checkoutUrl} className="mk-pill">
                <Avatar name={cart.shop.name} />
                <span className="txt"><strong>{cart.shop.name} · {plural(cart.count, 'article', 'articles')}</strong><small>Livraison calculée sur votre adresse</small></span>
                <span className="cta">Commander · {price(cart.subtotal)}</span>
              </Link>
            )}
          </div>
        </div>
      )}

      {picking && (
        <Suspense fallback={null}>
          <MapPicker value={pos} reverse={reverseGeocode} openOnMount hidePreview theme="dem"
            onOpenChange={v => { if (!v) setPicking(false) }} onChange={onAddress} />
        </Suspense>
      )}
    </div>
  )
}

// Délai affiché : trajet à moto + ~10 min de préparation
const PREP_MIN = 10
function etaLabel(s) {
  return s.etaMin ? `~${s.etaMin + PREP_MIN} min` : ''
}
function distLabel(km) {
  if (km == null) return ''
  return km < 1 ? `${Math.max(100, Math.round(km * 10) * 100)} m` : formatKm(km)
}
function label(data, s) {
  return s.universe ? (data.universeLabels?.[s.universe] ?? null) : null
}

// ── Carte réelle (Leaflet), chargée avec la page ────────────────────────────
function NearMap({ pos, radius, shops, sel, onPick }) {
  const el = useRef(null)
  const state = useRef({})
  const [lib, setLib] = useState(null)

  useEffect(() => {
    let alive = true
    import('../shop/map.js').then(m => { if (alive) setLib(m) })
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (!lib || !el.current || !pos) return
    const { L, baseMap } = lib
    const m = baseMap(el.current, { zoomButtons: !L.Browser.mobile, scrollWheelZoom: false, tap: false })
    const ring = L.circle([pos.lat, pos.lng], { radius: radius * 1000, color: '#0077B6', weight: 1.5, dashArray: '6 6', fillColor: '#00B4D8', fillOpacity: 0.08, interactive: false }).addTo(m)
    L.marker([pos.lat, pos.lng], { interactive: false, keyboard: false, icon: L.divIcon({ className: '', iconSize: [20, 20], iconAnchor: [10, 10], html: '<span class="ad-pin-me"></span>' }) }).addTo(m)
    m.fitBounds(ring.getBounds(), { padding: [16, 16] })
    const pins = L.layerGroup().addTo(m)
    state.current = { m, pins, ring }
    const ro = new ResizeObserver(() => m.invalidateSize())
    ro.observe(el.current)
    return () => { ro.disconnect(); m.remove(); state.current = {} }
  }, [lib, pos, radius])

  useEffect(() => {
    const { pins } = state.current
    if (!lib || !pins) return
    const { L } = lib
    pins.clearLayers()
    shops.forEach((s, i) => {
      if (!s.position) return
      const on = s.id === sel
      const size = on ? 54 : 44
      L.marker([s.position.lat, s.position.lng], {
        title: s.name, alt: s.name, zIndexOffset: on ? 1000 : 0,
        icon: L.divIcon({ className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2],
          html: `<span class="ad-pin${on ? ' on' : ''}" style="animation-delay:${i * 0.12}s">${escapeHtml(initials(s.name))}</span>` }),
      }).on('click', () => onPick(s.id)).addTo(pins)
    })
  }, [lib, shops, sel, onPick, pos, radius])

  return <div ref={el} className="ad-map-el" role="img" aria-label="Carte des boutiques autour de vous" />
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}
