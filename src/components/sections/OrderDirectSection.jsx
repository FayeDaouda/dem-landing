import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, MapPin, Navigation, Banknote, Zap, ShieldCheck } from 'lucide-react';
import MiniTitleWithBar from '../atoms/MiniTitleWithBar.jsx';

gsap.registerPlugin(ScrollTrigger);

const PERKS = [
  { icon: MapPin, label: 'Choix sur la carte' },
  { icon: Zap, label: 'Tarif immédiat' },
  { icon: Navigation, label: 'Suivi GPS live' },
  { icon: Banknote, label: 'Espèces au coursier' },
  { icon: ShieldCheck, label: 'Sans compte' },
];

export default function OrderDirectSection() {
  const sectionRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // 1. Titre & texte : curtain reveal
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

      // 2. Pastilles avantages : pop stagger
      gsap.fromTo(
        '[data-od="perk"]',
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          ease: 'expo.out',
          stagger: 0.07,
          scrollTrigger: {
            trigger: '[data-od="perks-row"]',
            start: 'top 88%',
            once: true,
          },
        }
      );

      // 3. Bouton CTA : apparition + léger appel visuel sur la flèche
      gsap.fromTo(
        '[data-od="cta-wrap"]',
        { y: 28, opacity: 0, scale: 0.97 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.9,
          ease: 'expo.out',
          scrollTrigger: {
            trigger: '[data-od="cta-wrap"]',
            start: 'top 90%',
            once: true,
          },
        }
      );

      gsap.to('[data-od="cta-arrow"]', {
        x: 4,
        duration: 0.85,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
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
          {/* ── COLONNE GAUCHE : MESSAGE + PERKS + GROS CTA ── */}
          <div className="lg:col-span-7">
            <div className="overflow-hidden">
              <div data-od="reveal">
                <MiniTitleWithBar content="COMMANDE DIRECTE EN LIGNE depuis le site" />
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
                className="text-base md:text-lg text-slate-600 max-w-xl leading-relaxed font-['Poppins',sans-serif] m-0"
              >
                Envoyez un colis à Dakar en moins d’une minute : pas d’application à télécharger, pas de compte à créer.
              </p>
            </div>

            {/* Ligne de points forts minimaliste */}
            <div
              data-od="perks-row"
              className="mt-7 flex flex-wrap items-center gap-2.5"
            >
              {PERKS.map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  data-od="perk"
                  className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-50 border border-slate-200 text-xs font-bold text-[#021520]"
                >
                  <Icon size={14} className="text-[#0086C8] shrink-0" />
                  <span>{label}</span>
                </span>
              ))}
            </div>

            {/* CTA Principal très visible et interactif */}
            <div data-od="cta-wrap" className="mt-9">
              <Link
                to="/commander"
                className="group relative overflow-hidden w-full sm:w-auto sm:min-w-[420px] inline-flex items-center justify-between gap-6 px-7 sm:px-9 py-5 sm:py-6 bg-gradient-to-r from-[#021520] via-[#042a40] to-[#006091] hover:from-[#0086C8] hover:to-[#00B4F0] !text-white hover:!text-white border-2 border-[#00D2FF]/50 hover:border-[#00D2FF] shadow-[0_18px_40px_-10px_rgba(0,134,200,0.45)] hover:shadow-[0_24px_48px_-10px_rgba(0,180,240,0.65)] transition-all duration-300 hover:-translate-y-1 active:translate-y-0"
              >
                {/* Reflet lumineux au survol */}
                <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent" />

                <div className="relative z-10 flex flex-col text-left">

                  <span className="text-lg sm:text-xl font-black uppercase tracking-wider leading-none">
                    Commander une course depuis le site
                  </span>
                </div>

                <span className="relative z-10 w-12 h-12 bg-[#00D2FF] group-hover:bg-white text-[#021520] flex items-center justify-center shrink-0 transition-all duration-300 group-hover:scale-105 shadow-md">
                  <ArrowRight
                    data-od="cta-arrow"
                    size={22}
                    strokeWidth={2.75}
                  />
                </span>
              </Link>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
