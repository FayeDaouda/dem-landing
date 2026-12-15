import { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import imgBoth from "../assets/img/intChefDeFlotte/both.jpeg";
import imgDashboard from "../assets/img/intChefDeFlotte/dashboard.jpeg";
import imgDashboardMobile from "../assets/img/intChefDeFlotte/dashboardMobile.jpeg";

gsap.registerPlugin(ScrollTrigger);
import PageHeroSection from '../components/sections/PageHeroSection.jsx';
import MiniTitleWithBar from '../components/atoms/MiniTitleWithBar.jsx';
import SectionHeading from '../components/atoms/SectionHeading.jsx';
import DownloadAppCTA from '../components/sections/DownloadAppCTA.jsx';
import ContactCTA from '../components/sections/ContactCTA.jsx';
import {
  ShieldCheck,
  TrendingUp,
  Coins,
  Clock,
  Layers,
  Percent,
  ArrowRight,
  Check,
  Sliders,
  FileText,
  CheckCircle2,
  HelpCircle,
  Zap,
  Lock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn
} from 'lucide-react';
import offersData from '../data/offersFlotte.json';

export default function ChefDeFlotte() {
  // Simulateur d'exploitation Chef de Flotte Externe
  const [motosCount, setMotosCount] = useState(5); // 3 à 10 motos éligibles
  const [selectedOffer, setSelectedOffer] = useState('month'); // '5days', '15days', 'month'
  const [activeScenario, setActiveScenario] = useState('reference'); // 'reference' (14 500 F/j) ou 'prudent' (6 000 F/j)
  const [openFaq, setOpenFaq] = useState(null);
  const [activeFleetView, setActiveFleetView] = useState('both');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fleetViews = [
    {
      id: 'both',
      label: "Vue d'ensemble",
      caption: "Dashboard PC & Application mobile",
      image: imgBoth,
      alt: "Interface combinée Chef de Flotte DEM"
    },
    {
      id: 'desktop',
      label: 'Dashboard Web',
      caption: 'Vue ordinateur pour grands écrans',
      image: imgDashboard,
      alt: 'Dashboard Web Chef de Flotte DEM sur ordinateur'
    },
    {
      id: 'mobile',
      label: 'App Mobile',
      caption: 'Application smartphone sur le terrain',
      image: imgDashboardMobile,
      alt: 'Application Mobile Chef de Flotte DEM sur smartphone'
    }
  ];
  const currentViewIndex = fleetViews.findIndex(v => v.id === activeFleetView);
  const currentView = fleetViews[currentViewIndex >= 0 ? currentViewIndex : 0];

  // Gestion clavier & Scroll Lock pour le modal Chef de Flotte
  useEffect(() => {
    if (!isModalOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsModalOpen(false);
      if (e.key === 'ArrowRight') {
        setActiveFleetView((prevId) => {
          const idx = fleetViews.findIndex(v => v.id === prevId);
          const nextIdx = idx < fleetViews.length - 1 ? idx + 1 : 0;
          return fleetViews[nextIdx].id;
        });
      }
      if (e.key === 'ArrowLeft') {
        setActiveFleetView((prevId) => {
          const idx = fleetViews.findIndex(v => v.id === prevId);
          const prevIdx = idx > 0 ? idx - 1 : fleetViews.length - 1;
          return fleetViews[prevIdx].id;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen, fleetViews]);

  // Définition des 2 offres officielles de Pass Prépayé Chef de Flotte
  const OFFERS = {
    '10days': {
      name: 'Formule 10 jours',
      days: 10,
      pricePerDay: 1290,
      totalPerCourier: 12900,
      badge: 'Pour démarrer',
      role: 'Engagement léger',
      savingsVsMarket: '-53%'
    },
    'month': {
      name: 'Formule 1 mois',
      days: 30,
      pricePerDay: 1197,
      totalPerCourier: 35900,
      badge: 'Pour faire tourner votre flotte',
      role: 'Rapport hebdo inclus',
      savingsVsMarket: '-56%'
    }
  };

  const currentOffer = OFFERS[selectedOffer];

  // Calculs économiques
  // Scénario Référence : 11 600 FCFA/jour/coursier (8 courses à 1450 FCFA)
  // Scénario Prudent : 3 courses/jour à 2 000 FCFA sur 20 jours (soit 6 000 FCFA/jour/coursier)
  const activeDays = currentOffer.days;
  const caPerDayPerCourier = activeScenario === 'reference' ? 11600 : 6000;

  // Si scénario prudent, calcul sur 20 jours effectifs même en forfait mensuel
  const effectiveWorkingDays = activeScenario === 'prudent' ? Math.min(activeDays, 20) : activeDays;

  const totalFleetCA = motosCount * caPerDayPerCourier * effectiveWorkingDays;
  const totalPassCost = motosCount * currentOffer.totalPerCourier;
  const netRemainingForChef = totalFleetCA - totalPassCost;
  const passSharePercent = Math.round((totalPassCost / totalFleetCA) * 100);
  const chefKeepsPercent = 100 - passSharePercent;

  // Estimation mise en relation (100 FCFA / course payé par le client, versé à DEM)
  // Hypothèse : 6 courses / jour / coursier sur 26 jours = 156 courses / mois = 15 600 FCFA / coursier
  const estimatedCoursesPerMonth = motosCount * 156;
  const estimatedMiseEnRelation = estimatedCoursesPerMonth * 100;

  const toggleFaq = (idx) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  const pageRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {

      // ── Utilitaire split word curtain ──
      const splitCurtain = (selector, triggerEl, delayOffset = 0) => {
        const el = typeof selector === 'string'
          ? (triggerEl || document).querySelector(selector)
          : selector;
        if (!el) return;
        const words = el.textContent.trim().split(' ');
        el.innerHTML = words.map(w =>
          `<span style="display:inline-block;overflow:hidden;vertical-align:bottom;">` +
          `<span style="display:inline-block;" class="sc-w">${w}\u00a0</span>` +
          `</span>`
        ).join('');
        gsap.fromTo(el.querySelectorAll('.sc-w'),
          { yPercent: 110 },
          {
            yPercent: 0, duration: 1.05, ease: 'expo.out',
            stagger: 0.045, delay: delayOffset,
            scrollTrigger: { trigger: el, start: 'top 88%', once: true }
          }
        );
      };

      // ── 1. HERO : split curtain + ligne ──
      splitCurtain('[data-cdf="hero-h1"]');

      // ── 2. SECTION MÉTRIQUES HUD : cards slide up stagger depuis bas ──
      gsap.fromTo('[data-cdf="metric-card"]',
        { y: 60, clipPath: 'inset(100% 0 0 0)' },
        {
          y: 0, clipPath: 'inset(0% 0 0 0)',
          duration: 0.8, ease: 'expo.out',
          stagger: { amount: 0.5, from: 'start' },
          scrollTrigger: { trigger: '[data-cdf="metrics-grid"]', start: 'top 82%', once: true }
        }
      );

      // ── 3. SECTION OFFRES : heading + cards 3 colonnes ──
      splitCurtain('[data-cdf="offres-h"]');
      gsap.fromTo('[data-cdf="offer-card"]',
        { y: 80, clipPath: 'inset(100% 0 0 0)' },
        {
          y: 0, clipPath: 'inset(0% 0 0 0)',
          duration: 0.9, ease: 'expo.out',
          stagger: { amount: 0.45, from: 'start' },
          scrollTrigger: { trigger: '[data-cdf="offers-grid"]', start: 'top 80%', once: true }
        }
      );

      // ── 4. BENCHMARK : heading + lignes tableau alternantes ──
      splitCurtain('[data-cdf="bench-h"]');
      gsap.fromTo('[data-cdf="bench-col-l"]',
        { x: -60, clipPath: 'inset(0 100% 0 0)' },
        {
          x: 0, clipPath: 'inset(0 0% 0 0)',
          duration: 1.1, ease: 'expo.out',
          scrollTrigger: { trigger: '[data-cdf="bench-wrap"]', start: 'top 85%', once: true }
        }
      );
      gsap.fromTo('[data-cdf="bench-col-r"]',
        { x: 60, clipPath: 'inset(0 0 0 100%)' },
        {
          x: 0, clipPath: 'inset(0 0 0 0%)',
          duration: 1.1, ease: 'expo.out', delay: 0.1,
          scrollTrigger: { trigger: '[data-cdf="bench-wrap"]', start: 'top 85%', once: true }
        }
      );

      // ── 5. SIMULATEUR : expand depuis bas ──
      gsap.fromTo('[data-cdf="simulator"]',
        { y: 80, clipPath: 'inset(0 0 100% 0)', scale: 0.97 },
        {
          y: 0, clipPath: 'inset(0 0 0% 0)', scale: 1,
          duration: 1.2, ease: 'expo.out',
          scrollTrigger: { trigger: '[data-cdf="simulator"]', start: 'top 82%', once: true }
        }
      );

      // ── 6. PROJECTION TABLE : reveal depuis bas ──
      gsap.fromTo('[data-cdf="proj-table"]',
        { y: 60, clipPath: 'inset(0 0 100% 0)' },
        {
          y: 0, clipPath: 'inset(0 0 0% 0)',
          duration: 1.1, ease: 'expo.out',
          scrollTrigger: { trigger: '[data-cdf="proj-table"]', start: 'top 85%', once: true }
        }
      );

      // ── 7. RÈGLES : stagger clipPath ──
      splitCurtain('[data-cdf="rules-h"]');
      gsap.fromTo('[data-cdf="rule-card"]',
        { y: 50, clipPath: 'inset(100% 0 0 0)' },
        {
          y: 0, clipPath: 'inset(0% 0 0 0)',
          duration: 0.75, ease: 'expo.out',
          stagger: { amount: 0.65, from: 'start' },
          scrollTrigger: { trigger: '[data-cdf="rules-grid"]', start: 'top 82%', once: true }
        }
      );

      // ── 8. COCKPIT BLOCS : expand alternant ──
      splitCurtain('[data-cdf="cockpit-h"]');
      gsap.fromTo('[data-cdf="cockpit-block"]',
        { y: 60, clipPath: 'inset(0 0 100% 0)' },
        {
          y: 0, clipPath: 'inset(0 0 0% 0)',
          duration: 0.9, ease: 'expo.out',
          stagger: { amount: 0.5, from: 'start' },
          scrollTrigger: { trigger: '[data-cdf="cockpit-grid"]', start: 'top 82%', once: true }
        }
      );

      // ── 9. FAQ : items curtain stagger ──
      splitCurtain('[data-cdf="faq-h"]');
      gsap.fromTo('[data-cdf="faq-item"]',
        { x: -40, clipPath: 'inset(0 100% 0 0)' },
        {
          x: 0, clipPath: 'inset(0 0% 0 0)',
          duration: 0.7, ease: 'expo.out',
          stagger: { amount: 0.6, from: 'start' },
          scrollTrigger: { trigger: '[data-cdf="faq-list"]', start: 'top 84%', once: true }
        }
      );

    }, pageRef);

    return () => ctx.revert();
  }, []);

  const pageRef_handleApplyFromSimulator = () => {
    const downloadElement = document.getElementById('download');
    if (downloadElement) {
      downloadElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleApplyFromSimulator = () => {
    const downloadElement = document.getElementById('download');
    if (downloadElement) {
      downloadElement.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div ref={pageRef} className="w-full bg-white text-dark min-h-screen font-['DM_Sans',sans-serif] selection:bg-cyan selection:text-dark">

      {/* ── 1. HERO SECTION AWWWARDS ── */}
      <PageHeroSection
        contentMiniBar="PARTENAIRES · CHEF DE FLOTTE EXTERNE"
        firstTitle="Estimez vos revenus en intégrant le réseau DEM."
        watermark="FLOTTE"
        rightContent={
          <div className="bg-[#021520] text-white p-6 sm:p-8 border border-[#00D2FF]/20 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-[#00D2FF]" />
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#00D2FF] mb-3 font-['Raleway',sans-serif]">
              ESPACE CHEF DE FLOTTE
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold leading-tight font-['DM_Sans',sans-serif] text-white mb-2">
              Vous êtes chef de flotte ?
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Connectez-vous pour suivre vos coursiers, vos pass prépayés et vos revenus en temps réel.
            </p>
            <a
              href="https://admin.dem.sn/fleet/login"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2.5 bg-[#00D2FF] hover:bg-white !text-[#021520] hover:!text-[#021520] px-6 py-3.5 text-xs font-extrabold uppercase tracking-[0.14em] transition-colors"
            >
              <span>Accéder à votre espace ici</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </a>
          </div>
        }
      />

      {/* ── 5. SIMULATEUR DYNAMIQUE DE RENTABILITÉ FLOTTE (OFFICIEL DOSSIER) ── */}
      <section className="py-20 lg:py-32 px-6 lg:px-16 border-b border-black/10 bg-white scroll-mt-20 lg:scroll-mt-24" id="simulateur">
        <div className="max-w-[1400px] mx-auto">

          <div className="mb-16">
            <MiniTitleWithBar content="SIMULATEUR DE RENTABILITÉ FLOTTE" />
            <SectionHeading
              align="left"
              title="CALCULEZ PRÉCISÉMENT VOS GAINS ET "
              highlight="CE QUE VOTRE FLOTTE VOUS RAPPORTE"
              subtitle="Contrôle total · Simple · Transparent · Sans commission"
              titleColor="text-dark"
              highlightColor="var(--color-cyan-2, #0086C8)"
              scriptColor="text-cyan-2"
              titleSize="text-3xl md:text-5xl lg:text-6xl"
              className="mt-4"
            />
            {/* <p className="mt-6 text-base md:text-lg text-slate-600 max-w-3xl leading-relaxed font-['Poppins',sans-serif]">
              Le principe est simple : <strong>ce que votre flotte génère vs ce que vous payez à DEM</strong>. Vous constatez immédiatement le reste à charge minimal et la marge disponible pour rémunérer vos coursiers, l'entretien et votre bénéfice.
            </p> */}
          </div>

        <div data-cdf="simulator" className="grid grid-cols-1 lg:grid-cols-12 border border-black/10 shadow-lg overflow-hidden">

            {/* Colonne Gauche : Commandes & Paramètres (Fond Sombre) */}
            <div className="lg:col-span-6 p-8 lg:p-12 border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-between bg-[#021520] text-white">
              <div>

                {/* Sélecteur 1 : Nombre de motos (3 à 10) */}
                <div className="mb-8">
                  <div className="flex justify-between items-end mb-4">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-widest text-[#00D2FF] font-['Raleway',sans-serif] block mb-1">
                        Éligibilité Chef de Flotte
                      </span>
                      <h3 className="text-xl sm:text-2xl font-bold text-white font-['DM_Sans',sans-serif]">
                        Nombre de motos (coursiers)
                      </h3>
                    </div>
                    <div className="text-right">
                      <span className="text-3xl sm:text-4xl font-black text-white font-['DM_Sans',sans-serif]">
                        {motosCount}
                      </span>
                      <span className="text-xs text-white/50 block font-mono">
                        {motosCount > 1 ? 'motos inscrites' : 'moto inscrite'}
                      </span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min="5"
                    max="10"
                    value={motosCount}
                    onChange={(e) => setMotosCount(Number(e.target.value))}
                    className="w-full accent-[#00D2FF] cursor-pointer h-2 bg-white/20 rounded-none"
                  />

                  {/* Boutons rapides 5 à 10 */}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {[5, 6, 7, 8, 9, 10].map((count) => (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setMotosCount(count)}
                        className={`text-xs font-mono font-bold px-3 py-1.5 transition-colors cursor-pointer border ${
                          motosCount === count
                            ? 'bg-[#00D2FF] text-[#021520] border-[#00D2FF]'
                            : 'bg-white/5 text-white/80 border-white/10 hover:border-[#00D2FF] hover:text-white'
                        }`}
                      >
                        {count}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-white/50 mt-2 italic font-['Poppins',sans-serif]">
                    * Conditions : 5 motos électriques minimum avec papiers à jour. Candidature auprès du DEM Office.
                  </p>
                </div>

                {/* Sélecteur 2 : Choix du Pass */}
                <div className="mb-8 pt-6 border-t border-white/10">
                  <span className="text-xs font-bold uppercase tracking-widest text-[#00D2FF] font-['Raleway',sans-serif] block mb-3">
                    Offre de Pass DEM choisie
                  </span>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { key: '10days', label: '10 jours', price: '12 900 F', sub: '1 290 F/j · par coursier' },
                      { key: 'month', label: '1 mois · Rapport inclus', price: '35 900 F', sub: '~1 197 F/j · par coursier' }
                    ].map((plan) => (
                      <button
                        key={plan.key}
                        type="button"
                        onClick={() => setSelectedOffer(plan.key)}
                        className={`p-3.5 text-left border transition-all cursor-pointer ${
                          selectedOffer === plan.key
                            ? 'bg-white text-[#021520] border-white shadow-md'
                            : 'bg-white/[0.04] text-white border-white/10 hover:border-white/30 hover:bg-white/[0.08]'
                        }`}
                      >
                        <span className="text-xs font-bold uppercase block">{plan.label}</span>
                        <span className={`text-sm font-bold font-mono block ${selectedOffer === plan.key ? 'text-[#0086C8]' : 'text-[#00D2FF]'}`}>
                          {plan.price}
                        </span>
                        <span className="text-[10px] opacity-70 block">{plan.sub}</span>
                      </button>
                    ))}
                  </div>
                </div>

              </div>

              <div className="pt-8 mt-8 border-t border-white/10">
                <div className="flex items-center gap-2 text-white/60 text-xs font-['Poppins',sans-serif]">
                  <Lock size={14} className="text-[#00D2FF]" />
                  <span>Crédit prépayé : le chef achète d'avance, aucun découvert possible.</span>
                </div>
              </div>
            </div>

            {/* Colonne Droite : Bilan Financier & Restant Chef (Fond Blanc) */}
            <div className="lg:col-span-6 p-8 lg:p-12 bg-white text-[#021520] flex flex-col justify-between">
              <div>

                <div className="flex items-center justify-between pb-6 border-b border-black/10 mb-6">
                  <span className="text-[10px] uppercase font-bold tracking-widest px-2.5 py-1 bg-slate-100 text-slate-800 border border-slate-200 font-mono">
                    {motosCount} motos · {currentOffer.name}
                  </span>
                </div>

                {/* 3 Blocs de Décomposition du Dossier */}
                <div className="space-y-4">

                  {/* CA Brut de la Flotte */}
                  <div className="p-4 sm:p-5 bg-slate-50 border border-black/10 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 bg-slate-200 text-slate-700 text-[9px] font-mono font-bold uppercase tracking-wider">
                          CHIFFRE D'AFFAIRES
                        </span>
                        <span className="text-xs font-bold uppercase tracking-widest text-[#021520] font-['Raleway',sans-serif]">
                          Total généré
                        </span>
                      </div>
                      <small className="text-[10px] text-slate-500 block mt-1">
                        {motosCount} coursiers × {caPerDayPerCourier.toLocaleString('fr-FR')} F × {effectiveWorkingDays} jours
                      </small>
                    </div>
                    <span className="text-xl sm:text-2xl lg:text-3xl font-black text-[#021520] font-['DM_Sans',sans-serif] shrink-0 ml-4">
                      {totalFleetCA.toLocaleString('fr-FR')} <span className="text-xs font-normal">FCFA</span>
                    </span>
                  </div>

                  {/* Coût Pass DEM */}
                  <div className="p-4 sm:p-5 bg-red-50/80 border border-red-200 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 bg-red-100 text-red-800 text-[9px] font-mono font-bold uppercase tracking-wider">
                          COÛT PASS DEM
                        </span>
                        <span className="text-xs font-bold uppercase tracking-widest text-red-900 font-['Raleway',sans-serif]">
                          Prépayé
                        </span>
                      </div>
                      <small className="text-[10px] text-red-700/70 block mt-1">
                        {motosCount} coursiers × {currentOffer.totalPerCourier.toLocaleString('fr-FR')} FCFA ({passSharePercent}% du CA)
                      </small>
                    </div>
                    <span className="text-xl sm:text-2xl font-black text-red-600 font-['DM_Sans',sans-serif] shrink-0 ml-4">
                      − {totalPassCost.toLocaleString('fr-FR')} <span className="text-xs font-normal">FCFA</span>
                    </span>
                  </div>

                  {/* Reste Net Chef de Flotte (Grande Boîte Cyan) */}
                  <div className="p-5 sm:p-6 bg-gradient-to-r from-[#00D2FF]/20 to-[#0086C8]/10 border-2 border-[#0086C8] flex items-center justify-between mt-4 shadow-sm">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 bg-[#0086C8] text-white text-[9px] font-mono font-bold uppercase tracking-wider">
                          RESTE AU CHEF
                        </span>
                        <span className="text-xs font-bold uppercase tracking-widest text-[#021520] font-['Raleway',sans-serif]">
                          Marge conservée : {chefKeepsPercent}% du CA
                        </span>
                      </div>
                      <small className="text-[10px] text-slate-600 block mt-1">
                        Soit ~{Math.round(netRemainingForChef / motosCount).toLocaleString('fr-FR')} FCFA / moto
                      </small>
                    </div>
                    <span className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#0086C8] font-['DM_Sans',sans-serif] shrink-0 ml-4">
                      {netRemainingForChef.toLocaleString('fr-FR')} <span className="text-sm">FCFA</span>
                    </span>
                  </div>

                  {/* Estimation complémentaire : Mise en relation client (Page 5 dossier) */}
                  <div className="p-4 bg-slate-50/70 border border-black/5 flex items-center justify-between mt-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-500 block font-['Raleway',sans-serif] uppercase text-[10px] tracking-wider">
                          MISE EN RELATION CLIENT
                        </span>
                      </div>
                      <small className="text-[10px] text-slate-400 block mt-1">
                        100 F × {estimatedCoursesPerMonth.toLocaleString('fr-FR')} courses (payé par le client, 0 F ponctionné)
                      </small>
                    </div>
                    <span className="text-sm font-bold text-slate-700 font-mono shrink-0 ml-4">
                      ~{estimatedMiseEnRelation.toLocaleString('fr-FR')} FCFA
                    </span>
                  </div>

                </div>

              </div>

              {/* Bouton d'action direct */}
              <div className="pt-8 mt-8 border-t border-black/10">
                <button
                  type="button"
                  onClick={handleApplyFromSimulator}
                  className="w-full py-4 uppercase font-bold tracking-widest text-xs sm:text-sm bg-[#021520] text-white hover:bg-[#0086C8] transition-all duration-250 cursor-pointer border border-[#021520] hover:border-[#0086C8] rounded-none flex items-center justify-center gap-2 shadow-md"
                >
                  <span>Brancher ma flotte de {motosCount} moto{motosCount > 1 ? 's' : ''} sur DEM</span>
                  <ArrowRight size={16} />
                </button>
              </div>

            </div>

          </div>

        </div>
      </section>

      {/* ── 2. BANDEAU DE MÉTRIQUES B2B & PRINCIPES CLÉS (SHARP HUD) ── */}
      <section className="border-t border-b border-black/10 bg-dark text-white">
        <div data-cdf="metrics-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/10">
          {[
            { num: "0%", label: "Commission sur les courses", sub: "Principe intangible : vos coursiers gardent 100% de leurs revenus" },
            { num: "-56%", label: "Écart vs commissions marché", sub: "Dès 35 900 F/mois (~1 197 F/j) chez DEM contre ~2 755 F/j sur le marché à 19%" },
            { num: "5 min.", label: "Motos électriques minimum", sub: "Minimum 5 motos électriques avec papiers à jour. Candidature au DEM Office." },
            { num: "100%", label: "Prépayé & Zéro impayé", sub: "Le chef achète son pass d'avance. Tous nos coursiers sont formés et équipés par DEM." }
          ].map((item, idx) => (
            <div key={idx} className="p-8 lg:p-10 flex flex-col justify-between hover:bg-white/[0.02] transition-colors">
              <span className="font-['DM_Sans',sans-serif] font-black text-4xl lg:text-5xl text-cyan mb-3 block">
                {item.num}
              </span>
              <div>
                <h3 className="uppercase text-xs font-bold tracking-widest text-white mb-1 font-['Raleway',sans-serif]">
                  {item.label}
                </h3>
                <p className="text-xs text-white/60 leading-relaxed m-0">
                  {item.sub}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
      
      {/* ── NOUVELLE SECTION : IMAGES À GAUCHE, CONTENU À DROITE ── */}
      <section className="py-24 bg-white overflow-hidden border-b border-black/10">
        <div className="w-full max-w-[1400px] mx-auto px-6 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-center">
            
            {/* Colonne de gauche : Visualiseur interactif des 3 images */}
            <div className="flex flex-col gap-4">
              
              {/* Sélecteur d'onglets au sommet */}
              <div className="flex items-center gap-2 p-1.5 bg-slate-100 border border-black/10">
                {fleetViews.map((view) => {
                  const isActive = activeFleetView === view.id;
                  return (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => setActiveFleetView(view.id)}
                      className={`flex-1 py-2.5 px-2.5 text-xs font-bold uppercase tracking-wider font-['DM_Sans',sans-serif] transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        isActive
                          ? 'bg-[#021520] text-white shadow-md'
                          : 'bg-transparent text-slate-600 hover:text-[#021520] hover:bg-white/60'
                      }`}
                    >
                      <span className="text-[11px] opacity-90">{view.badge}</span>
                      <span className="truncate">{view.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Affichage principal de l'image sélectionnée */}
              <div
                onClick={() => setIsModalOpen(true)}
                className="relative w-full aspect-[4/3] sm:aspect-[16/11] bg-slate-50 border border-black/10 flex items-center justify-center p-4 sm:p-6 overflow-hidden shadow-sm transition-all cursor-pointer group/preview"
              >
                <img
                  key={currentView.id}
                  src={currentView.image}
                  alt={currentView.alt}
                  className="w-full h-full object-contain animate-fadeIn group-hover/preview:scale-[1.02] transition-transform duration-300"
                />

                {/* Badge Zoom / Agrandir au survol */}
                <div className="absolute inset-0 bg-[#021520]/25 opacity-0 group-hover/preview:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                  <span className="px-3 py-1.5 bg-[#021520]/90 text-white border border-white/20 flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider shadow-lg">
                    <ZoomIn size={14} className="text-[#00D2FF]" />
                    <span>Agrandir</span>
                  </span>
                </div>
              </div>

              {/* Miniatures interactives */}
              <div className="grid grid-cols-3 gap-3">
                {fleetViews.map((view) => {
                  const isActive = activeFleetView === view.id;
                  return (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => setActiveFleetView(view.id)}
                      className={`p-2 bg-white border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        isActive
                          ? 'border-[#0086C8] ring-2 ring-[#0086C8]/20 shadow-sm'
                          : 'border-black/10 hover:border-black/30 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <div className="aspect-[16/10] w-full bg-slate-100 overflow-hidden mb-1.5 border border-black/5">
                        <img
                          src={view.image}
                          alt={view.label}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#021520] truncate font-['DM_Sans',sans-serif] block">
                        {view.label}
                      </span>
                    </button>
                  );
                })}
              </div>

            </div>

            {/* Modal Lightbox Chef de Flotte */}
            {isModalOpen && (
              <div
                role="dialog"
                aria-modal="true"
                onClick={() => setIsModalOpen(false)}
                className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 select-none"
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="relative max-w-5xl w-full bg-[#021520] text-white border border-white/15 shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
                >
                  {/* En-tête du modal */}
                  <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-white/10 bg-[#031c2b]">
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-0.5 bg-[#00D2FF] text-[#021520] font-mono font-bold text-xs uppercase tracking-wider">
                        Chef de Flotte
                      </span>
                      <span className="text-white/60 font-mono text-xs">
                        0{currentViewIndex + 1} / 0{fleetViews.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      aria-label="Fermer le modal"
                      className="w-9 h-9 flex items-center justify-center rounded-none bg-white/5 hover:bg-white/15 text-white/70 hover:text-white border border-white/10 transition-colors cursor-pointer"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {/* Corps avec image et flèches de navigation */}
                  <div className="relative flex-1 flex items-center justify-center p-4 sm:p-6 bg-[#021520] overflow-hidden min-h-[340px]">
                    <button
                      type="button"
                      onClick={() => {
                        const prevIdx = currentViewIndex > 0 ? currentViewIndex - 1 : fleetViews.length - 1;
                        setActiveFleetView(fleetViews[prevIdx].id);
                      }}
                      aria-label="Vue précédente"
                      className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 w-10 sm:w-12 h-10 sm:h-12 flex items-center justify-center bg-[#021520]/80 hover:bg-[#00D2FF] hover:text-[#021520] text-white border border-white/20 transition-all cursor-pointer shadow-xl"
                    >
                      <ChevronLeft size={22} />
                    </button>

                    <div className="max-h-[58vh] sm:max-h-[66vh] flex items-center justify-center">
                      <img
                        src={currentView.image}
                        alt={currentView.alt}
                        className="max-h-[58vh] sm:max-h-[66vh] w-auto max-w-full object-contain select-none shadow-2xl"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = currentViewIndex < fleetViews.length - 1 ? currentViewIndex + 1 : 0;
                        setActiveFleetView(fleetViews[nextIdx].id);
                      }}
                      aria-label="Vue suivante"
                      className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 w-10 sm:w-12 h-10 sm:h-12 flex items-center justify-center bg-[#021520]/80 hover:bg-[#00D2FF] hover:text-[#021520] text-white border border-white/20 transition-all cursor-pointer shadow-xl"
                    >
                      <ChevronRight size={22} />
                    </button>
                  </div>

                  {/* Pied de page du modal */}
                  <div className="px-5 sm:px-6 py-4 border-t border-white/10 bg-[#031c2b] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-base sm:text-lg font-bold uppercase text-white font-['DM_Sans',sans-serif] m-0">
                        {currentView.label}
                      </h4>
                      <p className="text-xs sm:text-sm text-white/70 font-['Poppins',sans-serif] mt-1 m-0">
                        {currentView.caption}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const prevIdx = currentViewIndex > 0 ? currentViewIndex - 1 : fleetViews.length - 1;
                          setActiveFleetView(fleetViews[prevIdx].id);
                        }}
                        className="px-4 py-2 border border-white/20 hover:border-[#00D2FF] hover:text-[#00D2FF] text-white text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <ChevronLeft size={16} />
                        <span>Précédent</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextIdx = currentViewIndex < fleetViews.length - 1 ? currentViewIndex + 1 : 0;
                          setActiveFleetView(fleetViews[nextIdx].id);
                        }}
                        className="px-4 py-2 bg-[#00D2FF] hover:bg-white text-[#021520] text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Suivant</span>
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Colonne de droite : Contenu */}
            <div className="flex flex-col gap-8 lg:pr-12">
              <div className="inline-block border border-black px-3 py-1 bg-black text-white text-[10px] font-bold tracking-widest uppercase self-start">
                Avantages
              </div>
              <h2 className="text-4xl md:text-5xl lg:text-6xl font-black text-dark leading-[0.9] uppercase tracking-tight font-['DM_Sans',sans-serif]">
                LE CONTRÔLE TOTAL SUR <span className="text-cyan">VOTRE FLOTTE</span>
              </h2>
              <p className="text-dark/70 text-lg md:text-xl font-['DM_Sans',sans-serif] leading-relaxed max-w-2xl">
                Un ensemble d'outils et de garanties pensés pour maximiser votre rentabilité et simplifier votre gestion au quotidien.
              </p>
              
              <ul className="space-y-4 pt-2">
                {[
                  "Suivez chaque coursier en temps réel, sur téléphone, tablette ou ordinateur",
                  "Vos performances en chiffres, coursier par coursier",
                  "Agissez directement sur votre flotte, depuis votre compte",
                  "Les courses arrivent toutes seules, au coursier le plus proche",
                  "Vos coursiers formés à la méthode DEM",
                  "Zéro commission : vos coursiers gardent 100 % de leurs courses",
                  "Toute votre flotte sur un seul compte",
                  "Des pass prépayés dégressifs : plus votre flotte grandit, moins vous payez",
                  "Un support dédié, toujours joignable"
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <div className="mt-1 w-5 h-5 bg-cyan rounded-none flex items-center justify-center shrink-0">
                      <Check size={12} className="text-dark" strokeWidth={3} />
                    </div>
                    <span className="text-dark/80 font-medium leading-tight">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>


      {/* ── 3. LE MODÈLE EN UN COUP D'ŒIL & LES 3 OFFRES DE PASS ── */}
      <section className="py-20 lg:py-32 px-6 lg:px-16 border-b border-black/10 bg-white" id="offres">
        <div className="max-w-[1400px] mx-auto">

          <div className="mb-16">
            <MiniTitleWithBar content="TARIFICATION & OFFRES DE PASS" />
            <SectionHeading
              align="left"
              title="DEUX FORMULES"
              highlight="À LA MESURE DE VOTRE FLOTTE"
              subtitle="Zéro commission cachée"
              titleColor="text-dark"
              highlightColor="var(--color-cyan-2, #0086C8)"
              scriptColor="text-cyan-2"
              titleSize="text-3xl md:text-5xl lg:text-6xl"
              className="mt-4"
            />
            <p className="mt-6 text-base md:text-lg text-slate-600 max-w-3xl leading-relaxed font-['Poppins',sans-serif]">
              Prépayez la formule de votre choix, et vos coursiers roulent sans interruption. Vous suivez tout en direct, et notre équipe évalue l'activité et intervient au besoin. Chaque formule est complète, sans frais cachés ni jour à payer à l'unité.
            </p>
          </div>

          {/* Grille des Cartes Offres Awwwards Sharp */}
          <div data-cdf="offers-grid" className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
            {offersData.map((offer) => (
              <div 
                key={offer.id} 
                data-cdf="offer-card" 
                className={`p-8 lg:p-10 flex flex-col relative transition-colors border ${
                  offer.theme === 'dark' 
                    ? 'bg-[#000424] text-white border-white/10' 
                    : 'bg-[#f4f7f9] text-dark border-black/10'
                }`}
              >
                {offer.badgeLabel && (
                  <div className="absolute top-0 right-0 bg-cyan text-dark text-[10px] font-black uppercase tracking-widest px-3.5 py-1.5 font-['DM_Sans',sans-serif]">
                    {offer.badgeLabel}
                  </div>
                )}
                
                <div className="mb-6">
                  <span className={`font-bold text-sm mb-2 block ${offer.theme === 'dark' ? 'text-cyan/80' : 'text-[#0086C8]'}`}>
                    {offer.badge}
                  </span>
                  <h3 className={`text-3xl lg:text-4xl font-black mb-6 font-['DM_Sans',sans-serif] ${offer.theme === 'dark' ? 'text-white' : 'text-[#000424]'}`}>
                    {offer.name}
                  </h3>
                  
                  <div className={`p-4 mb-6 text-sm ${offer.theme === 'dark' ? 'bg-white/5 text-white/80 border border-white/10' : 'bg-white text-slate-700 border border-black/5'}`}>
                    {offer.integrationFee}
                  </div>
                  
                  <p className={`text-sm leading-relaxed font-['Poppins',sans-serif] ${offer.theme === 'dark' ? 'text-white/70' : 'text-slate-600'}`}>
                    {offer.description}
                  </p>
                </div>

                <div className="mb-8">
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className={`text-4xl lg:text-5xl font-black font-['DM_Sans',sans-serif] ${offer.theme === 'dark' ? 'text-white' : 'text-[#000424]'}`}>
                      {offer.priceMain}
                    </span>
                    <span className={`text-sm lg:text-base font-medium ${offer.theme === 'dark' ? 'text-white/60' : 'text-slate-500'}`}>
                      {offer.priceSuffix}
                    </span>
                  </div>
                  <div className={`text-sm font-bold font-['DM_Sans',sans-serif] ${offer.theme === 'dark' ? 'text-white/80' : 'text-[#000424]'}`}>
                    {offer.priceSub}
                  </div>
                </div>

                <ul className={`space-y-4 text-sm font-['Poppins',sans-serif] mb-8 flex-1 ${offer.theme === 'dark' ? 'text-white/90' : 'text-slate-700'}`}>
                  {offer.features.map((feature, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <div className={`mt-0.5 w-5 h-5 flex items-center justify-center shrink-0 ${offer.theme === 'dark' ? 'bg-cyan text-[#000424]' : 'bg-[#000424] text-white'}`}>
                        <Check size={12} strokeWidth={3} />
                      </div>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className={`p-4 mb-8 border ${offer.theme === 'dark' ? 'bg-white/5 border-white/10' : 'bg-[#e7f6f8] border-[#c0eef4]'}`}>
                  <div className={`font-bold text-sm mb-1 ${offer.theme === 'dark' ? 'text-white' : 'text-[#000424]'}`}>
                    {offer.bonusTitle}
                  </div>
                  <div className={`text-xs ${offer.theme === 'dark' ? 'text-white/50' : 'text-slate-500'}`}>
                    {offer.bonusSub}
                  </div>
                </div>

                
              </div>
            ))}
          </div>

          {/* Bandeau d'explication : Mise en relation & Principe Intangible */}
          <div className="border border-black/10 bg-cyan/10 p-8 lg:p-10 flex flex-col items-center text-center">
            <div className="flex items-center justify-center gap-2 text-dark mb-4">
              <ShieldCheck size={20} className="text-[#0086C8]" />
              <span className="text-xs font-bold uppercase tracking-widest font-['Raleway',sans-serif]">
                MISE EN RELATION · 100 F / COURSE
              </span>
            </div>
            <h4 className="text-xl md:text-3xl font-black text-dark uppercase font-['DM_Sans',sans-serif] mb-4">
              ZÉRO COMMISSION SUR VOS COURSES
            </h4>
            <p className="text-sm md:text-base text-slate-700 leading-relaxed font-['Poppins',sans-serif] max-w-3xl mx-auto m-0">
              Les 100 F de mise en relation sont payés par le client, en plus du prix de la livraison. DEM ne prend rien sur les courses : <strong>100 % du montant revient à votre flotte</strong>. Vos motos, vos coursiers, votre organisation : vous gérez comme vous l'entendez.
            </p>
          </div>

        </div>
      </section>

      {/* ── 7. RÈGLES D'EXPLOITATION & GARDE-FOUS (DOSSIER PAGES 8 & 9) ── */}
      <section className="py-20 lg:py-32 px-6 lg:px-16 border-b border-black/10 bg-slate-50">
        <div className="max-w-[1400px] mx-auto">

          <div className="mb-16">
            <MiniTitleWithBar content="CADRE CONTRACTUEL & RÈGLES D'EXPLOITATION" />
            <SectionHeading
              align="left"
              title="Les 8 règles fondamentales"
              highlight="du partenariat Chef de Flotte"
              subtitle="Transparence · Rigueur opérationnelle"
              titleColor="text-dark"
              highlightColor="var(--color-cyan-2, #0086C8)"
              scriptColor="text-cyan-2"
              titleSize="text-3xl md:text-5xl lg:text-6xl"
              className="mt-4"
            />
            <p className="mt-6 text-base md:text-lg text-slate-600 max-w-3xl leading-relaxed font-['Poppins',sans-serif]">
              Une collaboration saine repose sur des frontières nettes. DEM assure l'infrastructure, le flux de courses et la télématique ; vous assurez l'exploitation de vos motos et le management de vos équipes.
            </p>
          </div>

          <div data-cdf="rules-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border border-black/10 divide-y md:divide-y-0 md:divide-x divide-black/10 bg-white">
            {[
              {
                num: "01",
                title: "Éligibilité & Parc",
                rule: "5 motos électriques min.",
                desc: "Minimum 5 motos électriques avec papiers à jour pour accéder au statut chef de flotte. Candidature validée auprès du DEM Office."
              },
              {
                num: "02",
                title: "Règle 1:1",
                rule: "1 moto = 1 coursier",
                desc: "Chaque moto est attribuée à un seul coursier. Le nombre de coursiers inscrits égale toujours exactement le nombre de motos."
              },
              {
                num: "03",
                title: "Prépayé Strict",
                rule: "Zéro impayé",
                desc: "Le chef achète son crédit de pass avant que ses coursiers roulent. Pas de découvert, pas de service à crédit, recharge libre."
              },
              {
                num: "04",
                title: "Frontière DEM / Chef",
                rule: "Autonomie managériale",
                desc: "DEM fournit la plateforme et les outils. Le chef gère sa flotte et son mode de rémunération (versement fixe ou salaire). DEM ne s'en mêle pas."
              },
              {
                num: "05",
                title: "Discipline & Qualité",
                rule: "Standards DEM exigés",
                desc: "Tout coursier ne respectant pas les standards de qualité ou les règles de sécurité s'expose à une suspension temporaire ou définitive du réseau."
              },
              {
                num: "06",
                title: "Pièces Obligatoires",
                rule: "Dossier certifié",
                desc: "Moto : CMC/carte grise, assurance, photo avec plaque visible. Coursier : permis de conduire recto-verso, selfie de validation."
              },
              {
                num: "07",
                title: "Intégration & Équipement",
                rule: "15 000 F / coursier",
                desc: "Frais d'intégration de 15 000 F par coursier (payés une seule fois). Tous les coursiers DEM sont formés et équipés par DEM avant leur première course."
              },
              {
                num: "08",
                title: "Résiliation Souple",
                rule: "Préavis 2 semaines",
                desc: "Contrat résiliable à tout moment par l'une ou l'autre des parties, sous réserve d'un préavis formel de 2 semaines."
              }
            ].map((ruleItem, idx) => (
              <div key={idx} data-cdf="rule-card" className="p-8 flex flex-col justify-between hover:bg-slate-50 transition-colors">
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <span className="font-mono text-xs font-bold text-[#0086C8]">
                      /{ruleItem.num}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-slate-100 text-slate-700">
                      {ruleItem.rule}
                    </span>
                  </div>
                  <h4 className="text-base font-bold uppercase text-dark mb-2 font-['DM_Sans',sans-serif]">
                    {ruleItem.title}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed font-['Poppins',sans-serif] m-0">
                    {ruleItem.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>


      {/* ── 9. QUESTIONS FRÉQUENTES CHEF DE FLOTTE ── */}
      <section className="py-20 lg:py-32 px-6 lg:px-16 border-t border-b border-white/10 bg-cyan-deep text-white">
        <div className="max-w-[1000px] mx-auto">

          <div className="mb-14 text-center">
            <SectionHeading
              align="center"
              title="Tout savoir sur le profil"
              highlight="Chef de Flotte"
              subtitle="Foire aux Questions"
              titleColor="text-white"
              highlightColor="var(--cyan, #00D2FF)"
              highlightClassName="text-[#00D2FF]"
              scriptColor="text-[#00D2FF]"
              titleSize="text-3xl md:text-5xl lg:text-6xl"
              className="mt-4"
            />
          </div>

          <div data-cdf="faq-list" className="border border-white/15 divide-y divide-white/10 bg-black/10 backdrop-blur-sm">
            {[
              {
                q: "Combien de motos puis-je inscrire au démarrage ?",
                a: "Le statut de Chef de flotte est accessible à partir de 5 motos électriques minimum avec papiers à jour. Chaque moto est rattachée à un coursier (règle 1:1). La candidature se fait directement auprès du DEM Office (pas d'inscription en ligne)."
              },
              {
                q: "Comment fonctionne le système de pass prépayé ?",
                a: "Vous achetez à l'avance le forfait de votre choix (10 jours ou 1 mois/30 jours) pour vos coursiers. Vos livreurs roulent sur ce crédit de jours. À épuisement, vous rechargez librement avec l'offre adaptée à votre trésorerie. Zéro découvert, zéro impayé."
              },
              {
                q: "DEM prend-il une commission sur les courses de mes livreurs ?",
                a: "Non, absolument aucune ! C'est un principe intangible chez DEM : les coursiers gardent 100% de leurs courses. Les 100 FCFA de mise en relation sont ajoutés au prix payé par le client final, jamais prélevés sur les gains du coursier ou de votre flotte."
              },
              {
                q: "Comment suis-je rémunéré en tant que chef de flotte ?",
                a: "DEM ne vous verse pas de salaire directement : vous vous rémunérez selon votre organisation interne (versement fixe journalier convenu avec vos coursiers ou salaire mensuel). DEM n'interfère pas dans votre relation financière interne avec vos livreurs."
              },
              {
                q: "Quelles sont les pièces obligatoires à fournir ?",
                a: "Pour chaque moto : certificat de mise en circulation (carte grise), attestation d'assurance en cours de validité et photo de la moto avec plaque visible. Pour chaque coursier : permis de conduire recto-verso et selfie de confirmation."
              },
              {
                q: "Puis-je changer d'offre de pass d'un cycle à l'autre ?",
                a: "Oui, totalement. Les 2 offres (10 jours à 12 900 F et 1 mois à 35 900 F par coursier) sont indépendantes. Vous pouvez démarrer sur 10 jours puis basculer sur la formule 1 mois avec le rapport hebdomadaire inclus."
              }
            ].map((faq, idx) => (
              <div key={idx} data-cdf="faq-item" className="p-6 lg:p-8 bg-white/[0.03] hover:bg-white/[0.07] transition-colors">
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full flex justify-between items-center text-left cursor-pointer gap-4"
                >
                  <span className="text-base lg:text-lg font-bold uppercase text-white font-['DM_Sans',sans-serif]">
                    {faq.q}
                  </span>
                  <span className="text-xl font-mono text-[#00D2FF] font-bold shrink-0">
                    {openFaq === idx ? "—" : "+"}
                  </span>
                </button>
                {openFaq === idx && (
                  <p className="mt-4 text-sm md:text-base text-slate-200 leading-relaxed m-0 font-['Poppins',sans-serif] pt-4 border-t border-white/10">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ── 10. CANDIDATURE CHEF DE FLOTTE AU DEM OFFICE ── */}
      <ContactCTA
        theme="white"
        watermark="FLOTTE"
        subtitle="Candidature Chef de Flotte"
        title="Candidatez auprès du"
        highlight="DEM Office."
        description="Conditions : 5 motos électriques minimum et papiers à jour. Pas d'inscription en ligne — présentez votre dossier au DEM Office. Tous les coursiers DEM sont formés et équipés par DEM avant leur première course."
        bullets={[
          "5 motos électriques minimum avec papiers à jour",
          "Pass prépayé : 12 900 F (10 jours) ou 35 900 F (1 mois, rapport hebdo inclus)",
          "Frais d'intégration : 15 000 F par coursier (formation + équipement officiel)",
          "Validation du dossier et accompagnement au DEM Office"
        ]}
        primaryBtnText="Candidater"
        primaryBtnLink="/contact?subject=Programme%20Chef%20de%20Flotte"
        primaryBtnIcon="arrow"
        id="download"
      />

    </div>
  );
}
