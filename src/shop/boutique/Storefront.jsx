import { useState } from 'react'
import { Link } from 'react-router-dom'
import wordmark from '../../assets/dem-wordmark-white.svg'
import { Icon, initials } from '../ui.jsx'
import { weekSchedule } from './format.js'

// Vitrine de la boutique et cadre DEM (en-tête, confiance, pied de page).
// Le cadre reste aux couleurs DEM ; la vitrine prend l'accent de la boutique.

// ── Icônes de marque (pleines) ───────────────────────────────────────────────
const BRAND = {
  whatsapp: 'M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.18-1.41-.08-.13-.28-.2-.57-.35m-5.42 7.4h-.01a9.87 9.87 0 01-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 01-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 012.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.82 11.82 0 0012.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 005.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 00-3.48-8.41z',
  tiktok: 'M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  facebook: 'M24 12.07C24 5.41 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.5c-1.5 0-1.96.93-1.96 1.89v2.26h3.32l-.53 3.5h-2.8V24C19.62 23.1 24 18.1 24 12.07z',
}

function BrandIcon({ name, size = 18 }) {
  if (name === 'instagram') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={BRAND[name]} />
    </svg>
  )
}

// ── En-tête de la boutique (collant) ─────────────────────────────────────────
// Identité du DEM Pro : son logo, son nom, son quartier et son statut. DEM
// n'apparaît pas ici (mention discrète dans le pied de page).
export function TopBar({ merchant, status, compact, cartCount, onSearch, onCart }) {
  const wa = merchant?.shop.whatsappUrl
    ? `${merchant.shop.whatsappUrl}?text=${encodeURIComponent(`Bonjour ${merchant.name}, je vous contacte depuis votre boutique en ligne.`)}`
    : null
  const sub = merchant ? [merchant.shop.area, status?.label].filter(Boolean) : []
  return (
    <header className={`bq-top ${compact ? 'is-compact' : ''}`}>
      <div className="bq-top-inner">
        {merchant ? (
          <div className="bq-top-shop">
            <ShopLogo merchant={merchant} size={compact ? 36 : 42} />
            <span className="bq-top-id">
              <b>{merchant.name}</b>
              {sub.length > 0 && (
                <small>
                  {merchant.shop.area && <span>{merchant.shop.area}</span>}
                  {status && <span className={`bq-top-status ${status.open ? 'is-open' : 'is-closed'}`}><i aria-hidden="true" />{status.label}</span>}
                </small>
              )}
            </span>
          </div>
        ) : (
          <div className="bq-top-shop" aria-hidden="true">
            <span className="bq-logo bq-skel" style={{ width: 42, height: 42 }} />
            <span className="bq-skel" style={{ width: 140, height: 14 }} />
          </div>
        )}
        <div className="bq-top-actions">
          {onSearch && (
            <button type="button" className="bq-top-btn" onClick={onSearch} aria-label="Rechercher un article">
              <Icon name="search" size={19} />
            </button>
          )}
          {wa && (
            <a className="bq-top-btn is-wa" href={wa} target="_blank" rel="noopener noreferrer" aria-label={`Écrire à ${merchant.name} sur WhatsApp`}>
              <BrandIcon name="whatsapp" size={19} />
            </a>
          )}
          {onCart && (
            <button type="button" className="bq-top-btn is-cart" onClick={onCart} aria-label={cartCount ? `Panier : ${cartCount} article${cartCount > 1 ? 's' : ''}` : 'Panier vide'}>
              <Icon name="bag" size={19} />
              {cartCount > 0 && <span className="bq-top-count" key={cartCount}>{cartCount}</span>}
            </button>
          )}
        </div>
      </div>
    </header>
  )
}

export function ShopLogo({ merchant, size }) {
  const [failed, setFailed] = useState(false)
  const style = size ? { width: size, height: size, fontSize: Math.round(size * 0.36) } : undefined
  return (
    <span className="bq-logo" style={style} aria-hidden="true">
      {merchant.avatar && !failed
        ? <img src={merchant.avatar} alt="" onError={() => setFailed(true)} />
        : <span>{initials(merchant.name)}</span>}
    </span>
  )
}

// ── Vitrine ──────────────────────────────────────────────────────────────────
export function Vitrine({ merchant, status, compact, idRef }) {
  const { shop } = merchant
  const [more, setMore] = useState(false)
  const [copied, setCopied] = useState(false)
  const wa = shop.whatsappUrl
    ? `${shop.whatsappUrl}?text=${encodeURIComponent(`Bonjour ${merchant.name}, je vous contacte depuis votre boutique en ligne DEM.`)}`
    : null
  const socials = ['instagram', 'tiktok', 'facebook']
    .map(kind => ({ kind, url: shop.socials?.[kind] }))
    .filter(s => s.url)
  const longDesc = (shop.description || '').length > 160

  if (compact) {
    return (
      <div className="bq-compact" ref={idRef}>
        <div className="bq-wrap bq-compact-inner">
          <ShopLogo merchant={merchant} size={44} />
          <div style={{ minWidth: 0 }}>
            <p className="bq-compact-name">{merchant.name}</p>
            <span className="bq-partner"><Icon name="shield" size={13} /> Partenaire DEM Pro</span>
          </div>
        </div>
      </div>
    )
  }

  async function share() {
    const url = window.location.href
    if (navigator.share) {
      try { await navigator.share({ title: merchant.name, url }); return } catch { /* annulé */ }
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch { /* presse-papiers refusé */ }
  }

  // Maquette C : bannière arrondie (photo ou couleur de la boutique à motif),
  // logo en surimpression, nom en italique gras, puces quartier et partenaire
  return (
    <section className="bq-vitrine" aria-label={`Boutique ${merchant.name}`}>
      <div className="bq-wrap bq-id" ref={idRef}>
        <div className={`bq-cover ${shop.bannerUrl ? 'has-photo' : ''}`}>
          {shop.bannerUrl ? (
            <img src={shop.bannerUrl} alt="" fetchpriority="high" decoding="async" />
          ) : (
            <svg className="bq-cover-pattern" width="100%" height="100%" aria-hidden="true">
              <defs>
                <pattern id="bq-cover-wax" width="48" height="48" patternUnits="userSpaceOnUse" patternTransform="rotate(14)">
                  <circle cx="24" cy="24" r="15" fill="none" stroke="#FFFFFF" strokeWidth="2.4" />
                  <circle cx="24" cy="24" r="5" fill="#FFFFFF" />
                  <path d="M0 0l7 7M48 0l-7 7M0 48l7-7M48 48l-7-7" stroke="#FFFFFF" strokeWidth="2.4" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#bq-cover-wax)" />
            </svg>
          )}
          {status && (
            <span className={`bq-cover-chip bq-status ${status.open ? 'is-open' : 'is-closed'}`}>
              <i aria-hidden="true" />{status.label}
            </span>
          )}
          <button type="button" className="bq-cover-share" onClick={share} aria-label={copied ? 'Lien de la boutique copié' : 'Partager la boutique'}>
            <Icon name={copied ? 'check' : 'share'} size={18} />
          </button>
        </div>

        <div className="bq-id-row">
          <ShopLogo merchant={merchant} />
          <div className="bq-id-text">
            <h1 className="bq-shop-name">{merchant.name}</h1>
            {shop.tagline && <p className="bq-tagline">{shop.tagline}</p>}
          </div>
          <div className="bq-badges">
            {shop.area && <span className="bq-partner is-area"><Icon name="pin" size={14} /> {shop.area}</span>}
            {/* Compte DEM Pro validé par l'équipe DEM — pas une vérification
                d'identité : « partenaire », pas « vérifié » */}
            <span className="bq-partner"><Icon name="shield" size={14} /> Partenaire DEM Pro</span>
          </div>
        </div>
        {(wa || socials.length > 0) && (
          <div className="bq-contact">
            {wa && (
              <a className="bq-wa" href={wa} target="_blank" rel="noopener noreferrer">
                <BrandIcon name="whatsapp" size={17} /> <span>WhatsApp</span>
              </a>
            )}
            {socials.map(s => (
              <a key={s.kind} className="bq-iconbtn is-outline" href={s.url} target="_blank" rel="noopener noreferrer"
                aria-label={`${s.kind[0].toUpperCase()}${s.kind.slice(1)} de ${merchant.name}`}>
                <BrandIcon name={s.kind} size={17} />
              </a>
            ))}
          </div>
        )}
        {shop.description && (
          <div className="bq-desc">
            <p id="bq-desc" className={longDesc && !more ? 'is-clamped' : ''}>{shop.description}</p>
            {longDesc && (
              <button type="button" className="bq-textbtn" aria-expanded={more} aria-controls="bq-desc" onClick={() => setMore(m => !m)}>
                {more ? 'Réduire' : 'Lire la suite'}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

export function Announcement({ text }) {
  if (!text) return null
  return (
    <div className="bq-wrap">
      <p className="bq-announce">
        <span className="bq-announce-ico" aria-hidden="true"><Icon name="star" size={18} /></span>
        <span>{text}</span>
      </p>
    </div>
  )
}

// Rangée de confiance — cadre DEM
export function TrustRow({ paymentOptions }) {
  const payText = paymentOptions.payNow && !paymentOptions.payOnDelivery
    ? 'Paiement en ligne sécurisé'
    : paymentOptions.payNow
      ? 'En ligne ou à la livraison'
      : 'À l\'arrivée du coursier'
  // Maquette C : trois petites cartes sous le catalogue
  return (
    <ul className="bq-trust" aria-label="Garanties DEM">
      <li title={payText}><span>Paiement</span><span>Wave · Orange Money</span></li>
      <li><span>Coursiers DEM</span><span>à moto</span></li>
      <li><span>Suivi</span><span>en direct</span></li>
    </ul>
  )
}

export function PausedNotice({ message }) {
  return (
    <div className="bq-wrap">
      <div className="bq-paused" role="status">
        <span className="bq-paused-ico" aria-hidden="true"><Icon name="pause" size={20} /></span>
        <div>
          <p className="bq-paused-title">Boutique en pause</p>
          <p className="bq-paused-text">{message || 'Les commandes en ligne sont suspendues pour le moment. Vous pouvez parcourir le catalogue ; revenez bientôt pour commander.'}</p>
        </div>
      </div>
    </div>
  )
}

export function VitrineSkeleton() {
  return (
    <section className="bq-vitrine" aria-busy="true" aria-label="Chargement de la boutique">
      <div className="bq-cover"><div className="bq-pills" aria-hidden="true"><span /><span /><span /><span /></div></div>
      <div className="bq-wrap bq-id">
        <div className="bq-id-row"><span className="bq-logo bq-skel" /></div>
        <div className="bq-skel" style={{ width: 180, height: 12, marginTop: 20 }} />
        <div className="bq-skel" style={{ width: '70%', maxWidth: 420, height: 34, marginTop: 14 }} />
        <div className="bq-skel" style={{ width: 160, height: 26, marginTop: 14 }} />
      </div>
    </section>
  )
}

// offline : boutique mise hors ligne (404 SHOP_OFFLINE) — elle reviendra,
// on propose le DEM Market en attendant
export function NotFoundShop({ offline = false }) {
  if (offline) {
    return (
      <main className="bq-wrap bq-notfound">
        <p className="bq-eyebrow"><span aria-hidden="true" />Boutique en ligne</p>
        <h1 className="bq-h1">Cette boutique est momentanément hors ligne<span className="bq-dot">.</span></h1>
        <p className="bq-lead">Elle ne prend pas de commande pour le moment. Revenez un peu plus tard, ou trouvez d'autres boutiques de Dakar sur DEM Market.</p>
        <Link to="/market" className="bq-btn is-inline">Voir DEM Market <Icon name="arrowRight" size={18} /></Link>
      </main>
    )
  }
  return (
    <main className="bq-wrap bq-notfound">
      <p className="bq-eyebrow"><span aria-hidden="true" />Lien de commande</p>
      <h1 className="bq-h1">Ce lien n'est plus disponible<span className="bq-dot">.</span></h1>
      <p className="bq-lead">La boutique est peut-être fermée pour le moment. Contactez directement le commerçant pour passer votre commande.</p>
      <Link to="/" className="bq-btn is-inline">Découvrir DEM <Icon name="arrowRight" size={18} /></Link>
    </main>
  )
}

// ── Pied de page : d'abord la boutique, DEM en mention discrète ─────────────
// withBar : marge basse pour ne pas passer sous la barre panier flottante
// (téléphone et tablette seulement, voir boutique.css)
const GUARANTEES = [
  ['lock', 'Paiement sécurisé', 'Wave et Orange Money'],
  ['shield', 'Prix garanti', 'Affiché avant de commander'],
  ['route', 'Suivi en direct', 'Votre coursier sur la carte'],
  ['bike', 'Livraison à moto', 'Partout à Dakar'],
]

export function ShopFooter({ merchant, status, withBar }) {
  const [hoursOpen, setHoursOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const shop = merchant?.shop
  const schedule = shop ? weekSchedule(shop.hours) : null
  const wa = shop?.whatsappUrl
    ? `${shop.whatsappUrl}?text=${encodeURIComponent(`Bonjour ${merchant.name}, je vous contacte depuis votre boutique en ligne.`)}`
    : null
  const socials = shop ? ['instagram', 'tiktok', 'facebook'].map(kind => ({ kind, url: shop.socials?.[kind] })).filter(s => s.url) : []
  const hasContact = !!wa || socials.length > 0
  const LABELS = { instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook' }

  return (
    <footer className={`bq-foot ${withBar ? 'has-bar' : ''}`}>
      <div className="bq-wrap">
        {merchant && (
          <div className={`bq-foot-main ${hasContact ? '' : 'is-solo'}`}>
            <section className="bq-foot-about" aria-labelledby="bq-foot-about-title">
              <h2 className="bq-foot-label" id="bq-foot-about-title">À propos</h2>
              <div className="bq-foot-shop">
                <ShopLogo merchant={merchant} size={48} />
                <div className="bq-foot-shop-id">
                  <p className="bq-foot-name">{merchant.name}</p>
                  {shop.area && <p className="bq-foot-area"><Icon name="pin" size={14} /> {shop.area}</p>}
                </div>
              </div>
              {(shop.description || shop.tagline) && (
                <p className="bq-foot-desc">{shop.description || shop.tagline}</p>
              )}

              {schedule ? (
                <div className={`bq-acc is-hours ${hoursOpen ? 'is-open' : ''}`}>
                  <button
                    type="button" className="bq-acc-btn" aria-expanded={hoursOpen} aria-controls="bq-foot-hours"
                    onClick={() => setHoursOpen(o => !o)}
                  >
                    <Icon name="clock" size={16} />
                    <span className="bq-acc-title">Horaires</span>
                    {status && (
                      <span className={`bq-foot-status ${status.open ? 'is-open' : 'is-closed'}`}><i aria-hidden="true" />{status.open ? 'Ouvert' : 'Fermé'}</span>
                    )}
                    <Icon name="arrowRight" size={16} className="bq-acc-chev" />
                  </button>
                  <div className="bq-acc-panel" id="bq-foot-hours">
                    {status && <p className="bq-foot-now">{status.label}</p>}
                    <dl className="bq-hours">
                      {schedule.map(d => (
                        <div key={d.day} className={`${d.today ? 'is-today' : ''} ${d.closed ? 'is-closed' : ''}`}>
                          <dt>{d.day}{d.today ? <span className="bq-sr"> (aujourd'hui)</span> : null}</dt>
                          <dd>{d.text}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              ) : status && (
                <p className="bq-foot-now"><span className={`bq-foot-status ${status.open ? 'is-open' : 'is-closed'}`}><i aria-hidden="true" />{status.label}</span></p>
              )}
            </section>

            {hasContact && (
              <section className={`bq-foot-contact bq-acc is-contact ${contactOpen ? 'is-open' : ''}`} aria-labelledby="bq-foot-contact-title">
                <h2 className="bq-foot-label is-desktop" id="bq-foot-contact-title">Contacter la boutique</h2>
                <button
                  type="button" className="bq-acc-btn is-mobile" aria-expanded={contactOpen} aria-controls="bq-foot-contact"
                  onClick={() => setContactOpen(o => !o)}
                >
                  <Icon name="chat" size={16} />
                  <span className="bq-acc-title">Contacter la boutique</span>
                  <Icon name="arrowRight" size={16} className="bq-acc-chev" />
                </button>
                <div className="bq-acc-panel" id="bq-foot-contact">
                  {wa && (
                    <a className="bq-foot-wa" href={wa} target="_blank" rel="noopener noreferrer">
                      <BrandIcon name="whatsapp" size={18} /> Écrire sur WhatsApp
                    </a>
                  )}
                  {socials.length > 0 && (
                    <div className="bq-foot-socials">
                      {socials.map(s => (
                        <a key={s.kind} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`${LABELS[s.kind]} de ${merchant.name}`}>
                          <BrandIcon name={s.kind} size={18} />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        )}

        <ul className="bq-foot-guarantees" aria-label="Garanties">
          {GUARANTEES.map(([icon, title, sub]) => (
            <li key={title}>
              <span className="bq-foot-gico" aria-hidden="true"><Icon name={icon} size={18} /></span>
              <span><b>{title}</b><small>{sub}</small></span>
            </li>
          ))}
        </ul>

        <div className="bq-foot-bottom">
          <a className="bq-foot-dem" href="https://www.dem.sn" aria-label="Livraison assurée par DEM">
            <span>Livraison assurée par</span>
            <span className="bq-foot-dem-mark" aria-hidden="true" style={{ WebkitMaskImage: `url(${wordmark})`, maskImage: `url(${wordmark})` }} />
          </a>
          <nav className="bq-foot-links" aria-label="Informations">
            <a href="https://www.dem.sn/terms">Conditions</a>
            <a href="https://www.dem.sn/privacy">Confidentialité</a>
            <a href="https://www.dem.sn/dem-pro">Vous êtes commerçant ? Ouvrez votre boutique</a>
          </nav>
        </div>
        {merchant && <p className="bq-foot-copy">© {new Date().getFullYear()} {merchant.name}</p>}
      </div>
    </footer>
  )
}
