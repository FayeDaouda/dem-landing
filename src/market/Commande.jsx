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
import { PayLogo } from './payLogos.jsx'
import { isPhone } from './mobileHome.jsx'
import { LandmarkField, uploadLandmarkVoice, useVoiceNote } from './landmarkVoice.jsx'
import { CancelSheet, CancelledView } from './cancel.jsx'
import './sent.css'
import './panier.css'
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
  // Pas encore d'adresse : la fenêtre « Où livrer ? » s'ouvre tout de suite
  const [editing, setEditing] = useState(() => !(saved?.coords?.lat != null) && !!shopId)
  const [editName, setEditName] = useState(false)
  const [editPhone, setEditPhone] = useState(false)
  // Téléphone : coordonnées et panier repliés (résumé d'une ligne)
  const [openCoord, setOpenCoord] = useState(() => !isPhone())
  const [openCart, setOpenCart] = useState(() => !isPhone())
  const voice = useVoiceNote() // repère vocal, envoyé après la commande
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
      .catch(e => { if (!off) setLoadState(e?.code === 'SHOP_OFFLINE' ? 'offline' : 'error') })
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

  // Coordonnées incomplètes : le bloc reste ouvert
  const needCoord = !coords || !isValidSenegalMobile(phone)
  const showCoord = openCoord || needCoord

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
    if (data.id && voice.blob) await uploadLandmarkVoice('request', data.id, voice.blob)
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
      pay: `${LABEL[choice.key]}${choice.timing === 'NOW' ? '' : ' · à l’arrivée'}`,
      payKey: choice.key,
      count: cart.count,
      at: Date.now(),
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
    <div className="pn pc">
      <AppBanner />
      <header className="pn-head">
        <Link to="/market/panier" className="pn-ib cyan" aria-label="Retour au panier"><Svg d={PATHS.left} size={20} stroke="#FFFFFF" width={2.6} strokeLinecap="round" /></Link>
        <span className="pn-ttl"><strong>Vérifier et commander</strong><span>{shopName}</span></span>
        <span className="pn-ib ghost" aria-hidden="true" />
      </header>

      <main className="pn-body">
        {loadState === 'empty' || !cart.count ? (
          <section className="pn-card pn-empty">
            <span className="pn-empty-ico"><Svg d={PATHS.bag} size={30} stroke="#FFFFFF" width={1.8} strokeLinejoin="round" /></span>
            <strong>Votre panier est vide</strong>
            <p>Ajoutez des produits depuis le Market, puis revenez ici pour commander.</p>
            <Link to="/market" className="pn-go">Découvrir le Market</Link>
          </section>
        ) : loadState === 'offline' ? (
          <section className="pn-card pn-empty">
            <strong>Boutique momentanément hors ligne</strong>
            <p>Elle ne prend pas de commande pour le moment. Retirez-la de votre panier ou revenez plus tard.</p>
            <Link to="/market/panier" className="pn-go">Voir mon panier</Link>
          </section>
        ) : loadState === 'error' ? (
          <section className="pn-card pn-empty">
            <strong>Boutique indisponible</strong>
            <p>Impossible de charger la boutique pour le moment. Vérifiez votre connexion puis réessayez.</p>
            <button type="button" className="pn-go" onClick={() => window.location.reload()}>Réessayer</button>
          </section>
        ) : (
          <>
            {paused && <p className="pc-warn">{merchant.shop.pausedMessage || 'La boutique est en pause : elle ne prend pas de commande pour le moment.'}</p>}
            {closedNote && !paused && <p className="pc-note">{closedNote}</p>}

            <section className="pn-card pc-sec" aria-labelledby="pc-coord">
              <Fold id="pc-coord" title="Vos coordonnées" open={showCoord} onToggle={() => setOpenCoord(o => !o)} locked={needCoord}
                extra={<AccountPill />}
                summary={[name.trim(), isValidSenegalMobile(phone) ? formatLocalPhone(phone) : null, coords ? (address || 'Point sur la carte').split(',')[0] : null].filter(Boolean).join(' · ')} />
              {showCoord && <>
              <Row icon="user" label="Nom" value={name.trim()} empty="Ajouter votre nom" editing={editName} onEdit={() => setEditName(true)}>
                <input type="text" value={name} maxLength={80} autoComplete="name" autoFocus placeholder="Prénom et nom"
                  onChange={e => setName(e.target.value)} onBlur={() => setEditName(false)} onKeyDown={e => { if (e.key === 'Enter') setEditName(false) }} />
              </Row>
              <Row icon="phone" label="Téléphone" value={isValidSenegalMobile(phone) ? formatLocalPhone(phone) : ''} empty="Ajouter votre numéro"
                bad={touched && !isValidSenegalMobile(phone)} editing={editPhone || !isValidSenegalMobile(phone)} onEdit={() => setEditPhone(true)}>
                <span className={`pc-phone${touched && !isValidSenegalMobile(phone) ? ' bad' : ''}`}>
                  <span>+221</span>
                  <input type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="77 123 45 67" value={formatLocalPhone(phone)}
                    onChange={e => setPhone(localPhoneDigits(e.target.value))} onBlur={() => setEditPhone(false)} />
                </span>
              </Row>
              <Row icon="pin" label="Livrer à" value={coords ? (address || 'Point placé sur la carte') : ''} empty="Choisir l’adresse de livraison"
                bad={touched && !coords} sub={zoneLine} onRetry={() => setQuoteNonce(n => n + 1)} onEdit={() => setEditing(true)} />
              <LandmarkField text={landmark} onText={setLandmark} voice={voice} />
              <span className="pc-hint">{inApp() ? 'Le livreur vous appelle à l’arrivée.' : 'Sans compte. Le livreur vous appelle à l’arrivée.'}</span>
              </>}
              <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="mc-hp" value={website} onChange={e => setWebsite(e.target.value)} />
            </section>

            <section className="pn-card pc-sec" aria-labelledby="pc-cart">
              <Fold id="pc-cart" title="Votre panier" open={openCart} onToggle={() => setOpenCart(o => !o)}
                extra={<Link to="/market/panier" className="pc-link">Modifier</Link>}
                summary={`${cart.count} article${cart.count > 1 ? 's' : ''} · ${price(itemsTotal)} · ${shopName}`} />
              {openCart && <>
                {cart.items.map(i => (
                  <div key={i.id} className="pc-line"><span><b>{i.qty} ×</b> {i.name}</span><strong>{price(i.qty * (i.price ?? 0))}</strong></div>
                ))}
                <span className="pc-shop">{shopName}</span>
              </>}
            </section>

            <section className="pn-card pc-sec" aria-labelledby="pc-pay">
              <div className="pc-sec-head"><h2 id="pc-pay">Paiement</h2></div>
              <div className="pc-pay" style={{ gridTemplateColumns: `repeat(${Math.max(1, choices.length)}, minmax(0, 1fr))` }}>
                {choices.map(c => (
                  <button key={c.key} type="button" aria-pressed={choice?.key === c.key} onClick={() => setPay(c.key)}>
                    <PayLogo k={c.key} size={42} />{LABEL[c.key]}
                  </button>
                ))}
              </div>
              <span className="pc-hint">
                {!choice ? 'Selon ce que la boutique accepte.'
                  : choice.timing === 'NOW' ? 'Vous payez maintenant ; la boutique est prévenue dès que c’est payé.'
                  : 'Vous payez à l’arrivée du livreur.'}
              </span>
            </section>

            <section className="pc-total" aria-label="Total">
              <div className="row"><span>Articles</span><span>{price(itemsTotal)}</span></div>
              <div className="row"><span>Livraison à moto</span><span>{priced ? price(deliveryTotal) : delivery.status === 'loading' ? '…' : coords ? 'à la validation' : 'selon l’adresse'}</span></div>
              <div className="line" />
              <div className="row tot"><span>Total</span><strong>{price(total)}</strong></div>
            </section>
            {(error || (touched && blocker)) && <p className="pc-err" role="alert">{error || blocker}</p>}
          </>
        )}
      </main>

      {cart.count > 0 && loadState !== 'error' && (
        <div className="pn-foot">
          <button type="button" className="pn-go" onClick={confirm} disabled={sending || loadState !== 'ready'}>{sending ? 'Envoi…' : cta.replace('Confirmer', 'Commander')}</button>
        </div>
      )}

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

// En-tête de bloc repliable : titre, résumé d'une ligne une fois replié
function Fold({ id, title, open, onToggle, locked = false, summary, extra }) {
  return (
    <div className="pc-sec-head pc-fold">
      <button type="button" className="pc-fold-btn" onClick={locked ? undefined : onToggle} aria-expanded={open} aria-controls={id} disabled={locked}>
        <h2 id={id}>{title}</h2>
        {!open && summary && <span className="pc-fold-sum">{summary}</span>}
      </button>
      {extra}
      {!locked && (
        <button type="button" className="pc-chev" onClick={onToggle} aria-label={open ? `Replier : ${title}` : `Déplier : ${title}`} aria-expanded={open}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0077B6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}><path d="M6 9l6 6 6-6" /></svg>
        </button>
      )}
    </div>
  )
}

const ROW_ICONS = {
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  pin: <><path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></>,
}

// Ligne des coordonnées : valeur + crayon ; en modification, le champ
function Row({ icon, label, value, empty, sub, bad, editing, onEdit, onRetry, children }) {
  return (
    <div className={`pc-row${bad ? ' bad' : ''}`}>
      <span className="pc-ico"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0077B6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ROW_ICONS[icon]}</svg></span>
      <span className="pc-val">
        <span className="lbl">{label}</span>
        {editing && children ? children : (
          <button type="button" className={value ? 'v' : 'v empty'} onClick={onEdit}>{value || empty}</button>
        )}
        {sub && <span className={`sub${sub.bad ? ' bad' : ''}`}>{sub.text}{sub.retry && <> · <button type="button" onClick={onRetry}>Réessayer</button></>}</span>}
      </span>
      {!(editing && children) && (
        <button type="button" className="pc-pen" aria-label={`Modifier : ${label}`} onClick={onEdit}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0077B6" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>
        </button>
      )}
    </div>
  )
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
        <span className="pc-grip" aria-hidden="true" />
        <div className="mc-sheet-head">
          <span className="pc-sheet-ttl"><strong>Où livrer votre commande ?</strong><span>Le coursier DEM vous apporte tout à cette adresse.</span></span>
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
        <AccountAddresses current={coords} onPick={a => onPick(a.address, { lat: a.lat, lng: a.lng })} />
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
  const [asking, setAsking] = useState(false)
  const [cancelled, setCancelled] = useState(null)
  const link = result.id ? `${window.location.origin}/suivi/${result.id}` : null
  async function share() {
    if (!link) return
    try {
      if (navigator.share) await navigator.share({ title: 'Ma commande DEM', url: link })
      else { await navigator.clipboard.writeText(link); setCopied(true) }
    } catch { /* partage annulé */ }
  }
  const ref = result.id ? result.id.replace(/-/g, '').slice(0, 5).toUpperCase() : null
  if (cancelled) return <CancelledView reference={ref} shopName={result.shopName} total={result.total} refunded={cancelled.refunded} />
  const at = new Date(result.at ?? Date.now()).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  return (
    <div className="sx">
      <AppBanner />
      <section className="sx-hero">
        <svg className="sx-streets" viewBox="0 0 390 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-10 80 L400 120 M-10 220 L400 180 M120 -10 L90 320 M300 -10 L330 320" /></svg>
        <span className="sx-mark" aria-hidden="true">
          <i className="ring" /><i className="ring b" />
          <span className="sx-check"><Svg d="M5 12l5 5L20 7" size={40} stroke="#0077B6" width={2.8} strokeLinecap="round" strokeLinejoin="round" /></span>
        </span>
        <h1>Commande envoyée</h1>
        <p>{result.shopName} la confirme, puis un coursier DEM part la chercher à moto.</p>
      </section>

      <main className="sx-body">
        <section className="sx-card sx-shop">
          <span className="sx-ring"><span>{initialsOf(result.shopName)}</span></span>
          <span className="sx-shop-txt"><strong>{result.shopName}</strong><span>{[ref && `N° ${ref}`, result.count ? `${result.count} article${result.count > 1 ? 's' : ''}` : null].filter(Boolean).join(' · ')}</span></span>
          <span className="sx-amount"><b>{price(result.total)}</b><span>{result.payKey && <PayLogo k={result.payKey} size={18} />}{result.pay}</span></span>
        </section>

        <ol className="sx-card sx-steps" aria-label="Étapes">
          <li className="done"><span className="dot"><Svg d="M5 12l5 5L20 7" size={14} stroke="#FFFFFF" width={3} strokeLinecap="round" strokeLinejoin="round" /></span><span className="t"><strong>Envoyée à la boutique</strong><small>{at}</small></span></li>
          <li className="now"><span className="dot"><i /></span><span className="t"><strong>La boutique confirme</strong><small>En cours · suivez-la en direct</small></span></li>
          <li><span className="dot" /><span className="t"><strong>Préparation</strong></span></li>
          <li><span className="dot" /><span className="t"><strong>Coursier en route</strong></span></li>
          <li><span className="dot" /><span className="t"><strong>Livrée</strong></span></li>
        </ol>

        <div className="sx-acts">
          {result.id && <Link to={`/suivi/${result.id}`} className="sx-go">Suivre ma commande</Link>}
          <div className="two">
            <button type="button" onClick={share} disabled={!link}>{copied ? 'Lien copié' : 'Partager le suivi'}</button>
            <Link to="/market">Continuer mes achats</Link>
          </div>
          {result.id && <button type="button" className="cx-link" onClick={() => setAsking(true)}>Annuler la commande</button>}
        </div>
      </main>
      {asking && (
        <CancelSheet kind="request" id={result.id} summary={[ref && `N° ${ref}`, result.shopName, price(result.total)].filter(Boolean).join(' · ')}
          onClose={() => setAsking(false)} onCancelled={r => { setAsking(false); setCancelled(r); window.scrollTo({ top: 0 }) }} />
      )}
      {result.id && <AfterOrderSheet path={`/suivi/${result.id}`} />}
    </div>
  )
}

const initialsOf = name => String(name || 'DEM').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase()
