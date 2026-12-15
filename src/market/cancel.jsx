// DEM Market — annulation par le client (maquette validée le 15/12, canevas
// 2cpVYwhZtxB4RVRptN4wnw, planches 9 et 10). Possible tant que la boutique
// n'a pas confirmé ; serveur : public/client-cancel.js.
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { API_URL } from '../shop/ui.jsx'
import './cancel.css'

const REASONS = [
  ['WRONG_ORDER', 'Je me suis trompé dans ma commande'],
  ['TOO_LONG', 'Le délai est trop long'],
  ['FOUND_ELSEWHERE', 'J’ai trouvé ailleurs'],
  ['OTHER', 'Autre raison'],
]

/** kind : 'request' (une boutique) | 'group' (plusieurs boutiques) */
export async function cancelOrder(kind, id, reason) {
  const path = kind === 'group'
    ? `/public/market/group/${encodeURIComponent(id)}/cancel`
    : `/public/order-requests/${encodeURIComponent(id)}/cancel`
  let res
  let data = {}
  try {
    res = await fetch(`${API_URL}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }) })
    data = await res.json().catch(() => ({}))
  } catch {
    return { ok: false, message: 'Connexion impossible. Vérifiez votre réseau et réessayez.' }
  }
  return res.ok ? { ok: true, ...data } : { ok: false, code: data.code, message: data.message || 'Annulation impossible pour le moment.' }
}

/**
 * Fenêtre « Annuler la commande ? » : motif facultatif, puis l'annulation.
 * summary : « N° A0B42 · About skin · 30 000 F » ; paid : déjà payée en ligne.
 */
export function CancelSheet({ kind, id, summary, paid = false, onClose, onCancelled }) {
  const [reason, setReason] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = e => { if (e.key === 'Escape' && !busy) onClose() }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [onClose, busy])

  const go = async () => {
    setBusy(true); setError(null)
    const r = await cancelOrder(kind, id, reason)
    setBusy(false)
    if (r.ok) onCancelled(r)
    else setError(r.message)
  }

  return createPortal(
    <div className="cx" role="dialog" aria-modal="true" aria-labelledby="cx-title">
      <button type="button" className="cx-scrim" aria-label="Garder ma commande" onClick={() => !busy && onClose()} />
      <section className="cx-sheet">
        <span className="cx-grip" aria-hidden="true" />
        <div className="cx-head">
          <span className="cx-ico" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#B91C1C" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></svg>
          </span>
          <span><h2 id="cx-title">Annuler la commande ?</h2>{summary && <span className="cx-sum">{summary}</span>}</span>
        </div>
        <div className="cx-reasons" role="radiogroup" aria-label="Pourquoi ? (facultatif)">
          <span className="cx-cap">Pourquoi ? (facultatif)</span>
          {REASONS.map(([k, label]) => (
            <button key={k} type="button" role="radio" aria-checked={reason === k} onClick={() => setReason(r => (r === k ? null : k))}>
              <span className="radio" aria-hidden="true"><i /></span>{label}
            </button>
          ))}
        </div>
        <p className="cx-note">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0077B6" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></svg>
          {paid ? 'Vous avez payé en ligne : vous êtes remboursé sur le même moyen de paiement.' : 'Rien n’est payé : aucun frais. La boutique est prévenue tout de suite.'}
        </p>
        {error && <p className="cx-err" role="alert">{error}</p>}
        <button type="button" className="cx-yes" onClick={go} disabled={busy}>{busy ? 'Annulation…' : 'Oui, annuler la commande'}</button>
        <button type="button" className="cx-keep" onClick={onClose} disabled={busy}>Garder ma commande</button>
      </section>
    </div>,
    document.body,
  )
}

/** Écran « Commande annulée » (après l'annulation par le client). */
export function CancelledView({ reference, shopName, total, refunded }) {
  return (
    <div className="cx-done">
      <section className="cx-done-top">
        <span className="cx-done-ico" aria-hidden="true">
          <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="#5A6480" strokeWidth="2.4" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </span>
        <h1>Commande annulée</h1>
        <p>{shopName ? `${shopName} est prévenue.` : 'La boutique est prévenue.'} Votre panier peut être refait à tout moment.</p>
      </section>
      <section className="cx-done-card">
        {reference && <div><span>Commande</span><b>N° {reference}</b></div>}
        {shopName && <div><span>Boutique</span><b>{shopName}</b></div>}
        {total != null && <div><span>Montant</span><b>{Number(total).toLocaleString('fr-FR').replace(/[  ]/g, ' ')} F</b></div>}
        <div><span>Paiement</span><b className="ok">{refunded ? 'Remboursé sur le même moyen' : 'Rien n’a été payé'}</b></div>
      </section>
      <div className="cx-done-acts">
        <Link to="/market" className="cx-go">Retour au Market</Link>
        <Link to="/market/commandes" className="cx-ghost">Mes commandes</Link>
      </div>
    </div>
  )
}
