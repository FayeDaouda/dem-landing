// DEM Market — panier à plusieurs boutiques (dem.sn/market/panier). Reproduit
// la planche 1 de la maquette validée le 14/12 : boutiques dans l'ordre de
// passage du coursier, quantités, économie sur la livraison, total.
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import './market.css'
import { useCart } from './store.js'
import { price } from './ui.jsx'
import { quoteGroup } from './api.js'
import { Arrow, MotoIco, Pin, Tile, GridLines } from './group.jsx'
import { useLightPage } from '../shop/ui.jsx'
import { AppBanner } from './appUi.jsx'
import { fetchMerchant, fetchProducts } from '../shop/boutique/api.js'
import { loadClient, shopStatus } from '../shop/boutique/format.js'

export default function Panier() {
  useLightPage('#F3F7FB')
  const cart = useCart()
  const settings = cart.settings
  const coords = useMemo(() => { const c = loadClient()?.coords; return c?.lat != null ? c : null }, [])
  const [info, setInfo] = useState({}) // boutique → { area, state }
  const [quote, setQuote] = useState(null)
  const [quoteErr, setQuoteErr] = useState(null)

  // Boutiques (quartier, ouverte) et prix à jour, une fois
  const ids = cart.shops.map(s => s.id).join(',')
  useEffect(() => {
    let off = false
    for (const id of ids ? ids.split(',') : []) {
      if (info[id]) continue
      Promise.all([fetchMerchant(id), fetchProducts(id)]).then(([m, products]) => {
        if (off) return
        const st = shopStatus(m.shop.hours)
        setInfo(v => ({ ...v, [id]: { area: m.shop.area || m.pickupArea || 'Dakar', state: m.shop.paused ? 'en pause' : st && !st.open ? 'fermée' : 'ouverte', open: !m.shop.paused && st?.open !== false } }))
        cart.sync(id, new Map(products.map(p => [p.id, { name: p.name, price: p.defaultPrice ?? 0, quantity: p.quantity ?? null }])))
      }).catch(() => {})
    }
    return () => { off = true }
  }, [ids]) // eslint-disable-line react-hooks/exhaustive-deps

  // Prix de la livraison groupée sur la dernière adresse connue
  const cartsKey = cart.shops.map(s => `${s.id}:${s.items.map(i => `${i.id}x${i.qty}`).join('.')}`).join('|')
  useEffect(() => {
    if (!cart.multi || !coords || !settings?.enabled) { setQuote(null); return undefined }
    let off = false
    const t = setTimeout(() => {
      quoteGroup({ carts: cart.shops.map(s => ({ merchantId: s.id, items: s.items.map(i => ({ productId: i.id, quantity: i.qty })) })), lat: coords.lat, lng: coords.lng })
        .then(q => { if (!off) { setQuote(q); setQuoteErr(null) } })
        .catch(e => { if (!off) { setQuote(null); setQuoteErr(e.message) } })
    }, 300)
    return () => { off = true; clearTimeout(t) }
  }, [cartsKey, coords, settings?.enabled]) // eslint-disable-line react-hooks/exhaustive-deps

  // Ordre de passage du coursier (devis), sinon ordre d'ajout
  const shops = useMemo(() => {
    const rank = new Map((quote?.order ?? []).map(o => [o.merchantId, o.rank]))
    return [...cart.shops].sort((a, b) => (rank.get(a.id) ?? 9) - (rank.get(b.id) ?? 9))
  }, [cart.shops, quote])

  const n = shops.length
  const d = quote?.delivery
  const total = cart.subtotal + (d?.total ?? 0)
  const maxShops = settings?.enabled ? settings.maxShops ?? 3 : 1
  const fee = settings?.extraStopFee ?? 300
  const maxKm = String(settings?.maxKm ?? 3).replace('.', ',')

  return (
    <div className="mg">
      <AppBanner />
      <div className="mg-dark" style={{ padding: '18px 18px 58px' }}>
        <GridLines h={300} />
        <div className="mg-col">
          <div className="mg-bar">
            <Link to="/market" className="mg-back" aria-label="Retour au Market"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg></Link>
            <span className="mg-ttl" style={{ flex: 1 }}><span>DEM MARKET</span><strong style={{ fontSize: 24, letterSpacing: '-0.5px' }}>Mon panier</strong></span>
            {n > 0 && <span className="mg-chip">{n} boutique{n > 1 ? 's' : ''} · {cart.count} art.</span>}
          </div>

          {n > 0 && (
            <div className={`mg-route n${Math.min(n, 3)}`}>
              <div className="track">
                <span className="dash" />
                {shops.map((s, i) => (
                  <Tile key={s.id} name={s.name} i={i} className="stop" style={{ left: i === 0 ? 0 : `calc(${(i / n) * 100}% - 22px)` }} />
                ))}
                <span className="home"><Pin /></span>
                <span className="moto"><MotoIco /></span>
              </div>
              <div className="labels">
                {shops.map((s, i) => <span key={s.id}>Retrait {i + 1}</span>)}
                <span>Chez vous</span>
              </div>
              <p><strong>Un seul coursier</strong> passe dans vos boutiques, puis chez vous. Vous payez <b>une seule livraison</b>.</p>
            </div>
          )}
        </div>
      </div>

      <div className="mg-body">
        <div className="mg-col mg-stack">
          {!n && (
            <section className="mg-card mg-empty">
              <strong>Votre panier est vide</strong>
              <p>Ajoutez des articles depuis le Market : jusqu’à {maxShops} boutiques proches, livrées par un seul coursier.</p>
              <Link to="/market" className="mg-go">Voir le Market<Arrow /><span className="mg-shine" /></Link>
            </section>
          )}

          {shops.map((s, si) => (
            <section key={s.id} className="mg-card mg-shop mg-rise" style={{ animationDelay: `${0.1 + si * 0.12}s` }} aria-label={s.name}>
              <div className="mg-shop-head">
                <Tile name={s.name} i={si}><i className={info[s.id]?.open === false ? 'off' : ''} /></Tile>
                <span className="txt"><strong>{s.name}</strong><span>{info[s.id] ? `${info[s.id].area} · ${info[s.id].state}` : 'Boutique DEM'}</span></span>
                <span className="mg-rank">RETRAIT {si + 1}</span>
              </div>
              {s.items.map(i => (
                <div key={i.id} className="mg-item">
                  <span className="pic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#0077B6" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg></span>
                  <span className="txt"><span>{i.name}</span><span className="mg-num">{price(i.price ?? 0)}</span></span>
                  <span className="mg-qty">
                    <button type="button" aria-label={`Retirer un ${i.name}`} onClick={() => cart.setItemQty(i.id, i.qty - 1)}>−</button>
                    <span>{i.qty}</span>
                    <button type="button" aria-label={`Ajouter un ${i.name}`} onClick={() => cart.setItemQty(i.id, i.qty + 1)}>+</button>
                  </span>
                </div>
              ))}
              <div className="mg-subtotal"><span>Sous-total</span><strong className="mg-num">{price(s.subtotal)}</strong></div>
            </section>
          ))}

          {n > 0 && n < maxShops && (
            <Link to="/market" className="mg-addshop mg-rise" style={{ animationDelay: '.3s' }}>
              <span className="ico"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0077B6" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
              <span className="txt"><strong>Ajouter une boutique</strong><span>Jusqu’à {maxShops}, à moins de {maxKm} km</span></span>
              <span className="mg-dots" aria-hidden="true">{Array.from({ length: maxShops }, (_, i) => <i key={i} className={i < n ? 'on' : ''} />)}</span>
            </Link>
          )}

          {n > 1 && (
            <section className="mg-card mg-pad mg-save mg-rise" style={{ animationDelay: '.4s' }} aria-label="Livraison">
              <div className="top"><span className="mg-kicker">LIVRAISON</span>{d && d.separateTotal > d.total && <b>{price(d.separateTotal - d.total)} économisés</b>}</div>
              {d ? (
                <>
                  <div className="line">
                    <div><span>{n} livraisons séparées</span><s>{price(d.separateTotal)}</s></div>
                    <span className="bar" />
                  </div>
                  <div className="line us">
                    <div><span>Avec un seul coursier</span><span className="mg-num">{price(d.total)}</span></div>
                    <span className="bar"><i style={{ width: `${d.separateTotal ? Math.round((d.total / d.separateTotal) * 100) : 100}%` }} /></span>
                  </div>
                  <span className="mg-muted">Trajet {price(d.base)} + {price(fee)} par retrait en plus.</span>
                </>
              ) : (
                <span className="mg-muted">{quoteErr || `Prix calculé sur votre adresse : trajet + ${price(fee)} par retrait en plus.`}</span>
              )}
            </section>
          )}
        </div>
      </div>

      {n > 0 && (
        <div className="mg-foot">
          <span className="sum"><span>{d ? 'Total · livraison comprise' : 'Total · hors livraison'}</span><strong>{price(total)}</strong></span>
          <Link to="/market/commande" className="mg-go">Commander<Arrow /><span className="mg-shine" /></Link>
        </div>
      )}
    </div>
  )
}
