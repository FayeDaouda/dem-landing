import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import MiniTitleWithBar from '../atoms/MiniTitleWithBar.jsx';
import maxItLogo from '../../assets/img/logoPartenaires/maxIt.png';
import {
  Smartphone,
  Globe,
  Award,
  Code2,
  Briefcase,
  Bike,
  Store,
  MapPin,
  Flame,
  ArrowRight
} from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

const NOUVEAUTES = [
  {
    num: '01',
    title: 'DEM EST MAINTENANT SUR MAX IT',
    desc: "Retrouvez DEM directement depuis l'application Max it d'Orange pour commander vos courses en un geste, au cœur de votre quotidien numérique.",
    icon: Smartphone,
    logo: maxItLogo,
    logoAlt: "Logo Max it d'Orange",
    cta: {
      label: 'Comment ça marche',
      to: '/max-it',
      className: 'bg-[#FF7900] hover:bg-[#E06800] !text-white hover:!text-white',
    },
  },
  {
    num: '02',
    title: 'COMMANDEZ DIRECTEMENT DEPUIS LE SITE',
    desc: "Plus besoin de télécharger l'application ni de créer un compte : choisissez votre départ et votre destination sur la carte et lancez votre course en ligne depuis le site web.",
    icon: Globe,
    cta: {
      label: 'Commander une course',
      to: '/commander',
    },
  },
  {
    num: '03',
    title: 'API DEM PRO',
    desc: "Connectez directement votre site e-commerce ou votre application à la flotte DEM : création de courses automatique, tarif en direct et suivi temps réel (inclus en DEM Pro Premium).",
    icon: Code2,
    cta: {
      label: 'Découvrir DEM Pro',
      to: '/dem-pro#tarifs',
    },
  },
  {
    num: '04',
    title: 'DEM PRO : FORMULES MENSUELLES & 0 % COMMISSION',
    desc: "Des formules mensuelles désormais disponibles (en plus de l'hebdomadaire), toujours avec 0 % de commission sur chacune de vos ventes.",
    icon: Briefcase,
  },
  {
    num: '05',
    title: "LA FLOTTE DEM S'EST AGRANDIE",
    desc: "Une flotte renforcée avec 15 motos internes et plus de 100 coursiers indépendants en externe pour des prises en charge encore plus rapides.",
    icon: Bike,
  },
];

const A_VENIR = [
  {
    num: '01',
    tag: '0 % COMMISSION',
    title: 'DEM MARKET',
    desc: "La vitrine locale des commerçants de Dakar intégrée à DEM : commandez au vrai prix boutique, livré par DEM, avec 0 % de commission sur les ventes.",
    icon: Store,
  },
  {
    num: '02',
    tag: 'BANLIEUE',
    title: 'EXTENSION DE LA ZONE DE PRISE EN CHARGE',
    desc: "Nous élargissons notre zone de couverture pour être présents dans toute la banlieue dakaroise (Pikine, Guédiawaye, Keur Massar, Rufisque…) avec la même exigence de rapidité.",
    icon: MapPin,
  },
  {
    num: '03',
    tag: 'ÉLECTRIQUE & PLATS',
    title: 'AGRANDISSEMENT DE LA FLOTTE ÉLECTRIQUE & SACS ISOTHERMES',
    desc: "Arrivée de nouvelles motos électriques et équipement en sacs isothermes dédiés pour livrer vos plats chauds et produits frais à la bonne température.",
    icon: Flame,
  },
  {
    num: '04',
    tag: 'COMMUNAUTÉ',
    title: 'AMBASSADEURS DEM',
    desc: "Lancement prochain du programme Ambassadeurs DEM : une communauté engagée qui fait découvrir la livraison express DEM partout à Dakar.",
    icon: Award,
  },
];

export default function NouveautesVsAvenirSection() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // ── Heading split curtain ──
      const headings = sectionRef.current.querySelectorAll('[data-na="heading"]');
      headings.forEach((heading) => {
        const words = heading.textContent.trim().split(/\s+/);
        heading.innerHTML = words
          .map(
            (w) =>
              `<span style="display:inline-block;overflow:hidden;vertical-align:bottom;">` +
              `<span style="display:inline-block;" class="na-word">${w}</span>` +
              `</span>`
          )
          .join(' ');
        gsap.fromTo(
          heading.querySelectorAll('.na-word'),
          { yPercent: 110 },
          {
            yPercent: 0,
            duration: 1.05,
            ease: 'expo.out',
            stagger: 0.045,
            scrollTrigger: { trigger: heading, start: 'top 88%', once: true },
          }
        );
      });

      // ── Headers des 2 colonnes ──
      gsap.fromTo(
        '[data-na="col-header"]',
        { y: 36, opacity: 0, clipPath: 'inset(100% 0 0 0)' },
        {
          y: 0,
          opacity: 1,
          clipPath: 'inset(0% 0 0 0)',
          duration: 0.95,
          ease: 'expo.out',
          stagger: 0.14,
          scrollTrigger: { trigger: '[data-na="board"]', start: 'top 84%', once: true },
        }
      );

      // ── Items colonne gauche (Nouveautés) ──
      gsap.fromTo(
        '[data-na="left-item"]',
        { x: -40, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.8,
          ease: 'expo.out',
          stagger: 0.09,
          scrollTrigger: { trigger: '[data-na="board"]', start: 'top 80%', once: true },
        }
      );

      // ── Items colonne droite (À venir) ──
      gsap.fromTo(
        '[data-na="right-item"]',
        { x: 40, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.8,
          ease: 'expo.out',
          stagger: 0.12,
          scrollTrigger: { trigger: '[data-na="board"]', start: 'top 80%', once: true },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="bloc-nouveautes"
      className="py-20 lg:py-28 px-6 lg:px-16 border-b border-black/10 bg-white font-['DM_Sans',sans-serif] scroll-mt-14"
    >
      <div className="max-w-[1400px] mx-auto">
        {/* En-tête de section */}
        <div className="mb-14">
          <MiniTitleWithBar content="1 · NOUVEAUTÉS & À VENIR" />

          <div className="mt-4 overflow-hidden">
            <h2
              data-na="heading"
              className="font-extrabold text-3xl md:text-5xl lg:text-6xl font-['DM_Sans',sans-serif] text-dark leading-[1.05] tracking-tight"
            >
              NOUVEAUTÉS DEM,
            </h2>
            <h2
              data-na="heading"
              className="font-extrabold text-3xl md:text-5xl lg:text-6xl font-['DM_Sans',sans-serif] text-[#0086C8] leading-[1.05] tracking-tight"
            >
              ET CE QUI ARRIVE BIENTÔT.
            </h2>
          </div>

          <p className="mt-5 text-base md:text-lg text-slate-600 max-w-3xl leading-relaxed font-['Poppins',sans-serif]">
            Tout ce qui est déjà disponible aujourd'hui sur DEM, et les prochaines étapes en préparation pour aller encore plus loin à Dakar et en banlieue.
          </p>
        </div>

        {/* Tableau 2 colonnes : Nouveautés || À venir */}
        <div
          data-na="board"
          className="border border-black/10 bg-white overflow-hidden shadow-sm"
        >
          {/* En-tête partagé desktop (garantit un alignement parfait des 2 colonnes) */}
          <div className="hidden lg:grid lg:grid-cols-2 border-b border-black/10 divide-x divide-black/10">
            <div data-na="col-header" className="p-8 lg:p-10 bg-cyan/10">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#0086C8] font-['DM_Sans',sans-serif] px-2 py-0.5 bg-cyan/20 border border-cyan/30">
                  NOUVEAUTÉS
                </span>
              </div>
              <h3 className="text-2xl lg:text-3xl font-bold uppercase text-dark font-['DM_Sans',sans-serif] mb-2">
                DÉJÀ DISPONIBLE SUR DEM
              </h3>
              <p className="text-sm text-slate-700 font-['Poppins',sans-serif] m-0 font-medium">
                Les dernières évolutions déployées pour les particuliers, les commerçants et notre flotte.
              </p>
            </div>

            <div data-na="col-header" className="p-8 lg:p-10 bg-slate-100/70">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#021520] font-['DM_Sans',sans-serif] px-2 py-0.5 bg-slate-200 border border-slate-300">
                  À VENIR
                </span>
              </div>
              <h3 className="text-2xl lg:text-3xl font-bold uppercase text-dark font-['DM_Sans',sans-serif] mb-2">
                PROCHAINEMENT SUR DEM
              </h3>
              <p className="text-sm text-slate-600 font-['Poppins',sans-serif] m-0">
                Les prochains services et extensions en cours de déploiement dans l'écosystème DEM.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-black/10">
          {/* ── COLONNE GAUCHE : NOUVEAUTÉS (BLEU / CYAN) ── */}
          <div className="flex flex-col bg-cyan/[0.02]">
            <div className="lg:hidden p-8 bg-cyan/10 border-b border-black/10">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#0086C8] font-['DM_Sans',sans-serif] px-2 py-0.5 bg-cyan/20 border border-cyan/30">
                  NOUVEAUTÉS · DISPONIBLE
                </span>
              </div>
              <h3 className="text-2xl font-bold uppercase text-dark font-['DM_Sans',sans-serif] mb-2">
                DÉJÀ DISPONIBLE SUR DEM
              </h3>
              <p className="text-sm text-slate-700 font-['Poppins',sans-serif] m-0 font-medium">
                Les dernières évolutions déployées pour les particuliers, les commerçants et notre flotte.
              </p>
            </div>

            <div className="divide-y divide-black/10 flex-1">
              {NOUVEAUTES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.num}
                    data-na="left-item"
                    className="p-6 sm:p-8 lg:p-9 flex items-start gap-4 sm:gap-5 hover:bg-cyan/[0.05] transition-colors relative"
                  >
                    <span className="absolute top-4 right-4 text-[11px] font-mono font-bold text-[#0086C8]/40 select-none">
                      {item.num}
                    </span>
                    {item.logo ? (
                      <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-none bg-white flex items-center justify-center shrink-0 border border-black/15 p-1 overflow-hidden">
                        <img
                          src={item.logo}
                          alt={item.logoAlt || item.title}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-none bg-cyan/20 text-[#0086C8] flex items-center justify-center shrink-0 border border-cyan/30">
                        <Icon size={20} />
                      </div>
                    )}
                    <div className="flex-1 pr-6">
                      <h4 className="text-base sm:text-lg font-bold uppercase text-dark mb-2 font-['DM_Sans',sans-serif] leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-['Poppins',sans-serif] m-0">
                        {item.desc}
                      </p>
                      {item.cta && (
                        <Link
                          to={item.cta.to}
                          className={`mt-4 inline-flex items-center gap-2 px-4 py-2 text-[11px] font-extrabold uppercase tracking-wider transition-colors ${
                            item.cta.className ||
                            'bg-[#021520] hover:bg-[#0086C8] !text-white hover:!text-white'
                          }`}
                        >
                          <span>{item.cta.label}</span>
                          <ArrowRight size={13} />
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── COLONNE DROITE : À VENIR (GRIS) ── */}
          <div id="bloc-bientot" className="flex flex-col bg-white scroll-mt-14">
            <div className="lg:hidden p-8 bg-slate-100/70 border-b border-black/10">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#021520] font-['DM_Sans',sans-serif] px-2 py-0.5 bg-slate-200 border border-slate-300">
                  À VENIR · COMING SOON
                </span>
              </div>
              <h3 className="text-2xl font-bold uppercase text-dark font-['DM_Sans',sans-serif] mb-2">
                PROCHAINEMENT SUR DEM
              </h3>
              <p className="text-sm text-slate-600 font-['Poppins',sans-serif] m-0">
                Les prochains services et extensions en cours de déploiement dans l'écosystème DEM.
              </p>
            </div>

            <div className="divide-y divide-black/10 flex-1">
              {A_VENIR.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.num}
                    data-na="right-item"
                    className="p-6 sm:p-8 lg:p-9 flex items-start gap-4 sm:gap-5 hover:bg-slate-50/70 transition-colors relative"
                  >
                    <span className="absolute top-4 right-4 text-[11px] font-mono font-bold text-slate-300 select-none">
                      {item.num}
                    </span>
                    <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-none bg-slate-100 text-[#021520] flex items-center justify-center shrink-0 border border-slate-200">
                      <Icon size={20} />
                    </div>
                    <div className="flex-1 pr-6">
                      <span className="inline-block mb-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500">
                        {item.tag}
                      </span>
                      <h4 className="text-base sm:text-lg font-bold uppercase text-dark mb-2 font-['DM_Sans',sans-serif] leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-['Poppins',sans-serif] m-0">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          </div>
        </div>
      </div>
    </section>
  );
}
