// DEM Market — panier et favoris gardés sur cet appareil.
// Panier à plusieurs boutiques (14/12) : jusqu'à 3 boutiques proches, un seul
// coursier passe chez chacune (serveur : market/market.group.js). Réglage
// éteint, ou boutique impossible à grouper : une boutique à la fois, comme
// avant. Prix et stock rechargés depuis le serveur à la commande.
import { useCallback, useEffect, useState } from 'react'
import { checkGroupShops, fetchGroupSettings } from './api.js'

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

const EMPTY_CART = { v: 2, shops: [] }

// Ancien format (une boutique : { shop, items }) repris tel quel
function migrate(raw) {
  if (raw?.v === 2 && Array.isArray(raw.shops)) return raw
  if (raw?.shop?.id && raw.items && Object.keys(raw.items).length) {
    return { v: 2, shops: [{ id: raw.shop.id, name: raw.shop.name, items: raw.items }] }
  }
  return EMPTY_CART
}

// Réglages du panier groupé, lus une fois par visite
let settingsCache = null
let settingsPromise = null
export function useGroupSettings() {
  const [s, setS] = useState(settingsCache)
  useEffect(() => {
    if (settingsCache) return undefined
    let off = false
    settingsPromise ??= fetchGroupSettings().catch(() => ({ enabled: false, maxShops: 1 }))
    settingsPromise.then(v => { settingsCache = v; if (!off) setS(v) })
    return () => { off = true }
  }, [])
  return s
}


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

// Téléphone : l'en-tête remonte avec la page et seule la recherche reste
// collée en haut (top négatif = hauteur au-dessus de la recherche). Rien ne
// se replie pendant le défilement : plus de saut ni de tremblement.
export function useSearchSticks(headRef, searchRef) {
  useEffect(() => {
    const head = headRef.current
    const form = searchRef.current?.closest('form')
    if (!head || !form) return undefined
    const set = () => {
      const hide = form.getBoundingClientRect().top - head.getBoundingClientRect().top - 10
      head.style.setProperty('--mk-hide', `${Math.max(0, Math.round(hide))}px`)
    }
    set()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(set)
    ro?.observe(head)
    window.addEventListener('resize', set)
    return () => { ro?.disconnect(); window.removeEventListener('resize', set) }
  }, [headRef, searchRef])
}

// Tous les onglets ouverts partagent le même panier
// (un seul état en mémoire, chaque écran abonné)
const listeners = new Set()
let shared = null
function useStoredCart() {
  const [cart, setLocal] = useState(() => (shared ??= migrate(read(CART_KEY, EMPTY_CART))))
  useEffect(() => {
    listeners.add(setLocal)
    if (shared && shared !== cart) setLocal(shared)
    return () => listeners.delete(setLocal)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const setCart = useCallback(fn => {
    const next = typeof fn === 'function' ? fn(shared ?? EMPTY_CART) : fn
    shared = next
    write(CART_KEY, next)
    for (const l of listeners) l(next)
  }, [])
  return [cart, setCart]
}

const cleanShops = shops => shops.filter(sh => Object.keys(sh.items).length)

export function useCart() {
  const [cart, setCart] = useStoredCart()
  const settings = useGroupSettings()
  const [pending, setPending] = useState(null) // produit d'une autre boutique (une boutique à la fois)
  const [blocked, setBlocked] = useState(null) // { product, code, message } : boutique impossible à grouper
  const [checking, setChecking] = useState(false)

  const setQty = useCallback((p, qty) => setCart(c => {
    const shopId = p.shop?.id
    let found = false
    const shops = c.shops.map(sh => {
      if (sh.id !== shopId) return sh
      found = true
      const items = { ...sh.items }
      if (qty > 0) items[p.id] = { qty, name: p.name, price: p.price, image: p.image ?? items[p.id]?.image ?? null }
      else delete items[p.id]
      return { ...sh, items }
    })
    if (!found && qty > 0 && shopId) shops.push({ id: shopId, name: p.shop.name, items: { [p.id]: { qty, name: p.name, price: p.price, image: p.image ?? null } } })
    return { v: 2, shops: cleanShops(shops) }
  }), [setCart])

  const qtyOf = id => {
    for (const sh of cart.shops) if (sh.items[id]) return sh.items[id].qty
    return 0
  }

  const add = useCallback(async p => {
    const inCart = cart.shops.some(sh => sh.id === p.shop.id)
    if (inCart || !cart.shops.length) { setQty(p, qtyOf(p.id) + 1); return }
    const max = settings?.enabled ? settings.maxShops ?? 3 : 1
    if (cart.shops.length >= max) { setPending(p); return }
    // Même coursier possible ? (distance, restaurant, paiement à la livraison)
    setChecking(true)
    try {
      await checkGroupShops([...cart.shops.map(sh => sh.id), p.shop.id])
      setQty(p, 1)
    } catch (err) {
      if (err.code === 'MULTI_SHOP_DISABLED' || err.code === 'TOO_MANY_SHOPS') setPending(p) // une boutique à la fois
      else if (err.status >= 500 || !err.status) setBlocked({ product: p, code: 'NETWORK', message: 'Connexion impossible. Vérifiez votre réseau et réessayez.' })
      else setBlocked({ product: p, code: err.code, message: err.message, distanceKm: err.data?.distanceKm ?? null })
    } finally { setChecking(false) }
  }, [cart, settings, setQty]) // eslint-disable-line react-hooks/exhaustive-deps

  const confirmSwitch = useCallback(() => {
    if (!pending) return
    setCart({ v: 2, shops: [{ id: pending.shop.id, name: pending.shop.name, items: { [pending.id]: { qty: 1, name: pending.name, price: pending.price, image: pending.image ?? null } } }] })
    setPending(null)
  }, [pending, setCart])

  const shops = cart.shops.map(sh => {
    const items = Object.entries(sh.items).map(([id, i]) => ({ id, ...i }))
    return { id: sh.id, name: sh.name, items, count: items.reduce((n, i) => n + i.qty, 0), subtotal: items.reduce((t, i) => t + i.qty * (i.price ?? 0), 0) }
  })
  const count = shops.reduce((n, sh) => n + sh.count, 0)
  const subtotal = shops.reduce((t, sh) => t + sh.subtotal, 0)
  const multi = shops.length > 1
  // Le panier d'abord (récapitulatif, Valider mon panier), puis la commande
  const checkoutUrl = shops.length ? '/market/panier' : null

  return {
    shops, multi, settings, checking,
    shop: shops[0] ? { id: shops[0].id, name: shops[0].name } : null,
    qtyOf, count, subtotal, checkoutUrl,
    add, dec: p => setQty(p, qtyOf(p.id) - 1),
    items: shops.flatMap(sh => sh.items),
    setItemQty: (id, qty) => setCart(c => ({
      v: 2,
      shops: cleanShops(c.shops.map(sh => {
        if (!sh.items[id]) return sh
        const items = { ...sh.items }
        if (qty > 0) items[id] = { ...items[id], qty }
        else delete items[id]
        return { ...sh, items }
      })),
    })),
    removeShop: id => setCart(c => ({ v: 2, shops: c.shops.filter(sh => sh.id !== id) })),
    // Prix et noms à jour (catalogue des boutiques) ; produits disparus retirés
    sync: (shopId, fresh) => setCart(c => ({
      v: 2,
      shops: cleanShops(c.shops.map(sh => {
        if (sh.id !== shopId) return sh
        const items = {}
        for (const [id, i] of Object.entries(sh.items)) {
          const p = fresh.get(id)
          if (!p) continue
          const qty = Math.min(i.qty, p.quantity ?? 99)
          if (qty > 0) items[id] = { qty, name: p.name, price: p.price, image: i.image ?? null }
        }
        return { ...sh, items }
      })),
    })),
    clear: () => setCart(EMPTY_CART),
    pending, confirmSwitch, cancelSwitch: () => setPending(null),
    blocked, dismissBlocked: () => setBlocked(null),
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
