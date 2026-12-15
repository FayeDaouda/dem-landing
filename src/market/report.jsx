// DEM Market — « Signaler ce produit » (en bas de la fiche produit). Le
// signalement part à l'équipe DEM (Admin › DEM Market › Masqués ›
// Signalements), qui vérifie et peut retirer le produit du Market.
import { useState } from 'react'
import { API_URL } from '../shop/ui.jsx'
import { visitorId } from './visitors.jsx'

const REASONS = [
  ['INAPPROPRIATE', 'Photo ou texte choquant'],
  ['FORBIDDEN', 'Produit interdit'],
  ['MISLEADING_PRICE', 'Prix trompeur'],
  ['COMPLAINT', 'Problème avec la boutique'],
  ['OTHER', 'Autre chose'],
]

const FLAG = 'M5 21V4M5 4h11l-2 4 2 4H5'

export function ReportProduct({ productId }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState(null)
  const [note, setNote] = useState('')
  const [state, setState] = useState('idle') // idle | sending | done | error
  const [msg, setMsg] = useState('')

  async function send() {
    if (!reason || state === 'sending') return
    setState('sending')
    try {
      const res = await fetch(`${API_URL}/public/market/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'product', id: productId, reason, note: note.trim() || null, visitor: visitorId() }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.message || 'Envoi impossible.')
      setMsg(data.message || 'Merci, l’équipe DEM va vérifier.')
      setState('done')
    } catch (e) {
      setMsg(e.message === 'Failed to fetch' ? 'Connexion impossible. Réessayez.' : e.message)
      setState('error')
    }
  }

  if (state === 'done') {
    return (
      <div className="mm-report done" role="status">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#15803D" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
        <span>{msg}</span>
      </div>
    )
  }
  if (!open) {
    return (
      <button type="button" className="mm-report-link" onClick={() => setOpen(true)}>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={FLAG} /></svg>
        Signaler ce produit
      </button>
    )
  }
  return (
    <section className="mm-report" aria-label="Signaler ce produit">
      <h2>Qu’est-ce qui ne va pas ?</h2>
      <div className="chips" role="radiogroup" aria-label="Motif">
        {REASONS.map(([k, label]) => (
          <button key={k} type="button" role="radio" aria-checked={reason === k} className={reason === k ? 'on' : undefined} onClick={() => setReason(k)}>{label}</button>
        ))}
      </div>
      <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={300} rows={2} placeholder="Dites-nous en plus (facultatif)" aria-label="Précisions" />
      {state === 'error' && <p className="err" role="alert">{msg}</p>}
      <div className="acts">
        <button type="button" className="ghost" onClick={() => { setOpen(false); setReason(null); setNote(''); setState('idle') }}>Annuler</button>
        <button type="button" className="send" onClick={send} disabled={!reason || state === 'sending'}>{state === 'sending' ? 'Envoi…' : 'Envoyer'}</button>
      </div>
    </section>
  )
}
