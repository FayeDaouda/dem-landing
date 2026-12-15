// DEM Market — petites pièces partagées (icônes, carte produit, vignettes)
import { formatPrice } from '../shop/boutique/format.js'
import { safeImage } from '../shop/boutique/format.js'
import { initials } from '../shop/ui.jsx'

export const PATHS = {
  all: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  food: 'M3 11h18a9 9 0 0 1-18 0zM8 7c0-1 1-1 1-2M12 7c0-1 1-1 1-2M16 7c0-1 1-1 1-2',
  drink: 'M10 2h4v4l2 3v12a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l2-3zM8 13h8',
  fashion: 'M8 3l-5 3 2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z',
  tech: 'M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H4zM17 15h3v5h-3z',
  beauty: 'M7 8h10v12H7zM8 4h8v4H8zM10 13h4',
  grocery: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2',
  cake: 'M4 21h16v-8H4zM4 16c2 1 4-1 6 0s4 1 6 0 4-1 4 0M12 9v4M12 5v1',
  home: 'M4 11l8-7 8 7v9H4zM10 20v-5h4v5',
  gift: 'M4 10h16v11H4zM3 7h18v3H3zM12 7v14M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0',
  star: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z',
  moto: 'M8.5 17h6l3-6h-4l-2-3H9M5.5 17l3-6h5',
  pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  bag: 'M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2',
  search: 'M20 20l-3.5-3.5',
  plus: 'M12 5v14M5 12h14',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  target: 'M12 2v3M12 19v3M2 12h3M19 12h3',
}

// Icône d'univers (réglés par le Super : clé libre → icône par défaut)
const UNIVERSE_ICON = { restauration: 'food', commerce: 'grocery', artisanat: 'fashion', services: 'star', autre: 'gift', epicerie: 'grocery', mode: 'fashion', beaute: 'beauty', electronique: 'tech', maison: 'home', patisserie: 'cake', boissons: 'drink', cadeaux: 'gift' }
// Icône choisie par le Super (Admin › DEM Market › Univers), sinon d'après la clé
export const universeIcon = (key, icon) => PATHS[icon] ?? PATHS[UNIVERSE_ICON[key]] ?? PATHS.all

export function Svg({ d, size = 20, stroke = '#03045E', width = 1.9, fill = 'none', children, ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={width} aria-hidden="true" {...rest}>
      {d && <path d={d} />}
      {children}
    </svg>
  )
}

export const Moto = ({ size = 14, stroke = '#0077B6', width = 2 }) => (
  <Svg size={size} stroke={stroke} width={width}><circle cx="5.5" cy="17" r="3" /><circle cx="18.5" cy="17" r="3" /><path d={PATHS.moto} /></Svg>
)

export const price = n => formatPrice(n)

// Image du produit, sinon l'icône de son univers sur le rond cyan
export function Pic({ src, icon, size = 84, className = '', children }) {
  const img = safeImage(src)
  return (
    <div className={`mk-pic pic ${className}`}>
      {img
        ? <img src={img} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }} />
        : <Svg d={icon} size={size} width={1} />}
      {children}
    </div>
  )
}

export function Avatar({ name, logo, className = '' }) {
  const img = safeImage(logo)
  return (
    <span className={`mk-ava ${className}`}>
      <span>{img ? <img src={img} alt="" onError={e => { e.currentTarget.style.display = 'none' }} /> : initials(name)}</span>
    </span>
  )
}

// onOpen : ouvre la fiche du produit (photo ou nom touchés)
export function ProductCard({ p, icon, cart, fav, sponsored = false, onShow, onOpen }) {
  const qty = cart.qtyOf(p.id)
  const faved = fav.has(p.id)
  const closed = p.shop.openNow === false
  const add = () => { onShow?.(); cart.add(p) }
  const open = onOpen ? () => { onShow?.(); onOpen(p) } : undefined
  const area = String(p.shop.area || '').split(',')[0]
  return (
    <article className="card mk-prod">
      <Pic src={p.image} icon={icon}>
        {open && <button type="button" className="mm-open" onClick={open} aria-label={`Voir ${p.name}`} />}
        {p.discountPct != null && <span className="cta flat mk-off mk-off-r">−{p.discountPct} %</span>}
        <span className={`where${closed ? ' closed' : ''}`}>
          {closed ? <span>Fermée</span> : <><Moto /><span>{p.shop.area || 'Dakar'}</span></>}
        </span>
        <button type="button" className="mk-heart" onClick={() => fav.toggle(p)}
          aria-pressed={faved} aria-label={faved ? `Retirer ${p.name} des favoris` : `Ajouter ${p.name} aux favoris`}>
          <Svg d={PATHS.heart} size={18} stroke="#0077B6" fill={faved ? '#00B4D8' : 'none'} />
        </button>
      </Pic>
      <div className="body">
        <span className="shopname">{sponsored && <span className="mk-spons">Sponsorisé · </span>}{p.shop.name}</span>
        {open
          ? <button type="button" className="mm-name" onClick={open} tabIndex={-1}>{p.name}</button>
          : <strong>{p.name}</strong>}
        <span className="price">{price(p.price)}{p.oldPrice != null && <s className="old">{price(p.oldPrice)}</s>}</span>
        <span className={`mm-from${closed ? ' closed' : ''}`}>
          <i aria-hidden="true" />{sponsored && 'Sponsorisé · '}{closed ? `${p.shop.name} · Fermée` : [p.shop.name, area].filter(Boolean).join(' · ')}
        </span>
        <div className="act">
          {qty === 0 ? (
            <button type="button" className="mk-add" onClick={add} aria-label={`Ajouter ${p.name} au panier`}>
              <Svg d={PATHS.plus} size={16} stroke="#FFFFFF" width={2.6} strokeLinecap="round" />Ajouter
            </button>
          ) : (
            <span className="mk-qty cta" role="group" aria-label={`Quantité de ${p.name}`}>
              <button type="button" onClick={() => cart.dec(p)} aria-label={`Retirer un ${p.name}`}>−</button>
              <span><span className="long">{qty} dans le panier</span><span className="short">{qty}</span></span>
              <button type="button" onClick={() => cart.add(p)} aria-label={`Ajouter un ${p.name}`}>+</button>
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
