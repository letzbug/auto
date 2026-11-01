/* =========================================================================
   EAU DE PÉTROLE — Photos d'ambiance (manifeste)
   ---------------------------------------------------------------------------
   Ordre de chargement pour chaque emplacement :
   1. le fichier local (assets/photos/...) s'il existe  → les vraies photos de Luca
   2. sinon la photo provisoire Unsplash (licence Unsplash, usage libre),
      clairement signalée comme provisoire sur le site
   3. sinon un fond sombre neutre
   Pour remplacer une photo : déposer le fichier au nom indiqué dans
   assets/photos/ — aucun code à modifier.
   ========================================================================= */
window.EDP = window.EDP || {};
(function (EDP) {
  'use strict';
  const U = (id, w = 2400) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=72`;
  EDP.mediaManifest = {
    /* Halle : vue large, plusieurs voitures, profondeur */
    hall: {
      local: 'assets/photos/halle.jpg',
      placeholder: U('photo-1682591701233-b2dfab9d6424'),
      credit: 'Photo provisoire : Ben Elliott, Unsplash',
      alternatives: [U('photo-1713818750584-7a45257c1c00'), U('photo-1765920774309-bb7d551fcbc8'), U('photo-1682591703210-7cca30a98a1b')],
    },
    /* La maison : un détail de la halle ou de l'atelier */
    house: {
      local: 'assets/photos/maison.jpg',
      placeholder: U('photo-1713818750584-7a45257c1c00', 1600),
      credit: 'Photo provisoire : Job Vermeulen, Unsplash',
      alternatives: [U('photo-1700304644533-6dd54ae9dd5b', 1600)],
    },
    /* Garage (écran d'entrée) */
    garage: {
      local: 'assets/photos/halle-nuit.jpg',
      placeholder: U('photo-1765920774309-bb7d551fcbc8', 2000),
      credit: 'Photo provisoire : Cristian Pineda, Unsplash',
    },
    /* Détail mécanique (notes, événements) */
    detail: {
      local: 'assets/photos/detail.jpg',
      placeholder: U('photo-1713818750576-dd4476115768', 1400),
      credit: 'Photo provisoire : Job Vermeulen, Unsplash',
    },
  };
  /* Résout un emplacement : essaie le local, puis le provisoire. root = '../' depuis le Garage */
  EDP.photo = (slot, root = '') => {
    const m = EDP.mediaManifest[slot];
    if (!m) return Promise.resolve(null);
    const tryLoad = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(src); i.onerror = () => res(null); i.src = src; });
    return tryLoad(root + m.local).then((local) => (local ? { src: local, placeholder: false, credit: '' }
      : tryLoad(m.placeholder).then((ph) => (ph ? { src: ph, placeholder: true, credit: m.credit } : null))));
  };
})(window.EDP);
