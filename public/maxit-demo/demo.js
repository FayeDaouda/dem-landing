// Démo web de la mini-app DEM dans Max it — état partagé entre les écrans.
//
// RÉEL : la recherche d'adresse (routes publiques api.dem.sn/public/places/*,
// limitées à la région de Dakar).
// SIMULÉ : la connexion Max it, le paiement Orange Money, la recherche du
// coursier, le suivi et la livraison. AUCUNE course n'est créée et aucun
// paiement n'est demandé : cette page n'appelle jamais /orders ni /pay.
//
// PRIX : barème de DÉMONSTRATION, ce n'est PAS le tarif DEM (le vrai prix
// vient de /orders/estimate, qui demande une session). Distance de trajet
// estimée = vol d'oiseau × 1,3 ; course = 1 000 F + 250 F par km, arrondie
// à 50 F, au moins 1 000 F ; Express = + 500 F ; frais DEM = 300 F.
(function () {
  const API = 'https://api.dem.sn/public/places';
  // Point de départ fictif de la démo : Médina, rue 22 (« votre position »)
  const PICKUP = { name: 'Médina, rue 22', lat: 14.6789, lng: -17.4573 };
  const PIN = 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z';
  const SHOP = 'M4 9h16l-1 11H5zM8 9V7a4 4 0 0 1 8 0v2';
  const SHOP_CATEGORIES = new Set(['MARCHE', 'COMMERCE', 'SHOPPING', 'MARKET', 'RESTAURANT', 'SUPERMARCHE']);
  const session = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()).replace(/-/g, '');

  const routeKm = (a, b) => {
    const R = 6371, rad = (d) => (d * Math.PI) / 180;
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h)) * 1.3;
  };
  const kmLabel = (km) => (Number.isFinite(km) ? km.toFixed(1).replace('.', ',') + ' km' : '');
  const fmt = (n) => n.toLocaleString('fr-FR').replace(/[   ]/g, ' ') + ' F';

  const toItem = (r) => {
    const hasPos = Number.isFinite(r.lat) && Number.isFinite(r.lng);
    return {
      id: r.id, name: r.name || 'Lieu', sub: r.secondary || r.address || 'Dakar',
      lat: hasPos ? r.lat : null, lng: hasPos ? r.lng : null,
      km: hasPos ? kmLabel(routeKm(PICKUP, r)) : '',
      icon: SHOP_CATEGORIES.has(String(r.category || '').toUpperCase()) ? SHOP : PIN,
    };
  };
  const getJSON = async (url) => {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  };

  let popularCache = null;
  const DEMO = {
    pickup: PICKUP,
    dest: null, // { name, sub, lat, lng, km }
    total: 2100,
    fmt,
    popular() {
      popularCache = popularCache || getJSON(`${API}/popular`).then((d) => (d.results || []).map(toItem));
      return popularCache;
    },
    search(q) {
      const u = `${API}/search?q=${encodeURIComponent(q.trim())}&sessionToken=${session}`;
      return getJSON(u).then((d) => (d.results || []).map(toItem));
    },
    // Choix d'un résultat : coordonnées via /details si la recherche ne les donne pas
    async choose(item) {
      let { lat, lng } = item;
      if (!Number.isFinite(lat) && item.id) {
        try {
          const d = await getJSON(`${API}/details?placeId=${encodeURIComponent(item.id)}&sessionToken=${session}`);
          if (Number.isFinite(d.lat) && Number.isFinite(d.lng)) { lat = d.lat; lng = d.lng; }
        } catch (_) { /* on garde le lieu sans distance */ }
      }
      const km = Number.isFinite(lat) ? routeKm(PICKUP, { lat, lng }) : null;
      DEMO.dest = { name: item.name, sub: item.sub, lat, lng, km };
      DEMO.total = DEMO.course(false) + 300;
    },
    course(express) {
      const km = DEMO.dest && Number.isFinite(DEMO.dest.km) ? DEMO.dest.km : null;
      if (km === null) return express ? 2300 : 1800; // valeurs de la maquette
      const base = Math.max(1000, Math.round((1000 + 250 * km) / 50) * 50);
      return express ? base + 500 : base;
    },
    minutes(express) {
      const km = DEMO.dest && Number.isFinite(DEMO.dest.km) ? DEMO.dest.km : null;
      if (km === null) return express ? 20 : 35;
      const ride = Math.max(5, Math.round((km / 22) * 60)); // moto à 22 km/h en ville
      return express ? ride + 5 : ride + 15;
    },
    // Remplacements des textes d'exemple de la maquette par le lieu choisi
    replacements(screen) {
      const list = [];
      if (['Paiement', 'Recherche'].includes(screen)) list.push(['2 100 F', fmt(DEMO.total)]);
      if (DEMO.dest) {
        const km = kmLabel(DEMO.dest.km);
        list.push(['Mermoz-Sacré-Cœur, Dakar · 3,2 km', km ? `${DEMO.dest.sub} · ${km}` : DEMO.dest.sub]);
        list.push(['Mermoz, rue MZ-14', DEMO.dest.name]);
        if (km) list.push(['3,2 km', km]);
      }
      return list;
    },
  };
  window.DEMO = DEMO;
})();
