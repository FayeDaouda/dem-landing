// Démo web Max it — dictionnaire français → wolof (wolof urbain de Dakar).
// Même vocabulaire que la mini-app (dem-miniapp-maxit, utils/i18n.wo.js).
// Première version : à faire relire par un locuteur natif.
// Noms propres, lieux, montants et marques restent tels quels.
(function () {
  const EXACT = {
    // Ouverture et bandeau
    'DEM dans Max it — démo': 'DEM ci biir Max it — démo',
    'Démo · aucune vraie course': 'Démo · amul benn yónnee bu dëgg',
    'Livraison express à moto,': 'Yónnee ci moto ci gaaw,',
    'dans Max it': 'ci biir Max it',
    'Commencer': 'Tàmbali',
    // Première connexion
    'LANGUE': 'LÀKK',
    'NOS PROMESSES': 'SUNUY DIGE',
    'Prix garanti': 'Njëg gu wóor',
    'Affiché avant de payer, il ne bouge plus': 'Dinga ko gis bala ngay fey, du soppiku',
    'Coursier suivi en direct': 'Coursier bi ngay topp',
    'La moto avance sur la carte jusqu’à vous': 'Moto bi day dox ci kart bi ba ci yaw',
    'Paiement Orange Money': 'Fey ak Orange Money',
    'Dans Max it, avant le départ du coursier': 'Ci biir Max it, bala coursier bi di dem',
    'Autoriser ma position et commencer': 'May fi ma nekk te tàmbali',
    'Choisir l’adresse moi-même': 'Tànn adrees bi sama bopp',
    'Position autorisée · ouverture de l’accueil': 'Fi nga nekk mayees na · ñu ngi ubbi kër gi',
    'Votre position sert uniquement aux livraisons.': 'Fi nga nekk, yónnee yi rekk lañu ko jëfandikoo.',
    // Accueil
    'Bonjour': 'Nanga def',
    'Envoyer un colis': 'Yónnee colis',
    'Recevoir un colis': 'Jot colis',
    'Refaire la dernière': 'Defaat ba mujj ba',
    'Refaire': 'Defaat',
    'LIEUX CONNUS': 'BÉRÉB YI NGA XAM',
    'Gérer': 'Saytu',
    'DERNIÈRES COURSES': 'YÓNNEE YI MUJJ',
    'Tout voir': 'Seet lépp',
    'Dicter l’adresse': 'Wax adrees bi',
    'Où va le colis ?': 'Fan la colis bi di dem ?',
    'Où récupérer le colis ?': 'Fan lañu koy jëli ?',
    'Maison': 'Kër',
    'Bureau': 'Bérébu liggéey',
    // Où va le colis
    'Il envoie sa position': 'Moom dina yónnee fi mu nekk',
    'Vous ne connaissez pas l’adresse ? On lui envoie un SMS, il partage sa position en un geste.': 'Xamuloo adrees bi ? Dinañu ko yónnee SMS, mu yónnee fi mu nekk ci benn yoon.',
    'Envoyer le SMS': 'Yónnee SMS bi',
    'SMS envoyé · on vous prévient dès qu’il a partagé sa position': 'SMS bi dem na · dinañu la wax bu yónneeb fi mu nekk',
    'Choisir sur la carte': 'Tànn ci kart bi',
    'Placez le point vous-même': 'Teg tomb bi sa bopp',
    'Quartier, rue, lieu connu…': 'Gox, mbedd, béréb bu ñu xam…',
    'Recherche indisponible pour le moment.': 'Wut bi mënul nii.',
    'Chargement des lieux…': 'Ñu ngi indi béréb yi…',
    'Aucun lieu trouvé dans la région de Dakar. Essayez un quartier ou un repère.': 'Gisuñu benn béréb ci diiwaanu Dakar. Jéemal benn gox walla màndarga.',
    'Recherche…': 'Ñu ngi wut…',
    'Région de Dakar': 'Diiwaanu Dakar',
    'RÉSULTATS': 'LI NU GIS',
    'LIEUX POPULAIRES': 'BÉRÉB YI GËN A SIIW',
    'Lieu': 'Béréb',
    'Retour': 'Dellu',
    // Point exact
    'Déplacez la carte, le repère reste au centre': 'Yëngal kart bi, màndarga bi day des ci digg bi',
    'REPÈRE POUR LE COURSIER': 'MÀNDARGA NGIR COURSIER BI',
    'Écrit': 'Bind',
    'Vocal · 15 s au plus': 'Kàddu · 15 saa yu gën a bari',
    'Touchez pour enregistrer': 'Bësal ngir duggal kàddu',
    'Valider ce point': 'Nangu tomb bii',
    'Arrêter l’enregistrement': 'Taxawal duggal bi',
    'Supprimer le vocal': 'Far kàddu gi',
    'Réécouter': 'Dégluwaat',
    'Portail bleu, 2e étage, face à la boulangerie': 'Bunt bu bulo, 2eelu taax, janoo boulangerie bi',
    // Détails
    'Détails de l’envoi': 'Leeral yónnee bi',
    'Dernière étape avant le paiement': 'Tolluwaay bu mujj bala ngay fey',
    'DÉPART': 'FI MUY JÓGE',
    'ARRIVÉE': 'FI MUY AGSI',
    'EXPÉDITEUR': 'KI KOY YÓNNEE',
    'DESTINATAIRE': 'KI KOY JOT',
    'Modifier': 'Soppi',
    'Téléphone': 'Telefon',
    'Nom (facultatif)': 'Tur (du warlu)',
    'COLIS': 'COLIS',
    'Fragile': 'Dafa yomb a toj',
    'Le coursier le manipule avec soin': 'Coursier bi dina ko jàppe ak teey',
    'VITESSE': 'GAAW-GAAW',
    'PRIX': 'NJËG',
    'Frais DEM': 'Pay DEM',
    'Total': 'Lépp',
    'Prix indicatif · démo : il ne bouge plus après le paiement': 'Njëg ngir misaal · démo : du soppiku su nga feyee',
    'Le coursier part dès que le paiement est reçu': 'Coursier bi dina dem bu fey bi agsee',
    'Autre type de colis': 'Beneen xeetu colis',
    'Le prix s’ajuste selon le type choisi.': 'Njëg gi dina topp xeet bi nga tànn.',
    'Fermer': 'Tëj',
    'Petit colis': 'Colis bu ndaw',
    'Léger, moins de 5 kg': 'Dafa woyof, mu des 5 kilo',
    'Documents': 'Kayit',
    'Enveloppes, contrats, factures': 'Anwelop, kontaraa, faktiir',
    'Grand colis': 'Colis bu mag',
    'Lourd ou encombrant': 'Dafa diis walla mu mag',
    'Repas': 'Lekk',
    'Plats, courses, alimentaire': 'Añ, njënd, lekk',
    'Objet de valeur': 'Lu am njariñ lool',
    'Téléphone, bijoux… code exigé à la remise': 'Telefon, wurus… kood laaj nañu ko ci jox bi',
    'Autre': 'Beneen',
    'Ce qui ne rentre pas ailleurs': 'Lu bokkul ci yi ci kaw',
    'Autres': 'Yeneen',
    '4 choix': '4 tànneef',
    'Changer': 'Soppi',
    'Aucun objet interdit dans le colis': 'Amul dara lu ñu tere ci colis bi',
    'Voir la liste': 'Seet limu bi',
    // Paiement (fenêtre Max it simulée)
    'Max it · Paiement marchand': 'Max it · Fey jaaykat',
    'Sécurisé': 'Aar nañu ko',
    'Marchand': 'Jaaykat',
    'Depuis': 'Jóge',
    'Montant': 'Xaalis bi',
    'Code secret Orange Money': 'Kood bu sutura Orange Money',
    'Confirmer le paiement': 'Dëggal fey bi',
    'Paiement reçu': 'Fey bi agsi na',
    'Suivre ma course': 'Topp sama yónnee',
    'Rejouer le paiement': 'Defaat fey bi',
    // Recherche du coursier
    'On cherche votre coursier': 'Ñu ngi wut sa coursier',
    'Simuler : coursier trouvé': 'Misaal : gis nañu coursier',
    'Annuler la course': 'Neenal yónnee bi',
    'Annulation gratuite tant qu’aucun coursier n’a accepté · remboursement automatique sur votre Orange Money': 'Neenal bi amul pay su coursier nangoogul · dinañu la delloo sa xaalis ci sa Orange Money',
    'Coursier trouvé': 'Gis nañu coursier',
    'Votre coursier arrive': 'Sa coursier ngi ñëw',
    'Voir le suivi': 'Topp yónnee bi',
    'Revenir à la recherche': 'Dellu ci wut bi',
    // Suivi
    'Le coursier est en route': 'Coursier bi ngi ci yoon wi',
    'Le coursier va chercher le colis': 'Coursier bi ngi dem jëli colis bi',
    'CODE DE LIVRAISON': 'KOODU YÓNNEE',
    'À donner au coursier à la remise du colis. Ne le communiquez jamais avant.': 'Joxal ko coursier bi bu lay jox colis bi. Bul ko wax kenn bala loolu.',
    'VOTRE COURSIER': 'SA COURSIER',
    'Partager le suivi': 'Séddoo topp bi',
    'Simuler la remise': 'Misaal jox bi',
    'Retour à l’accueil': 'Dellu ci kër gi',
    'Appeler le coursier': 'Woo coursier bi',
    'Écrire au coursier sur WhatsApp': 'Bindal coursier bi ci WhatsApp',
    'Payé': 'Fey na',
    'En route': 'Ci yoon wi',
    'Récupéré': 'Jël na ko',
    'Livré': 'Agsi na',
    // Livré
    'Colis livré': 'Colis bi agsi na',
    'PHOTO DE REMISE': 'NATALU JOX BI',
    'Agrandir': 'Mag ko',
    'Colis devant la porte bleue': 'Colis bi ci kanamu bunt bu bulo bi',
    'Photo du colis remis devant la porte': 'Natalu colis bi ñu jox ci kanamu bunt bi',
    'NOTEZ LE COURSIER': 'NÒTAL COURSIER BI',
    'POURBOIRE': 'NDEWENEL',
    '100 % pour le coursier': '100 % ngir coursier bi',
    'Recommander la même course': 'Yónneewaat yónnee bu mel noonu',
    'Rapide': 'Gaaw na',
    'Poli': 'Am na teggin',
    'Colis intact': 'Colis bi yàqoowul',
    'Bien guidé': 'Wone na yoon wi bu baax',
    'Choisir le montant · Orange Money': 'Tànn xaalis bi · Orange Money',
    'Merci': 'Jërëjëf',
    'Merci pour le coursier': 'Jërëjëf ngir coursier bi',
  };

  // Textes avec une partie variable : {x} = n'importe quel morceau (lieu, montant, heure…)
  const PATTERNS = [
    ['Connecté avec Max it · {x}', 'Duggal nga ak Max it · {x}'],
    ['{x} coursiers à moins de 5 min', '{x} coursier ñu des 5 simili'],
    ['1 coursier à moins de 5 min', '1 coursier bu des 5 simili'],
    ['Bienvenue {x}', 'Dalal ak jàmm {x}'],
    ['Bienvenue', 'Dalal ak jàmm'],
    ['Livrée · hier, {x}', 'Agsi na · démb, {x}'],
    ['Livrée · lundi', 'Agsi na · altine'],
    ['Livrée · {x}', 'Agsi na · {x}'],
    ['Livrée', 'Agsi na'],
    ['Départ : {x} (votre position)', 'Fi muy jóge : {x} (fi nga nekk)'],
    ['Repère écrit + vocal {x}', 'Màndarga bu ñu bind + kàddu {x}'],
    ['Repère écrit', 'Màndarga bu ñu bind'],
    ['Repère vocal {x}', 'Màndarga ci kàddu {x}'],
    ['{x} · rempli par Max it', '{x} · Max it moo ko bind'],
    ['Course · {x}', 'Yónnee · {x}'],
    ['Course', 'Yónnee'],
    ['Environ {x} min', 'Lu tollu ci {x} simili'],
    ['Payer {x} avec Orange Money', 'Fey {x} ak Orange Money'],
    ['Payer avec Orange Money', 'Fey ak Orange Money'],
    ['Envoyer {x} avec Orange Money', 'Yónnee {x} ak Orange Money'],
    ['{x} · réf. OM {y}', '{x} · réf. OM {y}'],
    ['Paiement reçu · {x}', 'Fey bi agsi na · {x}'],
    ['On cherche un coursier près de {x}', 'Ñu ngi wut coursier ci wetu {x}'],
    ['Les coursiers proches de {x} reçoivent votre course. En général moins de 2 min.', 'Coursier yi nekk ci wetu {x} jot nañu sa yónnee. Lu ëpp ci 2 simili la.'],
    ['Moto {x} · note {y} · à {z} min', 'Moto {x} · nòt {y} · {z} simili'],
    ['{x} · {y} courses', '{x} · {y} yónnee'],
    ['Arrivée vers {x} · dans {y} min', 'Dina agsi ci {x} · ci {y} simili'],
    ['Au départ vers {x} · dans {y} min', 'Dina àgg fi muy jóge ci {x} · ci {y} simili'],
    ['{x} · remis à {y} avec le code', '{x} · jox nañu ko ci {y} ak kood bi'],
    ['Prise par le coursier à {x}', 'Coursier bi moo ko jël ci {x}'],
    ['Code {x} validé', 'Kood {x} baax na'],
    ['{x} étoiles', '{x} biddiiw'],
    ['{x} étoile', '{x} biddiiw'],
  ];

  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const COMPILED = PATTERNS.map(([fr, wo]) => {
    const names = [];
    const re = new RegExp('^' + esc(fr).replace(/\\\{([xyz])\\\}/g, (_, n) => { names.push(n); return '(.+?)'; }).replace(/ /g, '[\\s\\u00A0\\u202F]') + '$');
    return { re, names, wo };
  });
  const norm = (s) => s.replace(/[  ]/g, ' ');

  // Traduit un texte (en gardant les espaces autour) ; inchangé s'il n'est pas connu
  function toWolof(text) {
    if (!text) return text;
    const m = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
    const core = m[2];
    if (!core) return text;
    let out = EXACT[core] || EXACT[norm(core)];
    if (!out) {
      for (const p of COMPILED) {
        const r = core.match(p.re);
        if (r) { out = p.names.reduce((s, n, i) => s.replace('{' + n + '}', r[i + 1]), p.wo); break; }
      }
    }
    return out ? m[1] + out + m[3] : text;
  }

  window.DEMO_WO = { EXACT, PATTERNS, toWolof };
})();
