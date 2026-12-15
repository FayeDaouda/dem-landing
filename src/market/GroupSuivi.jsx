// DEM Market — suivi d'une commande à plusieurs boutiques
// (dem.sn/market/suivi/:id). Planches 4 (suivi en direct) et 5 (une boutique
// n'a pas répondu) de la maquette validée le 14/12. Données :
// GET /public/market/group/:id, relu toutes les 5 s tant que ce n'est pas fini.
import { CancelSheet } from './cancel.jsx'
import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { fetchGroup } from './api.js'
import { price } from './ui.jsx'
import { Arrow, Check, GridLines, MotoIco, PAY_LABEL, Pin, Tile, initials } from './group.jsx'
import { useLightPage } from '../shop/ui.jsx'
import './group.css'
import { AfterOrderSheet, AppBanner } from './appUi.jsx'

const POLL_MS = 5000
const PREP_MIN = 10
const STOP_MIN = 5
const FAILED = ['REJECTED', 'NO_ANSWER', 'CANCELLED']
const ROUTE_SHOPS = 'M60 302 C 110 266, 128 282, 165 246 S 236 234, 262 202'
const ROUTE_HOME = 'M262 202 C 288 170, 298 152, 318 130'
const SPOTS = { 1: [[242, 182]], 2: [[40, 282], [242, 182]], 3: [[40, 282], [145, 226], [242, 182]] }

const hhmm = d => (d ? new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Dakar' }) : '')
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` }
const names = list => list.map(s => s.name).join(list.length > 2 ? ', ' : ' et ')

function useNow(active) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return undefined
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [active])
  return now
}

export default function GroupSuivi() {
  useLightPage('#F3F7FB')
  const { id } = useParams()
  const justOrdered = !!useLocation().state?.justOrdered
  const [data, setData] = useState(null)
  const [failure, setFailure] = useState(null) // 404 | 410 | 'network'
  const [view, setView] = useState('live') // live | detail
  const [asking, setAsking] = useState(false) // fenêtre d'annulation
  const [nonce, setNonce] = useState(0) // relecture après l'annulation
  const seenKey = `dem.market.groupe.vu.${id}`

  useEffect(() => {
    let off = false
    let timer = null
    const ctrl = new AbortController()
    async function load() {
      try {
        const g = await fetchGroup(id, ctrl.signal)
        if (off) return
        setData(g)
        setFailure(null)
        // Une boutique manque : on le montre une fois (planche 5)
        if (g.shops.some(s => FAILED.includes(s.step)) && g.status !== 'WAITING') {
          try {
            if (!sessionStorage.getItem(seenKey)) { sessionStorage.setItem(seenKey, '1'); setView('detail') }
          } catch { /* stockage indisponible */ }
        }
        if (!['DELIVERED', 'CANCELLED'].includes(g.status)) timer = setTimeout(load, POLL_MS)
      } catch (e) {
        if (off || e.name === 'AbortError') return
        if (e.status === 404 || e.status === 410) { setFailure(e.status); return }
        setFailure('network')
        timer = setTimeout(load, POLL_MS * 2)
      }
    }
    load()
    return () => { off = true; clearTimeout(timer); ctrl.abort() }
  }, [id, seenKey, nonce])

  const ended = data && ['DELIVERED', 'CANCELLED'].includes(data.status)
  const now = useNow(!!data && !ended)
  const ref = `N° ${String(id).replace(/-/g, '').slice(0, 5).toUpperCase()}`

  if (failure === 404 || failure === 410 || (!data && failure)) {
    return (
      <div className="mg">
        <div className="mg-dark" style={{ padding: '18px 16px 80px' }}>
          <GridLines h={200} />
          <div className="mg-col mg-bar"><span className="mg-ttl"><span>{ref}</span><strong>Suivi en direct</strong></span></div>
        </div>
        <div className="mg-part-body"><div className="mg-col mg-stack">
          <section className="mg-card mg-empty">
            <strong>{failure === 410 ? 'Ce suivi n’est plus disponible' : failure === 404 ? 'Commande introuvable' : 'Connexion impossible'}</strong>
            <p>{failure === 'network' ? 'Vérifiez votre réseau : la page se met à jour toute seule.' : 'Vérifiez le lien reçu, ou retournez au Market.'}</p>
            <Link to="/market" className="mg-go">Retour au Market<Arrow /><span className="mg-shine" /></Link>
          </section>
        </div></div>
      </div>
    )
  }
  if (!data) return <div className="mg" />

  if (view === 'detail' || data.status === 'CANCELLED') {
    return <Detail data={data} refLabel={ref} onBack={data.status === 'CANCELLED' ? null : () => setView('live')} />
  }
  return <Live data={data} refLabel={ref} now={now} onDetail={() => setView('detail')} />
}

// ── Planche 4 : suivi en direct ──────────────────────────────────────────────
function Live({ data, refLabel, now, onDetail }) {
  const { status, shops, courier } = data
  const live = shops.filter(s => !FAILED.includes(s.step))
  const first = courier?.firstName || 'Votre coursier'
  const nextPick = live.find(s => s.step !== 'PICKED_UP' && s.step !== 'DELIVERED')
  const ended = status === 'DELIVERED'

  // Arrivée estimée : départ de la course + trajet + préparation + retraits
  const eta = useMemo(() => {
    if (!data.launchedAt || data.durationMin == null) return null
    return new Date(new Date(data.launchedAt).getTime() + (data.durationMin + PREP_MIN + STOP_MIN * Math.max(0, live.length - 1)) * 60000)
  }, [data.launchedAt, data.durationMin, live.length])
  const left = eta ? Math.round((eta.getTime() - now) / 60000) : null

  const head = status === 'WAITING'
    ? { kicker: 'RÉPONSE DES BOUTIQUES', big: mmss(new Date(data.deadlineAt).getTime() - now), pill: 'temps restant', title: 'Les boutiques confirment votre commande' }
    : ended
      ? { kicker: 'LIVRÉE À', big: hhmm(data.deliveredAt), pill: 'Merci !', title: 'Votre commande est livrée' }
      : {
        kicker: 'ARRIVÉE ESTIMÉE', big: eta ? hhmm(eta) : '—',
        pill: left == null ? 'calcul…' : left > 1 ? `dans ~${left} min` : 'd’un instant à l’autre',
        title: status === 'SEARCHING' ? 'On cherche votre coursier' : status === 'ON_THE_WAY' ? `${first} arrive chez vous` : `${first} récupère vos articles`,
      }
  // 4 segments : envoyée, acceptée, retraits, en route
  const done = { WAITING: 1, SEARCHING: 2, PICKING_UP: 2, ON_THE_WAY: 3, DELIVERED: 4 }[status] ?? 1
  const partial = status === 'WAITING' || status === 'PICKING_UP' || status === 'ON_THE_WAY'

  const tile = s => {
    if (FAILED.includes(s.step)) return { cls: 'off', text: s.step === 'REJECTED' ? 'A refusé' : s.step === 'NO_ANSWER' ? 'Pas de réponse' : 'Annulée' }
    if (s.step === 'PICKED_UP' || s.step === 'DELIVERED') return { cls: 'done', icon: true, text: s.step === 'DELIVERED' ? 'Livré' : 'Récupéré' }
    if (s.step === 'WAITING') return { cls: 'now', dot: true, text: 'En attente' }
    if (s.step === 'COURIER_COMING') return s === nextPick && status === 'PICKING_UP' ? { cls: 'now', dot: true, text: 'Retrait en cours' } : { cls: '', text: 'Ensuite' }
    return { cls: 'done', icon: true, text: 'Acceptée' }
  }

  const accepted = shops.filter(s => s.acceptedAt).sort((a, b) => new Date(b.acceptedAt) - new Date(a.acceptedAt))[0]
  const steps = [
    { label: 'Commande envoyée', at: hhmm(data.createdAt), state: 'done' },
    status === 'WAITING'
      ? { label: 'Réponse des boutiques', at: 'en cours', state: 'now' }
      : { label: live.length === shops.length ? `Les ${shops.length} boutiques ont accepté` : `${live.length} boutique${live.length > 1 ? 's' : ''} sur ${shops.length} ${live.length > 1 ? 'ont' : 'a'} accepté`, at: hhmm(accepted?.acceptedAt), state: 'done' },
    ...(status === 'SEARCHING' ? [{ label: 'Recherche du coursier', at: 'en cours', state: 'now' }] : []),
    ...live.map(s => (s.pickedUpAt
      ? { label: `Récupéré chez ${s.name}`, at: hhmm(s.pickedUpAt), state: 'done' }
      : { label: `Retrait chez ${s.name}`, at: s === nextPick && status === 'PICKING_UP' ? 'en cours' : '', state: s === nextPick && status === 'PICKING_UP' ? 'now' : 'todo' })),
    { label: 'En route vers vous', at: status === 'ON_THE_WAY' ? 'en cours' : '', state: status === 'ON_THE_WAY' ? 'now' : ended ? 'done' : 'todo' },
    { label: 'Livrée', at: ended ? hhmm(data.deliveredAt) : '', state: ended ? 'done' : 'todo' },
  ]

  const spots = SPOTS[Math.min(Math.max(shops.length, 1), 3)]
  const riding = status === 'PICKING_UP' || status === 'ON_THE_WAY'

  return (
    <div className="mg">
      <AppBanner />
      {justOrdered && <AfterOrderSheet path={`/market/suivi/${id}`} />}
      <header className="mg-dark mg-hero" style={{ height: 400 }}>
        <GridLines h={400} />
        <div className="map" style={{ height: 400 }} aria-hidden="true">
          <svg width="390" height="400" viewBox="0 0 390 400" fill="none" style={{ position: 'absolute', inset: 0 }}>
            <path d={ROUTE_SHOPS} stroke="rgba(0,180,216,0.22)" strokeWidth="16" strokeLinecap="round" />
            <path className="draw" d={ROUTE_SHOPS} stroke="#48CAE4" strokeWidth="4" strokeLinecap="round" style={{ animationDuration: '2s' }} />
            <path d={ROUTE_HOME} stroke={status === 'ON_THE_WAY' || ended ? '#48CAE4' : 'rgba(255,255,255,0.45)'} strokeWidth="3" strokeLinecap="round" strokeDasharray="2 8" />
          </svg>
          {shops.slice(0, 3).map((s, i) => {
            const picked = s.step === 'PICKED_UP' || s.step === 'DELIVERED'
            const off = FAILED.includes(s.step)
            return (
              <Tile key={s.name + i} name={s.name} i={i} style={{ left: spots[i][0], top: spots[i][1], opacity: off ? 0.35 : 1 }}>
                {picked && <span style={{ position: 'absolute', inset: 0, borderRadius: 11, background: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Check size={16} stroke="#FFFFFF" /></span>}
              </Tile>
            )
          })}
          <span className={`dest${ended ? '' : ' dim'}`} style={{ left: 296, top: 108 }}><Pin size={18} stroke={ended ? '#03045E' : '#FFFFFF'} /></span>
          {riding && (
            <span className="rider" style={{ width: 40, height: 40, borderRadius: 13, offsetPath: `path('${status === 'ON_THE_WAY' ? ROUTE_HOME : ROUTE_SHOPS}')`, animation: 'mg-ride 6s 2s cubic-bezier(.5,0,.5,1) infinite alternate both' }}><MotoIco /></span>
          )}
        </div>
        <div className="top">
          <span className="mg-ttl"><span>{refLabel}</span><strong>Suivi en direct</strong></span>
          {!ended && <span className="mg-live"><i />EN DIRECT</span>}
        </div>
      </header>

      <div className="mg-track-body">
        <div className="mg-col mg-stack">
          <section className="mg-card mg-eta mg-rise" style={{ animationDelay: '.1s' }} aria-live="polite">
            <div className="head">
              <span><span className="mg-kicker">{head.kicker}</span><strong>{head.big}</strong></span>
              <span className="pill">{head.pill}</span>
            </div>
            <div className="segs" aria-hidden="true">
              {[0, 1, 2, 3].map(i => (
                <span key={i} className={i < done ? 'on' : ''}>{i === done && partial && <i />}</span>
              ))}
            </div>
            <strong>{head.title}</strong>
            <div className="mg-tiles">
              {shops.map((s, i) => {
                const t = tile(s)
                return (
                  <span key={s.name + i} className={t.cls}>
                    <strong>{s.name}</strong>
                    <span>{t.icon && <Check size={12} stroke="#0B7A4B" />}{t.dot && <i />}{t.text}</span>
                  </span>
                )
              })}
            </div>
          </section>

          <section className="mg-card mg-steps-list mg-rise" style={{ animationDelay: '.2s' }} aria-label="Étapes">
            {steps.map((s, i) => (
              <div key={i} className={s.state}>
                <span className="dot">{s.state === 'done' ? <Check /> : s.state === 'now' ? <i /> : null}</span>
                <span className="lbl">{s.label}</span>
                {s.at && <span className="at">{s.at}</span>}
              </div>
            ))}
          </section>

          {courier && !ended && (
            <section className="mg-card mg-courier mg-rise" style={{ animationDelay: '.3s' }}>
              <span className="ava">
                {courier.avatar ? <img src={courier.avatar} alt="" /> : initials(courier.firstName || 'DEM')}
                <i><MotoIco size={12} stroke="#48CAE4" /></i>
              </span>
              <span className="txt"><strong>{courier.firstName || 'Votre coursier'}</strong><span>Coursier DEM · il vous appelle à l’arrivée</span></span>
            </section>
          )}

          <div className="mg-pay mg-rise" style={{ animationDelay: '.4s' }}>
            <span><span>{ended ? 'Payé à l’arrivée' : 'À payer à l’arrivée'}{data.customerPaymentMethod ? ` · ${PAY_LABEL[data.customerPaymentMethod] ?? ''}` : ''}</span><strong>{price(data.totalAmount)}</strong></span>
            <button type="button" onClick={onDetail}>Détail</button>
          </div>
          {ended && <Link to="/market" className="mg-go wide">Retour au Market<Arrow /><span className="mg-shine" /></Link>}
          {data.cancellable && <button type="button" className="cx-link" onClick={() => setAsking(true)}>Annuler la commande</button>}
          {asking && (
            <CancelSheet kind="group" id={data.id} summary={`Commande groupée · ${price(data.totalAmount)}`}
              onClose={() => setAsking(false)} onCancelled={() => { setAsking(false); setNonce(n => n + 1) }} />
          )}
        </div>
      </div>
    </div>
  )
}

// ── Planche 5 : détail, une boutique n'a pas répondu ────────────────────────
function Detail({ data, refLabel, onBack }) {
  const failed = data.shops.filter(s => FAILED.includes(s.step))
  const live = data.shops.filter(s => !FAILED.includes(s.step))
  const cancelled = data.status === 'CANCELLED' || !live.length
  const noAnswer = failed.some(s => s.step === 'NO_ANSWER')
  const waited = Math.max(0, Math.min(new Date(data.deadlineAt).getTime(), Date.now()) - new Date(data.createdAt).getTime())
  const oldTotal = data.shops.reduce((t, s) => t + s.subtotal, 0) + (data.initialDelivery ?? data.delivery?.total ?? 0)
  const many = failed.length > 1

  return (
    <div className="mg">
      <div className="mg-dark mg-part-head">
        <GridLines h={320} />
        <div className="mg-col">
          <div className="mg-bar">
            {onBack
              ? <button type="button" className="mg-back" aria-label="Retour au suivi" onClick={onBack} style={{ cursor: 'pointer' }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg></button>
              : <Link to="/market" className="mg-back" aria-label="Retour au Market"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg></Link>}
            <span className="mg-ttl"><span>{refLabel}</span><strong>{failed.length ? 'Suivi en direct' : 'Détail'}</strong></span>
          </div>
          {failed.length > 0 && (
            <div className="mg-ring">
              <svg width="120" height="120" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="5" /><circle className="run" cx="40" cy="40" r="34" fill="none" stroke="#FDB022" strokeWidth="5" strokeLinecap="round" strokeDasharray="214" /></svg>
              <span><strong>{mmss(waited)}</strong><small>écoulées</small></span>
            </div>
          )}
        </div>
      </div>

      <div className="mg-part-body">
        <div className="mg-col mg-stack">
          {failed.length > 0 && (
            <section className="mg-card mg-why mg-rise" style={{ animationDelay: '.2s' }}>
              <span className="mg-kicker">
                {cancelled ? 'AUCUNE BOUTIQUE N’A ACCEPTÉ'
                  : noAnswer ? (many ? 'DES BOUTIQUES N’ONT PAS RÉPONDU' : 'UNE BOUTIQUE N’A PAS RÉPONDU')
                  : (many ? 'DES BOUTIQUES ONT REFUSÉ' : 'UNE BOUTIQUE A REFUSÉ')}
              </span>
              <strong>{cancelled ? 'Votre commande est annulée' : 'On vous livre quand même le reste'}</strong>
              <p>
                {cancelled
                  ? 'Aucune boutique n’a pu accepter votre commande. Vous n’avez rien à payer.'
                  : `${names(failed)} ${noAnswer ? `n’${many ? 'ont' : 'a'} pas accepté en ${Math.max(1, Math.round((new Date(data.deadlineAt) - new Date(data.createdAt)) / 60000))} minutes` : `ne ${many ? 'peuvent' : 'peut'} pas préparer votre commande`}. Votre commande de ${names(live)} part maintenant. Vous ne payez rien pour ${names(failed)}.`}
              </p>
            </section>
          )}

          <section className="mg-card mg-left mg-rise" style={{ animationDelay: '.35s' }} aria-label="Récapitulatif">
            {data.shops.map((s, i) => {
              const off = FAILED.includes(s.step)
              return off ? (
                <div key={s.name + i} className="row off">
                  <span className="ico ko"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#5A6480" strokeWidth="3" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></span>
                  <span className="name">{s.name}</span><span>{price(s.subtotal)}</span>
                </div>
              ) : (
                <div key={s.name + i} className="row">
                  <span className="ico ok"><Check stroke="#FFFFFF" /></span>
                  <strong className="name">{s.name}</strong><strong>{price(s.subtotal)}</strong>
                </div>
              )
            })}
            {!cancelled && <div className="fee"><span>Livraison à moto</span><span>{price(data.delivery?.total ?? 0)}</span></div>}
            <div className="new">
              <span>
                <span>{cancelled ? 'À payer' : failed.length ? 'Nouveau total à l’arrivée' : 'Total à l’arrivée'}</span>
                {failed.length > 0 && <s>{price(oldTotal)}</s>}
              </span>
              <strong>{price(cancelled ? 0 : data.totalAmount)}</strong>
            </div>
          </section>

          {onBack && <button type="button" className="mg-go wide mg-rise" style={{ animationDelay: '.5s' }} onClick={onBack}>Suivre ma livraison<Arrow /><span className="mg-shine" /></button>}
          <Link to="/market" className="mg-ghost mg-rise" style={{ animationDelay: '.55s' }}>{failed.length ? 'Commander ailleurs ce qui manque' : 'Retour au Market'}</Link>
        </div>
      </div>
    </div>
  )
}
