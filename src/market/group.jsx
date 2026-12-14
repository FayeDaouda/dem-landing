// DEM Market — pièces partagées du panier à plusieurs boutiques : pastilles
// de boutique, barre du panier (pages Market) et fenêtre « Ajout impossible »
// (planche 2 de la maquette validée le 14/12).
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import './group.css'
import { Avatar, price } from './ui.jsx'
import { plural } from '../shop/boutique/format.js'

export const PAY_LABEL = { WAVE: 'Wave', ORANGE_MONEY: 'Orange Money', CASH: 'Espèces' }
export const GRAD = ['mg-g0', 'mg-g1', 'mg-g2']
export const initials = name => String(name || 'DEM').trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || 'D'

export function Tile({ name, i = 0, className = '', children, style }) {
  return <span className={`mg-tile ${GRAD[i % 3]} ${className}`} style={style}>{initials(name)}{children}</span>
}

export const Arrow = ({ stroke = '#03045E' }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
)
export const Check = ({ size = 14, stroke = '#03045E' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>
)
export const Pin = ({ size = 18, stroke = '#03045E' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2.2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
)
// Moto de la maquette (jamais de voiture ni de camion)
export const MotoIco = ({ size = 22, stroke = '#03045E' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="5.5" cy="17" r="3" /><circle cx="18.5" cy="17" r="3" /><path d="M8.5 17h6l3-6h-4l-2-3H9M5.5 17l3-6h5" /></svg>
)
export const GridLines = ({ h = 350 }) => (
  <svg className="grid" viewBox={`0 0 390 ${h}`} preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
    <path d="M-10 70 L400 105 M-10 205 L400 175 M-10 290 L400 320 M95 -10 L70 420 M220 -10 L240 420 M330 -10 L300 420" stroke="rgba(255,255,255,0.06)" strokeWidth="14" />
    <path d="M-10 140 L400 150 M160 -10 L150 420 M-10 30 L400 10 M270 -10 L285 420" stroke="rgba(255,255,255,0.035)" strokeWidth="6" />
  </svg>
)

/** Barre du bas des pages Market : boutique(s) du panier, conflit, ajout impossible. */
export function CartDock({ cart }) {
  const multi = cart.shops.length > 1
  return (
    <>
      {cart.pending && (
        <div role="alert" className="mk-conflict">
          <p><strong>Une boutique à la fois.</strong> Votre panier est chez {multi ? `${cart.shops.length} boutiques` : cart.shop?.name}. Le vider pour {cart.pending.shop.name} ?</p>
          <button type="button" onClick={cart.cancelSwitch}>Garder</button>
          <button type="button" className="dark" onClick={cart.confirmSwitch}>Vider et ajouter</button>
        </div>
      )}
      {cart.checkoutUrl && (
        <Link to={cart.checkoutUrl} className="mk-pill">
          {multi
            ? <span className="mg-stackava">{cart.shops.map((s, i) => <Tile key={s.id} name={s.name} i={i} />)}</span>
            : <Avatar name={cart.shop.name} />}
          <span className="txt">
            <strong>{multi ? `${cart.shops.length} boutiques` : cart.shop.name} · {plural(cart.count, 'article', 'articles')}</strong>
            <small>{multi ? 'Un seul coursier, une seule livraison' : 'Livraison calculée sur votre adresse'}</small>
          </span>
          <span className="cta">Commander · {price(cart.subtotal)}</span>
        </Link>
      )}
      {cart.checkoutUrl && (
        <Link to={cart.checkoutUrl} className="mm-cartbar" aria-label={`Voir le panier, ${plural(cart.count, 'article', 'articles')}, ${price(cart.subtotal)}`}>
          <span className="n" aria-hidden="true">{cart.count}</span>
          <span className="t" aria-hidden="true">Voir le panier</span>
          <strong aria-hidden="true">{price(cart.subtotal)}</strong>
        </Link>
      )}
      {cart.blocked && <BlockedSheet cart={cart} />}
    </>
  )
}

// Planche 2 : la boutique ne peut pas partir avec le même coursier
function BlockedSheet({ cart }) {
  const { product, code, distanceKm } = cart.blocked
  const shopName = product.shop.name
  const maxKm = cart.settings?.maxKm ?? 3
  const km = distanceKm != null ? String(distanceKm).replace('.', ',') : null
  const far = code === 'SHOPS_TOO_FAR'
  const network = code === 'NETWORK'
  const close = cart.dismissBlocked

  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') close() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close])

  const title = far ? `${shopName} est trop loin`
    : network ? 'Connexion impossible'
    : `${shopName} ne peut pas rejoindre ce panier`
  const text = far
    ? `Elle est${km ? ` à ${km} km` : ' trop loin'} de vos boutiques. Un même coursier passe seulement chez des boutiques à moins de ${String(maxKm).replace('.', ',')} km les unes des autres.`
    : cart.blocked.message
  const apart = `/commander/${encodeURIComponent(product.shop.id)}?panier=${encodeURIComponent(product.id)}:1`

  return (
    <div className="mg-sheet" role="dialog" aria-modal="true" aria-labelledby="mg-blocked-title">
      <button type="button" className="mg-sheet-bg" aria-label="Fermer" onClick={close} />
      <section className="mg-sheet-box">
        <span className="grab" aria-hidden="true" />
        {far && (
          <div className="mg-far mg-dark" aria-hidden="true">
            <GridLines h={190} />
            <span className="zone" />
            <span className="zone ping" />
            {cart.shops.slice(0, 2).map((s, i) => (
              <Tile key={s.id} name={s.name} i={i} style={i === 0 ? { left: 44, top: 70 } : { left: 86, top: 96 }} />
            ))}
            <svg width="350" height="190" viewBox="0 0 350 190" fill="none" style={{ position: 'absolute', inset: 0 }}>
              <path className="line" d="M120 96 L282 52" stroke="#FFB4A8" strokeWidth="2" strokeDasharray="5 6" />
            </svg>
            <span className="there">{initials(shopName)}</span>
            {km && <span className="km">{km} km</span>}
            <span className="cap">Zone de votre coursier · {String(maxKm).replace('.', ',')} km</span>
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="mg-kicker" style={{ color: '#B42318' }}>AJOUT IMPOSSIBLE DANS CE PANIER</span>
          <h2 id="mg-blocked-title">{title}</h2>
          <p>{text}</p>
        </div>
        <div className="acts">
          {network ? (
            <button type="button" className="mg-go wide" onClick={() => { close(); cart.add(product) }}>Réessayer<Arrow /><span className="mg-shine" /></button>
          ) : (
            <Link to={apart} className="mg-go wide">Commander à part<Arrow /><span className="mg-shine" /></Link>
          )}
          <button type="button" className="mg-ghost" onClick={close}>Garder mon panier</button>
        </div>
        {!network && <p className="note">« Commander à part » garde ce panier. La 2e commande a sa propre livraison.</p>}
      </section>
    </div>
  )
}
