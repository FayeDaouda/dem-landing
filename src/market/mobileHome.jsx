// DEM Market — accueil du téléphone et de l'app (maquette validée le 14/12,
// canevas 2cpVYwhZtxB4RVRptN4wnw) : catégories qui défilent lentement,
// résultats de recherche au-dessus du clavier, cartes avec « Ajouter ».
import { useEffect, useRef, useState } from 'react'
import './mobileHome.css'
import { fetchProducts } from './api.js'
import { inApp } from './appBridge.js'
import { PATHS, Svg, Pic, price } from './ui.jsx'
import { safeImage } from '../shop/boutique/format.js'

/** Téléphone ou app DEM : l'accueil « app » (pas de faux emplacements pub). */
export const isPhone = () => inApp() || !!window.matchMedia?.('(max-width: 760px)').matches

// Tuiles des catégories : dégradés de la marque, icône blanche
const GRADS = [
  'linear-gradient(135deg,#00B4D8,#0096C7 45%,#0077B6)',
  'linear-gradient(135deg,#F59E0B,#D97706)',
  'linear-gradient(135deg,#48CAE4,#0077B6)',
  'linear-gradient(135deg,#F472B6,#DB2777)',
  'linear-gradient(135deg,#0096C7,#03045E)',
  'linear-gradient(135deg,#6366F1,#3730A3)',
  'linear-gradient(135deg,#34D399,#059669)',
  'linear-gradient(135deg,#FB7185,#E11D48)',
]

const SPEED = 0.026 // px par ms : défilement lent
const PAUSE_MS = 4000 // après un geste, on laisse la main

/** Catégories qui défilent seules ; un geste les arrête quelques secondes. */
export function CatMarquee({ items, onPick }) {
  const row = useRef(null)
  const hold = useRef(0)
  useEffect(() => {
    const el = row.current
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined
    let raf = 0
    let last = performance.now()
    let acc = 0
    const step = now => {
      const dt = Math.min(64, now - last)
      last = now
      if (now > hold.current && el.scrollWidth > el.clientWidth + 2) {
        acc += dt * SPEED
        if (acc >= 1) {
          const px = Math.floor(acc)
          acc -= px
          const half = el.scrollWidth / 2
          el.scrollLeft = el.scrollLeft + px >= half ? el.scrollLeft + px - half : el.scrollLeft + px
        }
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    const pause = () => { hold.current = performance.now() + PAUSE_MS }
    const opts = { passive: true }
    el.addEventListener('touchstart', pause, opts)
    el.addEventListener('pointerdown', pause, opts)
    el.addEventListener('wheel', pause, opts)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('touchstart', pause, opts)
      el.removeEventListener('pointerdown', pause, opts)
      el.removeEventListener('wheel', pause, opts)
    }
  }, [items.length])

  // Deux tours de la liste : la boucle ne se voit pas
  const loop = items.length > 4 ? [...items, ...items] : items
  return (
    <div className={`mm-marq${items.length <= 4 ? ' few' : ''}`} ref={row}>
      {loop.map((c, i) => {
        const copy = i >= items.length
        return (
          <button key={`${c.key}-${i}`} type="button" aria-pressed={c.on} onClick={() => onPick(c.key)}
            tabIndex={copy ? -1 : undefined} aria-hidden={copy || undefined}>
            <span className="ico" style={{ background: GRADS[(i % items.length) % GRADS.length], animationDelay: `${(i % 6) * 0.35}s` }}>
              <Svg d={c.d} size={27} stroke="#FFFFFF" width={1.8} strokeLinecap="round" strokeLinejoin="round" />
            </span>
            <span className="lbl">{c.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Bouton Ajouter compact, puis − n + une fois dans le panier. */
export function AddButton({ p, cart, full = false }) {
  const qty = cart.qtyOf(p.id)
  if (qty > 0) {
    return (
      <span className={`mm-qtysm${full ? ' full' : ''}`} role="group" aria-label={`Quantité de ${p.name}`}>
        <button type="button" onClick={() => cart.dec(p)} aria-label={`Retirer un ${p.name}`}>−</button>
        <span>{qty}</span>
        <button type="button" onClick={() => cart.add(p)} aria-label={`Ajouter un ${p.name}`}>+</button>
      </span>
    )
  }
  return (
    <button type="button" className={`mm-addsm${full ? ' full' : ''}`} onClick={() => cart.add(p)} aria-label={`Ajouter ${p.name} au panier`}>
      <Svg d={PATHS.plus} size={14} stroke="#FFFFFF" width={2.8} strokeLinecap="round" />Ajouter
    </button>
  )
}

/** Carte des rangées (Nouveautés, Promotions) : la fiche s'ouvre, Ajouter. */
export function MiniCard({ p, icon, cart, onOpen, badge }) {
  const open = () => onOpen(p)
  return (
    <article className="card mk-mini mm-mini">
      <Pic src={p.image} icon={icon} size={70}>
        <button type="button" className="mm-open" onClick={open} aria-label={`Voir ${p.name}`} />
        {badge}
      </Pic>
      <span className="body">
        <span className="sn">{p.shop.name}</span>
        <button type="button" className="mm-name" onClick={open} tabIndex={-1}>{p.name}</button>
        <span className="mk-promo-price"><b>{price(p.price)}</b>{p.oldPrice != null && <s>{price(p.oldPrice)}</s>}</span>
      </span>
      <div className="mm-mini-act"><AddButton p={p} cart={cart} full /></div>
    </article>
  )
}

/**
 * Résultats pendant la frappe (téléphone) : sous la recherche, jamais sous
 * le clavier (hauteur visible de l'écran, visualViewport).
 */
export function LiveSearch({ inputRef, q, cart, iconOf, onOpen, onAll, onCancel }) {
  const [focused, setFocused] = useState(false)
  const [res, setRes] = useState({ q: '', items: [], shops: [], loading: false, error: false })
  const [vh, setVh] = useState(() => window.visualViewport?.height ?? window.innerHeight)
  const [top, setTop] = useState(0)
  const box = useRef(null)
  const term = q.trim()

  // Recherche active : la ligne de l'en-tête passe en mode recherche
  useEffect(() => {
    const el = inputRef.current
    if (!el) return undefined
    const on = () => setFocused(true)
    el.addEventListener('focus', on)
    return () => el.removeEventListener('focus', on)
  }, [inputRef])
  useEffect(() => {
    const rowEl = inputRef.current?.closest('.mk-head-row')
    rowEl?.classList.toggle('is-searching', focused)
    return () => rowEl?.classList.remove('is-searching')
  }, [focused, inputRef])

  useEffect(() => {
    const v = window.visualViewport
    if (!v) return undefined
    const f = () => setVh(v.height)
    v.addEventListener('resize', f)
    return () => v.removeEventListener('resize', f)
  }, [])

  useEffect(() => {
    if (!focused || term.length < 2) return undefined
    const ctrl = new AbortController()
    const t = setTimeout(() => {
      setRes(r => ({ ...r, loading: true }))
      fetchProducts({ q: term, page: 1 }, ctrl.signal)
        .then(r => setRes({ q: term, items: (r.items ?? []).slice(0, 8), shops: (r.shops ?? []).slice(0, 3), total: r.items?.length ?? 0, more: !!r.hasMore, loading: false, error: false }))
        .catch(e => { if (e.name !== 'AbortError') setRes({ q: term, items: [], shops: [], loading: false, error: true }) })
    }, 250)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [term, focused])

  useEffect(() => {
    if (box.current) setTop(box.current.getBoundingClientRect().top)
  }, [vh, focused, res])

  const cancel = () => { setFocused(false); onCancel() }
  const all = () => { setFocused(false); onAll() }
  const open = p => { setFocused(false); inputRef.current?.blur(); onOpen(p) }

  return (
    <>
      <button type="button" className="mm-cancel" onClick={cancel} hidden={!focused}>Annuler</button>
      {focused && term.length >= 2 && (
        <div className="mm-live" ref={box} style={{ maxHeight: Math.max(160, vh - top - 12) }}
          onPointerDown={e => { if (e.target === e.currentTarget) e.preventDefault() }}>
          {res.items.map(p => {
            const img = safeImage(p.image)
            return (
              <div key={p.id} className="mm-live-row">
                <button type="button" className="mm-live-go" onClick={() => open(p)} aria-label={`Voir ${p.name}`}>
                  <span className="ph">{img ? <img src={img} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }} /> : <Svg d={iconOf(p)} size={22} stroke="#FFFFFF" width={1.8} />}</span>
                  <span className="tx"><strong>{p.name}</strong><span>{[p.shop.name, String(p.shop.area || '').split(',')[0]].filter(Boolean).join(' · ')}</span></span>
                  <b>{price(p.price)}</b>
                </button>
                <AddButton p={p} cart={cart} />
              </div>
            )
          })}
          {!res.loading && res.q === term && !res.items.length && (
            <p className="mm-live-empty">{res.error ? 'Recherche impossible : vérifiez votre connexion.' : `Aucun produit pour « ${term} ».`}</p>
          )}
          {res.loading && !res.items.length && <p className="mm-live-empty">Recherche…</p>}
          {res.items.length > 0 && (
            <button type="button" className="mm-live-all" onClick={all}>Voir tous les résultats</button>
          )}
        </div>
      )}
    </>
  )
}
