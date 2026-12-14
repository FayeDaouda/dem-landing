// Passerelle site ⇄ app DEM (maquette validée le 14/12, « DEM Market dans
// l'app ») :
//   - dans l'app, le Market s'ouvre dans une vue web avec
//     ?app=1#dem-app=<profil> : nom, numéro et adresses du compte, gardés
//     pour la session (le fragment n'est jamais envoyé au serveur et il est
//     effacé de l'adresse tout de suite) ;
//   - dans un navigateur de téléphone : bandeau « Ouvrir dans l'app » et,
//     après la commande, « Suivre dans l'app / Rester sur le site /
//     Télécharger l'app ». L'app s'ouvre par dem://market?p=<chemin>.
import { loadClient, saveClient } from '../shop/boutique/format.js'

const FLAG = 'dem.app'
const PROFILE = 'dem.app.profile'

export const STORE = {
  ios: 'https://apps.apple.com/us/app/dem-livraison/id6764724342',
  android: 'https://play.google.com/store/apps/details?id=sn.dem.demapp',
}

const ss = {
  get(k) { try { return sessionStorage.getItem(k) } catch { return null } },
  set(k, v) { try { sessionStorage.setItem(k, v) } catch { /* navigation privée */ } },
}

function decodeProfile(raw) {
  try {
    const b64 = raw.replace(/-/g, '+').replace(/_/g, '/')
    const bin = atob(b64 + '==='.slice((b64.length + 3) % 4))
    const json = decodeURIComponent(Array.from(bin, c => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''))
    const p = JSON.parse(json)
    if (!p || typeof p !== 'object') return null
    const addresses = (Array.isArray(p.addresses) ? p.addresses : [])
      .filter(a => a && typeof a.address === 'string' && Number.isFinite(Number(a.lat)) && Number.isFinite(Number(a.lng)))
      .slice(0, 6)
      .map(a => ({ label: String(a.label || '').slice(0, 30), address: String(a.address).slice(0, 200), lat: Number(a.lat), lng: Number(a.lng), landmark: a.landmark ? String(a.landmark).slice(0, 120) : '' }))
    return {
      name: typeof p.name === 'string' ? p.name.slice(0, 80) : '',
      phone: typeof p.phone === 'string' ? p.phone.slice(0, 20) : '',
      addresses,
    }
  } catch {
    return null
  }
}

/** Au démarrage du site : repère l'app et range le profil qu'elle passe. */
export function initAppMode() {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  const m = url.hash.match(/dem-app=([A-Za-z0-9_-]+)/)
  if (url.searchParams.get('app') === '1' || m) ss.set(FLAG, '1')
  if (m) {
    const p = decodeProfile(m[1])
    if (p) {
      ss.set(PROFILE, JSON.stringify(p))
      // Coordonnées du compte : la commande les reprend (format.js:loadClient)
      const first = p.addresses[0]
      const prev = loadClient() || {}
      saveClient({
        ...prev,
        name: p.name || prev.name || '',
        phone: p.phone || prev.phone || '',
        ...(first ? { address: first.address, coords: { lat: first.lat, lng: first.lng }, landmark: first.landmark } : {}),
      })
    }
    url.hash = ''
    window.history.replaceState(window.history.state, '', url.pathname + url.search)
  }
  if (inApp()) document.documentElement.classList.add('in-app')
}

export const inApp = () => ss.get(FLAG) === '1'

export function appProfile() {
  try { return JSON.parse(ss.get(PROFILE) || 'null') } catch { return null }
}

export function platform() {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent || ''
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return null
}

/** Téléphone dans un navigateur (pas dans l'app) : proposer l'app. */
export const offerApp = () => !inApp() && platform() != null

export const storeUrl = () => (platform() === 'android' ? STORE.android : STORE.ios)

/**
 * Ouvre l'app sur ce chemin du site. `onMissing` est appelé si la page est
 * toujours au premier plan après un court délai (app pas installée).
 */
export function openInApp(path, onMissing) {
  const target = `dem://market?p=${encodeURIComponent(path)}`
  let left = false
  const onHide = () => { if (document.hidden) left = true }
  document.addEventListener('visibilitychange', onHide)
  window.location.href = target
  window.setTimeout(() => {
    document.removeEventListener('visibilitychange', onHide)
    if (!left && !document.hidden) onMissing?.()
  }, 1600)
}
