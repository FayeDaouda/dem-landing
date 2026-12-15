import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowLeft, Smartphone, MapPin, CreditCard, Bike, Navigation, CheckCircle2, HelpCircle, PackageCheck } from 'lucide-react';
import PageHeroSection from '../components/sections/PageHeroSection.jsx';
import MiniTitleWithBar from '../components/atoms/MiniTitleWithBar.jsx';
import SectionHeading from '../components/atoms/SectionHeading.jsx';
import ContactCTA from '../components/sections/ContactCTA.jsx';
import maxItLogo from '../assets/img/logoPartenaires/maxIt.png';
import vidTutoMaxIt from '../assets/vidTutoMaxIt.mp4';

const MAX_IT_STEPS = [
  {
    num: '01',
    tag: 'Étape 1',
    title: 'Ouvrez DEM dans Max it',
    desc: "Votre compte Orange est déjà connecté : aucune inscription requise. Choisissez votre langue (Français ou Wolof) et lancez votre course directement depuis Max it.",
    icon: Smartphone,
  },
  {
    num: '02',
    tag: 'Étape 2',
    title: 'Indiquez où va le colis',
    desc: "Tapez l'adresse, placez le repère sur la carte ou envoyez un SMS au destinataire pour qu'il partage sa position en un geste. Ajoutez un repère écrit ou vocal.",
    icon: MapPin,
  },
  {
    num: '03',
    tag: 'Étape 3',
    title: 'Payez avec Orange Money',
    desc: "Prix garanti, affiché avant de payer : il ne bouge plus. Précisez le destinataire et le type de colis, puis validez le paiement sécurisé via Orange Money.",
    icon: CreditCard,
  },
  {
    num: '04',
    tag: 'Étape 4',
    title: 'Un coursier accepte',
    desc: "Les coursiers DEM proches reçoivent votre course (acceptée en général en moins de 2 min). Annulation gratuite avec remboursement automatique tant qu'aucun coursier n'a accepté.",
    icon: Bike,
  },
  {
    num: '05',
    tag: 'Étape 5',
    title: 'Suivez la moto en direct',
    desc: "Suivez l'avancée du coursier en temps réel sur la carte et partagez le suivi. Ne communiquez le code de livraison au coursier qu'au moment de la remise.",
    icon: Navigation,
  },
  {
    num: '06',
    tag: 'Étape 6',
    title: 'Colis livré !',
    desc: "Recevez la photo de remise avec code validé, notez votre coursier et envoyez un pourboire (100 % reversé au coursier) directement via Orange Money.",
    icon: PackageCheck,
    isHighlight: true,
  },
];

const BENEFITS = [
  "Aucune inscription : votre compte Orange Max it est déjà connecté (Français ou Wolof)",
  "Prix garanti avant paiement et règlement sécurisé directement par Orange Money",
  "Demande de position par SMS au destinataire + repère écrit ou vocal",
  "Suivi moto en direct, code de remise sécurisé et photo de preuve à la livraison",
];

export default function TutoMaxIt() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="w-full bg-white text-[#021520] min-h-screen font-['DM_Sans',sans-serif] selection:bg-[#00D2FF] selection:text-[#021520]">

      {/* ── 1. HERO SECTION + VIDÉO TUTORIEL ── */}
      <PageHeroSection
        contentMiniBar="TUTORIEL · DEM SUR MAX IT D'ORANGE"
        firstTitle="Commandez sur DEM depuis Max it."
        secondTitle="Regardez cette démo vidéo pour lancer votre livraison à Dakar en quelques secondes, sans quitter Max it."
        watermark="MAX IT"
        
        rightContent={
          <div className="flex justify-center lg:justify-end">
            <div className="w-full max-w-[290px] sm:max-w-[360px] lg:max-w-[420px] bg-[#021520] border border-[#FF7900]/40 border-t-[3px] border-t-[#FF7900] p-1.5 shadow-2xl">
              <div className="overflow-hidden bg-black">
                <video
                  src={vidTutoMaxIt}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full max-h-[70vh] sm:max-h-[580px] lg:max-h-[640px] object-contain mx-auto block"
                >
                  Votre navigateur ne prend pas en charge la lecture vidéo.
                </video>
              </div>
            </div>
          </div>
        }
      />

      {/* ── 2. BANDEAU PARTENARIAT MAX IT × DEM ── */}
      <section className="py-10 sm:py-12 lg:py-16 px-5 sm:px-8 lg:px-16 border-b border-[#FF7900]/20 bg-gradient-to-r from-[#FF7900]/[0.05] via-white to-white">
        <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
            <div className="w-14 h-14 sm:w-20 sm:h-20 bg-white border-2 border-[#FF7900]/45 p-2 flex items-center justify-center shrink-0">
              <img
                src={maxItLogo}
                alt="Logo Max it d'Orange"
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#FF7900] block mb-1">
                GUIDE PAS À PAS · ORANGE MAX IT × DEM
              </span>
              <h2 className="text-lg sm:text-2xl font-extrabold uppercase text-[#021520] m-0 leading-snug">
                DEM est intégré dans votre application Max it
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-['Poppins',sans-serif] mt-1 m-0 max-w-2xl">
                Retrouvez toute la rapidité de livraison DEM sans quitter votre quotidien numérique sur Max it d&apos;Orange.
              </p>
            </div>
          </div>

          <Link
            to="/actualites"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-black/15 bg-slate-50 hover:bg-[#021520] text-[#021520] hover:!text-white text-xs font-extrabold uppercase tracking-wider transition-colors w-full sm:w-auto self-start md:self-center shrink-0"
          >
            <ArrowLeft size={14} />
            <span>Retour aux actualités</span>
          </Link>
        </div>
      </section>

      {/* ── 3. LES 6 ÉTAPES DU TUTORIEL ── */}
      <section className="py-14 sm:py-20 lg:py-28 px-5 sm:px-8 lg:px-16 border-b border-black/10 bg-slate-50">
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-10 sm:mb-14">
            <MiniTitleWithBar content="COMMENT ÇA MARCHE ?" />
            <SectionHeading
              align="left"
              title="COMMANDER SUR DEM VIA "
              highlight="MAX IT EN 6 ÉTAPES"
              subtitle="Simple, rapide et sans inscription"
              titleColor="text-dark"
              highlightColor="#FF7900"
              scriptColor="text-[#FF7900]"
              titleSize="text-2xl sm:text-3xl md:text-5xl lg:text-6xl"
              className="mt-4"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {MAX_IT_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className={`p-5 sm:p-7 lg:p-8 border flex flex-col justify-between transition-colors relative ${
                    step.isHighlight
                      ? 'bg-[#021520] text-white border-[#FF7900]/50 border-t-[3px] border-t-[#FF7900]'
                      : 'bg-white text-[#021520] border-black/10 hover:border-[#FF7900]/50'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-6">
                      <div
                        className={`w-11 h-11 flex items-center justify-center border ${
                          step.isHighlight
                            ? 'bg-[#FF7900]/15 border-[#FF7900]/50 text-[#FF7900]'
                            : 'bg-[#FF7900]/10 border-[#FF7900]/30 text-[#FF7900]'
                        }`}
                      >
                        <Icon size={20} />
                      </div>
                      <span
                        className={`text-xs font-mono font-black uppercase tracking-widest px-2.5 py-1 border ${
                          step.isHighlight
                            ? 'bg-[#FF7900] text-white border-[#FF7900]'
                            : 'bg-[#FF7900]/[0.08] text-[#D96500] border-[#FF7900]/25'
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
          <div className="mt-8 sm:mt-12 bg-white border border-black/10 border-l-4 border-l-[#FF7900] p-5 sm:p-8 lg:p-10">
            <h3 className="text-base sm:text-lg font-extrabold uppercase text-[#021520] mb-4 sm:mb-5">
              Pourquoi passer par <span className="text-[#FF7900]">Max it</span> ?
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {BENEFITS.map((item, idx) => (
                <div key={idx} className="flex items-start gap-3 p-3.5 sm:p-4 bg-[#FF7900]/[0.04] border border-[#FF7900]/20">
                  <CheckCircle2 size={18} className="text-[#FF7900] shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm font-medium text-slate-700 font-['Poppins',sans-serif] leading-snug">
                    {item}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-slate-600 font-['Poppins',sans-serif]">
                <HelpCircle size={17} className="text-[#FF7900] shrink-0 mt-0.5 sm:mt-0" />
                <span>Vous préférez commander directement depuis le navigateur ?</span>
              </div>
              <Link
                to="/commander"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#FF7900] hover:bg-[#021520] !text-white hover:!text-white text-xs font-extrabold uppercase tracking-wider transition-colors w-full sm:w-auto shrink-0"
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
