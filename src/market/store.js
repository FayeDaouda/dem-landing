// DEM Market — panier et favoris gardés sur cet appareil.
// Un panier = une boutique : la commande passe par la page de la boutique
// (/commander/:id?panier=…), qui recharge prix et stock depuis le serveur.
import { useCallback, useEffect, useState } from 'react'

const CART_KEY = 'dem.market.panier'
const FAV_KEY = 'dem.market.favoris'

function read(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null')
    return v && typeof v === 'object' ? v : fallback
  } catch { return fallback }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* navigation privée */ }
}

const EMPTY_CART = { shop: null, items: {} }

// En-tête collant : le site met overflow-x: hidden sur html et body
// (tailwind.css), ce qui empêche position: sticky de tenir. « clip » coupe
// pareil sans créer de zone de défilement ; remis comme avant en quittant.
export function useStickyHeader() {
  useEffect(() => {
    const html = document.documentElement.style
    const body = document.body.style
    const prev = [html.overflowX, body.overflowX]
    html.overflowX = 'clip'
    body.overflowX = 'clip'
    return () => { html.overflowX = prev[0]; body.overflowX = prev[1] }
  }, [])
}

// En-tête resserré dès que la page défile (téléphone : on cache « Livrer à »)
export function useScrolled(threshold = 80) {
  const [scrolled, setScrolled] = useState(() => typeof window !== 'undefined' && window.scrollY > threshold)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > threshold)
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [threshold])
  return scrolled
}

export function useCart() {
  const [cart, setCart] = useState(() => read(CART_KEY, EMPTY_CART))
  const [pending, setPending] = useState(null) // produit d'une autre boutique
  useEffect(() => write(CART_KEY, cart), [cart])

  const setQty = useCallback((p, qty) => setCart(c => {
    const items = { ...c.items }
    if (qty > 0) items[p.id] = { qty, name: p.name, price: p.price }
    else delete items[p.id]
    return Object.keys(items).length ? { shop: c.shop ?? { id: p.shop.id, name: p.shop.name }, items } : EMPTY_CART
  }), [])

  const add = useCallback(p => {
    if (cart.shop && cart.shop.id !== p.shop.id) { setPending(p); return }
    setQty(p, (cart.items[p.id]?.qty ?? 0) + 1)
  }, [cart, setQty])

  const confirmSwitch = useCallback(() => {
    if (!pending) return
    setCart({ shop: { id: pending.shop.id, name: pending.shop.name }, items: { [pending.id]: { qty: 1, name: pending.name, price: pending.price } } })
    setPending(null)
  }, [pending])

  const entries = Object.entries(cart.items)
  const count = entries.reduce((s, [, i]) => s + i.qty, 0)
  const subtotal = entries.reduce((s, [, i]) => s + i.qty * (i.price ?? 0), 0)
  // Commande directement dans le Market (retours du 14/12), sans passer par
  // la page de la boutique
  const checkoutUrl = cart.shop ? '/market/commande' : null

  return {
    shop: cart.shop, qtyOf: id => cart.items[id]?.qty ?? 0, count, subtotal, checkoutUrl,
    add, dec: p => setQty(p, (cart.items[p.id]?.qty ?? 0) - 1),
    items: entries.map(([id, i]) => ({ id, ...i })),
    setItemQty: (id, qty) => setCart(c => {
      const items = { ...c.items }
      if (qty > 0 && items[id]) items[id] = { ...items[id], qty }
      else delete items[id]
      return Object.keys(items).length ? { ...c, items } : EMPTY_CART
    }),
    // Prix et noms à jour (catalogue de la boutique) ; produits disparus retirés
    sync: fresh => setCart(c => {
      if (!c.shop) return c
      const items = {}
      for (const [id, i] of Object.entries(c.items)) {
        const p = fresh.get(id)
        if (!p) continue
        const qty = Math.min(i.qty, p.quantity ?? 99)
        if (qty > 0) items[id] = { qty, name: p.name, price: p.price }
      }
      return Object.keys(items).length ? { ...c, items } : EMPTY_CART
    }),
    clear: () => setCart(EMPTY_CART),
    pending, confirmSwitch, cancelSwitch: () => setPending(null),
  }
}

export function useFavorites() {
  const [favs, setFavs] = useState(() => read(FAV_KEY, {}))
  useEffect(() => write(FAV_KEY, favs), [favs])
  const toggle = useCallback(p => setFavs(f => {
    const next = { ...f }
    if (next[p.id]) delete next[p.id]
    else next[p.id] = { id: p.id, name: p.name, price: p.price, image: p.image, category: p.category, shop: p.shop, at: Date.now() }
    return next
  }), [])
  const list = Object.values(favs).sort((a, b) => b.at - a.at)
  return { has: id => !!favs[id], toggle, list }
}
