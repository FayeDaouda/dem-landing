// DEM Market — dem.sn/market : les boutiques DEM Pro et leurs produits.
// Maquette validée le 13/12 (canevas UrXQnN559QXXNsUqSX1kUH, « premium »).
// La commande passe par la page de la boutique (/commander/:id) : un panier
// = une boutique.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import './market.css'
import './mobile.css'
import { fetchHome, fetchProducts, adClick } from './api.js'
import { useCart, useFavorites, useStickyHeader, useScrolled } from './store.js'
import { PATHS, Svg, Moto, Pic, Avatar, ProductCard, price, universeIcon } from './ui.jsx'
import { CartDock } from './group.jsx'
import { AppBanner } from './appUi.jsx'
import { MarketTabs, liveOrders, trackPath } from './tabs.jsx'
import { ProductSheet, useProductSheet } from './ProductSheet.jsx'
import { recentOrders, useLightPage } from '../shop/ui.jsx'
import { loadClient, plural } from '../shop/boutique/format.js'

const RENT_URL = '/contact'

// Tuiles « Que cherchez-vous ? » du téléphone (maquette du 14/12)
const TINTS = [['#EAF8FC', '#0077B6'], ['#FDF0F3', '#B4234F'], ['#EDF8F0', '#15803D'], ['#FFF6EA', '#B45309'], ['#F2F5F9', '#023E8A']]

export default function Market() {
  useLightPage('#F5FAFC')
  useStickyHeader()
  const scrolled = useScrolled()
  const cart = useCart()
  const fav = useFavorites()
  const sheet = useProductSheet()
  const location = useLocation()
  const navigate = useNavigate()
  const searchRef = useRef(null)

  const [home, setHome] = useState(null)
  const [homeError, setHomeError] = useState(false)
  const [universe, setUniverse] = useState('')
  const [qInput, setQInput] = useState('')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('popular')
  const [openNow, setOpenNow] = useState(false)
  const [promoOnly, setPromoOnly] = useState(false)
  const [showFavs, setShowFavs] = useState(false)
  const [grid, setGrid] = useState({ items: [], page: 0, hasMore: false, shops: [], loading: true, error: false })
  const [slide, setSlide] = useState(0)
  const [newTab, setNewTab] = useState(0)
  const gridRef = useRef(null)

  const client = useMemo(() => loadClient(), [])
  const orders = useMemo(() => recentOrders(), [])
  const live = useMemo(() => liveOrders()[0] ?? null, [])
  const again = useMemo(() => {
    const seen = new Set()
    return orders.filter(o => o.merchantId && !seen.has(o.merchantId) && seen.add(o.merchantId)).slice(0, 3)
  }, [orders])

  useEffect(() => {
    const prev = document.title
    document.title = 'DEM Market · les boutiques de Dakar, livrées à moto'
    return () => { document.title = prev }
  }, [])

  useEffect(() => {
    const ctrl = new AbortController()
    fetchHome(ctrl.signal).then(setHome).catch(e => { if (e.name !== 'AbortError') setHomeError(true) })
    return () => ctrl.abort()
  }, [])

  // Grille : recharge à chaque filtre
  useEffect(() => {
    const ctrl = new AbortController()
    setGrid(g => ({ ...g, loading: true, error: false }))
    fetchProducts({ q, universe, sort, openNow, promo: promoOnly, page: 1 }, ctrl.signal)
      .then(r => setGrid({ ...r, loading: false, error: false }))
      .catch(e => { if (e.name !== 'AbortError') setGrid({ items: [], page: 0, hasMore: false, shops: [], loading: false, error: true }) })
    return () => ctrl.abort()
  }, [q, universe, sort, openNow, promoOnly])

  const loadMore = () => {
    setGrid(g => ({ ...g, loading: true }))
    fetchProducts({ q, universe, sort, openNow, promo: promoOnly, page: grid.page + 1 })
      .then(r => setGrid(g => ({ ...r, items: [...g.items, ...r.items], loading: false, error: false })))
      .catch(() => setGrid(g => ({ ...g, loading: false })))
  }

  // Univers caché par le Super : pas d'onglet, ses boutiques restent dans « Tout »
  const universes = (home?.universes ?? []).filter(u => u.shops > 0 && !u.hidden)
  const labelOf = key => home?.universes.find(u => u.key === key)?.label ?? ''
  const iconOf = p => universeIcon(p.shop?.universe, home?.universes.find(u => u.key === p.shop?.universe)?.icon)

  // ── Annonces : boutiques à la une (bannière Business/Premium), DEM, à louer
  const branded = (home?.shops ?? []).filter(s => s.branded && s.banner)
  // Espaces pub vendus (étape 5) d'abord, puis boutiques à la une, DEM, à louer
  const adSet = home?.ads ?? { hero: [], tile: null, banner: null, grid: [] }
  const slides = [...adSet.hero.map(ad => ({ kind: 'ad', ad })), ...branded.slice(0, 3).map(s => ({ kind: 'shop', s })), { kind: 'dem' }, { kind: 'rent' }]
  const tileShop = branded[3] ?? null
  const cur = Math.min(slide, slides.length - 1)
  const go = i => setSlide((i + slides.length) % slides.length)
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => setSlide(s => (s + 1) % slides.length), 7000)
    return () => clearTimeout(t)
  }, [slide, slides.length])

  const scrollToGrid = () => gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const onSearch = e => {
    e.preventDefault()
    setShowFavs(false)
    setQ(qInput.trim())
    scrollToGrid()
  }
  const pickUniverse = key => { setUniverse(key); setShowFavs(false) }

  // Onglet « Rechercher » : en haut, curseur dans la recherche
  const focusSearch = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    searchRef.current?.focus({ preventScroll: true })
  }, [])
  useEffect(() => {
    if (!location.state?.focusSearch) return
    focusSearch()
    navigate(location.pathname + location.search, { replace: true, state: { ...location.state, focusSearch: undefined } })
  }, [location, navigate, focusSearch])

  const gridTitle = showFavs ? 'Mes favoris'
    : q ? `Résultats pour « ${q} »`
    : universe ? labelOf(universe)
    : promoOnly ? 'Promotions'
    : sort === 'new' ? 'Nouveautés' : 'Les plus commandés'
  // Produits sponsorisés (GRID) : en tête de la grille, univers ciblé ou tous,
  // pas pendant une recherche ni dans les favoris
  const sponsored = !showFavs && !q && !promoOnly
    ? adSet.grid.filter(a => a.product && (!a.universe || !universe || a.universe === universe))
    : []
  const sponsoredIds = new Set(sponsored.map(a => a.product.id))
  const items = showFavs ? fav.list : [
    ...sponsored.map(a => ({ ...a.product, sponsoredAd: a.id })),
    ...grid.items.filter(p => !sponsoredIds.has(p.id)),
  ]
  const withAd = !showFavs && !q && items.length >= 4
  const newShops = home?.newShops?.length ? home.newShops : (home?.shops ?? []).slice(0, 8)

  return (
    <div className={`mk mm-tabs${cart.count ? ' has-cart' : ''}`}>
      <AppBanner />
      <div className="mk-top">
        <div className="wrap">
          <span><Moto size={16} stroke="#48CAE4" width={1.8} />Livraison à moto dans tout Dakar · Prix affiché avant de payer</span>
          <nav aria-label="DEM Market">
            <Link to="/essai-gratuit-dem-pro">Vendre sur DEM Market</Link>
            <Link to={RENT_URL}>Louer un espace pub</Link>
            <Link to="/contact">Aide</Link>
          </nav>
        </div>
      </div>

      <header className={`mk-head${scrolled ? ' is-scrolled' : ''}`}>
        <div className="wrap mk-head-row">
          <Link to="/market" className="mk-logo" aria-label="DEM Market, accueil"><b>DEM</b><span>Market</span></Link>
          <form className="mk-search" role="search" onSubmit={onSearch}>
            <Svg size={20} stroke="#5A6480" width={2}><circle cx="11" cy="11" r="7" /><path d={PATHS.search} /></Svg>
            <input ref={searchRef} type="search" aria-label="Rechercher" placeholder={window.matchMedia?.('(max-width: 760px)').matches ? 'Rechercher un produit ou une boutique' : 'Rechercher un produit, une boutique, une promo…'}
              value={qInput} onChange={e => { setQInput(e.target.value); if (!e.target.value) setQ('') }} />
            <button type="submit" className="cta flat">Rechercher</button>
          </form>
          <div className="mk-where">
            <Svg d={PATHS.pin} size={20} stroke="#0077B6" width={1.8}><circle cx="12" cy="10" r="2.5" /></Svg>
            <span><small>LIVRER À</small><strong>{client?.address?.split(',')[0] || 'Dakar'}</strong></span>
          </div>
          <button type="button" className="mk-round" aria-label="Mes favoris" aria-pressed={showFavs}
            onClick={() => { setShowFavs(v => !v); scrollToGrid() }}>
            <Svg d={PATHS.heart} size={21} stroke="#03045E" width={1.8} fill={showFavs ? '#00B4D8' : 'none'} />
          </button>
          {cart.checkoutUrl ? (
            <Link to={cart.checkoutUrl} className="cta mk-cartbtn" aria-label={`Panier, ${plural(cart.count, 'article', 'articles')}`}>
              <Svg d={PATHS.bag} size={22} stroke="#FFFFFF" /><span className="sum">{price(cart.subtotal)}</span><i>{cart.count}</i>
            </Link>
          ) : (
            <button type="button" className="cta mk-cartbtn" aria-label="Panier vide" onClick={scrollToGrid}>
              <Svg d={PATHS.bag} size={22} stroke="#FFFFFF" /><span className="sum">{price(0)}</span><i>0</i>
            </button>
          )}
        </div>
        <div className="wrap mk-cats">
          <nav aria-label="Catégories" className="mk-chips">
            {[{ key: '', label: 'Tout' }, ...universes].map(u => {
              const on = !showFavs && universe === u.key
              return (
                <button key={u.key || 'all'} type="button" className="mk-chip" aria-pressed={on} onClick={() => pickUniverse(u.key)}>
                  <Svg d={u.key ? universeIcon(u.key, u.icon) : PATHS.all} size={17} stroke={on ? '#FFFFFF' : '#0077B6'} />{u.label}
                </button>
              )
            })}
          </nav>
          <Link to="/market/autour-de-moi" className="cta mk-nearbtn" aria-label="Autour de moi : boutiques ouvertes près de vous">
            <Svg size={18} stroke="#FFFFFF" width={2}><circle cx="12" cy="12" r="3" /><path d={PATHS.target} /><circle cx="12" cy="12" r="7" /></Svg>
            <span>Autour de moi</span>
          </Link>
        </div>
      </header>

      <main className="wrap mk-main">
        {universes.length > 0 && (
          <section aria-label="Catégories" className="mm-cats mm-only-m">
            <h2>Que cherchez-vous ?</h2>
            <div className="row">
              {universes.map((u, i) => {
                const [bg, ink] = TINTS[i % TINTS.length]
                return (
                  <button key={u.key} type="button" aria-pressed={!showFavs && universe === u.key} onClick={() => { pickUniverse(u.key); scrollToGrid() }}>
                    <span className="ico" style={{ background: bg }}><Svg d={universeIcon(u.key, u.icon)} size={26} stroke={ink} width={1.8} strokeLinecap="round" strokeLinejoin="round" /></span>
                    <span className="lbl">{u.label}</span>
                  </button>
                )
              })}
              <button type="button" onClick={() => { pickUniverse(''); setQ(''); setQInput(''); setPromoOnly(false); scrollToGrid() }}>
                <span className="ico" style={{ background: 'linear-gradient(135deg,#00B4D8,#0096C7 45%,#0077B6)' }}><Svg d={PATHS.all} size={26} stroke="#FFFFFF" width={1.8} strokeLinejoin="round" /></span>
                <span className="lbl">Tout voir</span>
              </button>
            </div>
          </section>
        )}
        <div className="mm-trust mm-only-m">
          <span><svg width="20" height="14" viewBox="0 0 120 80" fill="none" stroke="#0077B6" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="30" cy="58" r="14" /><circle cx="92" cy="58" r="14" /><path d="M30 58h26l14-22h16l6 22" /></svg>Livré à moto</span>
          <span><Svg size={16} stroke="#0077B6" width={2} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18" /></Svg>Wave, OM, espèces</span>
          <span><Svg d="M5 12l5 5L20 7" size={16} stroke="#0077B6" width={2.2} strokeLinecap="round" strokeLinejoin="round" />Prix clair</span>
        </div>

        {live && (
          <Link to={trackPath(live)} className="mk-live">
            <i />
            <span><strong>Commande · {live.merchantName || 'votre boutique'}</strong><small> — suivez votre livraison en direct</small></span>
            <span className="cta">Suivre</span>
          </Link>
        )}

        <section aria-label="Annonces" className="mk-ads">
          <div className="mk-hero" aria-roledescription="carrousel">
            <Slide data={slides[cur]} />
            <div className="mk-hero-nav">
              {slides.map((_, i) => (
                <button key={i} type="button" className="mk-dot" aria-label={`Annonce ${i + 1}`} aria-current={i === cur} onClick={() => go(i)} />
              ))}
              <button type="button" className="mk-arrow first" aria-label="Annonce précédente" onClick={() => go(cur - 1)}><Svg d={PATHS.left} size={18} width={2.2} /></button>
              <button type="button" className="mk-arrow" aria-label="Annonce suivante" onClick={() => go(cur + 1)}><Svg d={PATHS.right} size={18} width={2.2} /></button>
            </div>
          </div>
          <div className="mk-dots-m">
            {slides.map((_, i) => <button key={i} type="button" aria-label={`Annonce ${i + 1}`} aria-current={i === cur} onClick={() => go(i)} />)}
          </div>
          <div className="mk-tiles">
            {adSet.tile ? (
              <AdLink ad={adSet.tile} className={`mk-tile navy${adSet.tile.image ? ' img' : ''}`} style={adSet.tile.image ? { backgroundImage: `url("${adSet.tile.image}")` } : undefined}>
                <span className="pub">Sponsorisé</span>
                {!adSet.tile.image && <Svg size={150} stroke="rgba(72,202,228,0.5)" width={0.6} className="deco" d={PATHS.star} />}
                <span className="kicker">{adSet.tile.advertiser}</span>
                <strong>{adSet.tile.title}</strong>
              </AdLink>
            ) : tileShop ? (
              <Link to={`/commander/${tileShop.id}`} className="mk-tile navy img" style={{ backgroundImage: `url("${tileShop.banner}")` }}>
                <span className="pub">À la une</span>
                <span className="kicker">{tileShop.name}</span>
                <strong>{tileShop.bannerText || 'Découvrir la boutique'}</strong>
              </Link>
            ) : (
              <Link to="/essai-gratuit-dem-pro" className="mk-tile navy">
                <span className="pub">Information DEM</span>
                <Svg size={150} stroke="rgba(72,202,228,0.5)" width={0.6} className="deco" d={PATHS.bag} />
                <span className="kicker">DEM Pro</span>
                <strong>Vendez sur DEM Market, livré à moto par DEM</strong>
              </Link>
            )}
            <Link to={RENT_URL} className="mk-tile rent">
              <span className="pub rent">Espace à louer</span>
              <strong>Une info à faire passer ?</strong>
              <span>Louer cette tuile →</span>
            </Link>
          </div>
        </section>

        {home?.promos?.length > 0 && (
          <section className="mk-sec" id="promotions">
            <div className="mk-sec-head">
              <span>
                <h2 className="h2">Promotions</h2>
                <Countdown to={home.promos[0].promoEndsAt} />
              </span>
              <button type="button" className="more" onClick={() => { setPromoOnly(true); setUniverse(''); setQ(''); setQInput(''); setShowFavs(false); scrollToGrid() }}>Toutes les promos →</button>
            </div>
            <div className="mk-rail mk-promos">
              {home.promos.map(p => (
                <Link key={p.id} to={`/commander/${p.shop.id}`} className="card mk-mini">
                  <Pic src={p.image} icon={iconOf(p)} size={70}><span className="cta flat mk-off">−{p.discountPct} %</span></Pic>
                  <span className="body"><span className="sn">{p.shop.name}</span><strong>{p.name}</strong><span className="mk-promo-price"><b>{price(p.price)}</b><s>{price(p.oldPrice)}</s></span></span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {adSet.banner && (
          <AdLink ad={adSet.banner} className="mk-band">
            <span className="pub">Sponsorisé · Bandeau</span>
            <span className="txt"><span className="kicker">{adSet.banner.advertiser}</span><strong>{adSet.banner.title}</strong></span>
            <span className="cta go">{adSet.banner.ctaLabel || 'Découvrir'}</span>
            <span className="go-m">{adSet.banner.advertiser} →</span>
          </AdLink>
        )}

        {home && (home.newest.length > 0 || newShops.length > 0) && (
          <section className="mk-sec" id="nouveautes">
            <div className="mk-sec-head">
              <span>
                <h2 className="h2">Nouveautés</h2>
                <span role="tablist" className="mk-tabs">
                  {['Produits', 'Boutiques'].map((label, i) => (
                    <button key={label} type="button" role="tab" aria-selected={newTab === i} onClick={() => setNewTab(i)}>{label}</button>
                  ))}
                </span>
              </span>
              <button type="button" className="more" onClick={() => { setSort('new'); setUniverse(''); setQ(''); setQInput(''); setShowFavs(false); scrollToGrid() }}>Tout voir →</button>
            </div>
            {newTab === 0 ? (
              home.newest.length ? (
                <div className="mk-rail">
                  {home.newest.map(p => (
                    <Link key={p.id} to={`/commander/${p.shop.id}`} className="card mk-mini">
                      <Pic src={p.image} icon={iconOf(p)} size={70}><span className="mk-badge-new">Nouveau</span></Pic>
                      <span className="body"><span className="sn">{p.shop.name}</span><strong>{p.name}</strong><b>{price(p.price)}</b></span>
                    </Link>
                  ))}
                </div>
              ) : <p className="count">Pas de nouveau produit cette semaine.</p>
            ) : (
              <div className="mk-shops mk-rail rail">
                {newShops.map(s => <ShopCard key={s.id} s={s} label={labelOf(s.universe)} />)}
              </div>
            )}
          </section>
        )}

        {again.length > 0 && (
          <section className="card mk-again">
            <span><strong>Commander à nouveau</strong><small>Vos dernières commandes sur cet appareil</small></span>
            {again.map(o => (
              <span key={o.merchantId} className="mk-again-item">
                <span><strong>{o.merchantName || 'Boutique DEM'}</strong> · {new Date(o.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span>
                <Link to={`/commander/${o.merchantId}`} className="cta flat">Recommander</Link>
              </span>
            ))}
          </section>
        )}

        <section id="produits" ref={gridRef} className="mk-sec" style={{ scrollMarginTop: 150 }}>
          <div className="mk-sec-head">
            <span style={{ alignItems: 'baseline', gap: 12 }}>
              <h2 className="h2">{gridTitle}</h2>
              <span className="count">{showFavs ? plural(items.length, 'produit', 'produits') : grid.loading && !items.length ? '' : `${items.length}${grid.hasMore ? '+' : ''} produit${items.length > 1 ? 's' : ''}`}</span>
            </span>
            <span className="mk-filters">
              <button type="button" className="more mm-favs mm-only-m" aria-pressed={showFavs} onClick={() => setShowFavs(v => !v)}>
                <Svg d={PATHS.heart} size={15} stroke="#0077B6" width={2} fill={showFavs ? '#00B4D8' : 'none'} />Mes favoris
              </button>
              {!showFavs && <>
                <button type="button" className="more" aria-pressed={openNow} onClick={() => setOpenNow(v => !v)}>Ouvertes maintenant</button>
                <button type="button" className="more" aria-pressed={promoOnly} onClick={() => setPromoOnly(v => !v)}>En promo</button>
                <label className="more" style={{ gap: 8 }}>Trier
                  <select value={sort} onChange={e => setSort(e.target.value)}>
                    <option value="popular">Les plus commandés</option>
                    <option value="new">Nouveautés</option>
                    <option value="price_asc">Prix croissant</option>
                    <option value="price_desc">Prix décroissant</option>
                  </select>
                </label>
              </>}
            </span>
          </div>

          {!showFavs && q && grid.shops.length > 0 && (
            <div className="mk-shops">
              {grid.shops.map(s => <ShopCard key={s.id} s={s} label={labelOf(s.universe)} />)}
            </div>
          )}

          {items.length > 0 ? (
            <div className="mk-grid">
              {items.map((p, i) => (
                <FragmentWithAd key={p.id} ad={withAd && i === 3}>
                  <ProductCard p={p} icon={iconOf(p)} cart={cart} fav={fav} sponsored={!!p.sponsoredAd} onOpen={sheet.open}
                    onShow={p.sponsoredAd ? () => adClick(p.sponsoredAd) : undefined} />
                </FragmentWithAd>
              ))}
            </div>
          ) : grid.loading && !showFavs ? (
            <div className="mk-grid">{[0, 1, 2, 3].map(i => <div key={i} className="mk-skel" />)}</div>
          ) : (
            <Empty favs={showFavs} error={grid.error || homeError} searched={!!q || !!universe || openNow || promoOnly} />
          )}

          {!showFavs && grid.hasMore && (
            <button type="button" className="more mk-loadmore" onClick={loadMore} disabled={grid.loading}>
              {grid.loading ? 'Chargement…' : 'Voir plus de produits'}
            </button>
          )}
        </section>

        <div className="mk-dock" id="panier">
          <CartDock cart={cart} />
        </div>
      </main>

      <footer className="mk-foot">
        <div className="wrap">
          <div className="cols">
            <div className="brand"><span><b>DEM</b><i>Market</i></span><p>Les boutiques DEM Pro de Dakar, livrées à moto par DEM.</p></div>
            <div className="col"><strong>Acheter</strong><Link to="/market/autour-de-moi">Boutiques autour de moi</Link><a href={home?.promos?.length ? '#promotions' : '#produits'}>Promotions</a><a href="#nouveautes">Nouveautés</a></div>
            <div className="col"><strong>Vendre et annoncer</strong><Link to="/essai-gratuit-dem-pro">Ouvrir ma boutique DEM Pro</Link><Link to={RENT_URL}>Louer un espace pub</Link><Link to="/developpeurs">Brancher mon site</Link></div>
            <div className="col"><strong>Aide</strong><Link to="/market/commandes">Mes commandes</Link><Link to="/contact">Questions fréquentes</Link><Link to="/terms">Conditions d’utilisation</Link></div>
          </div>
          <div className="legal"><span>© DEM · dem.sn/market</span><span>Paiement : Wave · Orange Money · espèces selon la boutique</span></div>
        </div>
      </footer>

      <MarketTabs active="home" cart={cart} onSearch={focusSearch} />
      {sheet.product && (
        <ProductSheet p={sheet.product} icon={iconOf(sheet.product)} cart={cart} fav={fav} onClose={sheet.close} onOpen={sheet.open} />
      )}
    </div>
  )
}

// « Se termine dans 05:12:40 » : la promo qui finit le plus tôt
function Countdown({ to }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, Math.floor((new Date(to).getTime() - now) / 1000))
  if (!left) return null
  const d = Math.floor(left / 86400)
  const parts = [Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60].map(n => String(n).padStart(2, '0'))
  return (
    <span className="mk-count" aria-label="Temps restant avant la fin de la promotion">
      <span className="mk-count-lbl">Se termine dans</span>
      {d > 0 && <><span className="cta flat">{d} j</span>{' '}</>}
      {parts.map((v, i) => <span key={i}>{i > 0 && ':'}<span className="cta flat">{v}</span></span>)}
    </span>
  )
}

function FragmentWithAd({ ad, children }) {
  if (!ad) return children
  return (
    <>
      <Link to={RENT_URL} className="mk-adcard">
        <span className="pub rent">Annonce dans la grille</span>
        <strong>Mettez votre produit en tête des résultats.</strong>
        <p>Produit sponsorisé, payé à la semaine.</p>
        <span>En savoir plus →</span>
      </Link>
      {children}
    </>
  )
}

// Lien d'une annonce : compte le clic, puis ouvre la boutique ou l'adresse
function AdLink({ ad, className, style, children }) {
  const t = ad.target
  const onClick = () => adClick(ad.id)
  if (t.type === 'url') {
    return <a href={t.url} className={className} style={style} onClick={onClick} rel="noopener sponsored">{children}</a>
  }
  return <Link to={`/commander/${t.shopId}`} className={className} style={style} onClick={onClick}>{children}</Link>
}

function Slide({ data }) {
  if (data.kind === 'ad') {
    const ad = data.ad
    return (
      <AdLink ad={ad} className={`mk-slide cta${ad.image ? ' shop' : ''}`} style={ad.image ? { backgroundImage: `url("${ad.image}")` } : undefined}>
        <span className="pub">Sponsorisé</span>
        {!ad.image && <Svg size={360} stroke="rgba(255,255,255,0.18)" width={0.35} className="deco" d={PATHS.star} />}
        <span className="kicker">{ad.advertiser}</span>
        <strong>{ad.title}</strong>
        {ad.text && <p className="ad-txt">{ad.text}</p>}
        <span className="go white">{ad.ctaLabel || 'J’en profite'}</span>
      </AdLink>
    )
  }
  if (data.kind === 'shop') {
    const s = data.s
    return (
      <Link to={`/commander/${s.id}`} className="mk-slide shop" style={{ backgroundImage: `url("${s.banner}")` }}>
        <span className="pub">À la une</span>
        <span className="kicker">{s.name}{s.area ? ` · ${s.area}` : ''}</span>
        <strong>{s.bannerText || `Découvrez ${s.name}`}</strong>
        <span className="go white">Voir la boutique</span>
      </Link>
    )
  }
  if (data.kind === 'dem') {
    return (
      <Link to="/essai-gratuit-dem-pro" className="mk-slide dem">
        <span className="pub">Information DEM</span>
        <span className="kicker">DEM Pro</span>
        <strong>Ouvrez votre boutique, essai gratuit 14 jours</strong>
        <span className="go cta">Je me lance</span>
      </Link>
    )
  }
  return (
    <Link to={RENT_URL} className="mk-slide rent">
      <span className="pub rent">Espace à louer</span>
      <strong>Votre annonce ici, vue par tout Dakar.</strong>
      <p>Grande bannière d’accueil : à la semaine ou au mois, ciblée par quartier ou par univers.</p>
      <span className="go cta">Réserver cet emplacement</span>
    </Link>
  )
}

function ShopCard({ s, label }) {
  const since = s.isNew ? 'Nouvelle' : s.openNow ? 'Ouverte' : 'Fermée'
  return (
    <Link to={`/commander/${s.id}`} className="card mk-shop">
      <span className="top"><Avatar name={s.name} logo={s.logo} /><span className={`since${s.openNow ? '' : ' closed'}`}>{since}</span></span>
      <span className="name"><strong>{s.name}</strong><span>{[label, s.area].filter(Boolean).join(' · ')}</span></span>
      <span className="go">Découvrir →</span>
    </Link>
  )
}

function Empty({ favs, error, searched }) {
  const [title, text] = favs
    ? ['Pas encore de favori', 'Touchez le cœur d’un produit pour le retrouver ici.']
    : error
      ? ['Connexion impossible', 'Vérifiez votre connexion internet puis rechargez la page.']
      : searched
        ? ['Aucun produit trouvé', 'Essayez un autre mot ou une autre catégorie.']
        : ['Les boutiques arrivent', 'Les boutiques DEM Pro de Dakar seront bientôt ici.']
  return (
    <div className="card mk-empty">
      <Svg d={PATHS.bag} size={40} stroke="#0077B6" width={1.4} />
      <strong>{title}</strong>
      <p>{text}</p>
    </div>
  )
}
