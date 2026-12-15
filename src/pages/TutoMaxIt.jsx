import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Smartphone, Search, MapPin, PackageCheck, Navigation, CheckCircle2, HelpCircle } from 'lucide-react';
import PageHeroSection from '../components/sections/PageHeroSection.jsx';
import MiniTitleWithBar from '../components/atoms/MiniTitleWithBar.jsx';
import SectionHeading from '../components/atoms/SectionHeading.jsx';
import ContactCTA from '../components/sections/ContactCTA.jsx';
import maxItLogo from '../assets/img/logoPartenaires/maxIt.png';

const MAX_IT_STEPS = [
  {
    num: '01',
    tag: 'Étape 1',
    title: "Ouvrez l'application Max it",
    desc: "Lancez l'application Max it d'Orange sur votre smartphone (Android ou iOS) et connectez-vous à votre compte habituel.",
    icon: Smartphone,
  },
  {
    num: '02',
    tag: 'Étape 2',
    title: 'Recherchez DEM dans les services',
    desc: "Depuis l'écran d'accueil de Max it, ouvrez l'espace Services / Mini-apps partenaires et sélectionnez DEM Livraison.",
    icon: Search,
  },
  {
    num: '03',
    tag: 'Étape 3',
    title: 'Indiquez le départ et la destination',
    desc: "Saisissez l'adresse de collecte et l'adresse de livraison à Dakar, ou utilisez la géolocalisation pour placer directement votre repère.",
    icon: MapPin,
  },
  {
    num: '04',
    tag: 'Étape 4',
    title: 'Renseignez les contacts & la formule',
    desc: "Ajoutez les coordonnées de l'expéditeur et du destinataire, précisez le type de colis, puis choisissez la formule Simple ou Express.",
    icon: PackageCheck,
  },
  {
    num: '05',
    tag: 'Étape 5',
    title: 'Validez et suivez en temps réel',
    desc: "Confirmez votre commande : un coursier DEM proche est immédiatement assigné et vous suivez l'avancement de la livraison en direct.",
    icon: Navigation,
    isHighlight: true,
  },
];

const BENEFITS = [
  "Aucune nouvelle application à télécharger si vous utilisez déjà Max it",
  "Accès direct au réseau de coursiers DEM partout à Dakar",
  "Tarif transparent affiché avant validation de la course",
  "Suivi en temps réel du coursier jusqu'à la remise du colis",
];

export default function TutoMaxIt() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="w-full bg-white text-[#021520] min-h-screen font-['DM_Sans',sans-serif] selection:bg-[#00D2FF] selection:text-[#021520]">

      {/* ── 1. HERO SECTION ── */}
      <PageHeroSection
        contentMiniBar="TUTORIEL · DEM SUR MAX IT D'ORANGE"
        firstTitle="Commandez une course DEM"
        secondTitle="directement depuis Max it."
        watermark="MAX IT"
      />

      {/* ── 2. BANDEAU PARTENARIAT MAX IT × DEM ── */}
      <section className="py-12 lg:py-16 px-6 lg:px-16 border-b border-black/10 bg-white">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white border border-black/15 p-2 flex items-center justify-center shrink-0">
              <img
                src={maxItLogo}
                alt="Logo Max it d'Orange"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#0086C8] block mb-1">
                GUIDE PAS À PAS · 2 MINUTES
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold uppercase text-[#021520] m-0">
                DEM est intégré dans votre application Max it
              </h2>
              <p className="text-sm text-slate-600 font-['Poppins',sans-serif] mt-1 m-0 max-w-2xl">
                Retrouvez toute la rapidité de livraison DEM sans quitter votre quotidien numérique sur Max it d&apos;Orange.
              </p>
            </div>
          </div>

          <Link
            to="/actualites"
            className="inline-flex items-center gap-2 px-4 py-2.5 border border-black/15 bg-slate-50 hover:bg-[#021520] text-[#021520] hover:!text-white text-xs font-extrabold uppercase tracking-wider transition-colors self-start md:self-center shrink-0"
          >
            <ArrowLeft size={14} />
            <span>Retour aux actualités</span>
          </Link>
        </div>
      </section>

      {/* ── 3. LES 5 ÉTAPES DU TUTORIEL ── */}
      <section className="py-20 lg:py-28 px-6 lg:px-16 border-b border-black/10 bg-slate-50">
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-14">
            <MiniTitleWithBar content="COMMENT ÇA MARCHE ?" />
            <SectionHeading
              align="left"
              title="COMMANDER SUR DEM VIA "
              highlight="MAX IT EN 5 ÉTAPES"
              subtitle="Simple, rapide et sans détour"
              titleColor="text-dark"
              highlightColor="var(--color-cyan-2, #0086C8)"
              scriptColor="text-cyan-2"
              titleSize="text-3xl md:text-5xl lg:text-6xl"
              className="mt-4"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {MAX_IT_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className={`p-7 sm:p-8 border flex flex-col justify-between transition-colors relative ${
                    step.isHighlight
                      ? 'bg-[#021520] text-white border-[#00D2FF]/40 md:col-span-2 lg:col-span-2'
                      : 'bg-white text-[#021520] border-black/10 hover:border-[#0086C8]/40'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-6">
                      <div
                        className={`w-11 h-11 flex items-center justify-center border ${
                          step.isHighlight
                            ? 'bg-cyan/15 border-cyan/40 text-cyan'
                            : 'bg-cyan/15 border-cyan/30 text-[#0086C8]'
                        }`}
                      >
                        <Icon size={20} />
                      </div>
                      <span
                        className={`text-xs font-mono font-black uppercase tracking-widest px-2.5 py-1 border ${
                          step.isHighlight
                            ? 'bg-cyan text-[#021520] border-cyan'
                            : 'bg-slate-100 text-slate-600 border-black/10'
                        }`}
                      >
                        {step.tag}
                      </span>
                    </div>

                    <h3
                      className={`text-lg sm:text-xl font-extrabold uppercase mb-3 leading-snug ${
                        step.isHighlight ? 'text-white' : 'text-[#021520]'
                      }`}
                    >
                      {step.title}
                    </h3>
                    <p
                      className={`text-sm leading-relaxed font-['Poppins',sans-serif] m-0 ${
                        step.isHighlight ? 'text-white/80' : 'text-slate-600'
                      }`}
                    >
                      {step.desc}
                    </p>
                  </div>

                  <div
                    className={`mt-6 pt-4 border-t text-[11px] font-mono font-bold uppercase tracking-widest ${
                      step.isHighlight
                        ? 'border-white/15 text-cyan'
                        : 'border-black/10 text-slate-400'
                    }`}
                  >
                    /{step.num} · MAX IT × DEM
                  </div>
                </div>
              );
            })}
          </div>

          {/* Avantages clés */}
          <div className="mt-12 bg-white border border-black/10 p-7 sm:p-10">
            <h3 className="text-base sm:text-lg font-extrabold uppercase text-[#021520] mb-5">
              Pourquoi passer par Max it ?
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {BENEFITS.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3 p-4 bg-slate-50 border border-black/10">
                  <CheckCircle2 size={18} className="text-[#0086C8] shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm font-medium text-slate-700 font-['Poppins',sans-serif] leading-snug">
                    {item}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-6 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-600 font-['Poppins',sans-serif]">
                <HelpCircle size={17} className="text-[#0086C8] shrink-0" />
                <span>Vous préférez commander directement depuis le navigateur ?</span>
              </div>
              <Link
                to="/commander"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#021520] hover:bg-[#0086C8] !text-white text-xs font-extrabold uppercase tracking-wider transition-colors"
              >
                <span>Commander sur le site</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. CONTACT CTA ── */}
      <ContactCTA
        theme="cyan-deep"
        watermark="AIDE"
        subtitle="Besoin d'aide ?"
        title="Une question sur DEM"
        highlight="dans Max it ?"
        description="Notre équipe support basée à Dakar est disponible 7j/7 pour vous accompagner dans vos commandes sur Max it ou sur l'application DEM."
        primaryBtnText="Contacter le support"
        primaryBtnLink="/contact"
        primaryBtnIcon="arrow"
      />
    </div>
  );
}
