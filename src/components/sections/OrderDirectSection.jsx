import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, MapPin, Navigation, Clock, Banknote, Zap, ShieldCheck } from 'lucide-react';
import MiniTitleWithBar from '../atoms/MiniTitleWithBar.jsx';

gsap.registerPlugin(ScrollTrigger);

const STEPS = [
  {
    num: '01',
    icon: MapPin,
    title: 'Départ & destination',
    desc: 'Tapez un quartier de Dakar ou placez votre repère directement sur la carte.',
  },
  {
    num: '02',
    icon: Zap,
    title: 'Prix affiché à l’avance',
    desc: 'Standard ou Express : le tarif exact est calculé avant de confirmer.',
  },
  {
    num: '03',
    icon: Navigation,
    title: 'Suivi GPS en direct',
    desc: 'Un coursier DEM récupère votre colis et vous partagez le lien de suivi.',
  },
];

export default function OrderDirectSection() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // 1. Titre principal : curtain reveal par ligne
      gsap.fromTo(
        '[data-od="reveal"]',
        { yPercent: 105, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration: 1.05,
          ease: 'expo.out',
          stagger: 0.1,
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            once: true,
          },
        }
      );

      // 2. Étapes : curtain stagger
      gsap.fromTo(
        '[data-od="step"]',
        { y: 45, opacity: 0, clipPath: 'inset(100% 0 0 0)' },
        {
          y: 0,
          opacity: 1,
          clipPath: 'inset(0% 0 0 0)',
          duration: 0.9,
          ease: 'expo.out',
          stagger: 0.14,
          scrollTrigger: {
            trigger: '[data-od="steps-grid"]',
            start: 'top 85%',
            once: true,
          },
        }
      );

      // 3. Carte visuelle droite : slide + scale
      gsap.fromTo(
        '[data-od="visual-card"]',
        { x: 50, opacity: 0, scale: 0.96 },
        {
          x: 0,
          opacity: 1,
          scale: 1,
          duration: 1.15,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: '[data-od="visual-card"]',
            start: 'top 82%',
            once: true,
          },
        }
      );

      // 4. Tracé SVG de la route Dakar (draw effect)
      const routePath = sectionRef.current.querySelector('[data-od="route-path"]');
      if (routePath) {
        const len = routePath.getTotalLength();
        gsap.set(routePath, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(routePath, {
          strokeDashoffset: 0,
          duration: 1.8,
          ease: 'power2.inOut',
          scrollTrigger: {
            trigger: '[data-od="visual-card"]',
            start: 'top 80%',
            once: true,
          },
        });
      }

      // 5. Compteur animé du prix estimé (0 -> 1 500 FCFA)
      const priceEl = sectionRef.current.querySelector('[data-od="price-counter"]');
      if (priceEl) {
        const counter = { val: 0 };
        gsap.to(counter, {
          val: 1500,
          duration: 1.6,
          ease: 'power2.out',
          onUpdate: () => {
            priceEl.textContent = Math.round(counter.val).toLocaleString('fr-FR');
          },
          scrollTrigger: {
            trigger: '[data-od="visual-card"]',
            start: 'top 82%',
            once: true,
          },
        });
      }

      // 6. Flottement continu du badge statut coursier
      gsap.to('[data-od="float-badge"]', {
        y: -7,
        duration: 2.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      // 7. Pulsation radar sur les repères carte
      gsap.to('[data-od="radar-ring"]', {
        scale: 2.1,
        opacity: 0,
        duration: 1.8,
        repeat: -1,
        ease: 'power2.out',
        stagger: 0.6,
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="commander-direct"
      className="relative w-full py-20 lg:py-28 px-6 lg:px-16 bg-white text-[#021520] border-b border-black/10 overflow-hidden font-['DM_Sans',sans-serif]"
    >


      <div className="relative max-w-[1400px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* ── COLONNE GAUCHE : MESSAGE + ÉTAPES + CTA ── */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden">
              <div data-od="reveal">
                <MiniTitleWithBar content="COMMANDE DIRECTE EN LIGNE" />
              </div>
            </div>

            <div className="mt-4 overflow-hidden">
              <h2
                data-od="reveal"
                className="font-extrabold text-3xl sm:text-5xl lg:text-[54px] leading-[1.05] tracking-tight text-[#021520]"
              >
                Commandez une course{' '}
                <span className="text-[#0086C8]">directement ici</span>, sans inscription.
              </h2>
            </div>

            <div className="mt-5 overflow-hidden">
              <p
                data-od="reveal"
                className="text-base md:text-lg text-slate-600 max-w-2xl leading-relaxed font-['Poppins',sans-serif] m-0"
              >
                Besoin d’envoyer un colis, un pli ou une commande à Dakar tout de suite ? Lancez votre livraison depuis le site en moins d’une minute : pas d’application à télécharger, pas de compte à créer.
              </p>
            </div>

            {/* 3 étapes */}
            <div
              data-od="steps-grid"
              className="mt-9 grid grid-cols-1 sm:grid-cols-3 border border-black/10 divide-y sm:divide-y-0 sm:divide-x divide-black/10 bg-slate-50/70"
            >
              {STEPS.map((step) => {
                const Icon = step.icon;
                return (
                  <div key={step.num} data-od="step" className="p-5 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold tracking-widest text-[#0086C8]">
                        {step.num}
                      </span>
                      <Icon size={17} className="text-[#021520]" />
                    </div>
                    <h3 className="text-sm font-extrabold uppercase tracking-tight text-[#021520] m-0">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed font-['Poppins',sans-serif] m-0">
                      {step.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* CTA + garanties */}
            <div className="mt-9 flex flex-col sm:flex-row sm:items-center gap-5">
              <Link
                to="/commander"
                className="group inline-flex items-center justify-center gap-3 px-8 py-4 bg-[#021520] hover:bg-[#0086C8] !text-white hover:!text-white font-extrabold text-xs sm:text-sm uppercase tracking-widest transition-all duration-300 shadow-lg"
              >
                <span>Commander une course</span>
                <ArrowRight
                  size={17}
                  className="transition-transform duration-300 group-hover:translate-x-1.5"
                />
              </Link>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 font-['Poppins',sans-serif]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#021520]">
                  <Banknote size={15} className="text-[#0086C8]" />
                  Paiement espèces au coursier
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#021520]">
                  <ShieldCheck size={15} className="text-[#0086C8]" />
                  Sans compte requis
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
