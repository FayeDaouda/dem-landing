// DEM Market — fiche produit (maquette validée le 14/12, canevas
// 27DK9fXJFwLwGDt4GsUx4r, planche 2). Feuille du bas sur téléphone, fenêtre
// au centre sur ordinateur. Ouverte par l'historique du navigateur : le
// bouton retour du téléphone la ferme.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import './mobile.css'
import { fetchProducts } from './api.js'
import { PATHS, Svg, price } from './ui.jsx'
import { initials } from './group.jsx'
import { safeImage } from '../shop/boutique/format.js'
import { ReportProduct } from './report.jsx'

// Produits déjà affichés, par id (la fiche se rouvre sans rechargement)
const seen = new Map()

export function useProductSheet() {
  const location = useLocation()
  const navigate = useNavigate()
  const id = location.state?.sheet ?? null
  const product = id ? seen.get(id) ?? null : null
  const open = useCallback(p => {
    seen.set(p.id, p)
    // Depuis une fiche ouverte (« Aussi chez ») : on remplace, un seul retour
    navigate(location.pathname + location.search, { replace: !!id, state: { ...(location.state || {}), sheet: p.id } })
  }, [navigate, location, id])
  const close = useCallback(() => {
    if (window.history.state?.idx > 0) navigate(-1)
    else navigate(location.pathname + location.search, { replace: true, state: { ...(location.state || {}), sheet: null } })
  }, [navigate, location])
  return { product, open, close }
}

const until = d => {
  const t = d ? new Date(d) : null
  return t && !Number.isNaN(t.getTime()) ? `Jusqu’au ${t.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}` : null
}

const FACTS = [
  { title: 'Livré à moto par DEM', text: 'Un coursier DEM récupère votre commande à la boutique.', moto: true },
  { title: 'Wave, Orange Money ou espèces', text: 'À la livraison ou avant, selon la boutique.', d: 'M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM3 10h18', w: 2 },
  { title: 'Prix de livraison affiché avant', text: 'Vous voyez le total avant de confirmer.', d: 'M5 12l5 5L20 7', w: 2.2 },
]

export function ProductSheet({ p, icon, cart, fav, onClose, onOpen }) {
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [tip, setTip] = useState(null)
  const [more, setMore] = useState([])
  const [drag, setDrag] = useState(0)
  const start = useRef(null)
  const box = useRef(null)
  const faved = fav.has(p.id)
  const closed = p.shop.openNow === false
  const area = String(p.shop.area || '').split(',')[0]
  const logo = safeImage(p.shop.logo)
  const img = safeImage(p.image)
  const end = until(p.promoEndsAt)

  // Nouveau produit (« Aussi chez ») : on repart de zéro, en haut
  useEffect(() => {
    setQty(1); setAdded(false); setTip(null)
    box.current?.querySelector('.mm-scroll')?.scrollTo(0, 0)
  }, [p.id])

  useEffect(() => {
    const ctrl = new AbortController()
    fetchProducts({ shop: p.shop.id, page: 1 }, ctrl.signal)
      .then(r => setMore((r.items ?? []).filter(x => x.id !== p.id).slice(0, 10)))
      .catch(() => {})
    return () => ctrl.abort()
  }, [p.shop.id, p.id])

  // Page figée derrière la fiche ; Échap ferme
  useEffect(() => {
    const body = document.body.style
    const prev = body.overflow
    body.overflow = 'hidden'
    const onKey = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    box.current?.focus()
    return () => { body.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [onClose])

  // Ajout refusé (autre boutique, trop loin) : la page montre sa fenêtre
  useEffect(() => { if (cart.pending || cart.blocked) onClose() }, [cart.pending, cart.blocked, onClose])

  const add = async () => {
    const before = cart.qtyOf(p.id)
    if (before > 0) { cart.setItemQty(p.id, Math.min(before + qty, 99)); setAdded(true); return }
    setBusy(true)
    try {
      await cart.add(p)
      if (qty > 1) cart.setItemQty(p.id, qty)
      setAdded(true)
    } finally { setBusy(false) }
  }

  const share = async () => {
    const url = `${window.location.origin}/commander/${p.shop.id}`
    try {
      if (navigator.share) { await navigator.share({ title: p.name, text: `${p.name} · ${price(p.price)} chez ${p.shop.name}`, url }); return }
      await navigator.clipboard.writeText(url)
      setTip('Lien copié')
    } catch (e) {
      if (e?.name !== 'AbortError') setTip('Partage impossible')
    }
    window.setTimeout(() => setTip(null), 1800)
  }

  // Glisser la barre du haut vers le bas ferme la feuille (téléphone)
  const onTouchStart = e => { start.current = e.touches[0].clientY }
  const onTouchMove = e => { if (start.current != null) setDrag(Math.max(0, e.touches[0].clientY - start.current)) }
  const onTouchEnd = () => { if (drag > 90) onClose(); setDrag(0); start.current = null }

  const shown = added && cart.qtyOf(p.id) > 0
  return (
    <div className="mm-sheet" role="dialog" aria-modal="true" aria-labelledby="mm-name">
      <button type="button" className="mm-scrim" aria-label="Fermer la fiche" onClick={onClose} tabIndex={-1} />
      <div className="mm-box" ref={box} tabIndex={-1} style={drag ? { translate: `0 ${drag}px` } : undefined}>
        <div className="mm-bar" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
          <button type="button" className="mm-back" onClick={onClose}>
            <Svg d={PATHS.left} size={22} width={2.4} strokeLinecap="round" strokeLinejoin="round" />Retour
          </button>
          <span className="fill" />
          <button type="button" className="mm-ib" aria-label="Partager" onClick={share}>
            <Svg d="M4 12v8h16v-8M16 6l-4-4-4 4M12 2v14" size={19} width={2.1} strokeLinecap="round" strokeLinejoin="round" />
            {tip && <span className="tip" role="status">{tip}</span>}
          </button>
          <button type="button" className="mm-ib" onClick={() => fav.toggle(p)} aria-pressed={faved}
            aria-label={faved ? 'Retirer des favoris' : 'Ajouter aux favoris'}>
            <Svg d={PATHS.heart} size={20} width={2.1} fill={faved ? '#03045E' : 'none'} strokeLinejoin="round" />
          </button>
        </div>

        <div className="mm-scroll">
          <div className="mm-photo">
            {img
              ? <img src={img} alt="" onError={e => { e.currentTarget.style.display = 'none' }} />
              : <Svg d={icon} size={70} stroke="#0077B6" width={1} />}
            {p.discountPct != null && <span className="chip">Promo −{p.discountPct} %</span>}
          </div>

          <div className="mm-head mm-rise">
            <h1 id="mm-name">{p.name}</h1>
            <div className="prices">
              <strong>{price(p.price)}</strong>
              {p.oldPrice != null && <s>{price(p.oldPrice)}</s>}
              {p.oldPrice != null && end && <span className="until">{end}</span>}
            </div>
          </div>

          <Link to={`/commander/${p.shop.id}`} className="mm-seller mm-rise">
            <span className="mm-ava">{logo ? <img src={logo} alt="" onError={e => { e.currentTarget.style.display = 'none' }} /> : initials(p.shop.name)}</span>
            <span className="who">
              <small>Vendu par</small>
              <strong>{p.shop.name}</strong>
              <span className={closed ? 'closed' : undefined}>{[closed ? 'Fermée' : 'Ouverte', area].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="go">Voir la boutique</span>
          </Link>

          <section className="mm-facts mm-rise" aria-label="Bon à savoir">
            <h2>Bon à savoir</h2>
            {FACTS.map(f => (
              <div key={f.title} className="mm-fact">
                <span>
                  {f.moto ? (
                    <svg width="20" height="20" viewBox="0 0 120 80" fill="none" stroke="#0077B6" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="30" cy="58" r="14" /><circle cx="92" cy="58" r="14" /><path d="M30 58h26l14-22h16l6 22" />
                    </svg>
                  ) : <Svg d={f.d} size={20} stroke="#0077B6" width={f.w} strokeLinecap="round" strokeLinejoin="round" />}
                </span>
                <span><strong>{f.title}</strong><span>{f.text}</span></span>
              </div>
            ))}
          </section>

          {more.length > 0 && (
            <section className="mm-more" aria-label={`Aussi chez ${p.shop.name}`}>
              <h2>Aussi chez {p.shop.name.replace(/^Boutique\s+/i, '')}</h2>
              <div className="row">
                {more.map(m => {
                  const mi = safeImage(m.image)
                  return (
                    <button key={m.id} type="button" onClick={() => onOpen(m)} aria-label={`Voir ${m.name}`}>
                      <span className="ph">{mi ? <img src={mi} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }} /> : <Svg d={PATHS.bag} size={28} stroke="#0077B6" width={1.4} />}</span>
                      <span className="tx"><span>{m.name}</span><strong>{price(m.price)}</strong></span>
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          <ReportProduct key={p.id} productId={p.id} />
        </div>

        <div className="mm-foot">
          {shown && (
            <div className="mm-toast" role="status">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#15803D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
              <span>Ajouté au panier</span>
              {cart.checkoutUrl && <Link to={cart.checkoutUrl}>Voir le panier</Link>}
            </div>
          )}
          <div className="mm-buy">
            <div className="mm-step" role="group" aria-label="Quantité">
              <button type="button" onClick={() => setQty(q => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Un de moins">−</button>
              <strong aria-live="polite">{qty}</strong>
              <button type="button" onClick={() => setQty(q => Math.min(20, q + 1))} disabled={qty >= 20} aria-label="Un de plus">+</button>
            </div>
            <button type="button" className="mm-add" onClick={add} disabled={busy || cart.checking}>
              <b>{busy ? 'Ajout…' : `Ajouter · ${price(p.price * qty)}`}</b>
              <small>Livraison calculée ensuite</small>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
