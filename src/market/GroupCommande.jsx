// DEM Market — commande d'un panier à plusieurs boutiques (planche 3 de la
// maquette validée le 14/12). Paiement à la livraison seulement ; le prix de
// la livraison groupée vient du serveur (POST /public/market/group/quote) et
// est revérifié à l'envoi (POST /public/market/group).
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LandmarkField, uploadLandmarkVoice, useVoiceNote } from './landmarkVoice.jsx'
import { PayLogo } from './payLogos.jsx'
import './market.css'
import { useCart } from './store.js'
import { price } from './ui.jsx'
import { quoteGroup, submitGroup } from './api.js'
import { AddressSheet } from './Commande.jsx'
import { Arrow, Check, GridLines, MotoIco, Pin, Tile } from './group.jsx'
import { isValidSenegalMobile, localPhoneDigits, formatLocalPhone, rememberOrder, useLightPage } from '../shop/ui.jsx'
import { loadClient, saveClient } from '../shop/boutique/format.js'
import { AccountAddresses, AccountPill, AppBanner } from './appUi.jsx'
import { inApp } from './appBridge.js'

const PREP_MIN = 10 // préparation ajoutée au trajet
const STOP_MIN = 5 // par retrait en plus
const PAYS = [
  { key: 'WAVE', name: 'Wave', mark: 'W', cls: 'wave' },
  { key: 'ORANGE_MONEY', name: 'Orange Money', mark: 'OM', cls: 'om' },
  { key: 'CASH', name: 'Espèces', mark: 'F', cls: 'cash' },
]
// Tracé décoratif de l'en-tête et place des boutiques dessus
const ROUTE = 'M60 272 C 110 236, 128 252, 165 216 S 236 204, 262 172 S 298 122, 318 100'
const SPOTS = { 1: [[40, 252]], 2: [[40, 252], [242, 152]], 3: [[40, 252], [145, 196], [242, 152]] }

const cartsOf = shops => shops.map(s => ({ merchantId: s.id, items: s.items.map(i => ({ productId: i.id, quantity: i.qty })) }))
const shortList = items => items.map(i => (i.qty > 1 ? `${i.name} ×${i.qty}` : i.name)).join(' · ')

export default function GroupCommande() {
  useLightPage('#F3F7FB')
  const navigate = useNavigate()
  const cart = useCart()
  const saved = useMemo(() => loadClient(), [])
  const [name, setName] = useState(saved?.name || '')
  const [phone, setPhone] = useState(saved?.phone || '')
  const [address, setAddress] = useState(saved?.address || '')
  const [coords, setCoords] = useState(saved?.coords?.lat != null ? saved.coords : null)
  const [landmark, setLandmark] = useState(saved?.landmark || '')
  const voice = useVoiceNote() // repère vocal, envoyé après la commande
  const [pay, setPay] = useState('WAVE')
  const [quote, setQuote] = useState({ status: 'idle' })
  const [nonce, setNonce] = useState(0)
  const [editing, setEditing] = useState(false)
  const [touched, setTouched] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const [website, setWebsite] = useState('') // pot de miel anti-robot

  const cartsKey = cart.shops.map(s => `${s.id}:${s.items.map(i => `${i.id}x${i.qty}`).join('.')}`).join('|')
  useEffect(() => {
    if (!coords || cart.shops.length < 2) return undefined
    let off = false
    setQuote(q => (q.status === 'ok' ? { ...q, status: 'loading' } : { status: 'loading' }))
    const t = setTimeout(() => {
      quoteGroup({ carts: cartsOf(cart.shops), lat: coords.lat, lng: coords.lng })
        .then(r => { if (!off) setQuote({ status: 'ok', ...r }) })
        .catch(e => { if (!off) setQuote({ status: 'error', code: e.code, message: e.message }) })
    }, 300)
    return () => { off = true; clearTimeout(t) }
  }, [cartsKey, coords, nonce]) // eslint-disable-line react-hooks/exhaustive-deps

  // Boutiques dans l'ordre de passage du coursier
  const shops = useMemo(() => {
    const rank = new Map((quote.order ?? []).map(o => [o.merchantId, o.rank]))
    return [...cart.shops].sort((a, b) => (rank.get(a.id) ?? 9) - (rank.get(b.id) ?? 9))
  }, [cart.shops, quote.order])
  const n = shops.length
  const d = quote.status === 'ok' || quote.status === 'loading' ? quote.delivery : null
  const total = cart.subtotal + (d?.total ?? 0)
  const wait = cart.settings?.waitMinutes ?? 20

  const blocker =
    n < 2 ? 'Votre panier n’a plus qu’une boutique.'
    : !coords ? 'Choisissez l’adresse de livraison.'
    : quote.status === 'error' ? quote.message
    : !isValidSenegalMobile(phone) ? 'Indiquez votre numéro de téléphone.'
    : quote.status !== 'ok' ? 'Calcul du prix de la livraison…'
    : null

  async function confirm() {
    if (blocker) { setTouched(true); if (!coords) setEditing(true); return }
    setSending(true)
    setError(null)
    try {
      const r = await submitGroup({
        carts: cartsOf(shops),
        customerName: name.trim() || undefined,
        customerPhone: `+221${phone}`,
        deliveryAddress: address.trim() || 'Point placé sur la carte',
        deliveryLatitude: coords.lat,
        deliveryLongitude: coords.lng,
        landmark: landmark.trim() || undefined,
        customerPaymentMethod: pay,
        expectedDeliveryTotal: d.total,
        website,
      })
      saveClient({ name: name.trim(), phone, address: address.trim(), coords, landmark: landmark.trim() })
      if (!r.id) { navigate('/market'); return }
      rememberOrder({ id: r.id, kind: 'group', merchantId: shops[0]?.id, merchantName: shops.map(s => s.name).join(' + ') })
      if (voice.blob) await uploadLandmarkVoice('group', r.id, voice.blob)
      navigate(`/market/suivi/${r.id}`, { replace: true, state: { justOrdered: true } })
      cart.clear()
    } catch (e) {
      if (e.code === 'DELIVERY_PRICE_CHANGED') { setNonce(x => x + 1); setError('Le prix de la livraison a changé. Vérifiez le total puis confirmez à nouveau.') }
      else setError(e.message)
    } finally { setSending(false) }
  }

  const zoneLine = !coords ? null
    : quote.status === 'error' ? { bad: true, text: quote.code === 'OUT_OF_ZONE' ? 'Hors de la zone de livraison' : 'Prix indisponible', retry: quote.code !== 'OUT_OF_ZONE' }
    : quote.status !== 'ok' ? { text: 'Calcul du trajet…' }
    : { ok: true, text: 'Dans la zone de livraison' }
  const spots = SPOTS[Math.min(Math.max(n, 1), 3)]
  const eta = d?.durationMin != null ? d.durationMin + PREP_MIN + STOP_MIN * (n - 1) : null

  return (
    <div className="mg">
      <AppBanner />
      <header className="mg-dark mg-hero">
        <GridLines h={350} />
        <div className="map" aria-hidden="true">
          <svg width="390" height="350" viewBox="0 0 390 350" fill="none" style={{ position: 'absolute', inset: 0 }}>
            <path d={ROUTE} stroke="rgba(0,180,216,0.22)" strokeWidth="16" strokeLinecap="round" />
            <path className="draw" d={ROUTE} stroke="#48CAE4" strokeWidth="4" strokeLinecap="round" />
          </svg>
          {shops.slice(0, 3).map((s, i) => <Tile key={s.id} name={s.name} i={i} style={{ left: spots[i][0], top: spots[i][1] }} />)}
          <span className="dest" style={{ left: 296, top: 78 }}><Pin size={20} /></span>
          <span className="rider" style={{ offsetPath: `path('${ROUTE}')` }}><MotoIco /></span>
        </div>
        <div className="top">
          <Link to="/market/panier" className="mg-back" aria-label="Retour au panier"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg></Link>
          <span className="mg-ttl"><span>ÉTAPE 1 SUR 2</span><strong>Livraison</strong></span>
          <span className="mg-steps" aria-hidden="true"><i className="on" /><i /></span>
        </div>
        {d && (
          <div className="chips">
            {eta != null && <span className="mg-glass">~{eta} min</span>}
            <span className="mg-glass">{n} retraits{d.routeKm != null ? ` · ${String(d.routeKm).replace('.', ',')} km` : ''}</span>
          </div>
        )}
      </header>

      <main className="mg-body">
        <div className="mg-col mg-stack">
          {n < 2 ? (
            <section className="mg-card mg-empty">
              <strong>{n ? 'Une seule boutique dans votre panier' : 'Votre panier est vide'}</strong>
              <p>{n ? 'Commandez-la directement.' : 'Ajoutez des articles depuis le Market.'}</p>
              <Link to={n ? '/market/commande' : '/market'} className="mg-go">{n ? 'Commander' : 'Voir le Market'}<Arrow /><span className="mg-shine" /></Link>
            </section>
          ) : (
            <>
              <section className="mg-card mg-pad mg-rise" style={{ animationDelay: '.1s' }} aria-label="Adresse de livraison">
                <div className="mg-addr">
                  <span className="ico"><Pin size={20} stroke="#0077B6" /></span>
                  <span className="txt">
                    <strong>{coords ? address || 'Point placé sur la carte' : 'Où livrer ?'}</strong>
                    {zoneLine
                      ? <span className={zoneLine.bad ? 'bad' : zoneLine.ok ? 'ok' : ''}>{zoneLine.text}{zoneLine.retry && <> · <button type="button" onClick={() => setNonce(x => x + 1)}>Réessayer</button></>}</span>
                      : <span className={touched ? 'bad' : ''}>Choisissez votre adresse</span>}
                  </span>
                  <button type="button" className={coords ? 'mg-edit' : 'mg-edit primary'} onClick={() => setEditing(true)}>{coords ? 'Modifier' : 'Choisir'}</button>
                </div>
                <AccountAddresses current={coords} onPick={a => { setAddress(a.address); setCoords({ lat: a.lat, lng: a.lng }); if (a.landmark) setLandmark(a.landmark) }} />
                <LandmarkField text={landmark} onText={setLandmark} voice={voice} />
              </section>

              <section className="mg-card mg-pad mg-rise" style={{ animationDelay: '.2s' }} aria-label="Vos coordonnées">
                <span className="mg-kicker dap-h">VOS COORDONNÉES<AccountPill /></span>
                <label className="mg-field">Prénom et nom
                  <input type="text" value={name} maxLength={80} autoComplete="name" onChange={e => setName(e.target.value)} />
                </label>
                <label className="mg-field">Téléphone
                  <span className={`mg-phone${touched && !isValidSenegalMobile(phone) ? ' bad' : ''}`}>
                    <span>+221</span>
                    <input type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="77 123 45 67" value={formatLocalPhone(phone)} onChange={e => setPhone(localPhoneDigits(e.target.value))} />
                  </span>
                </label>
                <span className="mg-muted">{inApp() ? 'Le coursier vous appelle à l’arrivée.' : 'Sans compte. Le coursier vous appelle à l’arrivée.'}</span>
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="mg-hp" value={website} onChange={e => setWebsite(e.target.value)} />
              </section>

              <section className="mg-card mg-pad mg-rise" style={{ animationDelay: '.3s' }} aria-label="Paiement">
                <div className="mg-paytop"><span className="mg-kicker">PAIEMENT À LA LIVRAISON</span><span>Rien à payer maintenant</span></div>
                <div className="mg-pays">
                  {PAYS.map(p => (
                    <button key={p.key} type="button" aria-pressed={pay === p.key} onClick={() => setPay(p.key)}>
                      <PayLogo k={p.key} />{p.name}
                      {pay === p.key && <span className="tick"><Check size={11} /></span>}
                    </button>
                  ))}
                </div>
                <span className="mg-muted">Vous payez tout au coursier. Il reverse à chaque boutique sa part.</span>
              </section>

              <section className="mg-card mg-recap mg-rise" style={{ animationDelay: '.4s' }} aria-label="Récapitulatif">
                <div style={{ padding: '18px 18px 6px' }}><span className="mg-kicker">RÉCAPITULATIF</span></div>
                {shops.map((s, i) => (
                  <div key={s.id} className="row">
                    <Tile name={s.name} i={i} />
                    <span className="txt"><strong>{s.name}</strong><span>{shortList(s.items)}</span></span>
                    <strong>{price(s.subtotal)}</strong>
                  </div>
                ))}
                <div className="fees">
                  <div><span><MotoIco size={16} stroke="#0077B6" />Livraison à moto</span><span className="mg-num">{d ? price(d.base) : coords ? '…' : '—'}</span></div>
                  {d && d.extra > 0 && <div><span>{n - 1} retrait{n > 2 ? 's' : ''} en plus</span><span className="mg-num">{price(d.extra)}</span></div>}
                </div>
                <div className="tot"><strong>Total</strong><strong>{price(total)}</strong></div>
              </section>

              <div className="mg-wait mg-rise" style={{ animationDelay: '.5s' }}>
                <svg width="34" height="34" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="none" stroke="#CAF0F8" strokeWidth="8" /><circle className="run" cx="40" cy="40" r="34" fill="none" stroke="#00B4D8" strokeWidth="8" strokeLinecap="round" strokeDasharray="214" /></svg>
                <span>Chaque boutique a <b>{wait} min</b> pour accepter. Si l’une ne répond pas, on vous livre le reste et vous ne payez que ce qui arrive.</span>
              </div>

              {(error || (touched && blocker)) && <p className="mg-err" role="alert">{error || blocker}</p>}
            </>
          )}
        </div>
      </main>

      {n >= 2 && (
        <div className="mg-foot">
          <span className="sum"><span>À payer à l’arrivée</span><strong>{price(total)}</strong></span>
          <button type="button" className="mg-go" onClick={confirm} disabled={sending}>{sending ? 'Envoi…' : 'Confirmer'}{!sending && <Arrow />}<span className="mg-shine" /></button>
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
