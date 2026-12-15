// DEM Market — appels au serveur (routes publiques /public/market)
import { API_URL } from '../shop/ui.jsx'

async function get(path, params = {}, signal) {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false))
  const res = await fetch(`${API_URL}/public/market${path}${qs.size ? `?${qs}` : ''}`, { signal })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.message || 'Erreur réseau')
    err.status = res.status
    err.code = data.code
    err.data = data
    throw err
  }
  return data
}

async function post(path, body) {
  let res, data
  try {
    res = await fetch(`${API_URL}/public/market${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    data = await res.json().catch(() => ({}))
  } catch {
    const err = new Error('Connexion impossible. Vérifiez votre réseau et réessayez.')
    err.status = 0
    err.code = 'NETWORK'
    throw err
  }
  if (!res.ok) {
    const err = new Error(data.message || 'Erreur réseau')
    err.status = res.status
    err.code = data.code
    err.data = data
    throw err
  }
  return data
}

export const fetchHome = signal => get('', {}, signal)
export const fetchProducts = (params, signal) => get('/products', { ...params, openNow: params.openNow ? 1 : undefined }, signal)
export const fetchNearby = (params, signal) => get('/nearby', params, signal)

// Clic sur une annonce : envoyé sans attendre (la page change juste après)
export function adClick(id) {
  const url = `${API_URL}/public/market/ads/${encodeURIComponent(id)}/click`
  try {
    if (navigator.sendBeacon?.(url)) return
  } catch { /* repli ci-dessous */ }
  fetch(url, { method: 'POST', keepalive: true }).catch(() => {})
}

// ── Panier à plusieurs boutiques (un coursier pour 2 ou 3 boutiques) ─────────
export const fetchGroupSettings = () => get('/group/settings')
export const checkGroupShops = merchantIds => post('/group/check', { merchantIds })
export const quoteGroup = body => post('/group/quote', body)
export const submitGroup = body => post('/group', body)
export const fetchGroup = (id, signal) => get(`/group/${encodeURIComponent(id)}`, {}, signal)
