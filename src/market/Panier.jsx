// DEM Market — panier (dem.sn/market/panier). Maquette validée le 14/12
// (canevas 2cpVYwhZtxB4RVRptN4wnw, planche 4) : articles rangés par boutique,
// quantités, récapitulatif, « Valider mon panier ». Plusieurs boutiques :
// un seul coursier, prix de la livraison groupée sur la dernière adresse.
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './market.css'
import './panier.css'
import { useCart } from './store.js'
import { PATHS, Svg, price } from './ui.jsx'
import { quoteGroup } from './api.js'
import { useLightPage, initials } from '../shop/ui.jsx'
import { AppBanner } from './appUi.jsx'
import { fetchMerchant, fetchProducts } from '../shop/boutique/api.js'
import { loadClient, safeImage, shopStatus, plural } from '../shop/boutique/format.js'

export default function Panier() {
  useLightPage('#F5FAFC')
  const navigate = useNavigate()
  const cart = useCart()
  const settings = cart.settings
  const coords = useMemo(() => { const c = loadClient()?.coords; return c?.lat != null ? c : null }, [])
  const [info, setInfo] = useState({}) // boutique → { area, state, open }
  const [quote, setQuote] = useState(null)
  const [confirmClear, setConfirmClear] = useState(false)

  // Boutiques (quartier, ouverte) et prix à jour, une fois
  const ids = cart.shops.map(s => s.id).join(',')
  useEffect(() => {
    let off = false
    for (const id of ids ? ids.split(',') : []) {
      if (info[id]) continue
      Promise.all([fetchMerchant(id), fetchProducts(id)]).then(([m, products]) => {
        if (off) return
        const st = shopStatus(m.shop.hours)
        const open = !m.shop.paused && st?.open !== false
        setInfo(v => ({ ...v, [id]: { area: m.shop.area || m.pickupArea || 'Dakar', state: m.shop.paused ? 'En pause' : open ? 'Ouverte' : 'Fermée', open, logo: m.shop.logo ?? null } }))
        cart.sync(id, new Map(products.map(p => [p.id, { name: p.name, price: p.defaultPrice ?? 0, quantity: p.quantity ?? null }])))
      }).catch(e => {
        // Boutique mise hors ligne depuis l'ajout au panier
        if (!off && e?.code === 'SHOP_OFFLINE') setInfo(v => ({ ...v, [id]: { area: 'Dakar', state: 'Hors ligne', open: false, offline: true, logo: null } }))
      })
    }
    return () => { off = true }
  }, [ids]) // eslint-disable-line react-hooks/exhaustive-deps

  // Plusieurs boutiques : prix de la livraison groupée sur la dernière adresse
  const cartsKey = cart.shops.map(s => `${s.id}:${s.items.map(i => `${i.id}x${i.qty}`).join('.')}`).join('|')
  useEffect(() => {
    if (!cart.multi || !coords || !settings?.enabled) return undefined
    let off = false
    const t = setTimeout(() => {
      quoteGroup({ carts: cart.shops.map(s => ({ merchantId: s.id, items: s.items.map(i => ({ productId: i.id, quantity: i.qty })) })), lat: coords.lat, lng: coords.lng })
        .then(q => { if (!off) setQuote(q) })
        .catch(() => { if (!off) setQuote(null) })
    }, 300)
    return () => { off = true; clearTimeout(t) }
  }, [cartsKey, coords, settings?.enabled]) // eslint-disable-line react-hooks/exhaustive-deps

  // Ordre de passage du coursier (devis), sinon ordre d'ajout
  const shops = useMemo(() => {
    const rank = new Map((quote?.order ?? []).map(o => [o.merchantId, o.rank]))
    return [...cart.shops].sort((a, b) => (rank.get(a.id) ?? 9) - (rank.get(b.id) ?? 9))
  }, [cart.shops, quote])

  const n = shops.length
  const d = cart.multi ? quote?.delivery : null
  const maxShops = settings?.enabled ? settings.maxShops ?? 3 : 1
  const maxKm = String(settings?.maxKm ?? 3).replace('.', ',')

  return (
    <div className="pn">
      <AppBanner />
      <header className="pn-head">
        <Link to="/market" className="pn-ib cyan" aria-label="Retour au Market"><Svg d={PATHS.left} size={20} stroke="#FFFFFF" width={2.6} strokeLinecap="round" /></Link>
        <span className="pn-ttl">
          <strong>Mon panier</strong>
          <span>{n ? `${plural(cart.count, 'article', 'articles')} · ${plural(n, 'boutique', 'boutiques')}` : 'Vide pour le moment'}</span>
        </span>
        {n > 0
          ? <button type="button" className="pn-ib" aria-label="Vider le panier" onClick={() => setConfirmClear(true)}><Svg d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" size={18} stroke="#5A6480" width={2} strokeLinecap="round" strokeLinejoin="round" /></button>
          : <span className="pn-ib ghost" aria-hidden="true" />}
      </header>

      <main className="pn-body">
        {!n && (
          <section className="pn-card pn-empty">
            <span className="pn-empty-ico"><Svg d={PATHS.bag} size={30} stroke="#FFFFFF" width={1.8} strokeLinejoin="round" /></span>
            <strong>Votre panier est vide</strong>
            <p>Ajoutez des produits depuis le Market, ils s’afficheront ici.</p>
            <Link to="/market" className="pn-go">Découvrir le Market</Link>
          </section>
        )}

        {shops.map((s, si) => {
          const meta = info[s.id]
          const logo = safeImage(meta?.logo)
          return (
            <section key={s.id} className="pn-card pn-shop" style={{ animationDelay: `${si * 0.08}s` }} aria-label={s.name}>
              <div className="pn-shop-head">
                <span className="pn-ring"><span>{logo ? <img src={logo} alt="" onError={e => { e.currentTarget.style.display = 'none' }} /> : initials(s.name)}</span></span>
                <span className="pn-shop-name"><strong>{s.name}</strong>{meta && <span>{meta.area}</span>}</span>
                {meta && <span className={`pn-state${meta.open ? '' : ' off'}`}>{meta.state}</span>}
              </div>
              {s.items.map(i => {
                const img = safeImage(i.image)
                return (
                  <div key={i.id} className="pn-item">
                    <span className="pn-pic">{img ? <img src={img} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none' }} /> : <Svg d={PATHS.bag} size={22} stroke="#FFFFFF" width={1.7} strokeLinejoin="round" />}</span>
                    <span className="pn-item-txt"><strong>{i.name}</strong><span>{price(i.price ?? 0)}</span></span>
                    <span className="pn-qty" role="group" aria-label={`Quantité de ${i.name}`}>
                      <button type="button" aria-label={i.qty > 1 ? `Retirer un ${i.name}` : `Retirer ${i.name} du panier`} onClick={() => cart.setItemQty(i.id, i.qty - 1)}>
                        {i.qty > 1 ? '−' : <Svg d="M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3" size={15} stroke="#03045E" width={2} strokeLinecap="round" strokeLinejoin="round" />}
                      </button>
                      <span>{i.qty}</span>
                      <button type="button" className="plus" aria-label={`Ajouter un ${i.name}`} onClick={() => cart.setItemQty(i.id, i.qty + 1)}>+</button>
                    </span>
                  </div>
                )
              })}
            </section>
          )
        })}

        {n > 0 && n < maxShops && (
          <Link to="/market" className="pn-addshop">
            <span className="ico"><Svg d={PATHS.plus} size={18} stroke="#0077B6" width={2.4} strokeLinecap="round" /></span>
            <span><strong>Ajouter une boutique</strong><span>Jusqu’à {maxShops}, à moins de {maxKm} km : un seul coursier</span></span>
          </Link>
        )}

        {n > 0 && (
          <section className="pn-card pn-sum" aria-label="Récapitulatif">
            <div className="row"><span>{`Articles (${cart.count})`}</span><strong>{price(cart.subtotal)}</strong></div>
            <div className="row"><span>{n > 1 ? `Livraison · ${n} boutiques, un coursier` : 'Livraison à moto'}</span><span>{d ? price(d.total) : 'selon votre adresse'}</span></div>
            {d && d.separateTotal > d.total && <div className="row save"><span>Économisé avec un seul coursier</span><span>{price(d.separateTotal - d.total)}</span></div>}
            <div className="line" />
            <div className="row tot"><span>{d ? 'Total' : 'Sous-total'}</span><strong>{price(cart.subtotal + (d?.total ?? 0))}</strong></div>
          </section>
        )}
      </main>

      {n > 0 && (
        <div className="pn-foot">
          <button type="button" className="pn-go" onClick={() => navigate('/market/commande')}>
            Valider mon panier<Svg d="M5 12h14M13 6l6 6-6 6" size={18} stroke="#FFFFFF" width={2.6} strokeLinecap="round" strokeLinejoin="round" />
          </button>
        </div>
      )}

      {confirmClear && (
        <div className="pn-layer" role="dialog" aria-modal="true" aria-labelledby="pn-clear">
          <button type="button" className="pn-scrim" aria-label="Annuler" onClick={() => setConfirmClear(false)} />
          <div className="pn-sheet">
            <strong id="pn-clear">Vider le panier ?</strong>
            <p>{plural(cart.count, 'article sera retiré', 'articles seront retirés')}.</p>
            <button type="button" className="pn-danger" onClick={() => { cart.clear(); setConfirmClear(false) }}>Vider le panier</button>
            <button type="button" className="pn-cancel" onClick={() => setConfirmClear(false)}>Garder mes articles</button>
          </div>
        </div>
      )}
    </div>
  )
}
