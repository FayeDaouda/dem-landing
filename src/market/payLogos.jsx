// Logos officiels Wave et Orange Money (mêmes fichiers que l'app DEM :
// assets/logo_Wave.png, assets/logo_OM.png), espèces en pastille verte.
import wave from './img/wave.png'
import orangeMoney from './img/orange-money.png'

const LOGOS = { WAVE: wave, ORANGE_MONEY: orangeMoney }
const ALT = { WAVE: 'Wave', ORANGE_MONEY: 'Orange Money' }

/** Logo du moyen de paiement (k : WAVE | ORANGE_MONEY | CASH). */
export function PayLogo({ k, size = 34 }) {
  const style = { width: size, height: size, flex: 'none', borderRadius: Math.round(size * 0.3) }
  if (LOGOS[k]) {
    return <img src={LOGOS[k]} alt={ALT[k]} width={size} height={size} style={{ ...style, objectFit: 'cover', display: 'block', boxShadow: '0 4px 10px -6px rgba(3,4,94,.45)' }} />
  }
  return (
    <span aria-hidden="true" style={{ ...style, background: 'linear-gradient(135deg,#22C55E,#15803D)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 9v6M18 9v6" /></svg>
    </span>
  )
}
