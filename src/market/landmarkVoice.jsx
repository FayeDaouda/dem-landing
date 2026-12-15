// DEM Market — repère pour le coursier, écrit ou vocal (retours du 14/12).
// Le vocal est enregistré dans le navigateur (MediaRecorder) et envoyé juste
// après la commande, avec l'id reçu (serveur : public/landmark-voice.js).
import { useEffect, useRef, useState } from 'react'
import { API_URL } from '../shop/ui.jsx'
import './landmarkVoice.css'

const MAX_SEC = 60

// Format que le navigateur sait enregistrer (Safari : mp4 ; Chrome : webm)
function pickType() {
  if (typeof MediaRecorder === 'undefined') return null
  for (const t of ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg']) {
    if (MediaRecorder.isTypeSupported?.(t)) return t
  }
  return ''
}

export const canRecord = () => !!navigator.mediaDevices?.getUserMedia && pickType() !== null

/** Enregistrement : { state: idle|asking|rec|done|error, seconds, url, blob, start, stop, clear } */
export function useVoiceNote() {
  const [state, setState] = useState('idle')
  const [seconds, setSeconds] = useState(0)
  const [blob, setBlob] = useState(null)
  const [url, setUrl] = useState(null)
  const rec = useRef(null)
  const timer = useRef(null)

  useEffect(() => () => {
    clearInterval(timer.current)
    rec.current?.stream?.getTracks().forEach(t => t.stop())
  }, [])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const stop = () => {
    clearInterval(timer.current)
    if (rec.current?.state === 'recording') rec.current.stop()
  }

  const start = async () => {
    setState('asking')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const type = pickType()
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined)
      const parts = []
      r.ondataavailable = e => { if (e.data?.size) parts.push(e.data) }
      r.onstop = () => {
        stream.getTracks().forEach(t => t.stop())
        // Type sans « codecs » : le serveur reconnaît audio/mp4, audio/webm…
        const base = (r.mimeType || type || 'audio/mp4').split(';')[0]
        const b = new Blob(parts, { type: base })
        setBlob(b)
        setUrl(URL.createObjectURL(b))
        setState(b.size ? 'done' : 'error')
      }
      rec.current = r
      r.start()
      setSeconds(0)
      setState('rec')
      const t0 = Date.now()
      timer.current = setInterval(() => {
        const s = Math.floor((Date.now() - t0) / 1000)
        setSeconds(s)
        if (s >= MAX_SEC) stop()
      }, 250)
    } catch {
      setState('error')
    }
  }

  const clear = () => { setBlob(null); setUrl(null); setSeconds(0); setState('idle') }
  return { state, seconds, url, blob, start, stop, clear }
}

/** Envoi après la commande. kind : 'request' (une boutique) | 'group' */
export async function uploadLandmarkVoice(kind, id, blob) {
  if (!blob || !id) return
  const ext = blob.type.includes('webm') ? 'webm' : blob.type.includes('ogg') ? 'ogg' : 'm4a'
  const fd = new FormData()
  fd.append('file', blob, `repere.${ext}`)
  const path = kind === 'group' ? `/public/market/group/${encodeURIComponent(id)}/landmark-voice` : `/public/order-requests/${encodeURIComponent(id)}/landmark-voice`
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 20000)
  try { await fetch(`${API_URL}${path}`, { method: 'POST', body: fd, signal: ctrl.signal }) } catch { /* le repère écrit reste */ } finally { clearTimeout(t) }
}

const mmss = s => `${String(Math.floor(s / 60)).padStart(1, '0')}:${String(s % 60).padStart(2, '0')}`

/** Champ « Repère pour le coursier » : Écrit | Vocal. */
export function LandmarkField({ text, onText, voice }) {
  const [mode, setMode] = useState(voice.blob ? 'voice' : 'text')
  const supported = canRecord()
  return (
    <div className="lv">
      <div className="lv-head">
        <span className="lv-lbl">Repère pour le coursier <small>(facultatif)</small></span>
        {supported && (
          <span className="lv-seg" role="group" aria-label="Type de repère">
            <button type="button" aria-pressed={mode === 'text'} onClick={() => setMode('text')}>Écrit</button>
            <button type="button" aria-pressed={mode === 'voice'} onClick={() => setMode('voice')}>Vocal</button>
          </span>
        )}
      </div>
      {mode === 'text' || !supported ? (
        <input type="text" className="lv-input" value={text} maxLength={120} aria-label="Repère pour le coursier"
          placeholder="Ex. : portail bleu, à côté de la pharmacie" onChange={e => onText(e.target.value)} />
      ) : voice.state === 'done' ? (
        <div className="lv-done">
          <audio src={voice.url} controls preload="metadata" />
          <button type="button" className="lv-redo" onClick={voice.clear} aria-label="Supprimer et refaire le vocal">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#B91C1C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
          </button>
        </div>
      ) : voice.state === 'rec' ? (
        <button type="button" className="lv-rec on" onClick={voice.stop}>
          <span className="dot" aria-hidden="true" />
          <span className="t">Enregistrement… {mmss(voice.seconds)}</span>
          <span className="stop">Terminer</span>
        </button>
      ) : (
        <>
          <button type="button" className="lv-rec" onClick={voice.start} disabled={voice.state === 'asking'}>
            <span className="mic" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
            </span>
            <span className="t">{voice.state === 'asking' ? 'Autorisez le micro…' : 'Expliquer à la voix'}</span>
            <span className="max">1 min max</span>
          </button>
          {voice.state === 'error' && <span className="lv-err">Micro indisponible : autorisez-le, ou écrivez le repère.</span>}
        </>
      )}
    </div>
  )
}
