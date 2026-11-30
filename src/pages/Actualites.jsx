import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import PageHeroSection from '../components/sections/PageHeroSection.jsx';
import MiniTitleWithBar from '../components/atoms/MiniTitleWithBar.jsx';
import ContactCTA from '../components/sections/ContactCTA.jsx';
import AstucesTerrainVsDemSection from '../components/sections/AstucesTerrainVsDemSection.jsx';
import NouveautesVsAvenirSection from '../components/sections/NouveautesVsAvenirSection.jsx';
import {
  actualitesDakarData,
  actualitesCategories,
  FEATURED_ARTICLE_INDEX
} from '../data/actualitesData.js';

export default function Actualites() {
  // Navigation & filtres Bloc 1 (Actualités)
  const [activeCategory, setActiveCategory] = useState("Tous");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedArticle, setSelectedArticle] = useState(null);

  // État Bloc 3 (Nouveautés : all | released | comingSoon)
  const [roadmapFilter, setRoadmapFilter] = useState("all");

  // Newsletter
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false);

  // Réponses des lecteurs aux questions d'articles (persistées en localStorage)
  const [articleResponses, setArticleResponses] = useState(() => {
    try {
      const saved = localStorage.getItem('dem_article_responses');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [draftByArticle, setDraftByArticle] = useState({});
  const [sentNoticeByArticle, setSentNoticeByArticle] = useState({});

  const handleQuestionSubmit = (e, articleId) => {
    e.preventDefault();
    const draft = draftByArticle[articleId] || {};
    const text = (draft.text || '').trim();
    const author = (draft.name || '').trim() || 'Lecteur DEM';
    if (!text) return;

    const newEntry = {
      id: Date.now(),
      author,
      text,
      date: new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }),
    };

    setArticleResponses((prev) => {
      const next = {
        ...prev,
        [articleId]: [newEntry, ...(prev[articleId] || [])],
      };
      try {
        localStorage.setItem('dem_article_responses', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });

    setDraftByArticle((prev) => ({ ...prev, [articleId]: { name: '', text: '' } }));
    setSentNoticeByArticle((prev) => ({ ...prev, [articleId]: true }));
    setTimeout(() => {
      setSentNoticeByArticle((prev) => ({ ...prev, [articleId]: false }));
    }, 4000);
  };

  // Filtrage des articles selon la catégorie et la recherche
  const filteredArticles = useMemo(() => {
    return actualitesDakarData.filter((article) => {
      const matchesCategory = activeCategory === "Tous" || article.category === activeCategory;
      const matchesSearch =
        article.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
        article.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  // Articles mis en avant (tous les articles marqués featured: true)
  const featuredArticles = useMemo(() => {
    const flagged = actualitesDakarData.filter((a) => a.featured);
    if (flagged.length > 0) return flagged;
    const validIndex =
      typeof FEATURED_ARTICLE_INDEX === 'number' &&
        FEATURED_ARTICLE_INDEX >= 0 &&
        FEATURED_ARTICLE_INDEX < actualitesDakarData.length
        ? FEATURED_ARTICLE_INDEX
        : 0;
    return actualitesDakarData[validIndex] ? [actualitesDakarData[validIndex]] : [];
  }, []);

  // Articles affichés dans la grille : si vue "Tous" sans recherche, on exclut les articles principaux déjà mis en avant
  const gridArticles = useMemo(() => {
    if (activeCategory === "Tous" && !searchQuery && featuredArticles.length > 0) {
      const featuredIds = new Set(featuredArticles.map((a) => a.id));
      return filteredArticles.filter((article) => !featuredIds.has(article.id));
    }
    return filteredArticles;
  }, [filteredArticles, activeCategory, searchQuery, featuredArticles]);

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (newsletterEmail) {
      setNewsletterSubscribed(true);
      setNewsletterEmail("");
    }
  };

  const actualitesNavItems = [
    {
      number: "1",
      badge: "NOUVEAUTÉS",
      title: "Nouveautés & À venir DEM",
      action: () => {
        setRoadmapFilter("all");
        const el = document.getElementById('bloc-nouveautes');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    },
    {
      number: "2",
      badge: "RECRUTEMENT",
      title: "Rejoindre l'équipe DEM",
      action: () => {
        const el = document.getElementById('bloc-recrutement');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    },
    {
      number: "3",
      badge: "ACTUALITÉS",
      title: "Actualité mobilité Dakar",
      action: () => {
        const el = document.getElementById('bloc-actus');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    },
    {
      number: "4",
      badge: "CONSEILS",
      title: "Conseils Dakar & app DEM",
      action: () => {
        const el = document.getElementById('bloc-astuces');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  ];

  return (
    <div className="w-full bg-white text-[#021520] min-h-screen font-['DM_Sans',sans-serif] selection:bg-[#00D2FF] selection:text-[#021520]">

      {/* ── 1. HERO SECTION EDITORIALE ── */}
      <PageHeroSection
        contentMiniBar="ACTUALITÉS & VIE DE DEM"
        firstTitle="L'actualité de la mobilité urbaine à Dakar."
        secondTitle="Tout ce qui fait bouger Dakar."
        watermark="ACTUALITÉS"
      />

      {/* ── BANDE DES 5 RUBRIQUES ACTUALITÉS (Accès direct en 5 points) ── */}
      <section className="bg-white border-b border-black/10 py-10 px-6 lg:px-16">
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-widest text-[#0086C8] font-['Raleway',sans-serif]">
              Rubriques & Vie de DEM · Accès direct
            </span>
            <span className="text-xs text-slate-400 font-serif italic">
              Cliquez pour accéder à la rubrique
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-black/10 divide-y sm:divide-y-0 sm:divide-x divide-black/10 bg-white shadow-sm">
            {actualitesNavItems.map((item) => {
              const innerContent = (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#0086C8] font-serif italic">
                        /{item.number}
                      </span>
                      <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-slate-100 text-slate-600 border border-slate-200">
                        {item.badge}
                      </span>
                    </div>
                    <h3 className="font-['DM_Sans',sans-serif] text-sm sm:text-base font-bold text-[#021520] group-hover:text-[#0086C8] transition-colors leading-snug m-0">
                      {item.title}
                    </h3>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 group-hover:text-[#0086C8]">
                    <span className="text-[11px] font-['Raleway',sans-serif] uppercase font-semibold">
                      Voir
                    </span>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="transition-transform group-hover:translate-y-0.5">
                      <path d="M12 5v14M5 12l7 7 7-7" />
                    </svg>
                  </div>
                </>
              );

              if (item.link) {
                return (
                  <Link
                    key={item.number}
                    to={item.link}
                    className="p-5 text-left flex flex-col justify-between hover:bg-[#FAFCFD] transition-colors group cursor-pointer"
                  >
                    {innerContent}
                  </Link>
                );
              }

              return (
                <button
                  key={item.number}
                  type="button"
                  onClick={item.action}
                  className="p-5 text-left flex flex-col justify-between hover:bg-[#FAFCFD] transition-colors group cursor-pointer"
                >
                  {innerContent}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── 2. BANDEAU DE REPÈRES VÉRIFIÉS (ZÉRO CHIFFRE INVENTÉ) ── */}
      {/* <section className="border-t border-b border-black/10 bg-[#021520] text-white">
        <div className="max-w-[1400px] mx-auto grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/10">
          {[
            {
              num: "10 jours",
              label: "Rythme de publication",
              sub: "Nouvelle édition actualisée tous les 10 jours"
            },
            {
              num: "< 24h",
              label: "Reversement COD garanti",
              sub: "Fonds Wave & Orange Money reversés sous 24h ouvrées"
            },
            {
              num: "Code OTP",
              label: "Validation sécurisée",
              sub: "Mot de passe unique par SMS pour certifier chaque remise"
            },
            {
              num: "Dakar",
              label: "Couverture régionale",
              sub: "Presqu'île, quartiers périphériques et banlieue"
            }
          ].map((item, idx) => (
            <div key={idx} className="p-6 sm:p-8 flex flex-col justify-between hover:bg-white/[0.02] transition-colors">
              <span className="font-['DM_Sans',sans-serif] font-black text-2xl sm:text-4xl text-[#00D2FF] mb-2 block">
                {item.num}
              </span>
              <div>
                <h4 className="uppercase text-[11px] font-bold tracking-widest text-white mb-1 font-['Raleway',sans-serif]">
                  {item.label}
                </h4>
                <p className="text-xs text-white/60 m-0 leading-relaxed font-['Poppins',sans-serif]">
                  {item.sub}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section> */}

      {/* ── BARRE D'ANCRAGE RAPIDE ── */}
      


      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ── BLOC 1 — NOUVEAUTÉS DEM || À VENIR SUR DEM ── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <NouveautesVsAvenirSection />


      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ── BLOC 2 — RECRUTEMENT : REJOINDRE L'ÉQUIPE DEM ── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <section id="bloc-recrutement" className="py-20 lg:py-28 px-6 lg:px-16 border-b border-black/10 bg-slate-50 scroll-mt-14">
        <div className="max-w-[1400px] mx-auto">
          <div className="mb-12">
            <MiniTitleWithBar content="2 · RECRUTEMENT" />
            <h2 className="text-3xl sm:text-5xl font-black uppercase text-[#021520] tracking-tight mt-3 mb-4 font-['DM_Sans',sans-serif]">
              Rejoindre l'équipe DEM
            </h2>
            <p className="text-base sm:text-lg text-slate-700 font-['Poppins',sans-serif] max-w-3xl font-medium">
              DEM grandit, et on cherche des gens qui veulent faire bouger Dakar avec nous.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Volet 1 : Travailler chez DEM */}
            <div className="p-8 sm:p-10 bg-white border border-black/10 flex flex-col justify-between hover:shadow-lg transition-all duration-300">
              <div>
               
                <h3 className="text-2xl sm:text-3xl font-black uppercase text-[#021520] mb-4 font-['DM_Sans',sans-serif]">
                  Travailler chez DEM
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed font-['Poppins',sans-serif] mb-6">
                  Service client, opérations, tech, marketing, design : si vous avez envie de construire un service 100 % dakarois, on veut vous connaître. Des connaissances en logistique sont un vrai plus. Envoyez-nous votre profil.
                </p>

                <div className="flex flex-wrap gap-2 mb-8">
                  {["Service client", "Opérations", "Tech", "Marketing", "Design", "Logistique"].map((skill, i) => (
                    <span key={i} className="text-[11px] font-mono font-bold px-2.5 py-1 bg-slate-50 text-slate-700 border border-slate-200">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <a
                href="mailto:contact@dem.sn?subject=Candidature%20DEM"
                className="w-full sm:w-auto self-start px-6 py-3.5 bg-[#021520] !text-white hover:bg-[#0086C8] transition-colors text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 font-['DM_Sans',sans-serif]"
              >
                <span>ENVOYER MA CANDIDATURE →</span>
              </a>
            </div>

            {/* Volet 2 : Devenir coursier partenaire */}
            <div className="p-8 sm:p-10 bg-white border border-black/10 border-l-4 border-l-[#0086C8] flex flex-col justify-between hover:shadow-lg transition-all duration-300">
              <div>
                
                <h3 className="text-2xl sm:text-3xl font-black uppercase text-[#021520] mb-4 font-['DM_Sans',sans-serif]">
                  Devenir coursier partenaire
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed font-['Poppins',sans-serif] mb-6">
                  Vous avez votre moto ou vous voulez rouler avec DEM ? Formation, équipement, zéro commission : rejoignez le réseau des coursiers DEM.
                </p>

                <div className="space-y-2.5 mb-8">
                  {[
                    "Formation complète à la méthode et aux outils DEM",
                    "Équipements et tenues officielles fournis",
                    "0 % de commission : 100 % du tarif course pour vous"
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-700 font-['Poppins',sans-serif]">
                      <span className="text-[#0086C8] font-bold">✓</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                to="/contact"
                className="w-full sm:w-auto self-start px-6 py-3.5 bg-[#0086C8] !text-white hover:bg-[#021520] transition-colors text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-2 font-['DM_Sans',sans-serif]"
              >
                <span>DEVENIR COURSIER →</span>
              </Link>
            </div>
          </div>
        </div>
      </section>


      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ── BLOC 3 — ACTU DEM & MOBILITÉ URBAINE À DAKAR ── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <div id="bloc-actus" className="scroll-mt-14">

        {/* En-tête de section Actu & Mobilité */}
        <section className="pt-14 pb-4 px-6 lg:px-16 bg-white border-b border-black/10">
          <div className="max-w-[1400px] mx-auto">
            <MiniTitleWithBar content="3 · ACTUALITÉS" />
            <h2 className="text-3xl sm:text-5xl font-black uppercase text-[#021520] tracking-tight mt-3 mb-2 font-['DM_Sans',sans-serif]">
              Actualité mobilité Dakar
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-['Poppins',sans-serif] max-w-3xl">
              Toutes les informations sur la réalité du trafic, les initiatives de transport et l'écosystème de la mobilité dakaroise.
            </p>
          </div>
        </section>

        {/* Article Principal (À la une) + Articles secondaires en format mini */}
        {featuredArticles.length > 0 && activeCategory === "Tous" && !searchQuery && (
          <section className="py-12 lg:py-16 px-6 lg:px-16 border-b border-black/10 bg-slate-50">
            <div className="max-w-[1400px] mx-auto space-y-8">
              {/* ── ARTICLE PRINCIPAL (MAIN) ── */}
              {(() => {
                const article = featuredArticles[0];
                return (
              <div key={article.id} className="grid grid-cols-1 lg:grid-cols-12 border border-black/10 bg-white shadow-xl overflow-hidden group">

                {/* Image Vedette */}
                <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto overflow-hidden bg-[#021520] border-b lg:border-b-0 lg:border-r border-black/10 min-h-[320px] lg:min-h-[460px]">
                  <img
                    src={article.image}
                    alt={article.title}
                    className="w-full h-full object-cover grayscale contrast-125 group-hover:grayscale-0 group-hover:scale-105 transition-all duration-700"
                  />
                  <div className="absolute top-4 left-4 bg-[#021520] text-white text-[10px] font-mono tracking-widest uppercase px-3 py-1.5 font-bold border border-white/20">
                    {article.category}
                  </div>
                  <div className="absolute bottom-4 right-4 bg-white text-[#021520] text-[10px] font-mono font-bold uppercase tracking-widest px-3 py-1.5 border border-black/10">
                    {article.readTime}
                  </div>
                </div>

                {/* Contenu Éditorial Vedette */}
                <div className="lg:col-span-5 p-8 sm:p-10 lg:p-12 flex flex-col justify-between bg-white">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs uppercase tracking-wider text-slate-500 font-mono mb-4">
                      <span>{article.date}</span>
                      {article.author && (
                        <div className="flex items-center gap-1.5 normal-case font-['DM_Sans',sans-serif]">
                          <span className="text-slate-400 text-xs font-mono uppercase">Source :</span>
                          {article.author.url ? (
                            <a
                              href={article.author.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-bold text-[#0086C8] hover:underline inline-flex items-center gap-1 text-xs"
                            >
                              <span>{article.author.name}</span>
                              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
                              </svg>
                            </a>
                          ) : (
                            <span className="font-bold text-[#021520] text-xs">
                              {article.author.name}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <h3 className="text-2xl sm:text-3xl font-black uppercase text-[#021520] tracking-tight leading-tight mb-4 font-['DM_Sans',sans-serif] group-hover:text-[#0086C8] transition-colors">
                      {article.title}
                    </h3>

                    <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-['Poppins',sans-serif] mb-6">
                      {article.excerpt}
                    </p>

                    {/* Points clés opérationnels */}
                    {article.keyPoints && (
                      <div className="space-y-2 mb-6 bg-slate-50 p-4 border border-black/5">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-[#0086C8] font-bold block mb-1">
                          En résumé :
                        </span>
                        {article.keyPoints.slice(0, 2).map((kp, idx) => (
                          <div key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                            <span className="text-[#0086C8] font-bold">✓</span>
                            <span><strong>{kp.title} :</strong> {kp.desc}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Tags */}
                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {article.tags?.map((tag, i) => (
                        <span key={i} className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-5 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-mono uppercase text-slate-500">
                      {article.readTime}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedArticle(article)}
                      className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-wider px-5 py-3 bg-[#021520] text-white hover:bg-[#0086C8] transition-colors cursor-pointer"
                    >
                      <span>Lire l'article</span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M5 12h14M12 5l7 7-7 7" />
                      </svg>
                    </button>
                  </div>

                </div>

                {/* Question interactive aux lecteurs (si définie sur l'article) */}
                {article.question && (
                  <div className="lg:col-span-12 border-t border-black/10 bg-[#021520] text-white p-6 sm:p-8 lg:px-12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <div className="lg:col-span-5">
                        <span className="inline-block text-[10px] font-mono font-bold uppercase tracking-widest text-[#00D2FF] mb-2">
                          QUESTION AUX LECTEURS · VOTRE AVIS COMPTE
                        </span>
                        <h4 className="text-lg sm:text-xl font-extrabold text-white leading-snug m-0 font-['DM_Sans',sans-serif]">
                          « {article.question} »
                        </h4>
                        <p className="text-xs text-white/65 mt-2 mb-0 font-['Poppins',sans-serif]">
                          Partagez vos suggestions sur la mobilité à Dakar : elles s'affichent ci-dessous.
                        </p>
                      </div>

                      <form
                        onSubmit={(e) => handleQuestionSubmit(e, article.id)}
                        className="lg:col-span-7 flex flex-col sm:flex-row gap-3 items-stretch"
                      >
                        <input
                          type="text"
                          placeholder="Votre prénom (optionnel)"
                          value={draftByArticle[article.id]?.name || ''}
                          onChange={(e) =>
                            setDraftByArticle((prev) => ({
                              ...prev,
                              [article.id]: { ...(prev[article.id] || {}), name: e.target.value },
                            }))
                          }
                          className="sm:w-44 bg-white/10 border border-white/20 px-3.5 py-2.5 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#00D2FF] font-['Poppins',sans-serif]"
                        />
                        <input
                          type="text"
                          required
                          placeholder="Écrivez votre suggestion ici..."
                          value={draftByArticle[article.id]?.text || ''}
                          onChange={(e) =>
                            setDraftByArticle((prev) => ({
                              ...prev,
                              [article.id]: { ...(prev[article.id] || {}), text: e.target.value },
                            }))
                          }
                          className="flex-1 bg-white/10 border border-white/20 px-3.5 py-2.5 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#00D2FF] font-['Poppins',sans-serif]"
                        />
                        <button
                          type="submit"
                          className="px-5 py-2.5 bg-[#00D2FF] hover:bg-white text-[#021520] font-black text-xs uppercase tracking-wider transition-colors cursor-pointer shrink-0"
                        >
                          Envoyer →
                        </button>
                      </form>
                    </div>

                    {sentNoticeByArticle[article.id] && (
                      <p className="text-xs text-[#00E08C] font-mono mt-3 mb-0">
                        ✓ Merci ! Votre suggestion a bien été enregistrée.
                      </p>
                    )}

                    {(articleResponses[article.id]?.length > 0) && (
                      <div className="mt-5 pt-5 border-t border-white/10">
                        <span className="text-[10px] font-mono uppercase tracking-widest text-white/50 block mb-3">
                          {articleResponses[article.id].length} suggestion{articleResponses[article.id].length > 1 ? 's' : ''} partagée{articleResponses[article.id].length > 1 ? 's' : ''}
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {articleResponses[article.id].map((resp) => (
                            <div key={resp.id} className="p-3.5 bg-white/[0.06] border border-white/10">
                              <div className="flex items-center justify-between text-[11px] font-mono text-[#00D2FF] mb-1">
                                <span className="font-bold">{resp.author}</span>
                                <span className="text-white/40">{resp.date}</span>
                              </div>
                              <p className="text-xs text-white/85 m-0 leading-relaxed font-['Poppins',sans-serif]">
                                {resp.text}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              </div>
                );
              })()}

              {/* ── ARTICLES SECONDAIRES (FORMAT MINI) ── */}
              {featuredArticles.length > 1 && (
                <div className="pt-2">
                  <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-[#0086C8] block mb-3">
                    À lire aussi
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {featuredArticles.slice(1).map((mini) => (
                      <article
                        key={mini.id}
                        onClick={() => setSelectedArticle(mini)}
                        className="flex flex-col sm:flex-row bg-white border border-black/10 hover:border-[#0086C8] hover:shadow-md transition-all duration-300 overflow-hidden group cursor-pointer"
                      >
                        {/* Miniature image */}
                        <div className="sm:w-48 md:w-52 shrink-0 relative aspect-[16/10] sm:aspect-auto bg-[#021520] overflow-hidden border-b sm:border-b-0 sm:border-r border-black/10">
                          <img
                            src={mini.image}
                            alt={mini.title}
                            className="w-full h-full object-cover grayscale contrast-125 group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                          />
                          <span className="absolute top-2.5 left-2.5 bg-[#021520] text-white text-[9px] font-mono uppercase tracking-wider px-2 py-0.5 font-bold">
                            {mini.readTime}
                          </span>
                        </div>

                        {/* Contenu mini */}
                        <div className="p-5 flex flex-col justify-between flex-1">
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase text-slate-500 mb-2">
                              <span>{mini.date}</span>
                              {mini.author && (
                                <span className="text-[#0086C8] font-bold normal-case font-['DM_Sans',sans-serif]">
                                  {mini.author.name}
                                </span>
                              )}
                            </div>

                            <h4 className="text-base sm:text-lg font-black uppercase text-[#021520] leading-snug mb-2 font-['DM_Sans',sans-serif] group-hover:text-[#0086C8] transition-colors">
                              {mini.title}
                            </h4>

                            <p className="text-xs text-slate-600 leading-relaxed font-['Poppins',sans-serif] line-clamp-2 mb-4">
                              {mini.excerpt}
                            </p>
                          </div>

                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-[11px] font-black uppercase tracking-wider text-[#021520] group-hover:text-[#0086C8] transition-colors">
                              Lire l'article →
                            </span>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Barre de filtres et recherche */}
        {/* <section className="py-6 px-6 lg:px-16 border-b border-black/10 bg-white">
          <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">

            {/* Boutons Catégories *
            <div className="flex flex-wrap items-center gap-2 overflow-x-auto pb-1 md:pb-0">
              {actualitesCategories.map((category) => {
                const count = category === "Tous"
                  ? actualitesDakarData.length
                  : actualitesDakarData.filter(a => a.category === category).length;

                const isActive = activeCategory === category;

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    className={`px-4 py-2 text-xs font-bold uppercase tracking-wider transition-all duration-200 border cursor-pointer flex items-center gap-2 ${isActive
                        ? "bg-[#021520] text-white border-[#021520] shadow-sm"
                        : "bg-slate-50 text-slate-700 border-black/10 hover:border-black/30 hover:bg-white"
                      }`}
                  >
                    <span>{category}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 font-mono ${isActive ? "bg-[#00D2FF] text-[#021520]" : "bg-black/10 text-slate-600"
                      }`}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Champ Recherche Sharp *
            <div className="relative w-full md:w-72 shrink-0">
              <input
                type="text"
                placeholder="Rechercher par sujet, tag..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-black/15 text-xs py-2.5 pl-9 pr-4 text-[#021520] placeholder:text-slate-400 focus:outline-none focus:border-[#0086C8] font-['Poppins',sans-serif]"
              />
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#021520] text-xs font-mono"
                >
                  ✕
                </button>
              )}
            </div>

          </div>
        </section> */}

        {/* Grille des articles Actu & Mobilité */}
        {/* <section className="py-16 lg:py-24 px-6 lg:px-16 border-b border-black/10 bg-white">
          <div className="max-w-[1400px] mx-auto">

            <div className="flex justify-between items-baseline mb-12">
              <div>
                <span className="font-serif italic text-lg sm:text-xl font-light text-[#0086C8] block mb-1">
                  Chroniques de la logistique dakaroise
                </span>
                <h2 className="text-2xl sm:text-4xl font-black uppercase text-[#021520] tracking-tight">
                  {activeCategory === "Tous" ? "Toutes les actualités vérifiées" : activeCategory}
                </h2>
              </div>
              <span className="text-xs font-mono uppercase text-slate-500">
                {gridArticles.length} article{gridArticles.length > 1 ? "s" : ""}
              </span>
            </div>

            {gridArticles.length === 0 ? (
              <div className="p-16 border border-dashed border-black/20 text-center bg-slate-50">
                <h3 className="text-xl font-bold uppercase text-[#021520] mb-2 font-['DM_Sans',sans-serif]">
                  Aucun article ne correspond à votre recherche
                </h3>
                <p className="text-sm text-slate-600 font-['Poppins',sans-serif] mb-6">
                  Essayez un autre mot-clé ou réinitialisez vos filtres pour consulter les chroniques.
                </p>
                <button
                  type="button"
                  onClick={() => { setActiveCategory("Tous"); setSearchQuery(""); }}
                  className="px-6 py-3 bg-[#021520] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#0086C8] transition-colors cursor-pointer"
                >
                  Réinitialiser les filtres
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border border-black/10 divide-y md:divide-y-0 md:divide-x divide-black/10 bg-white">
                {gridArticles.map((article) => (
                  <article
                    key={article.id}
                    onClick={() => setSelectedArticle(article)}
                    className="flex flex-col justify-between p-6 sm:p-8 hover:bg-slate-50/80 transition-all duration-300 group cursor-pointer border-b border-black/10"
                  >
                    <div>
                      {/* Image Vignette *
                      <div className="relative aspect-[16/10] overflow-hidden bg-slate-200 mb-6 border border-black/10">
                        <img
                          src={article.image}
                          alt={article.title}
                          className="w-full h-full object-cover grayscale contrast-125 group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                          loading="lazy"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#021520] text-white text-[9px] font-mono uppercase font-bold tracking-widest">
                          {article.category}
                        </span>
                      </div>

                      {/* Méta Date & Lecture *
                      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 uppercase mb-2">
                        <span>{article.date}</span>
                        <span>{article.readTime}</span>
                      </div>

                      {/* Auteur / Source *
                      {article.author && (
                        <div className="flex items-center gap-1.5 mb-3 text-xs">
                          <span className="text-slate-400 font-mono text-[10px] uppercase">Source :</span>
                          {article.author.url ? (
                            <a
                              href={article.author.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="font-bold text-[#0086C8] hover:underline inline-flex items-center gap-1"
                            >
                              <span>{article.author.name}</span>
                              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
                              </svg>
                            </a>
                          ) : (
                            <span className="font-semibold text-slate-700">
                              {article.author.name}
                            </span>
                          )}
                        </div>
                      )}

                      {/* Titre Article *
                      <h3 className="text-xl font-bold uppercase text-[#021520] tracking-tight leading-snug mb-3 font-['DM_Sans',sans-serif] group-hover:text-[#0086C8] transition-colors">
                        {article.title}
                      </h3>

                      {/* Extrait *
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-['Poppins',sans-serif] line-clamp-3 mb-6">
                        {article.excerpt}
                      </p>
                    </div>

                    <div>
                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#021520] group-hover:text-[#0086C8] transition-colors font-['DM_Sans',sans-serif]">
                          Lire la chronique
                        </span>

                        <span className="w-8 h-8 flex items-center justify-center bg-slate-100 group-hover:bg-[#0086C8] group-hover:text-white transition-colors text-[#021520]">
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                            <path d="M5 12h14M12 5l7 7-7 7" />
                          </svg>
                        </span>
                      </div>
                    </div>

                  </article>
                ))}
              </div>
            )}

          </div>
        </section> */}

      </div>


      {/* ═════════════════════════════════════════════════════════════════════ */}
      {/* ── BLOC 4 — CONSEILS : DAKAR VS APP DEM ── */}
      {/* ═════════════════════════════════════════════════════════════════════ */}
      <AstucesTerrainVsDemSection />


      {/* ── 4. ESPACE PRESSE, KIT MÉDIA & NEWSLETTER DÉCADAIRE ── */}
      {/* <section className="py-20 lg:py-28 px-6 lg:px-16 border-b border-white/10 bg-[#021520] text-white">
        <div className="max-w-[1400px] mx-auto">

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">

            <div className="lg:col-span-5">
              <span className="font-serif italic text-lg sm:text-xl font-light text-[#00D2FF] block mb-2">
                Relations Presse & Écosystème
              </span>
              <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-white mb-6">
                Espace Presse <br />
                <span className="font-serif italic font-normal text-[#00D2FF] lowercase">& kit média officiel.</span>
              </h2>
              <p className="text-sm sm:text-base text-white/75 leading-relaxed font-['Poppins',sans-serif] mb-8">
                Journalistes, analystes et partenaires économiques : accédez à nos communiqués vérifiés, notre charte graphique et nos repères officiels sur la logistique urbaine à Dakar.
              </p>

              <div className="space-y-4">
                <a
                  href="mailto:presse@dem.sn"
                  className="flex items-center justify-between p-4 bg-white/[0.04] border border-white/15 hover:border-[#00D2FF] transition-colors group"
                >
                  <div>
                    <span className="text-[10px] uppercase font-mono tracking-widest text-[#00D2FF] block">
                      Contact Presse & Interviews
                    </span>
                    <span className="text-sm font-bold text-white group-hover:text-[#00D2FF] transition-colors">
                      presse@dem.sn
                    </span>
                  </div>
                  <span className="text-xs font-mono text-white/50 group-hover:translate-x-1 transition-transform">
                    →
                  </span>
                </a>

                <div className="p-4 bg-white/[0.04] border border-white/15">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-[#00D2FF] block mb-1">
                    Direction de la Communication
                  </span>
                  <span className="text-xs text-white/80 block leading-relaxed">
                    Échanges disponibles sur rendez-vous à notre siège dakarois ou par visioconférence.
                  </span>
                </div>
              </div>
            </div>

            {/* Téléchargement Kit Médias & Newsletter tous les 10 jours *
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">

              <div className="p-6 sm:p-8 bg-white/[0.02] border border-white/10 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono text-[#00D2FF] uppercase tracking-widest block mb-3">
                    CHARTE OFFICIELLE
                  </span>
                  <h4 className="text-lg font-bold uppercase text-white mb-2">
                    Logos Officiels & Visuels
                  </h4>
                  <p className="text-xs text-white/60 leading-relaxed m-0 mb-6">
                    Fichiers PNG haute définition, déclinaisons sur fond sombre et fond clair et charte typographique DEM.
                  </p>
                </div>
                <a
                  href="/logo.png"
                  download="DEM_Logo_Pack.png"
                  className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00D2FF] hover:underline"
                >
                  <span>Télécharger le logo DEM (PNG)</span>
                  <span>↓</span>
                </a>
              </div>

              <div className="p-6 sm:p-8 bg-white/[0.02] border border-white/10 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-mono text-[#00D2FF] uppercase tracking-widest block mb-3">
                    MANIFESTE & REPÈRES
                  </span>
                  <h4 className="text-lg font-bold uppercase text-white mb-2">
                    Notre Vision Logistique
                  </h4>
                  <p className="text-xs text-white/60 leading-relaxed m-0 mb-6">
                    Découvrez les fondements de notre approche opérationnelle et nos engagements pour la mobilité à Dakar.
                  </p>
                </div>
                <Link
                  to="/notre-histoire"
                  className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#00D2FF] hover:underline"
                >
                  <span>Consulter notre histoire</span>
                  <span>→</span>
                </Link>
              </div>

              {/* Inscription newsletter décadaire *
              <div className="sm:col-span-2 p-6 sm:p-8 bg-[#00D2FF]/10 border border-[#00D2FF]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-[#00D2FF] block mb-1 font-mono">
                    SYNTHÈSE TOUS LES 10 JOURS
                  </span>
                  <h4 className="text-base sm:text-lg font-bold uppercase text-white m-0">
                    Recevez l'édition décadaire directement par email
                  </h4>
                  <p className="text-xs text-white/70 m-0 mt-1">
                    Actualités vérifiées, état de la mobilité à Dakar et astuces logistiques.
                  </p>
                </div>

                {newsletterSubscribed ? (
                  <div className="px-4 py-2 bg-[#00D2FF] text-[#021520] text-xs font-bold uppercase font-mono">
                    ✓ Inscription confirmée
                  </div>
                ) : (
                  <form onSubmit={handleNewsletterSubmit} className="flex w-full sm:w-auto">
                    <input
                      type="email"
                      required
                      placeholder="Votre email..."
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      className="bg-[#021520] border border-white/20 text-xs px-3 py-2.5 text-white placeholder:text-white/40 focus:outline-none focus:border-[#00D2FF] w-full sm:w-52"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2.5 bg-[#00D2FF] text-[#021520] text-xs font-black uppercase tracking-wider hover:bg-white transition-colors cursor-pointer shrink-0"
                    >
                      S'inscrire
                    </button>
                  </form>
                )}
              </div>

            </div>

          </div>

        </div>
      </section> */}


      {/* ── 5. LECTEUR MODAL D'ARTICLE (MODAL READER) ── */}
      {selectedArticle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 lg:p-10 bg-black/80 backdrop-blur-md animate-fadeIn"
          onClick={() => setSelectedArticle(null)}
        >
          <div
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white border border-black/15 shadow-2xl p-6 sm:p-10 lg:p-14 relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Bouton Fermer */}
            <button
              type="button"
              onClick={() => setSelectedArticle(null)}
              className="absolute top-6 right-6 w-10 h-10 border border-black/10 flex items-center justify-center text-[#021520] hover:bg-[#021520] hover:text-white transition-colors cursor-pointer font-mono font-bold"
              aria-label="Fermer l'article"
            >
              ✕
            </button>

            {/* Méta En-tête Article */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono uppercase text-slate-500 mb-4">
              <div className="flex items-center gap-3">
                <span className="px-2.5 py-1 bg-[#021520] text-white font-bold tracking-widest text-[9px]">
                  {selectedArticle.category}
                </span>
                <span>•</span>
                <span>{selectedArticle.date}</span>
                <span>•</span>
                <span>{selectedArticle.readTime}</span>
              </div>

              {selectedArticle.author && (
                <div className="flex items-center gap-2">
                  <span className="text-slate-400">Source :</span>
                  {selectedArticle.author.url ? (
                    <a
                      href={selectedArticle.author.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#0086C8] hover:underline inline-flex items-center gap-1 normal-case font-['DM_Sans',sans-serif]"
                    >
                      <span>{selectedArticle.author.name}</span>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
                      </svg>
                    </a>
                  ) : (
                    <span className="font-bold text-[#021520] normal-case font-['DM_Sans',sans-serif]">
                      {selectedArticle.author.name}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Titre */}
            <h2 className="text-2xl sm:text-4xl font-black uppercase text-[#021520] tracking-tight leading-tight mb-6 font-['DM_Sans',sans-serif]">
              {selectedArticle.title}
            </h2>

            {/* Séparateur */}
            <div className="border-b border-black/10 mb-8 pb-2"></div>

            {/* Image d'illustration de l'article */}
            <div className="relative aspect-[16/9] w-full overflow-hidden mb-8 border border-black/10 bg-[#021520]">
              <img
                src={selectedArticle.image}
                alt={selectedArticle.title}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Paragraphes du contenu complet */}
            <div className="space-y-6 text-base sm:text-lg text-slate-700 leading-relaxed font-['Poppins',sans-serif]">
              {selectedArticle.content?.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            {/* Points clés opérationnels dans le modal */}
            {selectedArticle.keyPoints && (
              <div className="my-10 p-6 bg-slate-50 border-l-4 border-l-[#0086C8] border border-black/10">
                <span className="text-xs font-mono uppercase tracking-widest font-bold text-[#0086C8] block mb-3">
                  Points clés à retenir :
                </span>
                <div className="space-y-3">
                  {selectedArticle.keyPoints.map((kp, i) => (
                    <div key={i} className="text-sm text-slate-800">
                      <strong>• {kp.title} :</strong> {kp.desc}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Question aux lecteurs dans le modal */}
            {selectedArticle.question && (
              <div className="my-8 p-6 bg-[#021520] text-white border border-black/15">
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#00D2FF] font-bold block mb-2">
                  QUESTION AUX LECTEURS · DONNEZ VOTRE AVIS
                </span>
                <h3 className="text-lg sm:text-xl font-extrabold text-white mb-4 font-['DM_Sans',sans-serif]">
                  « {selectedArticle.question} »
                </h3>

                <form
                  onSubmit={(e) => handleQuestionSubmit(e, selectedArticle.id)}
                  className="space-y-3"
                >
                  <input
                    type="text"
                    placeholder="Votre prénom ou nom (optionnel)"
                    value={draftByArticle[selectedArticle.id]?.name || ''}
                    onChange={(e) =>
                      setDraftByArticle((prev) => ({
                        ...prev,
                        [selectedArticle.id]: { ...(prev[selectedArticle.id] || {}), name: e.target.value },
                      }))
                    }
                    className="w-full bg-white/10 border border-white/20 px-4 py-2.5 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#00D2FF] font-['Poppins',sans-serif]"
                  />
                  <textarea
                    rows={3}
                    required
                    placeholder="Partagez votre suggestion..."
                    value={draftByArticle[selectedArticle.id]?.text || ''}
                    onChange={(e) =>
                      setDraftByArticle((prev) => ({
                        ...prev,
                        [selectedArticle.id]: { ...(prev[selectedArticle.id] || {}), text: e.target.value },
                      }))
                    }
                    className="w-full bg-white/10 border border-white/20 px-4 py-2.5 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#00D2FF] font-['Poppins',sans-serif] resize-none"
                  />
                  <div className="flex items-center justify-between gap-3">
                    {sentNoticeByArticle[selectedArticle.id] ? (
                      <span className="text-xs text-[#00E08C] font-mono">
                        ✓ Merci ! Votre suggestion a été ajoutée.
                      </span>
                    ) : (
                      <span className="text-[11px] text-white/50 font-['Poppins',sans-serif]">
                        Votre réponse apparaîtra immédiatement ci-dessous.
                      </span>
                    )}
                    <button
                      type="submit"
                      className="px-5 py-2.5 bg-[#00D2FF] hover:bg-white text-[#021520] font-black text-xs uppercase tracking-wider transition-colors cursor-pointer shrink-0"
                    >
                      Publier ma réponse →
                    </button>
                  </div>
                </form>

                {(articleResponses[selectedArticle.id]?.length > 0) && (
                  <div className="mt-5 pt-5 border-t border-white/10 space-y-3">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-white/50 block">
                      Suggestions des lecteurs ({articleResponses[selectedArticle.id].length})
                    </span>
                    {articleResponses[selectedArticle.id].map((resp) => (
                      <div key={resp.id} className="p-3.5 bg-white/[0.06] border border-white/10">
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#00D2FF] mb-1">
                          <span className="font-bold">{resp.author}</span>
                          <span className="text-white/40">{resp.date}</span>
                        </div>
                        <p className="text-xs text-white/85 m-0 leading-relaxed font-['Poppins',sans-serif]">
                          {resp.text}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Source originale si disponible */}
            {selectedArticle.author?.url && (
              <div className="my-8 p-5 bg-[#FAFCFD] border border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] uppercase font-mono tracking-widest text-[#0086C8] font-bold block mb-1">
                    Source externe certifiée
                  </span>
                  <p className="text-xs text-slate-700 m-0">
                    Cet article a été initialement rapporté par <strong>{selectedArticle.author.name}</strong>.
                  </p>
                </div>
                <a
                  href={selectedArticle.author.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 bg-[#021520] !text-white hover:bg-[#0086C8] hover:!text-white transition-colors text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 shrink-0 font-['DM_Sans',sans-serif]"
                >
                  <span>Consulter la source</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3" />
                  </svg>
                </a>
              </div>
            )}

            {/* Tags en bas */}
            <div className="pt-6 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                {selectedArticle.tags?.map((t, idx) => (
                  <span key={idx} className="text-xs font-mono uppercase px-3 py-1 bg-slate-100 text-slate-700">
                    #{t}
                  </span>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setSelectedArticle(null)}
                className="px-6 py-3 bg-[#021520] text-white text-xs font-black uppercase tracking-wider hover:bg-[#0086C8] transition-colors cursor-pointer"
              >
                Fermer l'article
              </button>
            </div>

          </div>
        </div>
      )}


      {/* ── 6. SECTION CONTACT & CTA ── */}
      <ContactCTA
        theme="cyan-deep"
        watermark="ACTUALITÉS"
        subtitle="Restons connectés!"
        title="Une question presse ou un"
        highlight="partenariat stratégique ?"
        description="Nos équipes communication et développement commercial répondent à vos sollicitations sous 24 heures pour toute demande d'interview ou de collaboration logistique."
        primaryBtnText="Contacter l'équipe Presse"
        primaryBtnLink="mailto:contact@dem.sn"
        primaryBtnIcon="arrow"
        secondaryBtnText="Découvrir DEM PRO"
        secondaryBtnLink="/dem-pro"
        secondaryBtnIcon="external"
      />

    </div>
  );
}
