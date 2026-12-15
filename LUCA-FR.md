# Eau de Pétrole · Central Garage

**Luca, pour la démonstration, utilise uniquement des données fictives.** Les changements restent dans le navigateur utilisé. Le compte privé et la synchronisation nécessitent la configuration du serveur.

## Créer et compléter une fiche

Dans **Clients**, sélectionne **Nouveau client** ou ouvre une fiche et choisis **Modifier**.

- **Contact** regroupe identité, société, fonction, langue, téléphone fixe, mobile et professionnel, deux adresses e-mail, site web, canal préféré et disponibilités.
- **Adresses** contient l’adresse principale et, si nécessaire, une adresse de facturation différente.
- **Dossier** contient le numéro client, le compte interne, la TVA, le RCS, les dates, l’origine du contact, les notes et les autorisations de relance. Vérifie les informations puis sélectionne **Enregistrer**.

**Coordonnées bancaires** donne accès au titulaire, à la banque, à l’IBAN et au BIC. Utilise uniquement des données fictives dans la démo. Elles restent dans l’onglet pendant la session. En production, une autorisation supplémentaire est nécessaire. L’IBAN est masqué à la réouverture. Sélectionne **Afficher et modifier** pour le consulter. Ne copie jamais ces données dans les notes ou le numéro de compte interne.

## Quand un client appelle

Dans la barre de recherche, saisis un nom, un numéro, une plaque, un modèle ou un mot d’une note. Essaie **Cromodora**. Tu retrouveras Marc Weber et sa demande de Lancia Fulvia. La touche **/** place le curseur dans la recherche. Sur mobile, le menu en haut donne accès à toutes les rubriques.

- **Note / demande** enregistre un appel, une offre, une visite ou une préférence. La date et le texte apparaissent dans l’historique.
- **Véhicule** permet une saisie libre ou la reprise d’une fiche du stock. Renseigne le prix réel, le kilométrage, les dates du contrôle technique et de l’entretien. Une fois la voiture vendue, **Associer un acheteur** est aussi disponible dans sa fiche de stock.
- **Tâche** ajoute le prochain appel ou l’offre à préparer. **Aujourd’hui** indique les urgences et les échéances des 30 prochains jours. **Agenda** conserve la liste complète. Une intervention terminée rejoint l’historique et tu peux fixer sa prochaine date.
- **Proposer à un marchand** crée une proposition de reprise. Relis le modèle, vérifie le destinataire et ajoute le PDF à ton e-mail. La plaque, les coordonnées du propriétaire, le châssis et les notes internes sont exclus du modèle.

Les numéros du client sont directement accessibles dans **Clients**, les résultats de recherche, **À faire et à venir** et **Agenda**. Sur téléphone, touche le numéro pour ouvrir l’application d’appel. Les numéros d’exemple sont fictifs.

## Conserver les photos d’une voiture

Dans **Véhicules et achats**, choisis **Ajouter des photos** ou **Gérer**. Tu peux sélectionner plusieurs images ou prendre une photo avec un téléphone compatible. Choisis une image puis **Choisir comme couverture**. Sélectionne **Enregistrer** pour valider l’album. Essaie la Porsche de Marc Weber. Les photos de la fiche restent dans le Garage. Le showroom, le dossier marchand et l’exposition n’utilisent pas cet album.

L’album accepte les fichiers JPEG, PNG et WebP de 25 Mo maximum par image. Conserve les originaux séparément. Retirer une image de l’album enlève son lien avec la fiche. Le nettoyage des fichiers stockés se fait séparément.

## Demandes et recherches

Ouvre **Demandes** pour traiter les visites et recherches reçues. Vérifie la fiche proposée par adresse e-mail. Tu peux associer un autre client ou créer sa fiche. Convertis ensuite la demande en mandat.

Dans **Recherches Europe**, ouvre le mandat, compare le stock et lance une recherche ciblée sur les pages publiques de la source choisie. Enregistre une annonce avec **Piste**, son URL, le prix et tes remarques. La veille serveur est optionnelle. Vérifie les annonces auprès du vendeur avant de les proposer.

Sous **Clients**, décoche **Client actif** lorsqu’un suivi régulier s’arrête. L’autorisation de relance se gère séparément. Le filtre **Inactifs à recontacter** affiche uniquement les fiches inactives avec adresse et autorisation. **Relancer** prépare un message individuel à relire.

## De la photo à l’exposition

1. Dans **Studio photo**, importe une photo. Contrôle le résultat sur ivoire et sur fond sombre. Clique sur une zone verte pour affiner la sélection. Vérifie les chromes, les vitres et la peinture. Corrige les reflets verts ou la température si nécessaire.
2. Choisis la voiture de destination. **Envoyer au carrousel** change la couverture et conserve la photo précédente. Pour un brouillon, termine la fiche puis publie-la dans **Collection**.
3. Dans **Collection**, coche les voitures et sélectionne **Exposition**. Tu peux aussi partir du pays de la marque, par exemple **Italie**, puis utiliser **Prendre cette sélection**.
4. Trie les voitures, donne un nom au programme et vérifie **Aperçu**. **Export USB** crée un seul fichier HTML à ouvrir dans un navigateur. **F** active le plein écran. Pour le transfert à distance, vérifie sur le Pi que le nouveau programme a bien remplacé l’ancien avant de couper Internet.

Les exemples de prix, de rendez-vous, de clients et de statistiques ne constituent pas le stock ni les résultats réels de la maison.

## Garage 5.3

Dans Historique → Ajouter, saisir la date réelle, le type, le véhicule, le prestataire et le compte rendu. Filtrer par année et type. Une échéance ne prouve pas une intervention. Activer séparément chaque service demandé et vérifier les anciennes dates.
Chercher « depot » pour les voitures présentes. Confirmer chaque sortie. Dans Mode salon → Note rapide, une note suffit. Photo facultative. Avec Supabase, se connecter avant le salon et garder la page ouverte. Seules les nouvelles notes peuvent être mises en attente hors connexion. Vérifier la synchronisation au retour du réseau.
