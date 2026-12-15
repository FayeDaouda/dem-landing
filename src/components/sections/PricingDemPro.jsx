import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Check, ArrowRight, Code2, Sparkles, Tag, Webhook, Terminal, Clock } from 'lucide-react';
import MiniTitleWithBar from '../atoms/MiniTitleWithBar.jsx';
import SectionHeading from '../atoms/SectionHeading.jsx';
import AncragePricingSection from './AncragePricingSection.jsx';

gsap.registerPlugin(ScrollTrigger);

export default function PricingDemPro({ onSelectPlan }) {
  const sectionRef = useRef(null);
  const [billingCycle, setBillingCycle] = useState('monthly'); // 'monthly' | 'weekly'
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  // Compte à rebours dynamique jusqu'au 31 janvier à 23h59:59
  useEffect(() => {
    const now = new Date();
    const targetYear = now.getMonth() === 0 ? now.getFullYear() : now.getFullYear() + 1;
    const targetTime = new Date(targetYear, 0, 31, 23, 59, 59).getTime();

    const updateCountdown = () => {
      const diff = Math.max(0, targetTime - Date.now());
      setTimeLeft({
        days: Math.floor(diff / (1000 * 60 * 60 * 24)),
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / (1000 * 60)) % 60),
        seconds: Math.floor((diff / 1000) % 60),
      });
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {

      // ── Heading split curtain ──
      const heading = sectionRef.current.querySelector('[data-pr="heading"]');
      if (heading) {
        const words = heading.textContent.trim().split(' ');
        heading.innerHTML = words.map(w =>
          `<span style="display:inline-block;overflow:hidden;vertical-align:bottom;">` +
          `<span style="display:inline-block;" class="pr-word">${w}</span>` +
          `</span>`
        ).join(' ');
        gsap.fromTo(heading.querySelectorAll('.pr-word'),
          { yPercent: 110 },
          {
            yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.045,
            scrollTrigger: { trigger: heading, start: 'top 88%', once: true }
          }
        );
      }

      // ── Règle commune : slide in from left ──
      gsap.fromTo('[data-pr="rule-box"]',
        { x: -50, opacity: 0, clipPath: 'inset(0 100% 0 0)' },
        {
          x: 0, opacity: 1, clipPath: 'inset(0 0% 0 0)',
          duration: 1.1, ease: 'expo.out',
          scrollTrigger: { trigger: '[data-pr="rule-box"]', start: 'top 88%', once: true }
        }
      );

      // ── 3 cartes pricing : curtain stagger ──
      gsap.fromTo('[data-pr="plan-card"]',
        { y: 80, opacity: 0, clipPath: 'inset(100% 0 0 0)' },
        {
          y: 0, opacity: 1, clipPath: 'inset(0% 0 0 0)',
          duration: 1.0, ease: 'expo.out',
          stagger: { amount: 0.5, from: 'start' },
          scrollTrigger: { trigger: '[data-pr="plans-grid"]', start: 'top 80%', once: true }
        }
      );

      // ── Prix en chiffres : compteur ──
      sectionRef.current.querySelectorAll('[data-pr-price]').forEach((el) => {
        const target = parseFloat(el.dataset.prPrice.replace(/\s/g, ''));
        if (!target) return;
        const counter = { val: 0 };
        gsap.to(counter, {
          val: target,
          duration: 1.8,
          ease: 'power2.out',
          onUpdate: () => { el.textContent = Math.round(counter.val).toLocaleString('fr-FR'); },
          scrollTrigger: { trigger: el, start: 'top 85%', once: true }
        });
      });

      // ── Tableau comparatif : expand depuis le bas ──
      gsap.fromTo('[data-pr="comparison"]',
        { y: 60, opacity: 0, clipPath: 'inset(0 0 100% 0)' },
        {
          y: 0, opacity: 1, clipPath: 'inset(0 0 0% 0)',
          duration: 1.2, ease: 'expo.out',
          scrollTrigger: { trigger: '[data-pr="comparison"]', start: 'top 85%', once: true }
        }
      );

    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const handleSelect = (planKey) => {
    if (onSelectPlan) {
      onSelectPlan(planKey);
    }
    const formEl = document.getElementById('demande-pro') || document.getElementById('download');
    if (formEl) {
      formEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Données des 3 cartes d'offres officielles DEM Pro (Offre Découverte -30 % sur le mensuel, hebdo au prix normal)
  const plans = [
    {
      key: 'starter',
      name: 'DEM Pro Starter',
      tagline: 'Le tremplin',
      monthly: { oldPrice: '9 900', price: '6 900', discount: '-30%', unit: 'FCFA / mois', alt: 'ou 2 900 FCFA / semaine' },
      weekly: { oldPrice: null, price: '2 900', discount: null, unit: 'FCFA / semaine', alt: 'ou 6 900 FCFA / mois (-30%)' },
      badge: 'PRODUIT D\'APPEL',
      isFeatured: false,
      desc: 'Pour démarrer, organiser ses courses et son catalogue privé.',
      highlights: [
        'Courses groupées (3 simultanées)',
        'Courses programmées (2 simultanées)',
        '1 catalogue · 5 produits max',
        'Analytics & filtres : 7 jours',
        '1 téléphone connecté',
        '2 adresses / points de vente',
        'Support Standard'
      ],
      ctaText: 'Choisir Starter',
    },
    {
      key: 'business',
      name: 'DEM Pro Business',
      tagline: 'Le best-seller',
      monthly: { oldPrice: '15 900', price: '10 900', discount: '-30%', unit: 'FCFA / mois', alt: 'ou 4 500 FCFA / semaine' },
      weekly: { oldPrice: null, price: '4 500', discount: null, unit: 'FCFA / semaine', alt: 'ou 10 900 FCFA / mois (-30%)' },
      badge: 'LE PLUS CHOISI',
      isFeatured: true,
      desc: 'Vendre en ligne, encaisser, analyser. Tout ce qu’un commerçant sérieux veut vraiment.',
      highlights: [
        <span className="bg-dark text-white px-2 py-0.5 font-bold tracking-tight">Toutes les fonctionnalités de l'offre <span className="font-bold text-cyan">Starter</span></span>,
        'Catalogue partageable · vente en ligne (lien + paiement)',
        'Wallet (plafond de retrait 150 000 F / sem.)',
        'Visible sur DEM Market (après validation interne)',
        'Courses groupées (8 simultanées)',
        'Courses programmées (8 simultanées)',
        '5 catalogues · 10 produits / catalogue (50 produits)',
        'Analytics & filtres : 90 jours',
        'Export CSV + PDF & Factures avec logo',
        'Mes clients (CRM)',
        '3 téléphones connectés en même temps',
        '10 adresses / points de vente',
        'Support Prioritaire'
      ],
      ctaText: 'Choisir Business',
    },
    {
      key: 'premium',
      name: 'DEM Pro Premium',
      tagline: 'L’offre complète · API Incluse',
      monthly: { oldPrice: '34 900', price: '23 900', discount: '-30%', unit: 'FCFA / mois', alt: 'ou 9 900 FCFA / semaine' },
      weekly: { oldPrice: null, price: '9 900', discount: null, unit: 'FCFA / semaine', alt: 'ou 23 900 FCFA / mois (-30%)' },
      badge: 'VOLUME & API',
      isFeatured: false,
      hasApiHighlight: true,
      desc: 'Volume illimité, API DEM pour connecter votre site et accompagnement dédié. Pensé pour les gros vendeurs et e-commerçants.',
      highlights: [
        <span className="bg-[#006091] text-white px-2 py-0.5 font-bold tracking-tight">Toutes les fonctionnalités de l'offre <span className="font-bold text-[#99d9fa]">Business</span></span>,
        <Link
          to="/developpeurs"
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#021520] hover:bg-[#0086C8] !text-white font-bold text-xs uppercase tracking-wider transition-colors"
        >
          <Code2 size={14} className="text-cyan shrink-0" />
          <span>API DEM (brancher son site)</span>
          <ArrowRight size={14} className="shrink-0" />
        </Link>,
        'Courses groupées & programmées illimitées',
        'Catalogues & produits illimités',
        'Wallet (plafond de retrait 350 000 F / sem.)',
        'Analytics & filtres : 180 jours',
        'Facturation groupée',
        '5 téléphones connectés en même temps',
        'Adresses / points de vente illimités',
        'Support Premium'
      ],
      ctaText: 'Choisir Premium',
    }
  ];

  // Matrice complète des fonctionnalités du tableau comparatif
  const comparisonSections = [
    {
      category: 'FONCTIONNALITÉS',
      rows: [
        { name: 'Courses groupées (simultanées)', starter: '3', business: '8', premium: 'Illimité' },
        { name: 'Courses programmées (simultanées)', starter: '2', business: '8', premium: 'Illimité' },
        { name: 'Catalogues', starter: '1', business: '5', premium: 'Illimité' },
        { name: 'Produits par catalogue', starter: '5', business: '10', premium: 'Illimité' },
        { name: 'Total produits', starter: '5', business: '50', premium: 'Illimité' },
        { name: 'Catalogue partageable · vente en ligne (lien + paiement)', starter: false, business: 'Inclus', premium: 'Inclus' },
        { name: 'Wallet', starter: false, business: 'Inclus', premium: 'Inclus' },
        { name: 'Plafond de retrait wallet (par semaine)', starter: false, business: '150 000 F', premium: '350 000 F' },
        { name: 'Visible sur DEM Market (après validation interne)', starter: false, business: 'Inclus', premium: 'Inclus' },
        { name: 'Analytics & filtres', starter: '7 jours', business: '90 jours', premium: '180 jours' },
        { name: 'Export CSV + PDF', starter: false, business: 'Inclus', premium: 'Inclus' },
        { name: 'Mes clients (CRM)', starter: false, business: 'Inclus', premium: 'Inclus' },
        { name: 'Factures avec logo', starter: false, business: 'Inclus', premium: 'Inclus' },
        { name: <Link to="/developpeurs" className="underline decoration-[#0086C8]/40 underline-offset-2 hover:text-[#0086C8] transition-colors">API DEM (brancher son site)</Link>, starter: false, business: false, premium: 'Inclus' },
        { name: 'API : appels / livraisons', starter: false, business: false, premium: '60 / min · 200 / jour' },
        { name: 'Téléphones connectés en même temps', starter: '1', business: '3', premium: '5' },
        { name: 'Adresses / points de vente', starter: '2', business: '10', premium: 'Illimité' },
        { name: 'Support', starter: 'Standard', business: 'Prioritaire', premium: 'Premium' },
        { name: 'Facturation groupée', starter: false, business: false, premium: 'Inclus' },
      ]
    }
  ];

  const renderCellContent = (value, isFeatured = false) => {
    if (value === false) {
      return (
        <span className="text-slate-300 text-lg font-bold select-none inline-block font-['DM_Sans',sans-serif]">
          —
        </span>
      );
    }
    if (value === 'Inclus') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-dark font-['DM_Sans',sans-serif]">
          <span className="w-4 h-4 rounded-none bg-cyan/20 text-[#0086C8] flex items-center justify-center">
            <Check size={12} strokeWidth={3} />
          </span>
          <span>Inclus</span>
        </span>
      );
    }
    if (typeof value === 'string' && value.startsWith('Grisé')) {
      return (
        <span className="text-[11px] font-semibold text-slate-400 italic font-['Poppins',sans-serif]">
          {value}
        </span>
      );
    }
    if (typeof value === 'string' && value.startsWith('Privé')) {
      return (
        <span className="text-xs font-semibold text-slate-500 font-['Poppins',sans-serif]">
          {value}
        </span>
      );
    }
    if (value === 'Illimité' || value === 'Illimitée') {
      return (
        <span className="text-xs sm:text-sm font-black uppercase text-[#0086C8] tracking-wider font-['DM_Sans',sans-serif]">
          {value}
        </span>
      );
    }
    return (
      <span className={`text-xs sm:text-sm font-bold ${isFeatured ? 'text-[#0086C8]' : 'text-dark'} font-['DM_Sans',sans-serif]`}>
        {value}
      </span>
    );
  };

  return (
    <section ref={sectionRef} className="py-20 lg:py-32 px-6 lg:px-16 border-b border-black/10 bg-white font-['DM_Sans',sans-serif] scroll-mt-20 lg:scroll-mt-24" id="tarifs">
      <div className="max-w-[1400px] mx-auto">

        {/* ── 1. EN-TÊTE PRINCIPAL ── */}
        <div className="mb-16">
          <MiniTitleWithBar content="LE PRINCIPE TARIFAIRE DEM PRO" />
          <div className="mt-4 overflow-hidden">
            <h2
              data-tv="heading"
              className="font-extrabold text-3xl md:text-5xl lg:text-6xl font-['DM_Sans',sans-serif] text-dark leading-[1.05] tracking-tight"
            >
              Trois offres, chacune adaptée à votre niveau d'activité.
            </h2>
          </div>
          {/* <p className="mt-4 text-xs uppercase font-bold tracking-widest text-[#0086C8] font-['Raleway',sans-serif]">Transparence, E-commerce &amp; Rentabilité</p> */}
          <div className="mt-6 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <p className="text-base md:text-lg text-slate-600 max-w-3xl leading-relaxed font-['Poppins',sans-serif] m-0">
              Chaque formule débloque plus d'outils pour développer votre business plus rapidement, et en toute simplicité : plus votre offre est complète, plus vendre et gérer devient simple.
            </p>

            {/* Sélecteur Mensuel / Hebdomadaire */}
            <div className="inline-flex border border-dark/20 bg-slate-100 p-1 shrink-0 self-start md:self-end">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-2 text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
                  billingCycle === 'monthly'
                    ? 'bg-dark text-white shadow'
                    : 'text-slate-600 hover:text-dark'
                }`}
              >
                <span>Mensuel</span>
                <span className="px-1.5 py-0.5 bg-cyan text-dark text-[9px] font-['DM_Sans',sans-serif] font-black tracking-wider">
                  PROMO DÉCOUVERTE -30%
                </span>
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('weekly')}
                className={`px-4 py-2 text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                  billingCycle === 'weekly'
                    ? 'bg-dark text-white shadow'
                    : 'text-slate-600 hover:text-dark'
                }`}
              >
                Hebdomadaire
              </button>
            </div>
          </div>
        </div>


        {/* ── 2. BANDEAU PROMO DÉCOUVERTE + COMPTE À REBOURS (FIN LE 31 JANVIER) ── */}
        <div className="mb-10 bg-[#021520] text-white border border-cyan/30 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 font-['DM_Sans',sans-serif]">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 bg-[#FFD700] text-[#021520] flex items-center justify-center shrink-0">
              <Clock size={20} strokeWidth={2.5} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span className="px-2 py-0.5 bg-[#FFD700] text-[#021520] text-[10px] font-['DM_Sans',sans-serif] font-black uppercase tracking-widest">
                  PROMO DÉCOUVERTE · -30 %
                </span>
                <span className="text-[11px] font-['Raleway',sans-serif] uppercase tracking-widest text-cyan font-bold">
                  Fin le 31 janvier
                </span>
              </div>
              <p className="text-xs sm:text-sm text-white/85 font-['Poppins',sans-serif] m-0">
                Profitez de <strong className="text-white">-30 % sur toutes les formules mensuelles DEM Pro</strong> jusqu&apos;au <strong className="text-[#FFD700]">31 janvier</strong>.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {[
              { value: timeLeft.days, label: 'Jours' },
              { value: timeLeft.hours, label: 'Heures' },
              { value: timeLeft.minutes, label: 'Min' },
              { value: timeLeft.seconds, label: 'Sec' },
            ].map((unit) => (
              <div
                key={unit.label}
                className="min-w-[58px] sm:min-w-[66px] px-2.5 py-2 bg-white/[0.06] border border-white/15 text-center"
              >
                <span className="block text-xl sm:text-2xl font-black font-['DM_Sans',sans-serif] tabular-nums text-[#FFD700] leading-none">
                  {String(unit.value).padStart(2, '0')}
                </span>
                <span className="block text-[9px] font-['Raleway',sans-serif] font-bold uppercase tracking-widest text-white/65 mt-1">
                  {unit.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ── 3. LES 3 CARTES DE PRICING OFFICIELLES ── */}
        <div data-pr="plans-grid" className="grid grid-cols-1 lg:grid-cols-3 border border-black/10 divide-y lg:divide-y-0 lg:divide-x divide-black/10 bg-white mb-24">
          {plans.map((plan) => {
            const isFeatured = plan.isFeatured;
            const currentPricing = plan[billingCycle];

            return (
              <div
                key={plan.key}
                data-pr="plan-card"
                className={`p-8 lg:p-12 flex flex-col justify-between relative transition-all duration-300 ${
                  plan.key === 'starter' ? 'bg-[#0B1A30] text-white' :
                  plan.key === 'business' ? 'bg-[#006091] text-white shadow-2xl relative z-10 lg:-my-4 lg:border-t-4 lg:border-t-cyan border-cyan' :
                  'bg-white text-dark border border-black/10 hover:bg-slate-50'
                }`}
              >
                <div>
                  {/* Pins / Badge Offre Découverte */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    {currentPricing.discount ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-black text-[#FFD700] border border-[#FFD700]/60 text-[10px] font-['DM_Sans',sans-serif] font-black uppercase tracking-widest shadow-md">
                        <Tag size={11} className="text-[#FFD700]" />
                        <span>PROMO DÉCOUVERTE · {currentPricing.discount}</span>
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-['Raleway',sans-serif] font-bold uppercase tracking-widest ${
                          plan.key === 'premium'
                            ? 'bg-slate-100 text-dark border border-black/10'
                            : 'bg-white/10 text-white border border-white/20'
                        }`}
                      >
                        <span>{plan.badge}</span>
                      </span>
                    )}
                    {plan.hasApiHighlight && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#006091] text-white text-[10px] font-['DM_Sans',sans-serif] font-black uppercase tracking-wider">
                        <Code2 size={12} className="text-cyan" />
                        <span>API INCLUSE</span>
                      </span>
                    )}
                  </div>

                  {/* Titre & Eyebrow élégant en Serif Italique */}
                  <div className="mb-6">
                    <span
                      className={`font-serif italic text-base lg:text-lg block mb-1.5 ${
                        plan.key === 'business' ? 'text-cyan' : 'text-[#0086C8]'
                      }`}
                    >
                      {plan.tagline}
                    </span>
                    <h3
                      className={`text-2xl lg:text-3xl font-bold uppercase font-['DM_Sans',sans-serif] ${
                        plan.key === 'premium' ? 'text-dark' : 'text-white'
                      }`}
                    >
                      {plan.name}
                    </h3>
                  </div>

                  {/* Prix barré + Nouveau prix actif */}
                  <div className="mb-6 pb-6 border-b border-black/10">
                    {currentPricing.oldPrice && (
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`text-base lg:text-lg font-bold line-through decoration-2 ${
                            plan.key === 'premium'
                              ? 'text-slate-400 decoration-[#FF5C5C]'
                              : 'text-white/50 decoration-[#FFD700]'
                          }`}
                        >
                          {currentPricing.oldPrice} FCFA
                        </span>
                        <span className="px-1.5 py-0.5 bg-[#FFD700] text-[#021520] text-[10px] font-['DM_Sans',sans-serif] font-black uppercase tracking-wider">
                          {currentPricing.discount}
                        </span>
                      </div>
                    )}
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`text-4xl lg:text-5xl font-black font-['DM_Sans',sans-serif] tracking-tight ${
                          plan.key === 'business' ? 'text-cyan' : plan.key === 'starter' ? 'text-white' : 'text-dark'
                        }`}
                      >
                        {currentPricing.price}
                      </span>
                      <span
                        className={`text-xs uppercase font-extrabold tracking-wider font-['DM_Sans',sans-serif] ${
                          plan.key === 'premium' ? 'text-slate-600' : 'text-white/90'
                        }`}
                      >
                        {currentPricing.unit}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBillingCycle(billingCycle === 'weekly' ? 'monthly' : 'weekly')}
                      className={`mt-3 inline-flex items-center gap-2 px-3 py-1.5 text-sm sm:text-base font-extrabold font-['DM_Sans',sans-serif] tracking-tight transition-colors cursor-pointer ${
                        plan.key === 'premium'
                          ? 'bg-[#006091]/10 text-[#006091] border border-[#006091]/25 hover:bg-[#006091] hover:text-white'
                          : 'bg-white/10 text-white border border-white/20 hover:bg-cyan hover:text-dark hover:border-cyan'
                      }`}
                    >
                      <span>{currentPricing.alt}</span>
                    </button>
                    <p
                      className={`text-xs mt-3 leading-relaxed m-0 font-['Poppins',sans-serif] ${
                        plan.key === 'premium' ? 'text-slate-600' : 'text-white/80'
                      }`}
                    >
                      {plan.desc}
                    </p>
                  </div>

                  {/* Mise en avant dédiée API sur la carte Premium */}
                  {plan.hasApiHighlight && (
                    <div className="mb-6 p-3.5 bg-[#021520] text-white ">
                      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-cyan mb-1">
                        <span>API DEM E-Commerce</span>
                      </div>
                      <p className="text-[11px] text-white/80 m-0 leading-relaxed font-['Poppins',sans-serif]">
                        Connectez votre site web ou boutique en ligne directement à la flotte DEM : création de courses automatique, calcul de tarifs en direct et suivi temps réel.
                      </p>
                    </div>
                  )}

                  {/* Liste des points clés de l'offre */}
                  <ul className="space-y-3 mb-8">
                    {plan.highlights.map((h, i) => (
                      <li
                        key={i}
                        className={`flex items-start gap-3 text-xs sm:text-sm font-medium font-['Poppins',sans-serif] leading-snug ${
                          plan.key === 'premium' ? 'text-slate-700' : 'text-white/90'
                        }`}
                      >
                        <span
                          className={`shrink-0 mt-0.5 font-bold ${
                            plan.key === 'business' ? 'text-cyan' : 'text-[#0086C8]'
                          }`}
                        >
                          ✓
                        </span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Bouton d'action */}
                {/* <div className="pt-6 border-t border-black/10">
                  <button
                    type="button"
                    onClick={() => handleSelect(plan.key)}
                    className={`w-full py-4 uppercase font-bold tracking-widest text-xs sm:text-sm transition-all duration-250 cursor-pointer rounded-none flex items-center justify-center gap-2 border ${
                      isFeatured
                        ? 'bg-cyan text-dark border-cyan hover:bg-white hover:border-white'
                        : 'bg-dark text-white border-dark hover:bg-[#0086C8] hover:border-[#0086C8]'
                    }`}
                  >
                    <span>{plan.ctaText}</span>
                    <ArrowRight size={16} />
                  </button>
                </div> */}
              </div>
            );
          })}
        </div>

        {/* ── 3b. SPOTLIGHT API DEM PREMIUM (VISIBILITÉ DÉDIÉE) ── */}
        <div className="mb-20 bg-[#021520] text-white border border-cyan/30 p-8 lg:p-12 relative overflow-hidden">
          <span className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-cyan" />
          <span className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-cyan" />
          <span className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-cyan" />
          <span className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-cyan" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-12 space-y-4">
              <MiniTitleWithBar content="INCLUS DANS LE COMPTE DEM PRO PREMIUM" color="cyan-white" />
              <h3 className="mt-3 font-extrabold text-2xl sm:text-4xl lg:text-5xl font-['DM_Sans',sans-serif] text-white leading-[1.08] tracking-tight">
                Branchez votre site web directement à <span className="text-cyan">l'API DEM</span>.
              </h3>
              <p className="text-sm sm:text-base text-white/75 leading-relaxed font-['Poppins',sans-serif] max-w-3xl m-0">
                Vous avez déjà un site e-commerce, une application mobile ou un logiciel de gestion ? Avec le compte <strong>DEM Pro Premium</strong>, automatisez 100 % de vos livraisons sans aucune saisie manuelle, avec l'accompagnement technique de notre équipe pour connecter votre site clé en main.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3.5 bg-white/[0.04] border border-white/10">
                  <div className="text-xs font-black uppercase text-cyan mb-1">1. Dispatch auto</div>
                  <p className="text-[11px] text-white/70 m-0">Chaque commande validée sur votre site déclenche un coursier DEM.</p>
                </div>
                <div className="p-3.5 bg-white/[0.04] border border-white/10">
                  <div className="text-xs font-black uppercase text-cyan mb-1">2. Tarif en direct</div>
                  <p className="text-[11px] text-white/70 m-0">Affichez le prix exact de la livraison au panier de vos clients.</p>
                </div>
                <div className="p-3.5 bg-white/[0.04] border border-white/10">
                  <div className="text-xs font-black uppercase text-cyan mb-1">3. Suivi &amp; Webhooks</div>
                  <p className="text-[11px] text-white/70 m-0">Statuts en temps réel et lien de suivi GPS transmis automatiquement.</p>
                </div>
              </div>
            </div>

            {/* <div className="lg:col-span-5 bg-[#041d2c] border border-white/15 p-5 font-mono text-xs text-white/85 space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2 text-[10px] uppercase tracking-widest text-cyan">
                <span className="flex items-center gap-1.5">
                  <Terminal size={13} />
                  POST /api/v1/orders
                </span>
                <span className="text-[#00E08C]">201 CREATED</span>
              </div>
              <pre className="m-0 overflow-x-auto text-[11px] leading-relaxed text-cyan/90">
{`{
  "pickup": "Boutique Plateau, Dakar",
  "delivery": "Almadies, Dakar",
  "receiverPhone": "+221771234567",
  "priority": "EXPRESS"
}`}
              </pre>
              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                <span className="text-[11px] text-white/60">Assistance intégration incluse</span>
                <Link
                  to={`/contact?subject=${encodeURIComponent("Je suis DEM Pro")}&message=${encodeURIComponent("Bonjour, je souhaite activer le compte DEM Pro Premium et connecter l'API DEM à mon site web.")}`}
                  className="px-3.5 py-2 bg-cyan hover:bg-white text-[#021520] font-black text-[11px] uppercase tracking-wider transition-colors"
                >
                  Demander l'accès API →
                </Link>
              </div>
            </div> */}
          </div>
        </div>

        {/* ── 3c. SYNTHÈSE DE LA GRILLE TARIFAIRE & POSITIONNEMENT ── */}
        <AncragePricingSection embedded />

        {/* ── 4. TABLEAU COMPARATIF COMPLET (MATRICE DÉTAILLÉE) ── */}
        <div data-pr="comparison" className="border border-black/10 bg-white mb-28">
          
          {/* En-tête du Tableau */}
          <div className="p-8 lg:p-12 border-b border-black/10 bg-slate-50">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h3 className="text-2xl md:text-3xl font-bold uppercase text-dark font-['DM_Sans',sans-serif]">
                  Tableau comparatif des offres DEM Pro
                </h3>
                <p className="text-sm text-slate-600 mt-1 mb-0 font-['Poppins',sans-serif]">
                  Vue d’ensemble des trois offres, fonction par fonction.
                </p>
              </div>
            </div>
          </div>

          {/* Table Container Responsive */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[760px]">
              
              {/* Header Columns */}
              <thead>
                <tr className="bg-dark text-white divide-x divide-white/10 border-b border-white/10">
                  <th className="py-5 px-6 font-bold text-xs uppercase tracking-wider w-2/5 font-['DM_Sans',sans-serif]">
                    Fonctionnalité
                  </th>
                  <th className="py-5 px-6 font-bold text-xs uppercase tracking-wider text-center w-1/5 font-['DM_Sans',sans-serif]">
                    <span className="block">Starter</span>
                    {billingCycle === 'monthly' && (
                      <span className="text-[11px] text-white/50 line-through mr-1.5">
                        9 900 F
                      </span>
                    )}
                    <span className="text-[#FFD700] font-black">
                      {billingCycle === 'monthly' ? '6 900 F/m' : '2 900 F/s'}
                    </span>
                    <span className="block text-[10px] font-['Poppins',sans-serif] font-normal normal-case text-white/65 mt-0.5">
                      {billingCycle === 'monthly' ? 'ou 2 900 F / sem' : 'ou 6 900 F / mois (-30%)'}
                    </span>
                  </th>
                  <th className="py-5 px-6 font-bold text-xs uppercase tracking-wider text-center w-1/5 bg-cyan text-dark font-['DM_Sans',sans-serif] relative">
                    <span className="block font-black">Business</span>
                    {billingCycle === 'monthly' && (
                      <span className="text-[11px] text-dark/60 line-through mr-1.5">
                        15 900 F
                      </span>
                    )}
                    <span className="font-black">
                      {billingCycle === 'monthly' ? '10 900 F/m' : '4 500 F/s'}
                    </span>
                    <span className="block text-[10px] font-['Poppins',sans-serif] font-semibold normal-case text-dark/75 mt-0.5">
                      {billingCycle === 'monthly' ? 'ou 4 500 F / sem' : 'ou 10 900 F / mois (-30%)'}
                    </span>
                    {billingCycle === 'monthly' && (
                      <span className="text-[10px] font-['DM_Sans',sans-serif] tracking-widest block font-extrabold uppercase mt-0.5">
                        PROMO DÉCOUVERTE · -30%
                      </span>
                    )}
                  </th>
                  <th className="py-5 px-6 font-bold text-xs uppercase tracking-wider text-center w-1/5 font-['DM_Sans',sans-serif]">
                    <span className="block">Premium · API</span>
                    {billingCycle === 'monthly' && (
                      <span className="text-[11px] text-white/50 line-through mr-1.5">
                        34 900 F
                      </span>
                    )}
                    <span className="text-[#FFD700] font-black">
                      {billingCycle === 'monthly' ? '23 900 F/m' : '9 900 F/s'}
                    </span>
                    <span className="block text-[10px] font-['Poppins',sans-serif] font-normal normal-case text-white/65 mt-0.5">
                      {billingCycle === 'monthly' ? 'ou 9 900 F / sem' : 'ou 23 900 F / mois (-30%)'}
                    </span>
                  </th>
                </tr>
              </thead>

              {/* Body by Category */}
              <tbody className="divide-y divide-black/10">
                {comparisonSections.map((sec, secIdx) => (
                  <tr key={secIdx} className="contents">
                    {/* Category Header Row */}
                    <tr className="bg-slate-100 border-t-2 border-b border-black/10">
                      <td
                        colSpan={4}
                        className="py-3.5 px-6 font-bold text-xs tracking-wider uppercase text-[#0086C8] bg-slate-100 font-['DM_Sans',sans-serif]"
                      >
                        {sec.category}
                      </td>
                    </tr>

                    {/* Category Item Rows */}
                    {sec.rows.map((row, rowIdx) => (
                      <tr
                        key={rowIdx}
                        className="hover:bg-slate-50/80 transition-colors divide-x divide-black/10"
                      >
                        {/* Feature Name */}
                        <td className="py-4 px-6 text-xs sm:text-sm font-medium text-dark font-['Poppins',sans-serif]">
                          {row.name}
                        </td>

                        {/* Starter Value */}
                        <td className="py-4 px-6 text-center">
                          {renderCellContent(row.starter, false)}
                        </td>

                        {/* Business Value (Highlighted Column) */}
                        <td className="py-4 px-6 text-center bg-cyan/[0.04]">
                          {renderCellContent(row.business, true)}
                        </td>

                        {/* Premium Value */}
                        <td className="py-4 px-6 text-center">
                          {renderCellContent(row.premium, false)}
                        </td>
                      </tr>
                    ))}
                  </tr>
                ))}
              </tbody>

            </table>
          </div>

          {/* Légende / Pied de tableau */}
          <div className="p-6 border-t border-black/10 bg-slate-50 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 font-['Poppins',sans-serif]">
            <div className="flex items-center gap-6">
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 bg-cyan/20 text-[#0086C8] flex items-center justify-center font-bold">✓</span>
                <span>Inclus dans l’offre</span>
              </span>
              <span className="flex items-center gap-2">
                <span className="text-slate-400 font-bold text-base leading-none">—</span>
                <span>Non inclus</span>
              </span>
            </div>
            <span className="text-slate-500 italic text-[11px]">
              * Tarifs en FCFA TTC (au mois ou à la semaine), 0 % de commission sur vos ventes, sans engagement.
            </span>
          </div>

        </div>

        {/* ── 5. APPEL À L'ACTION ── */}
        <div className="flex flex-col md:flex-row items-stretch justify-center gap-4 mt-12 mb-8 max-w-4xl mx-auto">
          <Link
            to="/essai-gratuit-dem-pro"
            className="flex-1 px-6 py-5 bg-dark !text-white font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-3 hover:bg-cyan hover:!text-dark transition-colors text-center rounded-sm group"
          >
            <span>Demander mon essai gratuit business d’une semaine</span>
          </Link>
          <Link
            to={`/contact?subject=${encodeURIComponent("Demander un appel avec un agent")}&message=${encodeURIComponent("Bonjour, je souhaite réserver un appel avec un agent DEM pour paramétrer mon catalogue de vente en ligne.")}`}
            className="flex-1 px-6 py-5 border-2 border-dark text-dark font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-3 hover:bg-dark hover:!text-white transition-colors text-center rounded-sm group"
          >
            <span>Réserver un call avec un agent pour paramétrer mon catalogue</span>
          </Link>
        </div>



      </div>
    </section>
  );
}
