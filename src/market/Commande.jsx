// DEM Market — commande en un écran (dem.sn/market/commande), sans passer par
// la page de la boutique (retours du 14/12). Reproduit les planches validées
// « Premium — commande, 1. Livraison » et « 2. Envoyée ». Même envoi que la
// boutique /commander (shop/boutique/api.js) : devis de livraison, moyens de
// paiement acceptés par la boutique, prix vérifié par le serveur.
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './market.css'
import { useCart, useStickyHeader } from './store.js'
import { PATHS, Svg, Moto, price } from './ui.jsx'
import { isInZone, isValidSenegalMobile, localPhoneDigits, formatLocalPhone, rememberOrder, useLightPage } from '../shop/ui.jsx'
import { fetchDeliveryQuote, fetchMerchant, fetchProducts, placeDetails, placesAutocomplete, reverseGeocode, submitOrder } from '../shop/boutique/api.js'
import { loadClient, saveClient, shopStatus } from '../shop/boutique/format.js'
import { AccountAddresses, AccountPill, AfterOrderSheet, AppBanner } from './appUi.jsx'
import { inApp } from './appBridge.js'

const MapPicker = lazy(() => import('../shop/MapPicker.jsx'))
const GroupCommande = lazy(() => import('./GroupCommande.jsx'))
const PREP_MIN = 10 // préparation ajoutée au trajet à moto
const LABEL = { WAVE: 'Wave', ORANGE_MONEY: 'Orange Money', CASH: 'Espèces' }
const newToken = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`

// Choix de paiement proposés, d'après ce que la boutique accepte. Wave et
// Orange Money se paient à l'arrivée quand c'est permis (plus simple), sinon
// tout de suite ; les espèces disparaissent au-delà du plafond.
function payChoices(merchant, total) {
  if (!merchant) return []
  if (merchant.legacyPayment) return ['WAVE', 'ORANGE_MONEY', 'CASH'].map(k => ({ key: k, timing: 'ON_DELIVERY' }))
  const po = merchant.paymentOptions
  const out = []
  const onlineAtArrival = po.payOnDelivery && po.onDeliveryOnline
  for (const k of ['WAVE', 'ORANGE_MONEY']) {
    if (onlineAtArrival) out.push({ key: k, timing: 'ON_DELIVERY' })
    else if (po.payNow) out.push({ key: k, timing: 'NOW' })
  }
  const cashOk = po.payOnDelivery && po.onDeliveryCash && !(po.cashOnDeliveryMax != null && total > po.cashOnDeliveryMax)
  if (cashOk) out.push({ key: 'CASH', timing: 'ON_DELIVERY' })
  return out
}

// Panier à plusieurs boutiques : commande groupée (GroupCommande.jsx)
export default function Commande() {
  const cart = useCart()
  if (cart.multi) return <Suspense fallback={<div style={{ minHeight: '100vh', background: '#F3F7FB' }} />}><GroupCommande /></Suspense>
  return <SingleCommande />
}

function SingleCommande() {
  useLightPage('#F5F8FC')
  useStickyHeader()
  const navigate = useNavigate()
  const cart = useCart()
  const shopId = cart.shop?.id ?? null
  const saved = useMemo(() => loadClient(), [])

  const [merchant, setMerchant] = useState(null)
  const [loadState, setLoadState] = useState(shopId ? 'loading' : 'empty') // loading | ready | error | empty
  const [name, setName] = useState(saved?.name || '')
  const [phone, setPhone] = useState(saved?.phone || '')
  const [address, setAddress] = useState(saved?.address || '')
  const [coords, setCoords] = useState(saved?.coords?.lat != null ? saved.coords : null)
  const [landmark, setLandmark] = useState(saved?.landmark || '')
  const [pay, setPay] = useState(null)
  const [delivery, setDelivery] = useState({ status: 'idle' })
  const [quoteNonce, setQuoteNonce] = useState(0)
  const [editing, setEditing] = useState(false)
  const [touched, setTouched] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [website, setWebsite] = useState('') // pot de miel anti-robot

  // ── Boutique + prix à jour ────────────────────────────────────────────────
  const synced = useRef(false)
  useEffect(() => {
    if (!shopId) return undefined
    let off = false
    Promise.all([fetchMerchant(shopId), fetchProducts(shopId)])
      .then(([m, products]) => {
        if (off) return
        setMerchant(m)
        if (!synced.current) {
          synced.current = true
          cart.sync(shopId, new Map(products.map(p => [p.id, { name: p.name, price: p.defaultPrice ?? 0, quantity: p.quantity ?? null }])))
        }
        setLoadState('ready')
      })
      .catch(() => { if (!off) setLoadState('error') })
    return () => { off = true }
  }, [shopId]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Devis de la livraison ─────────────────────────────────────────────────
  const zoneOut = !!coords && !!merchant && !isInZone(merchant.deliveryZone, coords.lat, coords.lng)
  useEffect(() => {
    if (!merchant || !coords) return undefined
    if (zoneOut) { setDelivery({ status: 'out-of-zone' }); return undefined }
    if (!merchant.quoteSupported) { setDelivery({ status: 'legacy' }); return undefined }
    if (!merchant.hasDefaultPickup) { setDelivery({ status: 'no-pickup' }); return undefined }
    const ctrl = new AbortController()
    setDelivery(d => (d.status === 'ok' ? { ...d, status: 'loading' } : { status: 'loading' }))
    const t = setTimeout(async () => {
      try {
        const r = await fetchDeliveryQuote(shopId, coords.lat, coords.lng, ctrl.signal)
        if (!ctrl.signal.aborted) setDelivery(r)
      } catch { /* annulé */ }
    }, 350)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [merchant, shopId, coords, zoneOut, quoteNonce])

  const itemsTotal = cart.subtotal
  const priced = delivery.status === 'ok'
  const deliveryTotal = priced ? delivery.quote.total : null
  const total = itemsTotal + (deliveryTotal ?? 0)
  const outOfZone = zoneOut || delivery.status === 'out-of-zone'
  const choices = payChoices(merchant, total)
  const choice = choices.find(c => c.key === pay) ?? choices[0] ?? null
  const status = useMemo(() => (merchant ? shopStatus(merchant.shop.hours) : null), [merchant])
  const paused = !!merchant?.shop.paused

  const blocker =
    !cart.count ? 'Votre panier est vide.'
    : paused ? 'La boutique ne prend pas de commande pour le moment.'
    : !coords ? 'Choisissez l’adresse de livraison.'
    : outOfZone ? 'Cette adresse est hors de la zone de livraison.'
    : !isValidSenegalMobile(phone) ? 'Indiquez votre numéro de téléphone.'
    : delivery.status === 'loading' ? 'Calcul du prix de la livraison…'
    : delivery.status === 'error' ? 'Prix de la livraison indisponible : réessayez.'
    : !choice ? 'Cette boutique n’accepte aucun moyen de paiement pour ce montant.'
    : null

  async function confirm() {
    if (blocker) { setTouched(true); if (!coords) setEditing(true); return }
    setSending(true)
    setError(null)
    const legacyNoTiming = merchant.legacyPayment && !merchant.paymentOptions.payNow
    const body = {
      customerName: name.trim() || undefined,
      customerPhone: `+221${phone}`,
      deliveryAddress: address.trim(),
      deliveryLatitude: coords.lat,
      deliveryLongitude: coords.lng,
      landmark: landmark.trim() || undefined,
      items: cart.items.map(i => ({ productId: i.id, quantity: i.qty })),
      ...(legacyNoTiming ? {} : { paymentTiming: choice.timing }),
      ...(choice.timing === 'NOW' ? { operatorName: choice.key } : { customerPaymentMethod: choice.key }),
      ...(priced ? { expectedDeliveryTotal: deliveryTotal } : {}),
      channel: 'web',
      website,
    }
    const r = await submitOrder(shopId, body)
    setSending(false)
    if (!r.ok) {
      if (r.code === 'DELIVERY_PRICE_CHANGED' && r.data?.delivery) {
        const d = r.data.delivery
        setDelivery({ status: 'ok', quote: { total: Math.round(d.total), durationMin: Number.isFinite(d.durationMin) ? d.durationMin : null } })
        setError(`Le prix de la livraison a changé : ${price(d.total)}. Vérifiez le total puis confirmez à nouveau.`)
        return
      }
      if (r.code === 'OUT_OF_ZONE') setDelivery({ status: 'out-of-zone' })
      if (r.code === 'SHOP_PAUSED') setMerchant(m => ({ ...m, shop: { ...m.shop, paused: true } }))
      if (r.code === 'PAYMENT_TIMING_NOT_ALLOWED') fetchMerchant(shopId).then(setMerchant).catch(() => {})
      setError(r.message)
      return
    }
    const data = r.data || {}
    saveClient({ name: name.trim(), phone, address: address.trim(), coords, landmark: landmark.trim() })
    if (data.id) rememberOrder({ id: data.id, merchantId: shopId, merchantName: merchant.name })
    const shopName = merchant.name
    cart.clear()
    // Payer maintenant : le suivi ouvre Wave / Orange Money
    if (data.awaitingPayment && data.id) {
      navigate(`/suivi/${data.id}`, { state: { payment: data.payment ?? null } })
      return
    }
    setResult({
      id: data.id ?? null,
      shopName,
      total: data.totalAmount ?? (data.productAmount ?? itemsTotal) + (data.delivery?.total ?? deliveryTotal ?? 0),
      pay: LABEL[choice.key],
    })
    window.scrollTo({ top: 0 })
  }

  if (result) return <Sent result={result} />

  const shopName = merchant?.name || cart.shop?.name || 'Votre boutique'
  const eta = priced && delivery.quote.durationMin != null ? `~${delivery.quote.durationMin + PREP_MIN} min` : null
  const zoneLine = !coords ? null
    : outOfZone ? { bad: true, text: 'Hors de la zone de livraison' }
    : delivery.status === 'loading' ? { text: 'Calcul du trajet…' }
    : delivery.status === 'error' ? { bad: true, text: 'Prix indisponible', retry: true }
    : { text: `Dans la zone${eta ? ` · ${eta}` : ''}` }
  const closedNote = status && !status.open && status.opensAt ? `Boutique fermée : commande préparée dès l’ouverture (${status.opensAt}).` : null
  const cta = cart.count ? (priced || delivery.status === 'legacy' || delivery.status === 'no-pickup' ? `Confirmer · ${price(total)}` : 'Confirmer') : 'Retour au Market'

  return (
    <div className="mk mc">
      <AppBanner />
      <header className="mc-hero">
        <svg className="mc-map" viewBox="0 0 390 330" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <path d="M-10 90 L400 130 M-10 230 L400 190 M110 -10 L80 340 M290 -10 L320 340 M-10 160 L400 290" stroke="rgba(255,255,255,0.07)" strokeWidth="12" />
          <path d="M-10 40 L400 60 M200 -10 L180 340 M-10 300 L400 260" stroke="rgba(255,255,255,0.05)" strokeWidth="5" />
          <path d="M80 250 C 130 200, 160 230, 200 175 S 280 120, 300 110" stroke="#00B4D8" strokeWidth="4" strokeLinecap="round" />
          <path d="M80 250 C 130 200, 160 230, 200 175 S 280 120, 300 110" stroke="rgba(0,180,216,0.3)" strokeWidth="14" strokeLinecap="round" />
          <circle cx="80" cy="250" r="8" fill="#FFFFFF" /><circle cx="80" cy="250" r="4" fill="#03045E" />
        </svg>
        <span className="mc-pin"><Svg d={PATHS.pin} size={22} stroke="#03045E" width={2.2}><circle cx="12" cy="10" r="2.5" /></Svg></span>
        <span className="mc-moto"><Moto size={26} stroke="#03045E" width={1.8} /></span>
        <span className="mc-from">{shopName}</span>
        <div className="mc-bar">
          <Link to="/market" className="mc-back" aria-label="Retour au Market"><Svg d={PATHS.left} size={20} stroke="#FFFFFF" width={2.2} /></Link>
          <span className="mc-title"><strong>Livraison</strong><span>Étape 1 sur 2</span></span>
          <span className="mc-steps" aria-hidden="true"><i className="on" /><i /></span>
        </div>
      </header>

      <main className="mc-body">
        {loadState === 'empty' || !cart.count ? (
          <section className="mc-card mc-empty">
            <strong>Votre panier est vide</strong>
            <p>Ajoutez des articles depuis le Market, puis revenez ici pour commander.</p>
            <Link to="/market" className="mc-btn">Voir le Market</Link>
          </section>
        ) : loadState === 'error' ? (
          <section className="mc-card mc-empty">
            <strong>Boutique indisponible</strong>
            <p>Impossible de charger la boutique pour le moment. Vérifiez votre connexion puis réessayez.</p>
            <button type="button" className="mc-btn" onClick={() => window.location.reload()}>Réessayer</button>
          </section>
        ) : (
          <div className="mc-grid">
            <div className="mc-col">
              {paused && <p className="mc-warn">{merchant.shop.pausedMessage || 'La boutique est en pause : elle ne prend pas de commande pour le moment.'}</p>}
              {closedNote && !paused && <p className="mc-note">{closedNote}</p>}

              <section className="mc-card" aria-label="Adresse de livraison">
                <div className="mc-addr">
                  <span className="mc-ico"><Svg d={PATHS.pin} size={22} stroke="#0077B6" width={2}><circle cx="12" cy="10" r="2.5" /></Svg></span>
                  <span className="mc-addr-txt">
                    {coords ? <strong>{address || 'Point placé sur la carte'}</strong> : <strong>Où livrer ?</strong>}
                    {zoneLine
                      ? <span className={zoneLine.bad ? 'bad' : 'ok'}>{zoneLine.text}{zoneLine.retry && <> · <button type="button" onClick={() => setQuoteNonce(n => n + 1)}>Réessayer</button></>}</span>
                      : <span className={touched ? 'bad' : ''}>Choisissez votre adresse</span>}
                  </span>
                  <button type="button" className={coords ? 'mc-edit' : 'mc-edit primary'} onClick={() => setEditing(true)}>{coords ? 'Modifier' : 'Choisir'}</button>
                </div>
                <AccountAddresses current={coords} onPick={a => { setAddress(a.address); setCoords({ lat: a.lat, lng: a.lng }); if (a.landmark) setLandmark(a.landmark) }} />
                <label className="mc-field">Point de repère
                  <input type="text" value={landmark} maxLength={120} placeholder="Ex. en face de la pharmacie, portail bleu" onChange={e => setLandmark(e.target.value)} />
                </label>
              </section>

              <section className="mc-card" aria-label="Vos coordonnées">
                <h2 className="dap-h">Vos coordonnées<AccountPill /></h2>
                <label className="mc-field">Prénom et nom
                  <input type="text" value={name} maxLength={80} autoComplete="name" onChange={e => setName(e.target.value)} />
                </label>
                <label className="mc-field">Téléphone
                  <span className={`mc-phone${touched && !isValidSenegalMobile(phone) ? ' bad' : ''}`}>
                    <span>+221</span>
                    <input type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="77 123 45 67" value={formatLocalPhone(phone)} onChange={e => setPhone(localPhoneDigits(e.target.value))} />
                  </span>
                </label>
                <span className="mc-hint">{inApp() ? 'Le livreur vous appelle à l’arrivée.' : 'Sans compte. Le livreur vous appelle à l’arrivée.'}</span>
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="mc-hp" value={website} onChange={e => setWebsite(e.target.value)} />
              </section>

              <section className="mc-card" aria-label="Paiement">
                <h2>Paiement</h2>
                <div className="mc-pay">
                  {choices.map(c => (
                    <button key={c.key} type="button" aria-pressed={choice?.key === c.key} onClick={() => setPay(c.key)}>
                      <PayMark k={c.key} />{LABEL[c.key]}
                    </button>
                  ))}
                </div>
                <span className="mc-hint">
                  {!choice ? 'Selon ce que la boutique accepte.'
                    : choice.timing === 'NOW' ? 'Vous payez maintenant ; la boutique est prévenue dès que c’est payé.'
                    : 'Vous payez à l’arrivée du livreur. Selon ce que la boutique accepte.'}
                </span>
              </section>
            </div>

            <aside className="mc-side">
              <section className="mc-sum" aria-label="Récapitulatif">
                {cart.items.map(i => (
                  <div key={i.id} className="row">
                    <span className="qty">
                      <button type="button" aria-label={`Retirer un ${i.name}`} onClick={() => cart.setItemQty(i.id, i.qty - 1)}>−</button>
                      <span>{i.qty} × {i.name}</span>
                      <button type="button" aria-label={`Ajouter un ${i.name}`} onClick={() => cart.setItemQty(i.id, i.qty + 1)}>+</button>
                    </span>
                    <span>{price(i.qty * (i.price ?? 0))}</span>
                  </div>
                ))}
                <div className="row"><span>Livraison à moto</span><span>{priced ? price(deliveryTotal) : delivery.status === 'loading' ? '…' : coords ? 'à la validation' : '—'}</span></div>
                <div className="tot"><strong>Total</strong><strong>{price(total)}</strong></div>
              </section>
              {(error || (touched && blocker)) && <p className="mc-err" role="alert">{error || blocker}</p>}
              <div className="mc-go">
                {cart.count
                  ? <button type="button" className="mc-confirm" onClick={confirm} disabled={sending || loadState !== 'ready'}>{sending ? 'Envoi…' : cta}</button>
                  : <Link to="/market" className="mc-confirm">{cta}</Link>}
              </div>
            </aside>
          </div>
        )}
      </main>

      {editing && (
        <AddressSheet
          initial={address}
          coords={coords}
          onClose={() => setEditing(false)}
          onPick={(a, c) => { setAddress(a); setCoords(c); setEditing(false) }}
        />
      )}
    </div>
  )
}

export function PayMark({ k }) {
  if (k === 'CASH') return <span className="mark cash">F</span>
  return <span className={`mark ${k === 'WAVE' ? 'wave' : 'om'}`}>{k === 'WAVE' ? 'W' : 'OM'}</span>
}

// ── Choisir l'adresse : recherche, ma position, ou la carte ─────────────────
export function AddressSheet({ initial, coords, onClose, onPick }) {
  const [q, setQ] = useState('')
  const [list, setList] = useState([])
  const [busy, setBusy] = useState(null) // 'gps' | 'place'
  const [err, setErr] = useState(null)
  const [map, setMap] = useState(false)
  const token = useRef(newToken())
  const timer = useRef(null)

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey); clearTimeout(timer.current) }
  }, [onClose])

  function onType(v) {
    setQ(v)
    clearTimeout(timer.current)
    if (v.trim().length < 3) { setList([]); return }
    timer.current = setTimeout(async () => {
      try { setList(await placesAutocomplete(v, token.current)) } catch { setList([]) }
    }, 300)
  }

  async function choose(s) {
    setBusy('place')
    try {
      const d = await placeDetails(s.place_id, token.current)
      token.current = newToken()
      if (d.lat != null && d.lng != null) return onPick(d.address || s.description, { lat: d.lat, lng: d.lng })
      setErr('Adresse introuvable sur la carte : placez-la vous-même.')
      setMap(true)
    } catch { setErr('Connexion impossible. Réessayez.') } finally { setBusy(null) }
  }

  function myPosition() {
    if (!navigator.geolocation) { setErr('Votre navigateur ne donne pas la position : cherchez votre adresse.'); return }
    setBusy('gps')
    setErr(null)
    navigator.geolocation.getCurrentPosition(async pos => {
      const c = { lat: pos.coords.latitude, lng: pos.coords.longitude }
      const a = await reverseGeocode(c.lat, c.lng)
      setBusy(null)
      onPick(a || 'Ma position', c)
    }, () => {
      setBusy(null)
      setErr('Position refusée ou indisponible : cherchez votre adresse ou placez-la sur la carte.')
    }, { enableHighAccuracy: true, timeout: 12000 })
  }

  return (
    <div className="mc-sheet" role="dialog" aria-modal="true" aria-label="Adresse de livraison">
      <button type="button" className="mc-sheet-bg" aria-label="Fermer" onClick={onClose} />
      <div className="mc-sheet-box">
        <div className="mc-sheet-head">
          <strong>Où livrer ?</strong>
          <button type="button" onClick={onClose} aria-label="Fermer"><Svg d="M6 6l12 12M18 6L6 18" size={20} stroke="#03045E" width={2.2} /></button>
        </div>
        <label className="mc-search">
          <Svg size={20} stroke="#5A6480" width={2}><circle cx="11" cy="11" r="7" /><path d={PATHS.search} /></Svg>
          <input autoFocus type="search" value={q} placeholder={initial || 'Quartier, rue, lieu connu…'} onChange={e => onType(e.target.value)} aria-label="Rechercher une adresse" />
        </label>
        <button type="button" className="mc-opt" onClick={myPosition} disabled={busy === 'gps'}>
          <span className="mc-ico"><Svg size={20} stroke="#0077B6" width={2}><circle cx="12" cy="12" r="3" /><path d={PATHS.target} /><circle cx="12" cy="12" r="7" /></Svg></span>
          {busy === 'gps' ? 'Recherche de votre position…' : 'Utiliser ma position'}
        </button>
        <button type="button" className="mc-opt" onClick={() => setMap(true)}>
          <span className="mc-ico"><Svg d={PATHS.pin} size={20} stroke="#0077B6" width={2}><circle cx="12" cy="10" r="2.5" /></Svg></span>
          Placer sur la carte
        </button>
        {err && <p className="mc-err">{err}</p>}
        {list.length > 0 && (
          <ul className="mc-sugg">
            {list.slice(0, 6).map(s => (
              <li key={s.place_id}><button type="button" disabled={busy === 'place'} onClick={() => choose(s)}>{s.description}</button></li>
            ))}
          </ul>
        )}
      </div>
      {map && (
        <Suspense fallback={null}>
          <MapPicker value={coords} reverse={reverseGeocode} openOnMount hidePreview theme="dem"
            onOpenChange={v => { if (!v) setMap(false) }}
            onChange={(lat, lng, _src, a) => onPick(a || 'Point placé sur la carte', { lat, lng })} />
        </Suspense>
      )}
    </div>
  )
}

// ── 2. Envoyée ───────────────────────────────────────────────────────────────
function Sent({ result }) {
  const [copied, setCopied] = useState(false)
  const link = result.id ? `${window.location.origin}/suivi/${result.id}` : null
  async function share() {
    if (!link) return
    try {
      if (navigator.share) await navigator.share({ title: 'Ma commande DEM', url: link })
      else { await navigator.clipboard.writeText(link); setCopied(true) }
    } catch { /* partage annulé */ }
  }
  const ref = result.id ? `N° ${result.id.replace(/-/g, '').slice(0, 5).toUpperCase()} · ` : ''
  return (
    <div className="mk mc-sent">
      <div className="mc-sent-top">
        <span className="mc-check"><span><Svg d="M5 12l5 5 9-10" size={44} stroke="#03045E" width={2.6} /></span></span>
        <h1>C’est envoyé.</h1>
        <p>{result.shopName} confirme votre commande, puis un livreur DEM part à moto.</p>
        <span className="mc-ref">{ref}{price(result.total)} · {result.pay}</span>
      </div>
      <ol className="mc-track">
        <li className="done"><span><Svg d="M5 12l5 5 9-10" size={14} stroke="#03045E" width={3} /></span><strong>Envoyée à la boutique</strong></li>
        <li className="now"><span><i /></span><span className="t"><strong>Confirmation de la boutique</strong><small>En cours</small></span></li>
        <li><span /><span className="t">Livreur en route</span></li>
        <li><span /><span className="t">Livrée</span></li>
      </ol>
      <div className="mc-sent-actions">
        <span className="mc-sent-note">{copied ? 'Lien de suivi copié.' : 'Gardez ce lien pour suivre votre commande en direct.'}</span>
        {result.id && <Link to={`/suivi/${result.id}`} className="mc-confirm"><Moto size={22} stroke="#03045E" width={1.9} />Suivre ma commande</Link>}
        <div className="two">
          <button type="button" onClick={share} disabled={!link}>Partager</button>
          <Link to="/market">Continuer</Link>
        </div>
      </div>
      {result.id && <AfterOrderSheet path={`/suivi/${result.id}`} />}
    </div>
  )
}
