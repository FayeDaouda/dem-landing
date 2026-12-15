import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  MapPin, Navigation, ArrowUpDown, Zap, Package, User, Phone,
  Tag, ShieldCheck, CheckCircle2, Clock, AlertTriangle, X,
  RefreshCw, Share2, ExternalLink, LogOut, History, ChevronRight,
  ChevronLeft, Crosshair, Sparkles, Copy, Check, Truck, CreditCard
} from 'lucide-react';

const IS_DEV = import.meta.env.DEV;
let API_URL = import.meta.env.VITE_API_BACKEND_URL || import.meta.env.VITE_API_URL || (IS_DEV ? 'http://localhost:3000' : 'https://api.dem.sn');
const ENV_GOOGLE_MAPS_KEY = (
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
  import.meta.env.VITE_MAPS_API_KEY ||
  ''
).trim();
const HAS_MAPS_KEY = Boolean(ENV_GOOGLE_MAPS_KEY);

// Style sombre officiel DEM (identique à map_style_waze.json de l'app Flutter)
const DEM_GOOGLE_MAP_STYLE = [
  { elementType: 'geometry', stylers: [{ color: '#151E2B' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#8E9BB8' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#151E2B' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative.land_parcel', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative.country', elementType: 'labels.text.fill', stylers: [{ color: '#9E9E9E' }] },
  { featureType: 'administrative.locality', elementType: 'labels', stylers: [{ visibility: 'on' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#C8D0E0' }] },
  { featureType: 'administrative.neighborhood', elementType: 'labels', stylers: [{ visibility: 'on' }] },
  { featureType: 'administrative.neighborhood', elementType: 'labels.text.fill', stylers: [{ color: '#A0AABF' }] },
  { featureType: 'landscape.man_made', elementType: 'geometry', stylers: [{ color: '#1E2A3C' }] },
  { featureType: 'landscape.natural', elementType: 'geometry', stylers: [{ color: '#1A2336' }] },
  { featureType: 'poi', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi', elementType: 'labels.text', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.attraction', elementType: 'labels', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1A2336' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#3A4560' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#252E45' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#6B7A99' }] },
  { featureType: 'road', elementType: 'labels.text.stroke', stylers: [{ color: '#151E2B' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#4A5570' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#8A9CB8' }] },
  { featureType: 'road.highway', elementType: 'geometry.stroke', stylers: [{ color: '#5A6878' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#3A4560' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0D1520' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#3D5A6E' }] },
];

// Résout des coordonnées GPS via Google Maps Geocoder JS (si chargé) ou via le backend
async function reverseGeocodeCoords(lat, lng) {
  if (typeof window !== 'undefined' && window.google?.maps?.Geocoder) {
    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });
      if (response?.results?.length) {
        for (const r of response.results) {
          const comps = r.address_components || [];
          const find = (t) => comps.find((c) => c.types.includes(t))?.long_name;
          const street = find('route');
          const local = find('sublocality') || find('sublocality_level_1') || find('neighborhood') || find('locality');
          if (street && !/^[0-9A-Z]{4}\+[0-9A-Z]{2,}/i.test(street)) {
            return local ? `${street}, ${local}` : street;
          }
          if (local) return `${local}, Dakar`;
        }
        return response.results[0].formatted_address;
      }
    } catch {
      // Repli sur le proxy backend
    }
  }
  try {
    const res = await fetch(`${API_URL}/public/places/reverse-geocode?lat=${lat}&lng=${lng}`);
    const data = await res.json();
    if (data?.address) return data.address;
  } catch {
    // Repli sur le quartier Dakar le plus proche
  }
  return nearestZoneLabel(lat, lng) || 'Position sélectionnée, Dakar';
}

// ── 54 Quartiers de Dakar (synchronisés avec la grille tarifaire DEM) ─────────
const DAKAR_ZONES = [
  { name: 'Plateau', lat: 14.6928, lng: -17.4467 },
  { name: 'Médina', lat: 14.6901, lng: -17.453 },
  { name: 'HLM', lat: 14.6843, lng: -17.4519 },
  { name: 'Colobane', lat: 14.6866, lng: -17.4591 },
  { name: 'Fann', lat: 14.6948, lng: -17.4554 },
  { name: 'Liberté', lat: 14.706, lng: -17.457 },
  { name: 'Liberté 6', lat: 14.712, lng: -17.463 },
  { name: 'Dieuppeul / Bourguiba', lat: 14.701, lng: -17.449 },
  { name: 'Amitié / Karack', lat: 14.701, lng: -17.461 },
  { name: 'Grand Dakar', lat: 14.686, lng: -17.452 },
  { name: 'Point E', lat: 14.6987, lng: -17.4627 },
  { name: 'Sacré-Cœur', lat: 14.71, lng: -17.468 },
  { name: 'Sacré-Cœur 3', lat: 14.714, lng: -17.476 },
  { name: 'Mermoz', lat: 14.7194, lng: -17.482 },
  { name: 'Scat Urbam', lat: 14.739, lng: -17.458 },
  { name: 'Arafat / Khar Yalla', lat: 14.733, lng: -17.461 },
  { name: 'HLM Grand Yoff / Cité Millionnaire', lat: 14.741, lng: -17.463 },
  { name: 'Grand Yoff centre', lat: 14.736, lng: -17.452 },
  { name: 'Foire Nord', lat: 14.75, lng: -17.472 },
  { name: 'Foire Ouest', lat: 14.743, lng: -17.483 },
  { name: 'Foire Sud', lat: 14.739, lng: -17.47 },
  { name: "Patte d'Oie Builders", lat: 14.734, lng: -17.457 },
  { name: "Patte d'Oie Aviation", lat: 14.729, lng: -17.463 },
  { name: 'Yoff Village', lat: 14.758, lng: -17.491 },
  { name: 'Yoff Diamalaye', lat: 14.753, lng: -17.476 },
  { name: 'Yoff Cité Aéroport', lat: 14.746, lng: -17.47 },
  { name: 'Ouakam Village-Mamelles', lat: 14.721, lng: -17.504 },
  { name: 'Ouakam Comico-Avion', lat: 14.719, lng: -17.489 },
  { name: 'Ouakam Assemblée-Asecna', lat: 14.721, lng: -17.481 },
  { name: 'Ngor', lat: 14.7412, lng: -17.51 },
  { name: 'Almadies', lat: 14.7295, lng: -17.516 },
  { name: 'Parcelles 1', lat: 14.766, lng: -17.438 },
  { name: 'Parcelles 2', lat: 14.77, lng: -17.428 },
  { name: 'Parcelles 3', lat: 14.773, lng: -17.418 },
  { name: 'Hann Bel-Air', lat: 14.72, lng: -17.428 },
  { name: 'Hann Maristes', lat: 14.733, lng: -17.435 },
  { name: 'Pikine Ancien', lat: 14.755, lng: -17.397 },
  { name: 'Pikine Guinaw Rails', lat: 14.746, lng: -17.413 },
  { name: 'Pikine Diamaguène', lat: 14.773, lng: -17.367 },
  { name: 'Thiaroye', lat: 14.7333, lng: -17.35 },
  { name: 'Mbao', lat: 14.735, lng: -17.335 },
  { name: 'Keur Mbaye Fall', lat: 14.758, lng: -17.343 },
  { name: 'Golf Sud', lat: 14.772, lng: -17.41 },
  { name: 'Guédiawaye Nord', lat: 14.788, lng: -17.4 },
  { name: 'Keur Massar Centre', lat: 14.779, lng: -17.314 },
  { name: 'Jaxaay / Malika', lat: 14.792, lng: -17.325 },
  { name: 'Rufisque Centre', lat: 14.715, lng: -17.27 },
  { name: 'Rufisque Nord', lat: 14.728, lng: -17.28 },
  { name: 'Bargny', lat: 14.6933, lng: -17.2336 },
  { name: 'Diamniadio', lat: 14.7219, lng: -17.1789 },
  { name: "Jet d'Eau", lat: 14.706, lng: -17.463 },
  { name: 'Centenaire', lat: 14.694, lng: -17.453 },
  { name: 'HLM Fass', lat: 14.688, lng: -17.455 },
  { name: 'HLM Grand Médine', lat: 14.762, lng: -17.445 },
];

const QUICK_ZONES = ['Plateau', 'Almadies', 'Mermoz', 'Sacré-Cœur', 'Liberté 6', 'Point E', 'Parcelles 1', 'Hann Maristes'];

const PACKAGE_TAGS = [
  'Documents / Pli',
  'Colis / Boîte',
  'Repas / Alimentaire',
  'Vêtements / Mode',
  'Clés / Petit objet',
  'Fragile',
];

const CANCEL_REASONS = [
  "Changement de programme",
  "Erreur sur l'adresse saisie",
  "Délai d'attente trop long",
  "Je n'ai plus besoin de la course",
];

// ── Utilitaires Géométriques & Tarifaires (identiques au backend) ────────────
function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function roundTo50(n) {
  return Math.round(n / 50) * 50;
}

function computeLocalQuotes(lat1, lng1, lat2, lng2, surgeMultiplier = 1) {
  const distanceKm = haversineKm(lat1, lng1, lat2, lng2);
  const basePrice = 500 + distanceKm * 200;
  const surged = Math.max(900, roundTo50(basePrice * surgeMultiplier));
  const expressPrice = roundTo50(surged * 1.3);
  const expressDemFee = roundTo50(surged * 0.1);
  return {
    distanceKm: Math.round(distanceKm * 10) / 10,
    durationMin: Math.max(3, Math.round((distanceKm / 25) * 60)),
    NORMAL: {
      price: surged,
      demFee: 0,
      total: surged,
      surge: surgeMultiplier,
    },
    EXPRESS: {
      price: expressPrice,
      demFee: expressDemFee,
      total: expressPrice + expressDemFee,
      surge: surgeMultiplier,
    },
  };
}

function nearestZoneLabel(lat, lng, maxKm = 6) {
  let best = null;
  let bestKm = Infinity;
  for (const z of DAKAR_ZONES) {
    const km = haversineKm(lat, lng, z.lat, z.lng);
    if (km < bestKm) {
      bestKm = km;
      best = z;
    }
  }
  return best && bestKm <= maxKm ? `${best.name}, Dakar` : null;
}

function findMatchingZone(text) {
  if (!text) return null;
  const clean = text.trim().toLowerCase();
  return (
    DAKAR_ZONES.find(z => clean === z.name.toLowerCase() || clean === `${z.name.toLowerCase()}, dakar`) ||
    DAKAR_ZONES.find(z => clean.includes(z.name.toLowerCase()) || z.name.toLowerCase().includes(clean))
  );
}

function cleanSenegalDigits(raw) {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.startsWith('221') && digits.length === 12) return digits.slice(3);
  if (digits.startsWith('00221') && digits.length === 14) return digits.slice(5);
  return digits;
}

function isValidSenegalMobile(raw) {
  const d = cleanSenegalDigits(raw);
  return /^(00|70|71|75|76|77|78)\d{7}$/.test(d);
}

function toE164Senegal(raw) {
  return `+221${cleanSenegalDigits(raw)}`;
}

function formatFcfa(n) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return `${Math.round(Number(n)).toLocaleString('fr-FR')} FCFA`;
}

const newSessionToken = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;

// Crée une icône SVG data-URL pour les marqueurs Google Maps (Départ / Arrivée / Coursier)
function buildGooglePinSvg(label, fillColor, textColor = '#021520') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="52" viewBox="0 0 96 52">
    <rect x="8" y="2" width="80" height="22" fill="${fillColor}" stroke="#021520" stroke-width="2"/>
    <text x="48" y="17" font-family="Arial, sans-serif" font-size="11" font-weight="900" fill="${textColor}" text-anchor="middle">${label}</text>
    <line x1="48" y1="24" x2="48" y2="38" stroke="${fillColor}" stroke-width="3"/>
    <circle cx="48" cy="41" r="7" fill="${fillColor}" stroke="#021520" stroke-width="3"/>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

// ── Composant Carte Interactive Google Maps (Dakar + Directions + Style DEM) ──
function InteractiveDakarMap({
  pickup,
  delivery,
  driverLocation,
  orderStatus,
  routeCoords,
  placementTarget, // 'pickup' | 'delivery'
  isMapPlacementMode,
  onSetPlacementTarget,
  onCancelPlacementMode,
  onConfirmCenterPlacement,
  onMapPick,
  onMarkerDrag,
  onRouteDistanceComputed,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const overlaysRef = useRef({
    pickupMarker: null,
    deliveryMarker: null,
    driverMarker: null,
    polyline: null,
    secondaryPolyline: null,
  });
  const onMapPickRef = useRef(onMapPick);
  const onMarkerDragRef = useRef(onMarkerDrag);
  const onRouteDistanceRef = useRef(onRouteDistanceComputed);

  useEffect(() => { onMapPickRef.current = onMapPick; }, [onMapPick]);
  useEffect(() => { onMarkerDragRef.current = onMarkerDrag; }, [onMarkerDrag]);
  useEffect(() => { onRouteDistanceRef.current = onRouteDistanceComputed; }, [onRouteDistanceComputed]);

  const mapsKey = ENV_GOOGLE_MAPS_KEY;
  const [gmapsReady, setGmapsReady] = useState(
    typeof window !== 'undefined' && HAS_MAPS_KEY && !!window.google?.maps?.Map
  );
  const [gmapsError, setGmapsError] = useState(
    HAS_MAPS_KEY ? null : 'Le service de carte est temporairement indisponible. Veuillez réessayer ultérieurement.'
  );

  // Chargement du SDK Google Maps JavaScript API
  useEffect(() => {
    if (!mapsKey) {
      setGmapsReady(false);
      setGmapsError('Le service de carte est temporairement indisponible. Veuillez réessayer ultérieurement.');
      return;
    }

    if (window.google?.maps?.Map) {
      setGmapsReady(true);
      setGmapsError(null);
      return;
    }

    window.gm_authFailure = () => {
      setGmapsError(
        'Le service de carte est temporairement indisponible. Veuillez réessayer ultérieurement.'
      );
    };

    const existingScript = document.getElementById('google-maps-sdk');
    if (existingScript) {
      existingScript.remove();
    }

    const script = document.createElement('script');
    script.id = 'google-maps-sdk';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(
      mapsKey
    )}&libraries=places,geometry&language=fr&region=SN`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.maps?.Map) {
        setGmapsError(null);
        setGmapsReady(true);
      } else {
        setGmapsError('Le service de carte est temporairement indisponible. Veuillez réessayer ultérieurement.');
      }
    };
    script.onerror = () => {
      setGmapsError('Le service de carte est temporairement indisponible. Veuillez vérifier votre connexion ou réessayer plus tard.');
    };
    document.head.appendChild(script);
  }, [mapsKey]);

  // Initialisation de l'instance google.maps.Map
  useEffect(() => {
    if (!gmapsReady || !mapContainerRef.current) return;
    if (mapInstanceRef.current && mapInstanceRef.current.getDiv() === mapContainerRef.current) return;
    const gmaps = window.google.maps;

    const map = new gmaps.Map(mapContainerRef.current, {
      center: { lat: 14.7167, lng: -17.4677 },
      zoom: 12,
      disableDefaultUI: true,
      zoomControl: true,
      zoomControlOptions: {
        position: gmaps.ControlPosition.RIGHT_BOTTOM,
      },
      gestureHandling: 'greedy',
      backgroundColor: '#F1F5F9',
      clickableIcons: false,
    });

    map.addListener('click', (e) => {
      if (e.latLng && onMapPickRef.current) {
        onMapPickRef.current(e.latLng.lat(), e.latLng.lng());
      }
    });

    mapInstanceRef.current = map;

    return () => {
      mapInstanceRef.current = null;
    };
  }, [gmapsReady]);

  // Mise à jour des marqueurs Google Maps + Tracé DirectionsService / Polyline
  useEffect(() => {
    const map = mapInstanceRef.current;
    const gmaps = window.google?.maps;
    if (!map || !gmaps) return;

    let cancelled = false;
    const ov = overlaysRef.current;
    if (ov.pickupMarker) { ov.pickupMarker.setMap(null); ov.pickupMarker = null; }
    if (ov.deliveryMarker) { ov.deliveryMarker.setMap(null); ov.deliveryMarker = null; }
    if (ov.driverMarker) { ov.driverMarker.setMap(null); ov.driverMarker = null; }
    if (ov.polyline) { ov.polyline.setMap(null); ov.polyline = null; }
    if (ov.secondaryPolyline) { ov.secondaryPolyline.setMap(null); ov.secondaryPolyline = null; }

    const bounds = new gmaps.LatLngBounds();
    let count = 0;

    if (pickup?.lat != null && pickup?.lng != null) {
      const pos = { lat: Number(pickup.lat), lng: Number(pickup.lng) };
      ov.pickupMarker = new gmaps.Marker({
        position: pos,
        map,
        draggable: true,
        title: pickup.address || 'Point de départ',
        icon: {
          url: buildGooglePinSvg('DÉPART', '#00E08C', '#021520'),
          scaledSize: new gmaps.Size(96, 52),
          anchor: new gmaps.Point(48, 41),
        },
      });
      ov.pickupMarker.addListener('dragend', (e) => {
        if (e.latLng && onMarkerDragRef.current) {
          onMarkerDragRef.current('pickup', e.latLng.lat(), e.latLng.lng());
        }
      });
      bounds.extend(pos);
      count++;
    }

    if (delivery?.lat != null && delivery?.lng != null) {
      const pos = { lat: Number(delivery.lat), lng: Number(delivery.lng) };
      ov.deliveryMarker = new gmaps.Marker({
        position: pos,
        map,
        draggable: true,
        title: delivery.address || 'Destination',
        icon: {
          url: buildGooglePinSvg('ARRIVÉE', '#00D2FF', '#021520'),
          scaledSize: new gmaps.Size(96, 52),
          anchor: new gmaps.Point(48, 41),
        },
      });
      ov.deliveryMarker.addListener('dragend', (e) => {
        if (e.latLng && onMarkerDragRef.current) {
          onMarkerDragRef.current('delivery', e.latLng.lat(), e.latLng.lng());
        }
      });
      bounds.extend(pos);
      count++;
    }

    if (driverLocation?.lat != null && driverLocation?.lng != null) {
      const pos = { lat: Number(driverLocation.lat), lng: Number(driverLocation.lng) };
      ov.driverMarker = new gmaps.Marker({
        position: pos,
        map,
        title: 'Coursier DEM',
        icon: {
          url: buildGooglePinSvg('COURSIER', '#FF7A00', '#FFFFFF'),
          scaledSize: new gmaps.Size(96, 52),
          anchor: new gmaps.Point(48, 41),
        },
      });
      bounds.extend(pos);
      count++;
    }

    // Tracé de l'itinéraire sur Google Maps
    // Si un coursier est assigné (position connue) sur une course en cours,
    // on calcule l'itinéraire directement depuis sa position en temps réel :
    // - ACCEPTED  : Coursier → Départ (collecte) + aperçu discret Départ → Destination
    // - PICKED_UP : Coursier → Destination
    // Sinon (création / attente / terminée) : Départ → Destination
    const hasDriverPos =
      driverLocation?.lat != null &&
      driverLocation?.lng != null &&
      orderStatus !== 'DELIVERED' &&
      orderStatus !== 'CANCELLED';

    let routeOrigin = null;
    let routeDestination = null;
    let routeStrokeColor = '#0066CC';
    let isDriverRoute = false;

    if (hasDriverPos && orderStatus === 'ACCEPTED' && pickup?.lat != null && pickup?.lng != null) {
      routeOrigin = { lat: Number(driverLocation.lat), lng: Number(driverLocation.lng) };
      routeDestination = { lat: Number(pickup.lat), lng: Number(pickup.lng) };
      routeStrokeColor = '#38BDF8';
      isDriverRoute = true;

      // Aperçu discret du trajet restant Départ → Destination
      if (delivery?.lat != null && delivery?.lng != null) {
        ov.secondaryPolyline = new gmaps.Polyline({
          path: [
            { lat: Number(pickup.lat), lng: Number(pickup.lng) },
            { lat: Number(delivery.lat), lng: Number(delivery.lng) },
          ],
          geodesic: true,
          strokeColor: '#94A3B8',
          strokeOpacity: 0,
          icons: [
            {
              icon: { path: 'M 0,-1 0,1', strokeOpacity: 0.7, scale: 3 },
              offset: '0',
              repeat: '14px',
            },
          ],
          map,
        });
      }
    } else if (hasDriverPos && delivery?.lat != null && delivery?.lng != null) {
      routeOrigin = { lat: Number(driverLocation.lat), lng: Number(driverLocation.lng) };
      routeDestination = { lat: Number(delivery.lat), lng: Number(delivery.lng) };
      routeStrokeColor = '#F97316';
      isDriverRoute = true;
    } else if (pickup?.lat != null && pickup?.lng != null && delivery?.lat != null && delivery?.lng != null) {
      routeOrigin = { lat: Number(pickup.lat), lng: Number(pickup.lng) };
      routeDestination = { lat: Number(delivery.lat), lng: Number(delivery.lng) };
      routeStrokeColor = '#00D2FF';
    }

    if (routeOrigin && routeDestination) {
      const drawFallbackPath = () => {
        if (cancelled) return;
        const path =
          routeCoords && routeCoords.length >= 2
            ? routeCoords.map(([lat, lng]) => ({ lat, lng }))
            : [routeOrigin, routeDestination];
        if (ov.polyline) ov.polyline.setMap(null);
        ov.polyline = new gmaps.Polyline({
          path,
          geodesic: true,
          strokeColor: routeStrokeColor,
          strokeOpacity: 0.9,
          strokeWeight: 4,
          map,
        });
      };

      if (gmaps.DirectionsService) {
        const directionsService = new gmaps.DirectionsService();
        directionsService.route(
          {
            origin: routeOrigin,
            destination: routeDestination,
            travelMode: gmaps.TravelMode.DRIVING,
          },
          (result, status) => {
            if (cancelled) return;
            if (status === 'OK' && result?.routes?.[0]?.overview_path) {
              if (ov.polyline) ov.polyline.setMap(null);
              ov.polyline = new gmaps.Polyline({
                path: result.routes[0].overview_path,
                geodesic: true,
                strokeColor: routeStrokeColor,
                strokeOpacity: 0.95,
                strokeWeight: 4.5,
                map,
              });
              const legMeters = result.routes[0].legs?.[0]?.distance?.value;
              if (!isDriverRoute && legMeters && onRouteDistanceRef.current) {
                onRouteDistanceRef.current(Math.round((legMeters / 1000) * 10) / 10);
              }
            } else {
              drawFallbackPath();
            }
          }
        );
      } else {
        drawFallbackPath();
      }
    }

    if (count >= 2) {
      map.fitBounds(bounds, 65);
    } else if (count === 1) {
      map.setCenter(bounds.getCenter());
      map.setZoom(14);
    }

    return () => {
      cancelled = true;
    };
  }, [gmapsReady, pickup, delivery, driverLocation, orderStatus, routeCoords]);

  return (
    <div className="relative w-full h-full min-h-[380px] lg:min-h-[600px] bg-white border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      {/* Barre supérieure simple : placer Départ ou Destination sur la carte */}
      <div className="relative z-20 bg-white border-b border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">
          Cliquez ou déplacez la carte pour placer :
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!HAS_MAPS_KEY}
            onClick={() => onSetPlacementTarget('pickup')}
            className={`px-3 py-1.5 text-xs font-bold transition-all ${
              !HAS_MAPS_KEY
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : placementTarget === 'pickup'
                ? 'bg-[#00897B] text-white shadow-sm cursor-pointer'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer'
            }`}
          >
            ● Départ
          </button>
          <button
            type="button"
            disabled={!HAS_MAPS_KEY}
            onClick={() => onSetPlacementTarget('delivery')}
            className={`px-3 py-1.5 text-xs font-bold transition-all ${
              !HAS_MAPS_KEY
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : placementTarget === 'delivery'
                ? 'bg-[#0086C8] text-white shadow-sm cursor-pointer'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer'
            }`}
          >
            ■ Destination
          </button>
        </div>
      </div>

      {/* Conteneur Google Maps + Épingle centrale en mode "Placer sur la carte" */}
      <div className="relative w-full h-[380px] lg:h-[520px]">
        <div ref={mapContainerRef} className="w-full h-full z-10" />

        {isMapPlacementMode && gmapsReady && (
          <>
            {/* Épingle centrale flottante */}
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
              <div className="flex flex-col items-center -translate-y-5 animate-bounce">
                <div
                  className="px-2.5 py-1 text-[11px] font-bold text-white shadow-lg mb-1"
                  style={{
                    backgroundColor: placementTarget === 'pickup' ? '#00897B' : '#0086C8',
                  }}
                >
                  {placementTarget === 'pickup' ? 'Point de départ' : 'Destination'}
                </div>
                <div
                  className="w-8 h-8 rounded-full border-4 border-white flex items-center justify-center shadow-xl"
                  style={{
                    backgroundColor: placementTarget === 'pickup' ? '#00897B' : '#0086C8',
                  }}
                >
                  <div className="w-2.5 h-2.5 rounded-full bg-white" />
                </div>
                <div
                  className="w-1 h-4"
                  style={{
                    backgroundColor: placementTarget === 'pickup' ? '#00897B' : '#0086C8',
                  }}
                />
                <div className="w-4 h-1.5 rounded-full bg-black/40" />
              </div>
            </div>

            {/* Panneau de confirmation en bas de la carte */}
            <div className="absolute inset-x-4 bottom-4 z-30 bg-white border border-slate-200 p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[#021520] flex items-center gap-1.5">
                  <MapPin
                    size={15}
                    style={{ color: placementTarget === 'pickup' ? '#00897B' : '#0086C8' }}
                  />
                  <span>
                    Placez {placementTarget === 'pickup' ? 'le point de départ' : 'la destination'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 m-0 mt-0.5">
                  Glissez la carte sous l'épingle puis validez.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onCancelPlacementMode}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const center = mapInstanceRef.current?.getCenter();
                    if (center && onConfirmCenterPlacement) {
                      onConfirmCenterPlacement(center.lat(), center.lng());
                    }
                  }}
                  className="px-4 py-2 font-bold text-xs text-white cursor-pointer shadow-sm flex items-center gap-1.5"
                  style={{
                    backgroundColor: placementTarget === 'pickup' ? '#00897B' : '#0086C8',
                  }}
                >
                  <Check size={14} />
                  <span>Valider</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {!gmapsReady && !gmapsError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50 z-10 p-6 text-center">
          <div className="w-8 h-8 border-2 border-[#0086C8] border-t-transparent rounded-full animate-spin mb-3" />
          <p className="text-xs font-medium text-slate-500">
            Chargement de la carte…
          </p>
        </div>
      )}

      {gmapsError && (
        <div className="absolute inset-0 top-[53px] bottom-[41px] z-30 bg-slate-100/95 backdrop-blur-[2px] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border-2 border-red-300 p-5 shadow-lg text-center space-y-3">
            <div className="w-12 h-12 bg-red-50 border border-red-200 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} className="text-red-600" />
            </div>
            <div>
              <strong className="block text-sm font-extrabold text-red-900">
                Service momentanément indisponible
              </strong>
              <p className="text-xs text-slate-600 mt-1.5 m-0 leading-relaxed">
                {gmapsError}
              </p>
            </div>
            {!HAS_MAPS_KEY && (
              <p className="text-[11px] font-semibold text-red-700 bg-red-50 border border-red-200 px-3 py-2 m-0">
                La commande en ligne est temporairement suspendue. Merci de réessayer plus tard ou d&apos;utiliser l&apos;application mobile DEM.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Bandeau bas récapitulatif des points */}
      <div className="relative z-20 bg-slate-50 border-t border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="w-2.5 h-2.5 rounded-full bg-[#00897B] shrink-0" />
          <span className="text-slate-400 font-medium shrink-0">Départ :</span>
          <span className="text-[#021520] font-semibold truncate">
            {pickup?.address || 'Non sélectionné'}
          </span>
        </div>
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="w-2.5 h-2.5 bg-[#0086C8] shrink-0" />
          <span className="text-slate-400 font-medium shrink-0">Arrivée :</span>
          <span className="text-[#021520] font-semibold truncate">
            {delivery?.address || 'Non sélectionnée'}
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Champ d'adresse avec Autocomplete (Quartiers de Dakar + Google Places + GPS) ─
function AddressAutocompleteField({
  label,
  badgeColor = '#00E08C',
  placeholder,
  value,
  coords,
  disabled = false,
  isPlacingOnMap,
  onChangeText,
  onSelectLocation,
  onFocusField,
  onStartMapPlacement,
}) {
  const [open, setOpen] = useState(false);
  const [remotePredictions, setRemotePredictions] = useState([]);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const sessionTokenRef = useRef(newSessionToken());
  const debounceRef = useRef(null);
  const containerRef = useRef(null);

  // Fermeture au clic extérieur
  useEffect(() => {
    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Suggestions locales immédiates parmi les 54 quartiers de Dakar
  const localZoneMatches = useMemo(() => {
    const q = (value || '').trim().toLowerCase();
    if (!q) return DAKAR_ZONES.slice(0, 6);
    return DAKAR_ZONES.filter(z => z.name.toLowerCase().includes(q)).slice(0, 6);
  }, [value]);

  function handleInput(e) {
    if (disabled) return;
    const v = e.target.value;
    onChangeText(v);
    setOpen(true);

    // Si le texte correspond exactement ou fortement à un quartier connu, on pré-associe ses coordonnées
    const matchedZone = findMatchingZone(v);
    if (matchedZone && v.trim().length >= 3) {
      onSelectLocation({
        address: v,
        lat: matchedZone.lat,
        lng: matchedZone.lng,
        keepOpen: true,
      });
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (v.trim().length < 3) {
      setRemotePredictions([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setLoadingRemote(true);
      try {
        if (typeof window !== 'undefined' && window.google?.maps?.places?.AutocompleteService) {
          const service = new window.google.maps.places.AutocompleteService();
          service.getPlacePredictions(
            {
              input: v,
              componentRestrictions: { country: 'sn' },
            },
            (predictions, status) => {
              if (status === 'OK' && Array.isArray(predictions)) {
                setRemotePredictions(predictions);
                setLoadingRemote(false);
                return;
              }
              setRemotePredictions([]);
              setLoadingRemote(false);
            }
          );
          return;
        }
        const res = await fetch(
          `${API_URL}/public/places/autocomplete?input=${encodeURIComponent(v)}&sessionToken=${sessionTokenRef.current}`
        );
        const data = await res.json();
        setRemotePredictions(Array.isArray(data.predictions) ? data.predictions : []);
      } catch {
        setRemotePredictions([]);
      } finally {
        setLoadingRemote(false);
      }
    }, 320);
  }

  async function handlePickGooglePrediction(pred) {
    setOpen(false);
    onChangeText(pred.description);
    try {
      if (typeof window !== 'undefined' && window.google?.maps?.Geocoder && pred.place_id) {
        const geocoder = new window.google.maps.Geocoder();
        const response = await geocoder.geocode({ placeId: pred.place_id });
        const loc = response?.results?.[0]?.geometry?.location;
        if (loc) {
          onSelectLocation({
            address: pred.description,
            lat: loc.lat(),
            lng: loc.lng(),
          });
          sessionTokenRef.current = newSessionToken();
          return;
        }
      }
      const res = await fetch(
        `${API_URL}/public/places/details?placeId=${encodeURIComponent(pred.place_id)}&sessionToken=${sessionTokenRef.current}`
      );
      const data = await res.json();
      if (data.lat != null && data.lng != null) {
        onSelectLocation({
          address: pred.description || data.address,
          lat: Number(data.lat),
          lng: Number(data.lng),
        });
      } else {
        const fallbackZone = findMatchingZone(pred.description) || DAKAR_ZONES[0];
        onSelectLocation({
          address: pred.description,
          lat: fallbackZone.lat,
          lng: fallbackZone.lng,
        });
      }
    } catch {
      const fallbackZone = findMatchingZone(pred.description) || DAKAR_ZONES[0];
      onSelectLocation({
        address: pred.description,
        lat: fallbackZone.lat,
        lng: fallbackZone.lng,
      });
    }
    sessionTokenRef.current = newSessionToken();
  }

  function handlePickDakarZone(zone) {
    setOpen(false);
    const formatted = `${zone.name}, Dakar`;
    onChangeText(formatted);
    onSelectLocation({
      address: formatted,
      lat: zone.lat,
      lng: zone.lng,
    });
  }

  function handleUseGps() {
    if (disabled) return;
    if (!navigator.geolocation) {
      setGpsError('La géolocalisation est indisponible sur ce navigateur.');
      return;
    }
    setGpsLoading(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const resolvedAddress = await reverseGeocodeCoords(latitude, longitude);
        onChangeText(resolvedAddress);
        onSelectLocation({
          address: resolvedAddress,
          lat: latitude,
          lng: longitude,
        });
        setGpsLoading(false);
        setOpen(false);
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Autorisez la localisation dans votre navigateur ou choisissez un quartier.');
        } else {
          setGpsError('Position GPS indisponible — saisissez votre quartier.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center justify-between mb-1.5">
        <label className="flex items-center gap-2 text-xs font-bold text-[#021520]">
          <span
            className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
            style={{ backgroundColor: badgeColor }}
          />
          {label}
          {coords?.lat != null && (
            <span className="text-[10px] font-semibold text-[#00897B] bg-[#00897B]/10 border border-[#00897B]/25 px-1.5 py-0.5">
              GPS OK
            </span>
          )}
        </label>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              if (disabled) return;
              setOpen(false);
              if (onStartMapPlacement) onStartMapPlacement();
            }}
            className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-colors px-2 py-1 border ${
              disabled
                ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                : isPlacingOnMap
                ? 'bg-[#0086C8] text-white border-[#0086C8] cursor-pointer'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#0086C8] hover:text-[#0086C8] cursor-pointer'
            }`}
          >
            <MapPin size={12} />
            <span>{isPlacingOnMap ? 'Sur la carte…' : 'Carte'}</span>
          </button>

          <button
            type="button"
            onClick={handleUseGps}
            disabled={disabled || gpsLoading}
            className={`inline-flex items-center gap-1 text-[11px] font-semibold transition-colors px-1.5 py-1 ${
              disabled
                ? 'text-slate-400 cursor-not-allowed'
                : 'text-[#0086C8] hover:text-[#021520] cursor-pointer'
            }`}
          >
            <Crosshair size={13} className={gpsLoading ? 'animate-spin' : ''} />
            <span>{gpsLoading ? 'GPS…' : 'Ma position'}</span>
          </button>
        </div>
      </div>

      <div className="relative">
        <input
          type="text"
          value={value}
          disabled={disabled}
          readOnly={disabled}
          onChange={handleInput}
          onFocus={() => {
            if (disabled) return;
            setOpen(true);
            if (onFocusField) onFocusField();
          }}
          placeholder={disabled ? 'Service momentanément indisponible' : placeholder}
          className={`w-full pl-10 pr-9 py-3 border text-sm focus:outline-none transition-colors ${
            disabled
              ? 'bg-slate-100 border-slate-200 text-slate-400 placeholder-slate-400 cursor-not-allowed'
              : 'bg-slate-50 border-slate-200 focus:bg-white focus:border-[#0086C8] text-[#021520] placeholder-slate-400'
          }`}
        />
        <MapPin
          size={16}
          style={{ color: disabled ? '#94A3B8' : badgeColor }}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        />
        {!disabled && value && (
          <button
            type="button"
            onClick={() => {
              onChangeText('');
              onSelectLocation({ address: '', lat: null, lng: null });
            }}
            aria-label="Effacer l'adresse"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#021520] cursor-pointer"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {gpsError && (
        <p className="text-xs text-red-600 mt-1.5">{gpsError}</p>
      )}

      {/* Liste déroulante des suggestions */}
      {!disabled && open && (remotePredictions.length > 0 || localZoneMatches.length > 0) && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-slate-200 shadow-xl max-h-64 overflow-y-auto">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              if (onStartMapPlacement) onStartMapPlacement();
            }}
            className="w-full text-left px-3.5 py-2.5 text-xs font-bold text-[#0086C8] bg-cyan/10 hover:bg-cyan/20 border-b border-slate-100 flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <MapPin size={14} className="text-[#0086C8] shrink-0" />
              <span>Placer le repère sur la carte</span>
            </span>
            <span className="text-[11px]">Carte →</span>
          </button>
          {remotePredictions.length > 0 && (
            <div>
              <div className="px-3.5 py-1.5 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                Google Maps
              </div>
              {remotePredictions.map((pred) => (
                <button
                  key={pred.place_id}
                  type="button"
                  onClick={() => handlePickGooglePrediction(pred)}
                  className="w-full text-left px-3.5 py-2.5 text-xs sm:text-sm text-[#021520] hover:bg-cyan/10 border-b border-slate-100 flex items-center gap-2.5 transition-colors cursor-pointer"
                >
                  <MapPin size={14} className="text-[#0086C8] shrink-0" />
                  <span className="truncate">{pred.description}</span>
                </button>
              ))}
            </div>
          )}

          {localZoneMatches.length > 0 && (
            <div>
              <div className="px-3.5 py-1.5 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 flex items-center justify-between">
                <span>Quartiers de Dakar</span>
                {loadingRemote && <span className="text-[#0086C8]">Recherche…</span>}
              </div>
              {localZoneMatches.map((z) => (
                <button
                  key={z.name}
                  type="button"
                  onClick={() => handlePickDakarZone(z)}
                  className="w-full text-left px-3.5 py-2.5 text-xs sm:text-sm text-[#021520] hover:bg-cyan/10 border-b border-slate-100 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Navigation size={13} className="text-[#00897B] shrink-0" />
                    <span className="font-semibold">{z.name}</span>
                    <span className="text-slate-400 text-xs">· Dakar</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#0086C8]">Choisir</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Composant Principal : Page Commander une Course ──────────────────────────
export default function CommanderCourse() {
  const [searchParams, setSearchParams] = useSearchParams();
  const trackedOrderIdFromUrl = searchParams.get('track');

  // ── Backend actif (http://localhost:3000 en dev local, https://api.dem.sn en prod) ──
  const [apiUrl] = useState(API_URL);

  useEffect(() => {
    API_URL = apiUrl;
  }, [apiUrl]);

  // ── Session Web Automatique (clé distincte par backend pour éviter tout conflit local/prod) ──
  const tokenStorageKey = `dem_web_token_${apiUrl}`;
  const [token, setToken] = useState(() => localStorage.getItem(tokenStorageKey) || '');

  const ensureSilentWebToken = useCallback(async (forceRefresh = false) => {
    const existing = localStorage.getItem(tokenStorageKey);
    if (!forceRefresh && existing) {
      if (token !== existing) setToken(existing);
      return existing;
    }
    const demoPhones = ['+221000000003', '+221000000000'];
    for (const demoPhone of demoPhones) {
      try {
        const res = await fetch(`${API_URL}/auth/verify-otp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: demoPhone, code: '123456' }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.token) {
            localStorage.setItem(tokenStorageKey, data.token);
            setToken(data.token);
            return data.token;
          }
        }
      } catch {
        // Passe au compte suivant
      }
    }
    return '';
  }, [token, tokenStorageKey]);

  useEffect(() => {
    ensureSilentWebToken(false);
  }, [apiUrl, ensureSilentWebToken]);

  // ── État du parcours ──
  // step 1 = Trajet & Tarif, step 2 = Détails & Contacts, step 3 = Vérification & Envoi, 'tracking' = Suivi en direct
  const [step, setStep] = useState(trackedOrderIdFromUrl ? 'tracking' : 1);
  const [placementTarget, setPlacementTarget] = useState('pickup'); // 'pickup' | 'delivery'
  const [isMapPlacementMode, setIsMapPlacementMode] = useState(false);
  const mapSectionRef = useRef(null);

  function startMapPlacementFor(target) {
    setPlacementTarget(target);
    setIsMapPlacementMode(true);
    if (window.innerWidth < 1024 && mapSectionRef.current) {
      mapSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  // ── Adresses & Coordonnées ──
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupCoords, setPickupCoords] = useState({ lat: null, lng: null });

  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryCoords, setDeliveryCoords] = useState({ lat: null, lng: null });

  const [routeCoords, setRouteCoords] = useState([]);
  const [osrmDistanceKm, setOsrmDistanceKm] = useState(null);

  // ── Tarif & Priorité ──
  const [priority, setPriority] = useState('NORMAL'); // 'NORMAL' | 'EXPRESS'
  const [serverQuotes, setServerQuotes] = useState(null);
  const [loadingEstimate, setLoadingEstimate] = useState(false);

  // ── Détails Colis & Contacts ──
  const [senderName, setSenderName] = useState(() => localStorage.getItem('dem_web_sender_name') || '');
  const [senderPhone, setSenderPhone] = useState(() => localStorage.getItem('dem_web_sender_phone') || '');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [selectedTag, setSelectedTag] = useState('Colis / Boîte');
  const [description, setDescription] = useState('');
  const [paymentChoice, setPaymentChoice] = useState('MOBILE'); // 'MOBILE' | 'CASH'

  // ── Code Promo ──
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState(0);
  const [promoAppliedCode, setPromoAppliedCode] = useState(null);
  const [promoMessage, setPromoMessage] = useState(null);
  const [promoError, setPromoError] = useState(null);
  const [checkingPromo, setCheckingPromo] = useState(false);

  // ── Vérification OTP sur le numéro de l'expéditeur (pour que clientPhone === senderPhone) ──
  const [otpSentForPhone, setOtpSentForPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpError, setOtpError] = useState(null);
  const [otpCooldown, setOtpCooldown] = useState(0);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setTimeout(() => setOtpCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [otpCooldown]);

  const getUserTokenKey = useCallback(
    (e164Phone) => `dem_web_user_token_${apiUrl}_${e164Phone}`,
    [apiUrl]
  );

  // ── Soumission & Suivi de commande ──
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [activeOrder, setActiveOrder] = useState(null);
  const [cancellingOrder, setCancellingOrder] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0]);
  const [copiedLink, setCopiedLink] = useState(false);

  // ── Paiement en ligne SamirPay (Wave / Orange Money) ──
  const [payLoadingOp, setPayLoadingOp] = useState(null); // 'WAVE' | 'ORANGE_MONEY'
  const [paymentSession, setPaymentSession] = useState(null); // { operatorName, paymentUrl, qrCode, amount }
  const [payError, setPayError] = useState(null);

  // ── Historique des courses ──
  const [myOrders, setMyOrders] = useState([]);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // ── Position en direct du coursier assigné ──
  const liveDriverLocation = useMemo(() => {
    const lat = activeOrder?.driver?.latitude ?? activeOrder?.driverLatitude ?? null;
    const lng = activeOrder?.driver?.longitude ?? activeOrder?.driverLongitude ?? null;
    if (lat == null || lng == null) return null;
    return { lat: Number(lat), lng: Number(lng) };
  }, [
    activeOrder?.driver?.latitude,
    activeOrder?.driver?.longitude,
    activeOrder?.driverLatitude,
    activeOrder?.driverLongitude,
  ]);

  // ── Calcul du tracé routier OSRM (depuis la position coursier si en cours, sinon Départ → Arrivée) ──
  useEffect(() => {
    const st = activeOrder?.status;
    const useDriverOrigin =
      liveDriverLocation != null && st !== 'DELIVERED' && st !== 'CANCELLED';

    let from = null;
    let to = null;

    if (useDriverOrigin && st === 'ACCEPTED' && pickupCoords.lat != null && pickupCoords.lng != null) {
      from = liveDriverLocation;
      to = pickupCoords;
    } else if (useDriverOrigin && deliveryCoords.lat != null && deliveryCoords.lng != null) {
      from = liveDriverLocation;
      to = deliveryCoords;
    } else if (pickupCoords.lat != null && deliveryCoords.lat != null) {
      from = pickupCoords;
      to = deliveryCoords;
    }

    if (!from || !to) {
      setRouteCoords([]);
      setOsrmDistanceKm(null);
      return;
    }
    let cancelled = false;
    const url = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
    fetch(url)
      .then(r => r.json())
      .then(data => {
        if (cancelled) return;
        const route = data?.routes?.[0];
        if (route?.geometry?.coordinates) {
          const latLngs = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
          setRouteCoords(latLngs);
          if (!useDriverOrigin && route.distance) {
            setOsrmDistanceKm(Math.round((route.distance / 1000) * 10) / 10);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setRouteCoords([]);
      });
    return () => {
      cancelled = true;
    };
  }, [
    pickupCoords.lat,
    pickupCoords.lng,
    deliveryCoords.lat,
    deliveryCoords.lng,
    liveDriverLocation,
    activeOrder?.status,
  ]);

  // ── Devis local immédiat + Devis officiel serveur si connecté ──
  const localQuotes = useMemo(() => {
    if (pickupCoords.lat == null || deliveryCoords.lat == null) return null;
    return computeLocalQuotes(
      pickupCoords.lat,
      pickupCoords.lng,
      deliveryCoords.lat,
      deliveryCoords.lng
    );
  }, [pickupCoords.lat, pickupCoords.lng, deliveryCoords.lat, deliveryCoords.lng]);

  useEffect(() => {
    if (pickupCoords.lat == null || deliveryCoords.lat == null) {
      setServerQuotes(null);
      return;
    }
    let cancelled = false;
    setLoadingEstimate(true);

    const fetchQuote = async (prio) => {
      let activeToken = token || (await ensureSilentWebToken(false));
      if (!activeToken) return null;
      const qs = new URLSearchParams({
        pickupLat: String(pickupCoords.lat),
        pickupLng: String(pickupCoords.lng),
        deliveryLat: String(deliveryCoords.lat),
        deliveryLng: String(deliveryCoords.lng),
        orderType: 'DELIVERY',
        priority: prio,
      });
      let res = await fetch(`${API_URL}/orders/estimate?${qs}`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401) {
        activeToken = await ensureSilentWebToken(true);
        if (!activeToken) return null;
        res = await fetch(`${API_URL}/orders/estimate?${qs}`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      }
      if (!res.ok) return null;
      return res.json();
    };

    Promise.all([fetchQuote('NORMAL'), fetchQuote('EXPRESS')])
      .then(([normalData, expressData]) => {
        if (cancelled) return;
        if (normalData && expressData) {
          setServerQuotes({
            distanceKm: normalData.distanceKm,
            NORMAL: {
              price: normalData.price,
              demFee: normalData.demFee || 0,
              total: normalData.totalClient ?? normalData.price + (normalData.demFee || 0),
              surge: normalData.surgeMultiplier || 1,
            },
            EXPRESS: {
              price: expressData.price,
              demFee: expressData.demFee || 0,
              total: expressData.totalClient ?? expressData.price + (expressData.demFee || 0),
              surge: expressData.surgeMultiplier || 1,
            },
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingEstimate(false);
      });

    return () => {
      cancelled = true;
    };
  }, [pickupCoords.lat, pickupCoords.lng, deliveryCoords.lat, deliveryCoords.lng, token]);

  const activeQuotes = serverQuotes || localQuotes;
  const selectedQuote = activeQuotes ? activeQuotes[priority] : null;
  const displayedDistanceKm = osrmDistanceKm || activeQuotes?.distanceKm || null;
  const displayedDurationMin = displayedDistanceKm
    ? Math.max(3, Math.round((displayedDistanceKm / 25) * 60))
    : localQuotes?.durationMin || null;

  const finalTotalToPay = selectedQuote
    ? Math.max(0, selectedQuote.total - (promoDiscount || 0))
    : null;

  // ── Placement au clic, par validation de l'épingle centrale, ou au glissé sur Google Maps ──
  const handleMapPick = useCallback(
    async (lat, lng) => {
      const target = placementTarget;
      const fallbackLabel = nearestZoneLabel(lat, lng) || 'Point sélectionné sur la carte, Dakar';
      if (target === 'pickup') {
        setPickupCoords({ lat, lng });
        setPickupAddress(fallbackLabel);
        setPlacementTarget('delivery');
      } else {
        setDeliveryCoords({ lat, lng });
        setDeliveryAddress(fallbackLabel);
      }
      setIsMapPlacementMode(false);

      const addr = await reverseGeocodeCoords(lat, lng);
      if (addr) {
        if (target === 'pickup') {
          setPickupAddress(addr);
        } else {
          setDeliveryAddress(addr);
        }
      }
    },
    [placementTarget]
  );

  const handleMarkerDrag = useCallback(async (which, lat, lng) => {
    const fallbackLabel = nearestZoneLabel(lat, lng) || 'Position déplacée, Dakar';
    if (which === 'pickup') {
      setPickupCoords({ lat, lng });
      setPickupAddress(fallbackLabel);
    } else {
      setDeliveryCoords({ lat, lng });
      setDeliveryAddress(fallbackLabel);
    }
    const addr = await reverseGeocodeCoords(lat, lng);
    if (addr) {
      if (which === 'pickup') setPickupAddress(addr);
      else setDeliveryAddress(addr);
    }
  }, []);

  // ── Inversion Départ / Destination ──
  function handleSwapAddresses() {
    const tmpAddr = pickupAddress;
    const tmpCoords = pickupCoords;
    setPickupAddress(deliveryAddress);
    setPickupCoords(deliveryCoords);
    setDeliveryAddress(tmpAddr);
    setDeliveryCoords(tmpCoords);
  }

  // ── Sélection rapide d'un quartier ──
  function handleQuickZonePick(zoneName) {
    const z = DAKAR_ZONES.find(item => item.name === zoneName);
    if (!z) return;
    const formatted = `${z.name}, Dakar`;
    if (placementTarget === 'pickup' || !pickupCoords.lat) {
      setPickupAddress(formatted);
      setPickupCoords({ lat: z.lat, lng: z.lng });
      setPlacementTarget('delivery');
    } else {
      setDeliveryAddress(formatted);
      setDeliveryCoords({ lat: z.lat, lng: z.lng });
    }
  }

  // ── Vérification Code Promo ──
  async function handleCheckPromo() {
    if (!promoCode.trim()) return;
    setPromoError(null);
    setPromoMessage(null);

    if (!token) {
      setPromoAppliedCode(promoCode.trim().toUpperCase());
      setPromoMessage('Votre code promo sera validé automatiquement à la confirmation de la commande.');
      return;
    }

    if (!selectedQuote) return;
    setCheckingPromo(true);
    try {
      const qs = new URLSearchParams({
        price: String(selectedQuote.price),
        demFee: String(selectedQuote.demFee || 0),
        code: promoCode.trim(),
      });
      const res = await fetch(`${API_URL}/orders/promo/preview?${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Code promo invalide.');
      if (data.discountAmount > 0) {
        setPromoDiscount(data.discountAmount);
        setPromoAppliedCode(data.promoCode || promoCode.trim().toUpperCase());
        setPromoMessage(`Réduction appliquée : -${formatFcfa(data.discountAmount)}`);
      } else {
        setPromoDiscount(0);
        setPromoError("Ce code promo n'est pas applicable sur cette course.");
      }
    } catch (err) {
      setPromoDiscount(0);
      setPromoError(err.message);
    } finally {
      setCheckingPromo(false);
    }
  }

  // ── Envoi du code OTP SMS sur le numéro de l'expéditeur ──
  async function sendSenderOtp(e164Sender) {
    setOtpSending(true);
    setOtpError(null);
    try {
      const res = await fetch(`${API_URL}/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: e164Sender }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Impossible d'envoyer le code SMS.");
      }
      setOtpSentForPhone(e164Sender);
      setOtpCode('');
      setOtpCooldown(Number(data.resendAfter) || 45);
      return true;
    } catch (err) {
      setOtpError(err.message);
      return false;
    } finally {
      setOtpSending(false);
    }
  }

  // ── Création de la commande sur POST /orders avec le vrai JWT de l'expéditeur ──
  async function executeCreateOrder(overrideToken = null) {
    if (!HAS_MAPS_KEY) {
      setSubmitError('Le service de commande est momentanément indisponible.');
      return;
    }

    // Résolution de secours si l'utilisateur a tapé un nom de quartier sans cliquer la liste
    let pLat = pickupCoords.lat;
    let pLng = pickupCoords.lng;
    if (pLat == null || pLng == null) {
      const z = findMatchingZone(pickupAddress);
      if (z) { pLat = z.lat; pLng = z.lng; }
    }

    let dLat = deliveryCoords.lat;
    let dLng = deliveryCoords.lng;
    if (dLat == null || dLng == null) {
      const z = findMatchingZone(deliveryAddress);
      if (z) { dLat = z.lat; dLng = z.lng; }
    }

    if (pLat == null || dLat == null) {
      setSubmitError('Veuillez sélectionner un point de départ et une destination valides.');
      return;
    }

    if (!isValidSenegalMobile(senderPhone)) {
      setSubmitError("Numéro de l'expéditeur invalide (ex: 77 123 45 67).");
      return;
    }

    if (!isValidSenegalMobile(receiverPhone)) {
      setSubmitError('Numéro du destinataire invalide (ex: 77 123 45 67).');
      return;
    }

    const e164Sender = toE164Senegal(senderPhone);
    const userTokenKey = getUserTokenKey(e164Sender);
    const userToken = overrideToken || localStorage.getItem(userTokenKey) || '';

    // Si ce numéro d'expéditeur n'est pas encore vérifié sur ce navigateur, on envoie le code SMS
    if (!userToken) {
      setSubmitError(null);
      await sendSenderOtp(e164Sender);
      return;
    }

    setSubmittingOrder(true);
    setSubmitError(null);

    // Sauvegarde locale des infos expéditeur pour les prochaines commandes
    localStorage.setItem('dem_web_sender_phone', cleanSenegalDigits(senderPhone));
    if (senderName.trim()) {
      localStorage.setItem('dem_web_sender_name', senderName.trim());
    }

    const fullDescription = [selectedTag, description.trim()].filter(Boolean).join(' — ');

    const payload = {
      orderType: 'DELIVERY',
      priority,
      pickupAddress: pickupAddress.trim(),
      pickupLatitude: Number(pLat),
      pickupLongitude: Number(pLng),
      deliveryAddress: deliveryAddress.trim(),
      deliveryLatitude: Number(dLat),
      deliveryLongitude: Number(dLng),
      senderPhone: e164Sender,
      ...(senderName.trim() ? { senderName: senderName.trim() } : {}),
      receiverPhone: toE164Senegal(receiverPhone),
      ...(receiverName.trim() ? { receiverName: receiverName.trim() } : {}),
      description: fullDescription || null,
      ...(selectedQuote?.price ? { price: selectedQuote.price } : {}),
      ...(selectedQuote?.demFee != null ? { demFee: selectedQuote.demFee } : {}),
      ...((promoAppliedCode || promoCode.trim()) ? { promoCode: (promoAppliedCode || promoCode.trim()) } : {}),
    };

    try {
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        // Token expiré : on demande une nouvelle vérification OTP sur le numéro expéditeur
        localStorage.removeItem(userTokenKey);
        setSubmittingOrder(false);
        await sendSenderOtp(e164Sender);
        return;
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || 'Impossible de créer la course. Vérifiez les informations saisies.');
      }

      const createdOrder = data.order || data;
      setToken(userToken);
      setActiveOrder(createdOrder);
      setPaymentSession(null);
      setOtpSentForPhone('');
      setOtpCode('');
      setSearchParams({ track: createdOrder.id });
      setStep('tracking');
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmittingOrder(false);
    }
  }

  // ── Validation du code OTP puis création immédiate de la course ──
  async function handleVerifyOtpAndCreateOrder(e) {
    e.preventDefault();
    const e164Sender = toE164Senegal(senderPhone);
    const cleanedCode = otpCode.replace(/\D/g, '').trim();
    if (cleanedCode.length < 4) {
      setOtpError('Veuillez saisir le code reçu par SMS.');
      return;
    }

    setSubmittingOrder(true);
    setOtpError(null);
    setSubmitError(null);

    try {
      const res = await fetch(`${API_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: e164Sender, code: cleanedCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) {
        throw new Error(data.message || 'Code SMS invalide ou expiré.');
      }

      localStorage.setItem(getUserTokenKey(e164Sender), data.token);
      setToken(data.token);
      await executeCreateOrder(data.token);
    } catch (err) {
      setOtpError(err.message);
      setSubmittingOrder(false);
    }
  }

  // ── Polling de suivi en direct (GET /orders/:id ou GET /orders/guest/:id) ──
  const fetchTrackedOrder = useCallback(
    async (orderId) => {
      if (!orderId) return;
      try {
        let res;
        if (token) {
          res = await fetch(`${API_URL}/orders/${orderId}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
        }
        if (!res || !res.ok) {
          res = await fetch(`${API_URL}/orders/guest/${orderId}`);
        }
        if (!res.ok) return;
        const data = await res.json();
        setActiveOrder(data);
        if (data.pickupLatitude && data.pickupLongitude) {
          setPickupCoords({ lat: data.pickupLatitude, lng: data.pickupLongitude });
          if (data.pickupAddress) setPickupAddress(data.pickupAddress);
        }
        if (data.deliveryLatitude && data.deliveryLongitude) {
          setDeliveryCoords({ lat: data.deliveryLatitude, lng: data.deliveryLongitude });
          if (data.deliveryAddress) setDeliveryAddress(data.deliveryAddress);
        }
      } catch {
        // Silencieux en cas de micro-coupure réseau
      }
    },
    [token]
  );

  useEffect(() => {
    const targetId = activeOrder?.id || trackedOrderIdFromUrl;
    if (step !== 'tracking' || !targetId) return;

    fetchTrackedOrder(targetId);
    const interval = setInterval(() => {
      fetchTrackedOrder(targetId);
    }, 5000);

    return () => clearInterval(interval);
  }, [step, activeOrder?.id, trackedOrderIdFromUrl, fetchTrackedOrder]);

  // ── Annulation de la course ──
  async function handleCancelOrder() {
    if (!activeOrder?.id || !token) return;
    setCancellingOrder(true);
    try {
      const res = await fetch(`${API_URL}/orders/${activeOrder.id}/cancel`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: cancelReason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Impossible d'annuler cette course.");
      setActiveOrder(data.order || { ...activeOrder, status: 'CANCELLED' });
      setShowCancelModal(false);
    } catch (err) {
      alert(err.message);
    } finally {
      setCancellingOrder(false);
    }
  }

  // ── Paiement en ligne Wave / Orange Money (SamirPay) ──
  async function handlePayOnline(operatorName) {
    const orderId = activeOrder?.id || trackedOrderIdFromUrl;
    if (!orderId) return;
    setPayLoadingOp(operatorName);
    setPayError(null);
    try {
      const endpoint = token
        ? `${API_URL}/orders/${orderId}/pay`
        : `${API_URL}/orders/guest/${orderId}/pay`;
      const headers = {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({ operatorName }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Le paiement en ligne est momentanément indisponible.');
      setPaymentSession({
        operatorName,
        paymentUrl: data.paymentUrl,
        qrCode: data.qrCode,
        amount: data.amount,
      });
      if (data.paymentUrl && operatorName === 'WAVE') {
        window.open(data.paymentUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setPayError(err.message);
    } finally {
      setPayLoadingOp(null);
    }
  }

  // ── Chargement de l'historique des courses du client ──
  async function handleOpenHistory() {
    if (!token) return;
    setShowHistoryModal(true);
    setLoadingHistory(true);
    try {
      const res = await fetch(`${API_URL}/orders/my?page=1&limit=15`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setMyOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch {
      setMyOrders([]);
    } finally {
      setLoadingHistory(false);
    }
  }

  // ── Recommander à partir d'une course précédente ──
  function handleReorder(oldOrder) {
    setPickupAddress(oldOrder.pickupAddress || '');
    setPickupCoords({
      lat: oldOrder.pickupLatitude ?? null,
      lng: oldOrder.pickupLongitude ?? null,
    });
    setDeliveryAddress(oldOrder.deliveryAddress || '');
    setDeliveryCoords({
      lat: oldOrder.deliveryLatitude ?? null,
      lng: oldOrder.deliveryLongitude ?? null,
    });
    if (oldOrder.senderName) setSenderName(oldOrder.senderName);
    if (oldOrder.senderPhone) setSenderPhone(cleanSenegalDigits(oldOrder.senderPhone));
    setReceiverName(oldOrder.receiverName || '');
    setReceiverPhone(cleanSenegalDigits(oldOrder.receiverPhone || ''));
    if (oldOrder.priority && ['NORMAL', 'EXPRESS'].includes(oldOrder.priority)) {
      setPriority(oldOrder.priority);
    }
    setShowHistoryModal(false);
    setSearchParams({});
    setStep(2);
  }

  // ── Validation des étapes ──
  const isRouteValid =
    HAS_MAPS_KEY &&
    pickupAddress.trim().length >= 3 &&
    deliveryAddress.trim().length >= 3 &&
    (pickupCoords.lat != null || !!findMatchingZone(pickupAddress)) &&
    (deliveryCoords.lat != null || !!findMatchingZone(deliveryAddress));

  const isDetailsValid =
    isRouteValid &&
    isValidSenegalMobile(senderPhone) &&
    isValidSenegalMobile(receiverPhone);

  return (
    <div className="w-full min-h-screen bg-[#F8FAFC] text-[#021520] pt-28 sm:pt-32 lg:pt-36 pb-16 font-['DM_Sans',sans-serif] selection:bg-[#00D2FF] selection:text-[#021520]">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-10">

        {/* ── EN-TÊTE SIMPLE & ÉPURÉ ── */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-7 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#021520] m-0">
              Commander une <span className="text-[#0086C8]">course</span> depuis le site web
            </h1>
            <p className="text-sm text-slate-500 mt-1.5 m-0 font-['Poppins',sans-serif]">
              Choisissez votre trajet à Dakar, voyez le prix exact et lancez votre coursier sans inscription.
            </p>
          </div>

          <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 text-xs font-semibold text-slate-600 self-start md:self-auto">
            <span className="w-2 h-2 rounded-full bg-[#00897B]" />
            Commande directe · Espèces au coursier
          </span>
        </div>

        {/* ── ALERTE EXPLICITE SI SERVICE INDISPONIBLE (SANS DÉTAIL TECHNIQUE) ── */}
        {!HAS_MAPS_KEY && (
          <div
            role="alert"
            className="mb-6 p-4 sm:p-5 bg-red-50 border-2 border-red-300 text-red-900 flex items-start gap-3.5 shadow-sm"
          >
            <div className="w-10 h-10 bg-red-100 border border-red-200 flex items-center justify-center shrink-0">
              <AlertTriangle size={20} className="text-red-600" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-red-900 m-0">
                Commande en ligne momentanément indisponible
              </h2>
              <p className="text-xs sm:text-sm text-red-800/90 mt-1 m-0 leading-relaxed">
                Le service de commande depuis le site web est temporairement indisponible. Veuillez réessayer ultérieurement ou passer commande directement depuis l&apos;application mobile DEM.
              </p>
            </div>
          </div>
        )}

        {/* ── GRILLE PRINCIPALE : FORMULAIRE (GAUCHE) + CARTE (DROITE) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">

          {/* ── COLONNE GAUCHE : FORMULAIRE & SUIVI ── */}
          <div className="lg:col-span-5 bg-white border border-slate-200 p-5 sm:p-7 shadow-sm">
            <fieldset
              disabled={!HAS_MAPS_KEY && step !== 'tracking'}
              className={`border-0 p-0 m-0 min-w-0 ${
                !HAS_MAPS_KEY && step !== 'tracking' ? 'opacity-55 select-none pointer-events-none' : ''
              }`}
            >

            {/* Barre d'étapes minimaliste */}
            {step !== 'tracking' && (
              <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 mb-6">
                {[
                  { num: 1, label: '1. Trajet' },
                  { num: 2, label: '2. Infos' },
                  { num: 3, label: '3. Confirmer' },
                ].map((item) => {
                  const active = step === item.num;
                  const done = step > item.num;
                  return (
                    <button
                      key={item.num}
                      type="button"
                      onClick={() => {
                        if (item.num === 1) setStep(1);
                        if (item.num === 2 && isRouteValid) setStep(2);
                        if (item.num === 3 && isDetailsValid) setStep(3);
                      }}
                      className={`py-2 px-2 text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-white text-[#021520] shadow-sm'
                          : done
                          ? 'text-[#00897B] hover:bg-white/60'
                          : 'text-slate-400'
                      }`}
                    >
                      {done ? `✓ ${item.label.slice(3)}` : item.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* ================================================================
                ÉTAPE 1 : TRAJET & TARIF
               ================================================================ */}
            {step === 1 && (
              <div className="space-y-4">
                <AddressAutocompleteField
                  label="Départ (Collecte)"
                  badgeColor="#00897B"
                  placeholder="Quartier, rue ou repère à Dakar…"
                  value={pickupAddress}
                  coords={pickupCoords}
                  disabled={!HAS_MAPS_KEY}
                  isPlacingOnMap={isMapPlacementMode && placementTarget === 'pickup'}
                  onChangeText={setPickupAddress}
                  onFocusField={() => setPlacementTarget('pickup')}
                  onStartMapPlacement={() => startMapPlacementFor('pickup')}
                  onSelectLocation={({ address, lat, lng }) => {
                    if (address !== undefined) setPickupAddress(address);
                    setPickupCoords({ lat, lng });
                    setIsMapPlacementMode(false);
                    if (lat != null && !deliveryCoords.lat) {
                      setPlacementTarget('delivery');
                    }
                  }}
                />

                {/* Ligne inverser + quartiers populaires */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar">
                    {QUICK_ZONES.slice(0, 5).map((q) => (
                      <button
                        key={q}
                        type="button"
                        disabled={!HAS_MAPS_KEY}
                        onClick={() => handleQuickZonePick(q)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-cyan/15 hover:text-[#0086C8] text-[11px] font-semibold text-slate-600 transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:hover:bg-slate-100 disabled:hover:text-slate-600"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={!HAS_MAPS_KEY}
                    onClick={handleSwapAddresses}
                    title="Inverser départ et destination"
                    className="p-2 bg-slate-100 hover:bg-cyan/15 text-slate-600 hover:text-[#0086C8] transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ArrowUpDown size={15} />
                  </button>
                </div>

                <AddressAutocompleteField
                  label="Destination (Livraison)"
                  badgeColor="#0086C8"
                  placeholder="Où livrer le colis ?"
                  value={deliveryAddress}
                  coords={deliveryCoords}
                  disabled={!HAS_MAPS_KEY}
                  isPlacingOnMap={isMapPlacementMode && placementTarget === 'delivery'}
                  onChangeText={setDeliveryAddress}
                  onFocusField={() => setPlacementTarget('delivery')}
                  onStartMapPlacement={() => startMapPlacementFor('delivery')}
                  onSelectLocation={({ address, lat, lng }) => {
                    if (address !== undefined) setDeliveryAddress(address);
                    setDeliveryCoords({ lat, lng });
                    setIsMapPlacementMode(false);
                  }}
                />

                {/* ── FORMULES SIMPLE vs EXPRESS ── */}
                {activeQuotes ? (
                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#021520]">Formule de livraison</span>
                      <span className="font-semibold text-slate-500">
                        {displayedDistanceKm ? `≈ ${displayedDistanceKm} km` : ''}
                        {displayedDurationMin ? ` · ~${displayedDurationMin} min` : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Simple */}
                      <button
                        type="button"
                        onClick={() => setPriority('NORMAL')}
                        className={`p-4 text-left border-2 transition-all cursor-pointer ${
                          priority === 'NORMAL'
                            ? 'bg-cyan/10 border-[#0086C8]'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#021520]">
                            <Package size={15} className="text-[#0086C8]" />
                            Simple
                          </span>
                          {priority === 'NORMAL' && (
                            <Check size={14} className="text-[#0086C8]" />
                          )}
                        </div>
                        <div className="text-xl font-black text-[#021520]">
                          {formatFcfa(activeQuotes.NORMAL.total)}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 m-0">
                          Livraison standard rapide
                        </p>
                      </button>

                      {/* Express */}
                      <button
                        type="button"
                        onClick={() => setPriority('EXPRESS')}
                        className={`p-4 text-left border-2 transition-all cursor-pointer ${
                          priority === 'EXPRESS'
                            ? 'bg-[#FF7A00]/10 border-[#FF7A00]'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#021520]">
                            <Zap size={15} className="text-[#FF7A00]" />
                            Express
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 bg-[#FF7A00]/15 text-[#FF7A00]">
                            Prioritaire
                          </span>
                        </div>
                        <div className="text-xl font-black text-[#FF7A00]">
                          {formatFcfa(activeQuotes.EXPRESS.total)}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1 m-0">
                          Coursier assigné en priorité
                        </p>
                      </button>
                    </div>

                    {loadingEstimate && (
                      <p className="text-[11px] text-slate-400 m-0">
                        Calcul du tarif en cours…
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="p-3.5 bg-slate-50 border border-slate-200 text-xs text-slate-500 flex items-center gap-2.5">
                    <Navigation size={16} className="text-[#0086C8] shrink-0" />
                    <span>Indiquez le départ et la destination pour voir le prix exact.</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!isRouteValid}
                  onClick={() => {
                    if (pickupCoords.lat == null) {
                      const z = findMatchingZone(pickupAddress);
                      if (z) setPickupCoords({ lat: z.lat, lng: z.lng });
                    }
                    if (deliveryCoords.lat == null) {
                      const z = findMatchingZone(deliveryAddress);
                      if (z) setDeliveryCoords({ lat: z.lat, lng: z.lng });
                    }
                    setStep(2);
                  }}
                  className={`w-full py-3.5 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                    isRouteValid
                      ? 'bg-[#0086C8] hover:bg-[#021520] text-white cursor-pointer shadow-sm'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <span>Continuer</span>
                  <ChevronRight size={17} />
                </button>
              </div>
            )}

            {/* ================================================================
                ÉTAPE 2 : CONTACTS & COLIS
               ================================================================ */}
            {step === 2 && (
              <div className="space-y-4">
                {/* Rappel trajet */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 text-xs space-y-1">
                    <div className="flex items-center gap-2 truncate">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <span className="font-semibold text-[#021520] truncate">{pickupAddress}</span>
                    </div>
                    <div className="flex items-center gap-2 truncate">
                      <span className="w-2 h-2 bg-[#0086C8] shrink-0" />
                      <span className="font-semibold text-[#021520] truncate">{deliveryAddress}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-3 py-1.5 bg-white border border-slate-200 hover:border-[#0086C8] text-xs font-semibold text-[#0086C8] shrink-0 cursor-pointer"
                  >
                    Modifier
                  </button>
                </div>

                {/* Expéditeur */}
                <div className="p-4 bg-slate-50/70 border border-slate-200 space-y-3">
                  <span className="text-xs font-bold text-[#021520] flex items-center gap-1.5">
                    <User size={14} className="text-emerald-600" />
                    Expéditeur *
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Téléphone *
                      </label>
                      <div className="flex">
                        <span className="inline-flex items-center px-2.5 bg-slate-100 border border-r-0 border-slate-200 text-xs font-semibold text-slate-500">
                          +221
                        </span>
                        <input
                          type="tel"
                          value={senderPhone}
                          onChange={(e) => setSenderPhone(e.target.value)}
                          placeholder="77 123 45 67"
                          className="w-full px-3 py-2.5 bg-white border border-slate-200 focus:border-[#0086C8] text-[#021520] text-sm focus:outline-none"
                        />
                      </div>
                      {senderPhone.trim().length > 0 && !isValidSenegalMobile(senderPhone) && (
                        <p className="text-[11px] text-red-600 mt-1">
                          Numéro à 9 chiffres (70, 71, 75, 76, 77 ou 78)
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Nom (optionnel)
                      </label>
                      <input
                        type="text"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="Ex: Fatou Ndiaye"
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 focus:border-[#0086C8] text-[#021520] text-sm focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Destinataire */}
                <div className="p-4 bg-slate-50/70 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#021520] flex items-center gap-1.5">
                      <Phone size={14} className="text-[#0086C8]" />
                      Destinataire *
                    </span>
                    {senderPhone.trim().length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setReceiverPhone(senderPhone);
                          if (senderName) setReceiverName(senderName);
                        }}
                        className="text-[11px] font-semibold text-[#0086C8] hover:underline cursor-pointer"
                      >
                        Même contact
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Téléphone *
                      </label>
                      <div className="flex">
                        <span className="inline-flex items-center px-2.5 bg-slate-100 border border-r-0 border-slate-200 text-xs font-semibold text-slate-500">
                          +221
                        </span>
                        <input
                          type="tel"
                          value={receiverPhone}
                          onChange={(e) => setReceiverPhone(e.target.value)}
                          placeholder="77 000 00 00"
                          className="w-full px-3 py-2.5 bg-white border border-slate-200 focus:border-[#0086C8] text-[#021520] text-sm focus:outline-none"
                        />
                      </div>
                      {receiverPhone.trim().length > 0 && !isValidSenegalMobile(receiverPhone) && (
                        <p className="text-[11px] text-red-600 mt-1">
                          Numéro à 9 chiffres (70, 71, 75, 76, 77 ou 78)
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Nom (optionnel)
                      </label>
                      <input
                        type="text"
                        value={receiverName}
                        onChange={(e) => setReceiverName(e.target.value)}
                        placeholder="Ex: Moussa Diop"
                        className="w-full px-3 py-2.5 bg-white border border-slate-200 focus:border-[#0086C8] text-[#021520] text-sm focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Nature du colis & Repère */}
                <div className="space-y-2.5">
                  <label className="text-xs font-bold text-[#021520] block">
                    Colis &amp; repère
                  </label>

                  <div className="flex flex-wrap gap-1.5">
                    {PACKAGE_TAGS.map((tag) => {
                      const active = selectedTag === tag;
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setSelectedTag(tag)}
                          className={`px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0086C8] border-[#0086C8] text-white'
                              : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Repère ou consigne (ex: face pharmacie, portail noir…)"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#0086C8] text-[#021520] text-xs sm:text-sm focus:outline-none"
                  />
                </div>

                {/* Mode de règlement simple */}
                <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#021520]">
                    <CreditCard size={14} className="text-emerald-600" />
                    Règlement en espèces au coursier
                  </span>
                </div>

                {/* Boutons Retour / Suivant */}
                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                    <span>Retour</span>
                  </button>

                  <button
                    type="button"
                    disabled={!isDetailsValid}
                    onClick={() => setStep(3)}
                    className={`flex-1 py-3.5 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                      isDetailsValid
                        ? 'bg-[#0086C8] hover:bg-[#021520] text-white cursor-pointer shadow-sm'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <span>Vérifier</span>
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>
            )}

            {/* ================================================================
                ÉTAPE 3 : RÉCAPITULATIF & CONFIRMATION
               ================================================================ */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="p-4 bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <span className="text-xs font-bold text-[#021520]">Récapitulatif</span>
                    <span className="px-2.5 py-0.5 bg-cyan/15 text-[#0086C8] text-[11px] font-bold">
                      {priority === 'EXPRESS' ? '⚡ Express' : '📦 Simple'}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-slate-400 block">Départ</span>
                      <span className="font-semibold text-[#021520]">{pickupAddress}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block">Destination</span>
                      <span className="font-semibold text-[#021520]">{deliveryAddress}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <span className="text-slate-400 block">Expéditeur</span>
                        <span className="font-semibold text-[#021520]">
                          {senderName ? `${senderName} · ` : ''}+221 {cleanSenegalDigits(senderPhone)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Destinataire</span>
                        <span className="font-semibold text-[#021520]">
                          {receiverName ? `${receiverName} · ` : ''}+221 {cleanSenegalDigits(receiverPhone)}
                        </span>
                      </div>
                    </div>
                    <div className="pt-1">
                      <span className="text-slate-400 block">Colis</span>
                      <span className="font-semibold text-[#021520]">
                        {selectedTag}
                        {description ? ` (${description})` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-500 block">Total à payer</span>
                      <span className="text-[11px] text-emerald-700 font-medium">Espèces au coursier</span>
                    </div>
                    <span className="text-2xl font-black text-[#0086C8]">
                      {formatFcfa(finalTotalToPay)}
                    </span>
                  </div>
                </div>

                {submitError && (
                  <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
                    <AlertTriangle size={16} className="text-red-500 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                {otpError && (
                  <div className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5">
                    <AlertTriangle size={16} className="text-red-500 shrink-0 mt-0.5" />
                    <span>{otpError}</span>
                  </div>
                )}

                {/* Vérification SMS de l'expéditeur (uniquement si pas encore vérifié sur ce navigateur) */}
                {otpSentForPhone === toE164Senegal(senderPhone) ? (
                  <form
                    onSubmit={handleVerifyOtpAndCreateOrder}
                    className="p-4 bg-cyan/10 border border-[#0086C8]/30 space-y-3"
                  >
                    <div>
                      <span className="text-xs font-bold text-[#021520] block">
                        Confirmez votre numéro par SMS
                      </span>
                      <p className="text-xs text-slate-600 m-0 mt-0.5">
                        Code envoyé au <strong>+221 {cleanSenegalDigits(senderPhone)}</strong> pour associer la course à votre numéro.
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        autoFocus
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                        placeholder="Code à 6 chiffres"
                        className="flex-1 px-3.5 py-2.5 bg-white border border-slate-300 focus:border-[#0086C8] text-[#021520] text-center font-mono text-base font-bold tracking-widest focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={submittingOrder || otpCode.length < 4}
                        className="px-5 py-2.5 bg-[#0086C8] hover:bg-[#021520] text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        {submittingOrder ? 'Envoi…' : 'Valider'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <button
                        type="button"
                        onClick={() => {
                          setOtpSentForPhone('');
                          setOtpCode('');
                          setOtpError(null);
                        }}
                        className="hover:text-[#021520] cursor-pointer"
                      >
                        ← Retour
                      </button>
                      <button
                        type="button"
                        disabled={otpCooldown > 0 || otpSending}
                        onClick={() => sendSenderOtp(toE164Senegal(senderPhone))}
                        className="font-semibold text-[#0086C8] hover:underline disabled:text-slate-400 cursor-pointer"
                      >
                        {otpCooldown > 0 ? `Renvoyer dans ${otpCooldown}s` : 'Renvoyer le code'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-4 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft size={16} />
                      <span>Retour</span>
                    </button>

                    <button
                      type="button"
                      disabled={submittingOrder || otpSending}
                      onClick={() => executeCreateOrder()}
                      className="flex-1 py-3.5 bg-[#0086C8] hover:bg-[#021520] text-white font-bold text-sm transition-all cursor-pointer shadow-sm disabled:opacity-50"
                    >
                      {otpSending
                        ? 'Envoi du code SMS…'
                        : submittingOrder
                        ? 'Envoi de la course…'
                        : `Confirmer — ${formatFcfa(finalTotalToPay)}`}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ================================================================
                VUE SUIVI EN DIRECT
               ================================================================ */}
            {step === 'tracking' && (
              <div className="space-y-4">
                <div className="bg-[#021520] text-white px-4 py-2.5 flex items-center justify-center gap-2 -mx-5 -mt-5 sm:-mx-7 sm:-mt-7 mb-4 border-b border-slate-200">
                  <Package size={15} className="text-[#00D2FF]" />
                  <span className="text-xs font-extrabold uppercase tracking-widest">
                    Bon de livraison
                  </span>
                </div>

                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <span className="text-[11px] font-semibold text-[#0086C8] block">
                      Suivi en direct
                    </span>
                    <h2 className="text-lg font-extrabold text-[#021520] m-0">
                      Course #{(activeOrder?.id || trackedOrderIdFromUrl || '').slice(0, 8)}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveOrder(null);
                      setPaymentSession(null);
                      setSearchParams({});
                      setStep(1);
                    }}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#021520] cursor-pointer"
                  >
                    + Nouvelle
                  </button>
                </div>

                {/* Statut visuel */}
                {(() => {
                  const st = activeOrder?.status || 'PENDING';
                  const statusConfig = {
                    PENDING: {
                      title: "Recherche d'un coursier proche…",
                      desc: 'Nous notifions les coursiers DEM disponibles autour du départ.',
                      color: '#0066CC',
                      stepIdx: 1,
                    },
                    SCHEDULED: {
                      title: 'Course programmée',
                      desc: 'Votre course est enregistrée et sera lancée à l’heure prévue.',
                      color: '#0066CC',
                      stepIdx: 1,
                    },
                    ACCEPTED: {
                      title: 'Coursier en route vers le départ',
                      desc: 'Un coursier a accepté votre course et arrive au point de collecte.',
                      color: '#38BDF8',
                      stepIdx: 2,
                    },
                    PICKED_UP: {
                      title: 'Colis récupéré · En livraison',
                      desc: 'Votre coursier est en route vers le destinataire.',
                      color: '#F97316',
                      stepIdx: 3,
                    },
                    DELIVERED: {
                      title: 'Course livrée avec succès !',
                      desc: 'Le colis a été remis au destinataire. Merci !',
                      color: '#16A34A',
                      stepIdx: 4,
                    },
                    CANCELLED: {
                      title: 'Course annulée',
                      desc: 'Cette course a été annulée.',
                      color: '#DC2626',
                      stepIdx: 0,
                    },
                  }[st] || {
                    title: 'Mise à jour du statut…',
                    desc: 'Connexion au serveur DEM…',
                    color: '#0066CC',
                    stepIdx: 1,
                  };

                  return (
                    <div
                      className="p-4 border"
                      style={{
                        borderColor: `${statusConfig.color}45`,
                        backgroundColor: `${statusConfig.color}12`,
                      }}
                    >
                      <div className="flex items-center gap-2.5 mb-1.5">
                        {st === 'PENDING' ? (
                          <RefreshCw size={17} style={{ color: statusConfig.color }} className="animate-spin shrink-0" />
                        ) : st === 'DELIVERED' ? (
                          <CheckCircle2 size={17} style={{ color: statusConfig.color }} className="shrink-0" />
                        ) : (
                          <Truck size={17} style={{ color: statusConfig.color }} className="shrink-0" />
                        )}
                        <h3 className="text-sm font-extrabold text-[#021520] m-0">
                          {statusConfig.title}
                        </h3>
                      </div>
                      <p className="text-xs text-slate-600 m-0">{statusConfig.desc}</p>

                      {st !== 'CANCELLED' && (
                        <div className="grid grid-cols-4 gap-1.5 mt-4">
                          {[
                            { lbl: 'Recherche', color: '#0066CC' },
                            { lbl: 'Acceptée', color: '#38BDF8' },
                            { lbl: 'En route', color: '#F97316' },
                            { lbl: 'Livrée', color: '#16A34A' },
                          ].map(({ lbl, color }, idx) => {
                            const reached = statusConfig.stepIdx >= idx + 1;
                            return (
                              <div key={lbl}>
                                <div
                                  className="h-1.5 mb-1 transition-all"
                                  style={{
                                    backgroundColor: reached ? color : '#E2E8F0',
                                  }}
                                />
                                <span
                                  className={`text-[10px] font-semibold block ${
                                    reached ? 'text-[#021520]' : 'text-slate-400'
                                  }`}
                                >
                                  {lbl}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Carte du Coursier assigné */}
                {activeOrder?.driver && (
                  <div className="p-4 bg-slate-50 border border-slate-200 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 bg-cyan/15 flex items-center justify-center text-lg shrink-0">
                        🏍
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-[#0086C8] block">
                          Votre coursier
                        </span>
                        <div className="font-bold text-sm text-[#021520]">
                          {activeOrder.driver.name || 'Coursier DEM'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {activeOrder.driver.vehiclePlate || 'Moto Express'}
                          {activeOrder.driver.averageRating
                            ? ` · ⭐ ${Number(activeOrder.driver.averageRating).toFixed(1)}`
                            : ''}
                        </div>
                      </div>
                    </div>

                    {activeOrder.driver.phone && (
                      <a
                        href={`tel:${activeOrder.driver.phone}`}
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 !text-white font-bold text-xs flex items-center gap-1.5 shrink-0 transition-colors"
                      >
                        <Phone size={14} />
                        <span>Appeler</span>
                      </a>
                    )}
                  </div>
                )}

                {/* Détails du trajet */}
                {activeOrder && (
                  <div className="p-4 bg-slate-50 border border-slate-200 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Départ</span>
                      <span className="font-semibold text-[#021520] text-right">{activeOrder.pickupAddress}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Destination</span>
                      <span className="font-semibold text-[#021520] text-right">{activeOrder.deliveryAddress}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-slate-500 font-semibold">Montant (espèces)</span>
                      <span className="text-base font-black text-[#0086C8]">
                        {formatFcfa(
                          (activeOrder.price || 0) +
                            (activeOrder.demFee || 0) -
                            (activeOrder.discountAmount || 0)
                        )}
                      </span>
                    </div>
                  </div>
                )}

                {/* Partage & Annulation */}
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const id = activeOrder?.id || trackedOrderIdFromUrl;
                      const url = `${window.location.origin}/commander?track=${id}`;
                      navigator.clipboard?.writeText(url);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2500);
                    }}
                    className="flex-1 py-3 px-4 bg-slate-100 hover:bg-slate-200 text-[#021520] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {copiedLink ? <Check size={15} className="text-emerald-600" /> : <Copy size={15} className="text-[#0086C8]" />}
                    <span>{copiedLink ? 'Lien copié !' : 'Partager le lien de suivi'}</span>
                  </button>

                  {token &&
                    activeOrder &&
                    ['PENDING', 'ACCEPTED', 'SCHEDULED'].includes(activeOrder.status) && (
                      <button
                        type="button"
                        onClick={() => setShowCancelModal(true)}
                        className="py-3 px-4 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold cursor-pointer"
                      >
                        Annuler
                      </button>
                    )}
                </div>
              </div>
            )}
            </fieldset>

            {/* ── TÉLÉCHARGER L'APP DEM (VISIBLE EN PERMANENCE) ── */}
            <div className="mt-5 pt-5 border-t border-slate-200">
              <div className="p-4 bg-[#0086C8] text-white border border-[#006091] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-white block">
                    Télécharger l&apos;app DEM
                  </span>
                  <span className="text-[11px] text-white/85 block">
                    Suivi en direct, historique et notifications mobile.
                  </span>
                </div>

                <Link
                  to="/download"
                  className="px-4 py-2.5 bg-white hover:bg-[#021520] !text-[#0086C8] hover:!text-white font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors shrink-0 shadow-sm"
                >
                  <span>Télécharger</span>
                  <ChevronRight size={15} />
                </Link>
              </div>
            </div>
          </div>

          {/* ── COLONNE DROITE : CARTE INTERACTIVE ── */}
          <div ref={mapSectionRef} className="lg:col-span-7">
            <InteractiveDakarMap
              pickup={{
                address: pickupAddress,
                lat: pickupCoords.lat,
                lng: pickupCoords.lng,
              }}
              delivery={{
                address: deliveryAddress,
                lat: deliveryCoords.lat,
                lng: deliveryCoords.lng,
              }}
              driverLocation={liveDriverLocation}
              orderStatus={activeOrder?.status}
              routeCoords={routeCoords}
              placementTarget={placementTarget}
              isMapPlacementMode={isMapPlacementMode}
              onSetPlacementTarget={(target) => {
                setPlacementTarget(target);
                setIsMapPlacementMode(true);
              }}
              onCancelPlacementMode={() => setIsMapPlacementMode(false)}
              onConfirmCenterPlacement={handleMapPick}
              onMapPick={handleMapPick}
              onMarkerDrag={handleMarkerDrag}
              onRouteDistanceComputed={setOsrmDistanceKm}
            />

            {/* Garanties discrètes sous la carte */}
            <div className="flex flex-wrap items-center justify-center sm:justify-between gap-4 mt-4 px-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Clock size={14} className="text-[#0086C8]" />
                Prise en charge rapide
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-600" />
                Tarif fixe dès 900 FCFA
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Share2 size={14} className="text-[#0086C8]" />
                Suivi GPS partageable
              </span>
            </div>
          </div>

        </div>
      </div>

      {/* ── MODAL D'ANNULATION DE COURSE ── */}
      {showCancelModal && (
        <div
          onClick={() => setShowCancelModal(false)}
          className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-white border border-slate-200 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#021520] m-0">
                Annuler cette course ?
              </h3>
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="text-slate-400 hover:text-[#021520] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-500 m-0">
              Indiquez le motif d'annulation :
            </p>

            <div className="space-y-2">
              {CANCEL_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setCancelReason(r)}
                  className={`w-full text-left px-3.5 py-2.5 text-xs font-semibold border transition-colors cursor-pointer ${
                    cancelReason === r
                      ? 'bg-red-50 border-red-400 text-red-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="flex-1 py-3 bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Garder la course
              </button>
              <button
                type="button"
                disabled={cancellingOrder}
                onClick={handleCancelOrder}
                className="flex-1 py-3 bg-red-600 text-white text-xs font-bold cursor-pointer"
              >
                {cancellingOrder ? 'Annulation…' : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL HISTORIQUE DES COURSES DU CLIENT ── */}
      {showHistoryModal && (
        <div
          onClick={() => setShowHistoryModal(false)}
          className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full bg-[#041d2c] border border-white/20 p-6 max-h-[85vh] flex flex-col"
          >
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <h3 className="text-base font-black uppercase text-white m-0 flex items-center gap-2">
                <History size={18} className="text-cyan" />
                Mes courses récentes
              </h3>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="text-white/60 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {loadingHistory ? (
                <p className="text-xs text-white/60 text-center py-8">Chargement de vos courses…</p>
              ) : myOrders.length === 0 ? (
                <p className="text-xs text-white/60 text-center py-8">
                  Aucune course trouvée sur ce compte.
                </p>
              ) : (
                myOrders.map((o) => (
                  <div
                    key={o.id}
                    className="p-4 bg-white/[0.04] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="text-xs space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-cyan font-bold">
                          #{o.id.slice(0, 8)}
                        </span>
                        <span className="px-2 py-0.5 bg-white/10 text-[10px] font-mono uppercase">
                          {o.status}
                        </span>
                        <span className="font-black text-white">
                          {formatFcfa((o.price || 0) + (o.demFee || 0) - (o.discountAmount || 0))}
                        </span>
                      </div>
                      <div className="text-white/80 truncate">
                        <strong>De :</strong> {o.pickupAddress}
                      </div>
                      <div className="text-white/80 truncate">
                        <strong>À :</strong> {o.deliveryAddress}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {['PENDING', 'ACCEPTED', 'PICKED_UP', 'SCHEDULED'].includes(o.status) && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveOrder(o);
                            setShowHistoryModal(false);
                            setSearchParams({ track: o.id });
                            setStep('tracking');
                          }}
                          className="px-3 py-2 bg-cyan text-[#021520] text-xs font-black uppercase cursor-pointer"
                        >
                          Suivre
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleReorder(o)}
                        className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold uppercase cursor-pointer"
                      >
                        Recommander
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
