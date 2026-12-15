import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom'
import './tailwind.css'
import ScrollToTop from './utils/ScrollToTop.jsx'
import Header from './components/layout/Header.jsx'
import Footer from './components/layout/Footer.jsx'
import Home from './pages/Home.jsx'
import NotreHistoire from './pages/NotreHistoire.jsx'
import Services from './pages/Services.jsx'
import Coursiers from './pages/Coursiers.jsx'
import DemPro from './pages/DemPro.jsx'
import ChefDeFlotte from './pages/ChefDeFlotte.jsx'
import Contact from './pages/Contact.jsx'
import Actualites from './pages/Actualites.jsx'
import Download from './pages/Download.jsx'
import EssaiGratuitDemPro from './pages/EssaiGratuitDemPro.jsx'
import TutoMaxIt from './pages/TutoMaxIt.jsx'
import Privacy from './Privacy.jsx'
import Terms from './Terms.jsx'
import DeleteAccount from './DeleteAccount.jsx'
import OrderRequest from './OrderRequest.jsx'
import CommanderCourse from './pages/CommanderCourse.jsx'
import NotFound from './pages/NotFound.jsx'
import Developpeurs from './pages/Developpeurs.jsx'
import AmbassadorInvite from './pages/AmbassadorInvite.jsx'
import { initAppMode } from './market/appBridge.js'

// Chargé à la demande : la carte (Leaflet) n'alourdit pas le reste du site
const Tracking = lazy(() => import('./Tracking.jsx'))
// « Il envoie sa position » : page ouverte depuis le SMS DEM
const Position = lazy(() => import('./Position.jsx'))
// DEM Market : toutes les boutiques DEM Pro (dem.sn/market)
const Market = lazy(() => import('./market/Market.jsx'))
const AutourDeMoi = lazy(() => import('./market/AutourDeMoi.jsx'))
const MarketCommande = lazy(() => import('./market/Commande.jsx'))
const MarketPanier = lazy(() => import('./market/Panier.jsx'))
const MarketSuivi = lazy(() => import('./market/GroupSuivi.jsx'))
const MesCommandes = lazy(() => import('./market/MesCommandes.jsx'))
// Mode maintenance du Market (réglé par le Super) : les pages de navigation
// et de commande laissent la place à la page de maintenance
const MarketGate = lazy(() => import('./market/Maintenance.jsx').then(m => ({ default: m.MarketGate })))

// Pages du site : en-tête et pied de page communs.
function SiteLayout() {
  return (
    <>
      <Header />
      <main className="min-h-screen">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}

// Ouvert depuis l'app DEM : infos du compte reçues dans l'adresse
initAppMode()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/notre-histoire" element={<NotreHistoire />} />
          <Route path="/a-propos" element={<NotreHistoire />} />
          <Route path="/la-maison" element={<NotreHistoire />} />
          <Route path="/services" element={<Services />} />
          <Route path="/actualites" element={<Actualites />} />
          <Route path="/news" element={<Actualites />} />
          {/* <Route path="/coursiers" element={<Coursiers />} />
          <Route path="/livreurs" element={<Coursiers />} /> */}
          <Route path="/dem-pro" element={<DemPro />} />
          <Route path="/dempro" element={<DemPro />} />
          <Route path="/entreprises" element={<DemPro />} />
          <Route path="/chef-de-flotte" element={<ChefDeFlotte />} />
          <Route path="/flotte" element={<ChefDeFlotte />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/download" element={<Download />} />
          <Route path="/essai-gratuit-dem-pro" element={<EssaiGratuitDemPro />} />
          <Route path="/essai-gratuit" element={<EssaiGratuitDemPro />} />
          <Route path="/max-it" element={<TutoMaxIt />} />
          <Route path="/tuto-max-it" element={<TutoMaxIt />} />
          {/* Documentation de l'API DEM (lien de l'écran « API DEM » de l'app DEM Pro) */}
          <Route path="/developpeurs" element={<Developpeurs />} />
          <Route path="/developers" element={<Developpeurs />} />
          <Route path="/api" element={<Developpeurs />} />
          {/* Lien d'un ambassadeur DEM Pro : code à saisir à l'inscription */}
          <Route path="/pro/:code" element={<AmbassadorInvite />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/delete-account" element={<DeleteAccount />} />
          <Route path="/commander" element={<CommanderCourse />} />
          <Route path="/commander-course" element={<CommanderCourse />} />
          <Route path="/commander/:merchantId" element={<OrderRequest />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Boutique DEM Pro et suivi de commande : pages plein écran, avec
            leur propre barre (pas l'en-tête ni le pied de page du site). */}
        <Route path="/commander/:merchantId" element={<OrderRequest />} />
        <Route
          path="/market"
          element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#F5FAFC' }} />}><MarketGate><Market /></MarketGate></Suspense>}
        />
        <Route
          path="/market/commande"
          element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#F5F8FC' }} />}><MarketGate><MarketCommande /></MarketGate></Suspense>}
        />
        <Route
          path="/market/panier"
          element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#F3F7FB' }} />}><MarketGate><MarketPanier /></MarketGate></Suspense>}
        />
        <Route
          path="/market/suivi/:id"
          element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#F3F7FB' }} />}><MarketSuivi /></Suspense>}
        />
        <Route
          path="/market/commandes"
          element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#F6F9FB' }} />}><MesCommandes /></Suspense>}
        />
        <Route
          path="/market/autour-de-moi"
          element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#F5FAFC' }} />}><MarketGate><AutourDeMoi /></MarketGate></Suspense>}
        />
        <Route
          path="/suivi/:id"
          element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#f4f6fa' }} />}><Tracking /></Suspense>}
        />
        <Route
          path="/position/:token"
          element={<Suspense fallback={<div style={{ minHeight: '100vh', background: '#0757B4' }} />}><Position /></Suspense>}
        />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
