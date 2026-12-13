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
