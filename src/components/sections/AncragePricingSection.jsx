import React from 'react';
import MiniTitleWithBar from '../atoms/MiniTitleWithBar.jsx';

export default function AncragePricingSection({ embedded = false }) {
  const content = (
    <div className={`border border-black/10 bg-slate-50 p-8 sm:p-12 lg:p-16 ${embedded ? 'mb-16' : ''}`}>
      {/* Grille de synthèse d'ancrage */}
      <div className="border border-black/10 bg-white p-6 sm:p-8">
        <h4 className="text-sm font-bold uppercase tracking-widest text-[#0086C8] mb-4 font-['DM_Sans',sans-serif]">
          Synthèse de la grille tarifaire &amp; Positionnement
        </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-black/10 border border-black/10">
              <div className="p-5">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-['Raleway',sans-serif] font-bold uppercase tracking-widest text-slate-500">
                    DEM Pro Starter
                  </span>
                  <span className="px-1.5 py-0.5 bg-[#FF5A1F] text-white text-[9px] font-['DM_Sans',sans-serif] font-black uppercase tracking-wider">
                    Promo Découverte -30%
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-400 line-through block">9 900 FCFA / mois</span>
                <span className="text-xl font-black text-dark block mb-0.5">
                  6 900 FCFA <span className="text-xs font-normal text-slate-500">/ mois</span>
                </span>
                <span className="text-[11px] font-['Poppins',sans-serif] font-medium text-[#0086C8] block mb-2">
                  ou 2 900 FCFA / semaine
                </span>
                <p className="text-xs text-slate-600 m-0 leading-relaxed font-['Poppins',sans-serif]">
                  Produit d'appel, accessible à tous pour démarrer sans risque.
                </p>
              </div>

              <div className="p-5 bg-cyan/10">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-['Raleway',sans-serif] uppercase tracking-widest text-[#0086C8] font-bold">
                    DEM Pro Business (Cible)
                  </span>
                  <span className="px-1.5 py-0.5 bg-[#FF5A1F] text-white text-[9px] font-['DM_Sans',sans-serif] font-black uppercase tracking-wider">
                    Promo Découverte -30%
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-500 line-through block">15 900 FCFA / mois</span>
                <span className="text-xl font-black text-dark block mb-0.5">
                  10 900 FCFA <span className="text-xs font-normal text-slate-500">/ mois</span>
                </span>
                <span className="text-[11px] font-['Poppins',sans-serif] text-[#006091] font-semibold block mb-2">
                  ou 4 500 FCFA / semaine
                </span>
                <p className="text-xs text-slate-700 m-0 leading-relaxed font-semibold font-['Poppins',sans-serif]">
                  Le best-seller — 0 % de commission sur vos ventes, boutique en ligne, wallet et DEM Market.
                </p>
              </div>

              <div className="p-5">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-[10px] font-['Raleway',sans-serif] font-bold uppercase tracking-widest text-slate-500">
                    DEM Pro Premium · API
                  </span>
                  <span className="px-1.5 py-0.5 bg-[#FF5A1F] text-white text-[9px] font-['DM_Sans',sans-serif] font-black uppercase tracking-wider">
                    Promo Découverte -30%
                  </span>
                </div>
                <span className="text-xs font-bold text-slate-400 line-through block">34 900 FCFA / mois</span>
                <span className="text-xl font-black text-dark block mb-0.5">
                  23 900 FCFA <span className="text-xs font-normal text-slate-500">/ mois</span>
                </span>
                <span className="text-[11px] font-['Poppins',sans-serif] font-medium text-[#0086C8] block mb-2">
                  ou 9 900 FCFA / semaine
                </span>
                <p className="text-xs text-slate-600 m-0 leading-relaxed font-['Poppins',sans-serif]">
                  Pour les gros vendeurs et ceux qui ont déjà un site : volumes illimités, API DEM, facturation groupée et support Premium.
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-500 mt-4 m-0 leading-relaxed italic font-['Poppins',sans-serif]">
              Chaque formule s'adapte à votre activité. Prenez celle dont vous avez besoin aujourd'hui, et DEM vous accompagne à chaque étape. À votre rythme, avec DEM à vos côtés.
            </p>
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <section className="px-6 lg:px-16 border-b border-black/10 bg-white font-['DM_Sans',sans-serif] pb-20 lg:pb-32 pt-20 lg:pt-32">
      <div className="max-w-[1400px] mx-auto">
        {content}
      </div>
    </section>
  );
}
