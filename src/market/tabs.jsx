// DEM Market — barre d'onglets du téléphone (maquette validée le 14/12,
// canevas 27DK9fXJFwLwGDt4GsUx4r, planche 1). Cachée sur ordinateur.
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import './mobile.css'
import { recentOrders } from '../shop/ui.jsx'
import { plural } from '../shop/boutique/format.js'

export const LIVE_MS = 3 * 60 * 60 * 1000 // « en cours » : 3 h après l'envoi, sauf finie

export const liveOrders = () => recentOrders().filter(o => !o.done && Date.now() - o.at < LIVE_MS)
export const trackPath = o => (o.kind === 'group' ? `/market/suivi/${o.id}` : `/suivi/${o.id}`)

const ICONS = {
  home: ['M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'],
  search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'M20 20l-3.5-3.5'],
  near: ['M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11z', 'M12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'],
  cart: ['M5 8h14l-1 12H6L5 8z', 'M9 8V6a3 3 0 0 1 6 0v2'],
  orders: ['M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M9 8h6M9 12h6'],
}

/**
 * active : home | search | near | cart | orders
 * onSearch : sur l'accueil, « Rechercher » place le curseur dans la recherche
 */
export function MarketTabs({ active, cart, onSearch }) {
  const live = useMemo(() => liveOrders().length > 0, [])
  const tabs = [
    { k: 'home', label: 'Accueil', to: '/market' },
    { k: 'search', label: 'Rechercher', to: '/market', state: { focusSearch: true } },
    { k: 'near', label: 'Près de moi', to: '/market/autour-de-moi' },
    { k: 'cart', label: 'Panier', to: cart?.checkoutUrl || '/market/panier' },
    { k: 'orders', label: 'Commandes', to: '/market/commandes' },
  ]
  return (
    <nav className="mm-tabbar" aria-label="Navigation du Market">
      {tabs.map(t => {
        const on = t.k === active
        const n = t.k === 'cart' ? cart?.count ?? 0 : 0
        const label = t.k === 'cart' && n ? `Panier, ${plural(n, 'article', 'articles')}`
          : t.k === 'orders' && live ? 'Commandes, une commande en cours' : undefined
        return (
          <Link key={t.k} to={t.to} state={t.state} aria-current={on ? 'page' : undefined} aria-label={label}
            className={on ? 'on' : undefined}
            onClick={t.k === 'search' && onSearch ? e => { e.preventDefault(); onSearch() } : undefined}>
            <span className="pill">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2.3 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {ICONS[t.k].map(d => <path key={d} d={d} />)}
              </svg>
              {n > 0 && <span className="badge" key={n}>{n}</span>}
              {t.k === 'orders' && live && <span className="live" />}
            </span>
            <span className="lbl">{t.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
