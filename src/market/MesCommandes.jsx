// DEM Market — « Mes commandes » (dem.sn/market/commandes). Maquette validée
// le 14/12 (canevas 27DK9fXJFwLwGDt4GsUx4r, planche 3). Les commandes passées
// sur ce téléphone (7 jours, 10 au plus), état relu au serveur.
import { CancelSheet } from './cancel.jsx'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import './market.css'
import './mobile.css'
import { fetchGroup } from './api.js'
import { useCart, useStickyHeader } from './store.js'
import { PATHS, Svg, price } from './ui.jsx'
import { MarketTabs, LIVE_MS, trackPath } from './tabs.jsx'
import { initials } from './group.jsx'
import { AppBanner } from './appUi.jsx'
import { offerApp, openInApp, storeUrl } from './appBridge.js'
import { API_URL, SUPPORT_WHATSAPP, markOrderDone, recentOrders, useLightPage } from '../shop/ui.jsx'

const REFRESH_MS = 30000
const STEPS = ['Envoyée', 'Acceptée', 'En route', 'Livrée']
const GRAD = 'linear-gradient(135deg,#00B4D8,#0096C7 45%,#0077B6)'
const LIVE_AV = [GRAD, 'linear-gradient(135deg,#15803D,#0077B6)']
const PAST_AV = [GRAD, '#B45309', '#023E8A', '#15803D']
const PCT = [14, 40, 72, 100]

const hhmm = d => (d ? new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '')
const day = d => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
const refOf = id => String(id).replace(/-/g, '').slice(0, 5).toUpperCase()

// Commande d'une boutique (GET /public/suivi/:id)
function fromRequest(o, d) {
  const s = d.stage
  const ended = s === 'DELIVERED' ? 'done' : ['CANCELLED', 'REJECTED', 'EXPIRED'].includes(s) ? 'cancel' : null
  const eta = d.etaAt ? `arrive vers ${hhmm(d.etaAt)}` : null
  const map = {
    AWAITING_PAYMENT: [0, 'À payer', 'paiement en attente'],
    RECEIVED: [0, 'Envoyée', 'la boutique confirme'],
    CONFIRMED: [1, 'Acceptée', 'la boutique prépare'],
    PREPARING: [1, 'En préparation', 'la boutique prépare'],
    READY: [1, 'Prête', 'on cherche le coursier'],
    SCHEDULED: [1, 'Programmée', 'livraison à l’heure prévue'],
    SEARCHING: [1, 'Acceptée', 'on cherche le coursier'],
    PICKUP: [2, 'Coursier en chemin', eta || 'retrait à la boutique'],
    ON_THE_WAY: [2, 'En route', eta || 'le coursier arrive'],
  }
  const [step, status, hint] = map[s] ?? [0, 'Envoyée', '']
  return {
    shop: d.merchant?.name || o.merchantName || 'Boutique DEM',
    ini: initials(d.merchant?.name || o.merchantName),
    meta: `N° ${String(d.reference || refOf(o.id)).slice(0, 5)} · envoyée à ${hhmm(d.times?.received || o.at)}`,
    total: d.total, step, status, hint, ended,
    cancel: d.cancellable ? { kind: 'request', paid: !!d.payment?.paidAt } : null,
  }
}

// Panier à plusieurs boutiques (GET /public/market/group/:id)
function fromGroup(o, g) {
  const s = g.status
  const ended = s === 'DELIVERED' ? 'done' : s === 'CANCELLED' ? 'cancel' : null
  const map = {
    WAITING: [0, 'Envoyée', 'les boutiques confirment'],
    LAUNCHING: [1, 'Acceptée', 'on cherche le coursier'],
    LAUNCHED: [1, 'Acceptée', 'on cherche le coursier'],
    SEARCHING: [1, 'Acceptée', 'on cherche le coursier'],
    PICKING_UP: [1, 'Retraits en cours', 'le coursier passe aux boutiques'],
    ON_THE_WAY: [2, 'En route', 'le coursier arrive'],
  }
  const [step, status, hint] = map[s] ?? [0, 'Envoyée', '']
  const names = (g.shops ?? []).map(x => x.name)
  return {
    shop: names.join(' + ') || o.merchantName || 'Commande groupée',
    ini: String(names.length || 2),
    meta: `Commande groupée · N° ${refOf(o.id)}`,
    total: g.totalAmount, step, status, hint, ended,
    cancel: g.cancellable ? { kind: 'group', paid: false } : null,
  }
}

async function load(o, signal) {
  if (o.kind === 'group') return fromGroup(o, await fetchGroup(o.id, signal))
  const r = await fetch(`${API_URL}/public/suivi/${encodeURIComponent(o.id)}`, { signal })
  if (!r.ok) { const e = new Error('suivi'); e.status = r.status; throw e }
  return fromRequest(o, await r.json())
}

export default function MesCommandes() {
  useLightPage('#F6F9FB')
  useStickyHeader()
  const cart = useCart()
  const orders = useMemo(() => recentOrders(), [])
  const [info, setInfo] = useState({}) // id → carte | { gone } | { error }
  const [view, setView] = useState(null) // cur | past (choisi au premier chargement)
  const [asking, setAsking] = useState(null) // { o, c } : fenêtre d'annulation
  const [nonce, setNonce] = useState(0) // relecture après une annulation

  useEffect(() => {
    const prev = document.title
    document.title = 'Mes commandes · DEM Market'
    return () => { document.title = prev }
  }, [])

  useEffect(() => {
    const ctrl = new AbortController()
    let timer = null
    const run = () => {
      if (document.hidden) { timer = setTimeout(run, REFRESH_MS); return }
      Promise.all(orders.map(o => load(o, ctrl.signal)
      .then(c => { if (c.ended) markOrderDone(o.id); return [o.id, c] })
      .catch(e => [o.id, e.name === 'AbortError' ? null : (e.status === 404 || e.status === 410) ? { gone: true } : { error: true }])))
      .then(rows => {
        if (ctrl.signal.aborted) return
        setInfo(prev => {
          const next = { ...prev }
          for (const [id, c] of rows) if (c && !(c.error && prev[id] && !prev[id].error)) next[id] = c
          return next
        })
        if (rows.some(([, c]) => c && !c.ended && !c.gone)) timer = setTimeout(run, REFRESH_MS)
      })
    }
    if (orders.length) run()
    return () => { ctrl.abort(); clearTimeout(timer) }
  }, [orders, nonce])

  const ready = orders.every(o => info[o.id])
  const isLive = o => {
    const c = info[o.id]
    if (!c || c.gone) return false
    if (c.error) return !o.done && Date.now() - o.at < LIVE_MS
    return !c.ended
  }
  const live = orders.filter(isLive)
  const past = orders.filter(o => info[o.id] && !info[o.id].gone && !isLive(o))
  const cur = (view ?? (ready && !live.length && past.length ? 'past' : 'cur')) === 'cur'

  return (
    <div className={`mk mo mm-tabs${cart.count ? ' has-cart' : ''}`}>
      <AppBanner />
      <header className="mo-head">
        <div className="in">
          <Link to="/market" className="mo-home mm-only-d"><Svg d={PATHS.left} size={16} stroke="#0077B6" width={2.2} />Retour au Market</Link>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <h1>Mes commandes</h1>
            <span className="sub">Les commandes passées sur ce téléphone</span>
          </div>
          <div role="tablist" className="mo-seg" aria-label="Mes commandes">
            <button type="button" role="tab" aria-selected={cur} onClick={() => setView('cur')}>En cours{live.length ? ` (${live.length})` : ''}</button>
            <button type="button" role="tab" aria-selected={!cur} onClick={() => setView('past')}>Terminées</button>
          </div>
        </div>
      </header>

      <main className="mo-list" role="tabpanel">
        {orders.length > 0 && !ready && !Object.keys(info).length ? (
          <><div className="mo-skel" /><div className="mo-skel" style={{ opacity: .6 }} /></>
        ) : cur ? (
          <>
            {live.length ? live.map((o, i) => <LiveCard key={o.id} o={o} c={info[o.id]} i={i} onCancel={(oo, cc) => setAsking({ o: oo, c: cc })} />) : (
              <Empty title="Aucune commande en cours" text="Vos commandes en cours s’affichent ici, avec leur suivi en direct." />
            )}
            {offerApp() && (
              <button type="button" className="mo-app" onClick={() => openInApp('/market/commandes', () => { window.location.href = storeUrl() })}>
                <span>Avec l’app DEM, vos commandes vous suivent sur tous vos téléphones.</span>
                <span>Ouvrir ›</span>
              </button>
            )}
          </>
        ) : past.length ? (
          <div className="mo-past">
            {past.map((o, i) => <PastRow key={o.id} o={o} c={info[o.id]} i={i} />)}
          </div>
        ) : (
          <Empty title="Pas encore de commande terminée" text="Vos commandes livrées ou annulées des 7 derniers jours s’affichent ici." />
        )}
      </main>

      {asking && (
        <CancelSheet kind={asking.c.cancel.kind} id={asking.o.id} paid={asking.c.cancel.paid}
          summary={[asking.c.meta?.split(' · ')[0], asking.c.shop, asking.c.total > 0 ? price(asking.c.total) : null].filter(Boolean).join(' · ')}
          onClose={() => setAsking(null)} onCancelled={() => { setAsking(null); setNonce(n => n + 1) }} />
      )}
      <MarketTabs active="orders" cart={cart} />
    </div>
  )
}

function LiveCard({ o, c, i, onCancel }) {
  const unknown = c.error
  const step = unknown ? 0 : c.step
  const help = `https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(`Bonjour, j'ai besoin d'aide pour ma commande N° ${refOf(o.id)}.`)}`
  return (
    <article className="mo-card mm-rise" style={{ animationDelay: `${i * 0.08}s` }}>
      <div className="mo-top">
        <span className="mo-ava" style={{ background: LIVE_AV[i % 2] }}>{unknown ? initials(o.merchantName) : c.ini}</span>
        <span className="mo-who">
          <strong>{unknown ? o.merchantName || 'Votre commande' : c.shop}</strong>
          <span>{unknown ? `N° ${refOf(o.id)} · envoyée à ${hhmm(o.at)}` : c.meta}</span>
        </span>
        {!unknown && c.total > 0 && <strong>{price(c.total)}</strong>}
      </div>
      <div className="mo-state">
        <span className="mo-dot" aria-hidden="true"><i style={{ background: step ? '#00B4D8' : '#E8890C' }} /><i style={{ background: step ? '#00B4D8' : '#E8890C' }} /></span>
        <strong>{unknown ? 'État indisponible' : c.status}</strong>
        <span>{unknown ? 'connexion impossible' : c.hint}</span>
      </div>
      <div className="mo-prog">
        <div className="mo-bar" role="progressbar" aria-label="Avancement" aria-valuemin={0} aria-valuemax={4} aria-valuenow={step + 1} aria-valuetext={STEPS[step]}>
          <span style={{ width: `${PCT[step]}%` }} />
        </div>
        <div className="mo-steps" aria-hidden="true">
          {STEPS.map((s, k) => <span key={s} className={k <= step ? 'done' : undefined}>{s}</span>)}
        </div>
      </div>
      <div className="mo-acts">
        <Link to={trackPath(o)} className="mo-follow">{c.cancel ? 'Suivre' : 'Suivre ma commande'}</Link>
        {c.cancel && <button type="button" className="mo-cancel" onClick={() => onCancel(o, c)}>Annuler</button>}
        <a href={help} target="_blank" rel="noopener noreferrer" className="mo-help" aria-label="Besoin d’aide">
          <Svg d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" size={18} width={2} strokeLinecap="round" strokeLinejoin="round" />Aide
        </a>
      </div>
    </article>
  )
}

function PastRow({ o, c, i }) {
  const unknown = c.error
  const state = unknown ? null : c.ended === 'cancel' ? ['Annulée', '#5A6480'] : ['Livrée', '#15803D']
  return (
    <div className="mo-row mm-rise" style={{ animationDelay: `${0.03 + i * 0.06}s` }}>
      <span className="mo-ava" style={{ background: PAST_AV[i % 4] }}>{unknown ? initials(o.merchantName) : c.ini}</span>
      <span className="mo-who">
        <strong>{unknown ? o.merchantName || 'Commande' : c.shop}</strong>
        <span>
          {day(o.at)}{!unknown && c.total > 0 && ` · ${price(c.total)}`}
          {state && <> · <b style={{ color: state[1] }}>{state[0]}</b></>}
        </span>
      </span>
      {o.merchantId
        ? <Link to={`/commander/${o.merchantId}`} className="mo-again">Recommander</Link>
        : <Link to={trackPath(o)} className="mo-again">Voir</Link>}
    </div>
  )
}

function Empty({ title, text }) {
  return (
    <div className="mo-empty">
      <Svg d={PATHS.bag} size={40} stroke="#0077B6" width={1.4} />
      <strong>{title}</strong>
      <p>{text}</p>
      <Link to="/market">Découvrir les boutiques</Link>
    </div>
  )
}
