/* =========================================================================
   EAU DE PÉTROLE — Données de démonstration
   ---------------------------------------------------------------------------
   ⚠ Tout ce fichier est de la DÉMO.
   - 3 véhicules reprennent le nom et la photo de la page d'accueil actuelle
     d'eaudepetrole.com. Année, prix et fiche technique ne sont PAS connus :
     ils restent « à confirmer par Luca ».
   - Tous les autres véhicules, événements, partenaires, clients, recherches et
     statistiques sont FICTIFS et marqués demo: true.
   - Les e-mails utilisent le domaine réservé example.com.
   ========================================================================= */
window.EDP = window.EDP || {};

(function (EDP) {
  'use strict';
  const DAY = 86400000;
  const WIX = (file, w, h) => `https://static.wixstatic.com/media/${file}/v1/fill/w_${w},h_${h},al_c,q_85,enc_auto/${file}`;

  /* --- Véhicules repris du site actuel (données partielles) --- */
  const REAL = [
    { slug: 'fiat-130-coupe', make: 'Fiat', model: '130 Coupé', body: 'coupe', colorHex: '#6f6a5c', file: 'fae4e4_f35d5c87614147ed9427374c016514ea~mv2.jpg' },
    { slug: 'porsche-911-c', make: 'Porsche', model: '911 Carrera 2 (964)', body: 'coupe', colorHex: '#3e4650', file: 'fae4e4_709e479d926b453287017298ae4926a3~mv2.jpg' },
    { slug: 'lancia-delta-hf-integrale', make: 'Lancia', model: 'Delta HF Integrale', body: 'compacte', colorHex: '#8f1d1d', file: 'fae4e4_72f112a727b6429d9d277b68b5905bed~mv2.jpg' },
  ];

  /* --- Véhicules fictifs : [marque, modèle, année, carrosserie, couleur, nom couleur, prix|null, statut, km, boîte] --- */
  const DEMO = [
    ['Alfa Romeo', 'Giulia Sprint GT Veloce', 1967, 'coupe', '#9e1b1b', 'Rosso Alfa', 54000, 'published', 87400, 'manual'],
    ['Alfa Romeo', 'Spider 1600 Duetto', 1967, 'cabriolet', '#d9d3c4', 'Bianco Spino', 62000, 'published', 64100, 'manual'],
    ['Porsche', '911 SC 3.0', 1981, 'coupe', '#b3261e', 'Rouge', 89000, 'published', 121500, 'manual'],
    ['Porsche', '912', 1967, 'coupe', '#d9cdb0', 'Ivoire', 58000, 'published', 98300, 'manual'],
    ['Porsche', '914 1.8', 1974, 'sport', '#e0a321', 'Jaune signal', 27500, 'published', 76200, 'manual'],
    ['Mercedes-Benz', '280 SE Coupé (W111)', 1969, 'coupe', '#3d4a5c', 'Bleu nuit', null, 'published', 143000, 'auto'],
    ['Mercedes-Benz', '190 E 2.3-16', 1986, 'berline', '#2e3236', 'Anthracite', 34000, 'published', 168000, 'manual'],
    ['Mercedes-Benz', '230 CE (W123)', 1982, 'coupe', '#a39577', 'Beige', 21500, 'published', 189000, 'auto'],
    ['Mercedes-Benz', 'G 300 GD', 1987, 'toutterrain', '#4f5a43', 'Vert olive', 46000, 'published', 211000, 'manual'],
    ['BMW', '2002 tii', 1973, 'berline', '#e06b1f', 'Orange', 32000, 'published', 104500, 'manual'],
    ['BMW', 'M3 (E30)', 1988, 'berline', '#e9e9e6', 'Blanc alpin', 78000, 'published', 132800, 'manual'],
    ['BMW', '3.0 CSi', 1972, 'coupe', '#6b7f8c', 'Gris bleuté', 98000, 'sold', 118000, 'manual'],
    ['Citroën', 'SM', 1972, 'coupe', '#4c4f57', 'Gris', 39000, 'published', 97000, 'manual'],
    ['Citroën', '2CV6 Spécial', 1984, 'petite', '#b53a2e', 'Rouge', 11500, 'published', 58900, 'manual'],
    ['Citroën', 'CX 25 GTI Turbo', 1985, 'berline', '#3b3f44', 'Gris foncé', 17500, 'published', 154000, 'manual'],
    ['Peugeot', '504 Cabriolet', 1976, 'cabriolet', '#2b4c6f', 'Bleu', 29500, 'published', 112300, 'manual'],
    ['Alpine', 'A110 1600 S', 1972, 'sport', '#2c5aa0', 'Bleu Alpine', null, 'reserved', 61000, 'manual'],
    ['Renault', '5 Turbo 2', 1984, 'compacte', '#1d4f91', 'Bleu', 98000, 'published', 49800, 'manual'],
    ['Lancia', 'Fulvia Coupé 1.3 S', 1971, 'coupe', '#8a1c1c', 'Rouge', 24000, 'published', 93400, 'manual'],
    ['Lancia', 'Beta Montecarlo', 1977, 'sport', '#c4a15a', 'Or', 19500, 'draft', 88100, 'manual'],
    ['Fiat', '500 L', 1971, 'petite', '#8db3c7', 'Bleu clair', 13900, 'published', 45200, 'manual'],
    ['Fiat', '124 Spider', 1975, 'cabriolet', '#f1c232', 'Jaune', 17800, 'published', 102000, 'manual'],
    ['Ferrari', '308 GTS', 1979, 'sport', '#b81d13', 'Rosso Corsa', null, 'sold', 54000, 'manual'],
    ['Ferrari', '400i', 1983, 'coupe', '#232c36', 'Bleu marine', 52000, 'published', 71000, 'auto'],
    ['Maserati', 'Merak SS', 1977, 'sport', '#d9d4c5', 'Argent', null, 'published', 39500, 'manual'],
    ['Jaguar', 'XJ6 Series 1 4.2', 1971, 'berline', '#1f3d2b', 'Vert anglais', 22500, 'published', 131000, 'auto'],
    ['Jaguar', 'XJ-S V12', 1983, 'coupe', '#6d1f2a', 'Bordeaux', 19900, 'draft', 142000, 'auto'],
    ['Austin-Healey', '3000 Mk III', 1966, 'cabriolet', '#23395b', 'Bleu Healey', 72000, 'sold', 88000, 'manual'],
    ['MG', 'B Roadster', 1972, 'cabriolet', '#a51c1c', 'Rouge', 18500, 'published', 99800, 'manual'],
    ['Triumph', 'TR6', 1974, 'cabriolet', '#2e4a3b', 'Vert', 27900, 'published', 87600, 'manual'],
    ['Mini', 'Cooper 1.3i', 1992, 'petite', '#1c3a2a', 'Vert anglais', 15500, 'published', 77000, 'manual'],
    ['Volvo', 'P1800 S', 1966, 'coupe', '#d7d1c4', 'Blanc', 38500, 'reserved', 134000, 'manual'],
    ['Volvo', 'Amazon 122 S', 1967, 'berline', '#6e8aa6', 'Bleu acier', 16900, 'published', 151000, 'manual'],
    ['Saab', '900 Turbo Cabriolet', 1988, 'cabriolet', '#2a2d33', 'Noir', 14900, 'published', 166000, 'manual'],
    ['Volkswagen', 'Golf GTI (Mk1)', 1981, 'compacte', '#c62828', 'Rouge Mars', 26500, 'published', 118000, 'manual'],
    ['Volkswagen', 'Karmann Ghia', 1969, 'coupe', '#9cb3a3', 'Vert d\'eau', 24800, 'published', 91000, 'manual'],
    ['Ford', 'Mustang Fastback', 1967, 'coupe', '#233a5e', 'Bleu', 64000, 'reserved', 102000, 'manual'],
    ['Chevrolet', 'Corvette C3 Stingray', 1974, 'sport', '#7d1020', 'Rouge', 31000, 'published', 96000, 'auto'],
    ['Toyota', 'Land Cruiser FJ40', 1978, 'toutterrain', '#c4b07a', 'Sable', 42000, 'published', 187000, 'manual'],
    ['Land Rover', 'Range Rover Classic 3 portes', 1985, 'toutterrain', '#5e6b4e', 'Vert', 28900, 'published', 176000, 'manual'],
    ['Lotus', 'Elan S3', 1968, 'cabriolet', '#f0c419', 'Jaune', 45000, 'sold', 67000, 'manual'],
    ['De Tomaso', 'Pantera', 1972, 'sport', '#d4541f', 'Orange', null, 'published', 42000, 'manual'],
    ['Opel', 'GT 1900', 1970, 'sport', '#e2b33c', 'Jaune', 21900, 'archived', 99000, 'manual'],
    ['Porsche', '928 S4', 1988, 'coupe', '#2b3540', 'Gris ardoise', 29900, 'published', 158000, 'auto'],
  ];

  /* Fiche complète d'exemple (textes FICTIFS) pour montrer la page détail */
  const FLAGSHIP = {
    engine: '1 570 cm³, 4 cylindres en ligne, double arbre à cames en tête',
    power: '109 ch (DIN)',
    gears: '5 rapports',
    colorInt: 'Simili-cuir noir',
    condition: 'Très bon état général. Traces d\'usage légères sur la sellerie, cohérentes avec l\'âge. Aucune remarque lors de l\'essai routier.',
    restoration: 'Carrosserie mise à nu et repeinte, sellerie refaite à l\'identique, révision complète du moteur.',
    highlights: ['Boîte 5 rapports', 'Dossier de factures', 'Jantes d\'origine conservées'],
    notes: {
      tete: { text: 'Une ligne signée Bertone, basse et tendue, que le rouge souligne sans en faire trop. De face le regard est franc ; de profil, tout est à sa place.', source: 'luca' },
      coeur: { text: 'Le quatre cylindres double arbre monte dans les tours avec une sonorité rauque et métallique. La boîte se manie avec précision et la direction reste vivante.', source: 'luca' },
      fond: { text: 'Trois propriétaires connus depuis la livraison. Factures de restauration et carnet d\'entretien partiel au dossier.', source: 'documented' },
    },
    history: [
      { year: 1967, text: 'Première immatriculation en Italie.', source: 'documented' },
      { year: 1979, text: 'Engagée dans des rallyes régionaux en Lombardie.', source: 'previous-owner' },
      { year: 2016, text: 'Restauration de la carrosserie et de la sellerie.', source: 'documented' },
      { year: 2024, text: 'Révision complète du moteur, factures au dossier.', source: 'documented' },
    ],
    transcript: 'Bonjour, c\'est Luca. Cette Giulia, je l\'ai vue pour la première fois sous une bâche… (Texte d\'exemple fictif : ici, Luca racontera lui-même la voiture.)',
  };

  /* --- Intérêts fictifs des visiteurs (pour Market Radar) --- */
  const INTERESTS = [
    { make: 'Volkswagen', model: 'Käfer', y: [1965, 1975], p: 25000, w: 10, rise: 1.6 },
    { make: 'Porsche', model: '911', y: [1970, 1985], p: 110000, w: 9 },
    { make: 'Mercedes-Benz', model: '280 SL', y: [1967, 1971], p: 140000, w: 7 },
    { make: 'Jaguar', model: 'E-Type', y: [1961, 1974], p: 160000, w: 5 },
    { make: 'Alfa Romeo', model: 'Giulia', y: [1963, 1977], p: 60000, w: 5 },
    { make: 'Citroën', model: 'DS', y: [1960, 1975], p: 45000, w: 4 },
    { make: 'Land Rover', model: 'Defender', y: [1983, 1998], p: 55000, w: 4 },
    { make: 'Volkswagen', model: 'T2', y: [1968, 1979], p: 50000, w: 4 },
    { make: 'Lancia', model: 'Delta', y: [1987, 1994], p: 90000, w: 4 },
    { make: 'Fiat', model: '500', y: [1965, 1975], p: 18000, w: 4 },
    { make: 'BMW', model: 'M3', y: [1986, 1991], p: 90000, w: 4 },
    { make: 'Peugeot', model: '205 GTI', y: [1984, 1994], p: 30000, w: 3, rise: 2.2 },
    { make: 'BMW', model: '2002', y: [1968, 1976], p: 40000, w: 3 },
    { make: 'Mini', model: 'Cooper', y: [1965, 2000], p: 25000, w: 3 },
    { make: 'Ferrari', model: '308', y: [1975, 1985], p: 110000, w: 3 },
    { make: 'Alpine', model: 'A110', y: [1965, 1977], p: 120000, w: 3 },
    { make: 'Mercedes-Benz', model: 'G', y: [1979, 1995], p: 60000, w: 2 },
    { make: 'Toyota', model: 'Land Cruiser', y: [1970, 1985], p: 50000, w: 2 },
    { make: 'Porsche', model: '356', y: [1950, 1965], p: 150000, w: 2 },
    { make: 'Ford', model: 'Mustang', y: [1964, 1970], p: 70000, w: 2 },
    { make: 'Volkswagen', model: 'Golf GTI', y: [1976, 1984], p: 30000, w: 2 },
    { make: 'Austin-Healey', model: '3000', y: [1959, 1967], p: 80000, w: 1 },
  ];

  const EVENTS = [
    { d: 9, time: '10:00', title: 'Café & chrome au showroom', place: 'Showroom, Steinfort', desc: 'Une matinée pour découvrir les nouvelles arrivées autour d\'un café, voitures ouvertes et capots levés.' },
    { d: 23, time: '09:30', title: 'Balade d\'automne en Moselle', place: 'Départ : Remich', desc: 'Environ 120 km de petites routes le long de la Moselle, pause déjeuner incluse. Inscription conseillée.' },
    { d: 41, time: '18:30', title: 'Soirée italienne : Alfa, Fiat & Lancia', place: 'Showroom, Steinfort', desc: 'Une soirée consacrée aux italiennes, avec la Giulia Sprint GT Veloce de la collection.' },
    { d: -60, time: '09:00', title: 'Balade dans la vallée de l\'Eisch', place: 'Départ : Steinfort', desc: 'Retour sur une matinée ensoleillée entre les châteaux de la vallée.' },
    { d: -95, time: '10:00', title: 'Journée portes ouvertes', place: 'Showroom, Steinfort', desc: 'Visite de l\'atelier et présentation des services de la conciergerie.' },
    { d: -150, time: '14:00', title: 'Rencontre de printemps', place: 'Showroom, Steinfort', desc: 'Premier rendez-vous de la saison avec les clients et amis de la maison.' },
  ];

  const PARTNERS = [
    ['Atelier de mécanique', 'restoration', 'Entretien et restauration mécanique des voitures anciennes.'],
    ['Sellier-garnisseur', 'upholstery', 'Sellerie, capotes et garnitures refaites à l\'identique.'],
    ['Transport sous bâche', 'transport', 'Transport fermé en Europe, assurance incluse.'],
    ['Assurance collection', 'insurance', 'Contrats adaptés aux véhicules de collection.'],
    ['Expert agréé', 'expertise', 'Expertises, estimations et rapports d\'état.'],
    ['Club de voitures anciennes', 'club', 'Sorties, rencontres et entraide entre passionnés.'],
  ];

  /* ------------------------------------------------------------------ */
  function build(now = Date.now()) {
    const r = EDP.util.rng(19670521);
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const iso = (t) => new Date(t).toISOString();
    const vehicles = [];

    REAL.forEach((x, i) => {
      const created = now - (40 + i * 11) * DAY;
      vehicles.push({
        id: `v_real_${i + 1}`, slug: x.slug, demo: false, source: 'site', status: 'published',
        make: x.make, model: x.model, year: null, body: x.body, colorHex: x.colorHex,
        colorExt: '', colorInt: '', engine: '', power: '', transmission: '', gears: '', mileageKm: null,
        price: null, priceOnRequest: true, condition: '', restoration: '', highlights: [],
        notes: { tete: { text: '', source: 'luca' }, coeur: { text: '', source: 'luca' }, fond: { text: '', source: 'documented' } },
        history: [], audio: null,
        photos: [{ src: WIX(x.file, 1600, 1066), thumb: WIX(x.file, 480, 320), angle: 'front34', remote: true }],
        internal: { purchasePrice: null, supplier: '', notes: 'Données reprises du site actuel. Année, prix et fiche à compléter.' },
        isNewManual: false, createdAt: iso(created), updatedAt: iso(created), firstPublishedAt: iso(created + DAY),
        publishedAt: iso(created + DAY), notifiedAt: iso(created + DAY), soldAt: null,
      });
    });

    const setPhotos = refs => refs.map((src,i)=>({src,thumb:src,angle:['side','front34','front'][i]||'detail'}));
    vehicles[0].photos=setPhotos(['stock-9']);vehicles[1].photos=setPhotos(['stock-10']);
    const realTemplate=vehicles[2];
    vehicles.push({...JSON.parse(JSON.stringify(realTemplate)),id:'v_opel',slug:'opel-kapitan',make:'Opel',model:'Kapitän',body:'berline',photos:setPhotos(['stock-11']),listing:'https://www.eaudepetrole.com/elements/opel-kapit%C3%A4n'});
    window.CARS.forEach((c,i)=>{
      const v=i? JSON.parse(JSON.stringify(realTemplate)):realTemplate;
      const [make,...rest]=c.name.split(' ');
      Object.assign(v,{id:i?c.id:v.id,slug:i?c.id:v.slug,make,model:rest.join(' '),source:'display',year:+c.year,price:+c.price.replace(/\D/g,''),priceOnRequest:false,mileageKm:+c.km.replace(/\D/g,''),body:['compacte','coupe','berline'][i],power:c.power,engine:c.engine,transmission:'manual',colorExt:c.color,colorInt:c.interior,fuel:c.fuel,listing:c.url,country:c.country,tagline:c.subtitle,photos:setPhotos(c.images),internal:{purchasePrice:null,supplier:'',notes:'Exemple fourni dans la sélection TV.'},firstPublishedAt:iso(now-(19+i)*DAY)});
      if(i)vehicles.push(v)
    });
    DEMO.forEach((row, i) => {
      const [make, model, year, body, colorHex, colorExt, price, status, km, trans] = row;
      const fresh = (model === '911 SC 3.0' || model === 'Merak SS' || model === 'Giulia Sprint GT Veloce');
      const created = fresh ? now - (3 + i % 7) * DAY : now - (25 + Math.floor(r() * 190)) * DAY;
      const pub = status === 'draft' ? null : created + DAY;
      const v = {
        id: `v_demo_${String(i + 1).padStart(2, '0')}`,
        slug: EDP.util.slugify(`${make} ${model} ${year}`), demo: true, source: 'demo', status,
        make, model, year, body, colorHex, colorExt, colorInt: '', engine: '', power: '', transmission: trans, gears: '',
        mileageKm: km, price, priceOnRequest: price == null, condition: '', restoration: '', highlights: [],
        notes: { tete: { text: '', source: 'luca' }, coeur: { text: '', source: 'luca' }, fond: { text: '', source: 'documented' } },
        history: [], audio: null, photos: [],
        internal: { purchasePrice: price ? Math.round(price * (0.72 + r() * 0.12) / 100) * 100 : null, supplier: 'Fournisseur fictif', notes: '' },
        isNewManual: false, createdAt: iso(created), updatedAt: iso(pub || created),
        firstPublishedAt: pub ? iso(pub) : null, publishedAt: pub ? iso(pub) : null, notifiedAt: pub ? iso(pub) : null,
        soldAt: status === 'sold' ? iso(Math.min(now - 2 * DAY, (pub || created) + (20 + Math.floor(r() * 60)) * DAY)) : null,
      };
      if (model === 'Giulia Sprint GT Veloce') {
        Object.assign(v, FLAGSHIP, { flagship: true, audio: { src: 'synthetic', transcript: FLAGSHIP.transcript, synthetic: true } });
      }
      vehicles.push(v);
    });

    /* --- Personnes fictives, mandats, alertes, demandes de visite --- */
    const totalW = INTERESTS.reduce((a, x) => a + x.w, 0);
    const pickInterest = (t) => {
      let k = r() * totalW;
      for (const it of INTERESTS) {
        const recent = now - t < 30 * DAY;
        const w = it.w * (recent && it.rise ? it.rise : 1);
        k -= w; if (k <= 0) return it;
      }
      return INTERESTS[0];
    };
    const persons = Array.from({ length: 74 }, (_, i) => ({ email: `client${String(i + 1).padStart(2, '0')}@example.com`, name: `Client démo ${i + 1}` }));
    const mandates = []; const alerts = []; const visits = []; const outbox = [];
    const forced = [['Volkswagen', 'Käfer', 6], ['Mercedes-Benz', '280 SL', 4], ['Porsche', '911', 3], ['Jaguar', 'E-Type', 3]];
    let p = 0;
    forced.forEach(([make, model, n]) => {
      const it = INTERESTS.find((x) => x.make === make && x.model === model);
      for (let k = 0; k < n; k += 1) {
        const who = persons[p]; p += 1;
        mandates.push(mkMandate(who, it, now - Math.floor(2 + r() * 80) * DAY));
      }
    });
    for (; p < 36; p += 1) mandates.push(mkMandate(persons[p], pickInterest(now), now - Math.floor(r() * 170) * DAY));

    function mkMandate(who, it, t) {
      return {
        id: `m_${mandates.length + 1}`, demo: true, createdAt: iso(t), name: who.name, email: who.email, phone: '',
        make: it.make, model: it.model, yearFrom: it.y[0], yearTo: it.y[1], budget: Math.round(it.p * (0.8 + r() * 0.4) / 1000) * 1000,
        body: '', message: 'Demande fictive générée pour la démonstration.',
        status: pick(['new', 'new', 'progress', 'progress', 'proposed', 'closed']), linkedVehicleId: null, consentAt: iso(t),
      };
    }

    /* Alertes : une partie des clients ayant un mandat crée aussi une alerte (même e-mail → une seule personne) */
    for (let i = 0; i < 58; i += 1) {
      const who = i < 14 ? persons[i * 2] : persons[20 + Math.floor(r() * 54)];
      const linked = mandates.find((m) => m.email === who.email);
      const it = linked ? INTERESTS.find((x) => x.make === linked.make && x.model === linked.model) : pickInterest(now);
      const t = now - Math.floor(r() * 160) * DAY;
      const general = i % 11 === 5;
      const status = i % 13 === 3 ? 'pending' : (i % 17 === 8 ? 'inactive' : 'confirmed');
      alerts.push({
        id: `a_${i + 1}`, demo: true, createdAt: iso(t), email: who.email,
        criteria: general ? { all: true } : { make: it.make, model: it.model, yearFrom: it.y[0], yearTo: it.y[1], priceMax: it.p },
        status, token: EDP.util.uid('tok'), consentAt: iso(t), consentVersion: 'demo-1',
        confirmedAt: status === 'pending' ? null : iso(t + 3600000), lastNotifiedAt: null,
      });
    }

    const visible = vehicles.filter((v) => v.status === 'published' || v.status === 'reserved');
    for (let i = 0; i < 31; i += 1) {
      const v = pick(visible); const who = persons[Math.floor(r() * persons.length)];
      const t = now - Math.floor(r() * 120) * DAY - Math.floor(r() * 10) * 3600000;
      visits.push({
        id: `vr_${i + 1}`, demo: true, createdAt: iso(t), vehicleId: v.id, name: who.name, email: who.email, phone: '',
        preferred: pick(['tuesday', 'thursday', 'appointment']), message: 'Demande de visite fictive.',
        status: pick(['new', 'new', 'confirmed', 'done']), consentAt: iso(t),
      });
    }

    /* Notifications simulées déjà envoyées lors de publications passées */
    vehicles.filter((v) => v.notifiedAt).forEach((v) => {
      alerts.filter((a) => a.status === 'confirmed' && new Date(a.confirmedAt) < new Date(v.notifiedAt)).forEach((a) => {
        if (EDP.match.matches(v, a.criteria).ok && !a.criteria.all) {
          outbox.push({ id: `o_${outbox.length + 1}`, createdAt: v.notifiedAt, kind: 'match', to: a.email, alertId: a.id, vehicleId: v.id, dedupKey: `${a.id}:${v.id}`, status: 'simulated' });
          a.lastNotifiedAt = v.notifiedAt;
        }
      });
    });

    /* --- Événements de mesure fictifs (recherches et consultations) --- */
    const analytics = [];
    const stock = vehicles.filter((v) => v.status === 'published');
    const popular = visible.map((v) => ({ v, w: v.flagship ? 6 : (v.make === 'Porsche' || v.make === 'Ferrari' ? 3 : 1 + r() * 2) }));
    const popW = popular.reduce((a, x) => a + x.w, 0);
    const pickPopular = () => { let k = r() * popW; for (const x of popular) { k -= x.w; if (k <= 0) return x.v; } return popular[0].v; };
    for (let d = 179; d >= 0; d -= 1) {
      const sessions = 3 + Math.floor(r() * 5) + (d < 30 ? 2 : 0);
      for (let s = 0; s < sessions; s += 1) {
        const sid = `s${d}_${s}`;
        const base = now - d * DAY - Math.floor(r() * 20) * 3600000;
        const it = pickInterest(base);
        const searches = 1 + Math.floor(r() * 3);
        for (let k = 0; k < searches; k += 1) {
          const modelOnly = r() < 0.2;
          const c = { make: it.make, model: modelOnly ? '' : it.model, yearFrom: r() < 0.6 ? it.y[0] : null, yearTo: r() < 0.6 ? it.y[1] : null, priceMax: r() < 0.4 ? it.p : null };
          const results = stock.filter((v) => EDP.match.matches(v, c).ok).length;
          analytics.push({ type: 'search', ts: iso(base + k * 60000), sid, ...c, results, demo: true });
        }
        const views = Math.floor(r() * 3);
        for (let k = 0; k < views; k += 1) analytics.push({ type: 'view', ts: iso(base + (k + 4) * 60000), sid, vehicleId: pickPopular().id, demo: true });
      }
    }

    const events = EVENTS.map((e, i) => ({
      id: `e_${i + 1}`, demo: true, title: e.title, date: iso(now + e.d * DAY).slice(0, 10), time: e.time, place: e.place,
      description: e.desc, link: '', status: 'published', image: null,
    }));
    const partners = PARTNERS.map(([name, category, description], i) => ({
      id: `p_${i + 1}`, demo: true, name, category, description, website: '', logo: null, order: i + 1, visible: true,
    }));

    return {
      version: 1, seededAt: iso(now),
      vehicles, mandates, alerts, visits, outbox, events, partners,
      audit: [{ ts: iso(now), action: 'seed', target: 'demo', detail: 'Données de démonstration initialisées' }],
      analytics,
    };
  }

  EDP.seed = { build, INTERESTS };
})(window.EDP);
