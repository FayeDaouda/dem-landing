import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Code2 } from 'lucide-react';
import SectionHeading from '../components/atoms/SectionHeading.jsx';
import PageHeroSection from '../components/sections/PageHeroSection.jsx';
import DemProInterfaceGallery from '../components/sections/DemProInterfaceGallery.jsx';
import AvantagesDemProSection from '../components/sections/AvantagesDemProSection.jsx';
import TerrainVsDemSection from '../components/sections/TerrainVsDemSection.jsx';
import PricingDemPro from '../components/sections/PricingDemPro.jsx';
import DownloadAppCTA from '../components/sections/DownloadAppCTA.jsx';
import ContactCTA from '../components/sections/ContactCTA.jsx';

export default function DemPro() {
  const [selectedPlan, setSelectedPlan] = useState('business');

  return (
    <div className="w-full bg-white text-dark min-h-screen font-['DM_Sans',sans-serif] selection:bg-cyan selection:text-dark">
      
      {/* ── 1. HERO SECTION (PHRASE F RETENUE) + CARTE OFFRE API ── */}
      <PageHeroSection
        contentMiniBar="DEM PRO · LA SOLUTION DES VRAIS PROS"
        firstTitle="Organisez mieux, vendez plus."
        secondTitle="Avec DEM Pro, vous gérez vos ventes et vos livraisons au même endroit. Moins de temps perdu, des clients mieux servis, et une image à la hauteur de votre marque."
        watermark="DEM PRO"
        buttonText={"Voir nos formules"}
        buttonLink={"/dem-pro#tarifs"}
        secondaryButtonText={"Accéder à l'espace DEM Pro"}
        secondaryButtonHref={"https://pro.dem.sn"}
        rightContent={
          <div className="relative bg-[#021520] text-white border border-cyan/30 p-8 sm:p-10 shadow-2xl">
            <span className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[#00D2FF]" />
            <span className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[#00D2FF]" />
            <span className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[#00D2FF]" />
            <span className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[#00D2FF]" />

            <SectionHeading
              align="left"
              titleTag="h3"
              subtitle="Nouveauté · API DEM"
              title="Connectez l'API DEM directement à"
              highlight="votre site."
              titleColor="text-white"
              highlightClassName="text-[#00D2FF]"
              scriptColor="text-[#00D2FF]"
              titleSize="text-2xl sm:text-3xl leading-[1.1]"
              subtitleSize="text-xl sm:text-2xl"
              className="mb-5"
            />

            <p className="text-sm sm:text-base text-white/80 leading-relaxed font-['Poppins',sans-serif] m-0">
              Automatisez vos livraisons en reliant votre site e-commerce ou votre application à la flotte DEM. Inclus dans l&apos;offre <strong className="text-white">DEM Pro Premium</strong>, avec l&apos;accompagnement de notre équipe technique.
            </p>

            <div className="mt-6">
              <Link
                to="/api"
                className="inline-flex items-center gap-2.5 px-5 py-3 bg-[#00D2FF] hover:bg-white !text-[#021520] font-extrabold text-xs uppercase tracking-wider transition-colors"
              >
                <Code2 size={15} className="shrink-0" />
                <span>Récupérer mes accès API</span>
                <ArrowRight size={15} className="shrink-0" />
              </Link>
            </div>
          </div>
        }
      />

      {/* ── 1b. APERÇU DE L'APPLICATION DEM PRO (5 CAPTURES D'ÉCRAN) ── */}
      <DemProInterfaceGallery />

      {/* ── 2. CE QUE VOUS GAGNEZ AVEC DEM PRO (AVANTAGES DU COMPTE) ── */}
      <AvantagesDemProSection />


      {/* ── 4. LES OFFRES DEM PRO (STARTER / BUSINESS / PREMIUM) & TABLEAU COMPARATIF ── */}
      <PricingDemPro onSelectPlan={(plan) => setSelectedPlan(plan)} />

      {/* ── 3. COMPARATIF EN 2 COLONNES : PROBLÈMES TERRAIN VS SOLUTIONS DEM ── */}
      <TerrainVsDemSection />

      {/* ── 5. SECTION TÉLÉCHARGEMENT & ONBOARDING DEM PRO ── */}
      <DownloadAppCTA
        theme="white"
        watermark="DEM PRO"
        subtitle="N'attendez pas !"
        title="Rejoignez les marques qui"
        highlight="collaborent avec DEM."
        description="Téléchargez l’application DEM sur iOS ou Android, sélectionnez le profil « DEM Pro / Entreprise » lors de votre inscription et accédez immédiatement à votre portail d'expédition."
        bullets={[
          "Sélectionnez le profil « DEM Pro » lors de la création de votre compte",
          "Accès immédiat à la grille tarifaire professionnelle dégressive",
          "Encaissements : Cash reversé par nos coursiers ou Mobile Money instantané sur votre Wallet Pro",
          "Gestion des expéditions multiples et suivi en direct"
        ]}
        id="download"
      />

      {/* ── 6. SECTION INFO & CTA PERSONNALISÉ DEM PRO (PARAMÉTRABLE) ── */}
      {/* <ContactCTA
        theme="cyan-deep"
        watermark="DEM PRO"
        subtitle="Accélérez vos ventes"
        title="Propulsez votre marque avec"
        highlight="la logistique d'élite."
        description="Offrez à vos clients l'expérience de livraison Same-Day la plus rapide et fiable de Dakar. Déléguez vos expéditions, sécurisez vos encaissements COD et fidélisez vos acheteurs dès aujourd'hui."
        primaryBtnText="Télécharger l'App DEM"
        primaryBtnLink="#download"
        primaryBtnIcon="download"
      /> */}

    </div>
  );
}
