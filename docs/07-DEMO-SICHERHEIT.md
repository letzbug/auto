# Demo-Sicherheit: GitHub-Pages-Test ohne Authentifizierung

Die Demo ist **bewusst ohne Login** gebaut. Damit niemand sie für die echte Website oder ein geschütztes System hält:

## Woran man die Demo erkennt
- **Gestreifter Demo-Balken** oben auf jeder Seite („Prototype : toutes les données sont des données de démonstration“).
- **Feste Plakette „DÉMO, sans sécurité“** unten links auf jeder Seite, auch nach dem Scrollen; ein Klick erklärt die fünf Regeln.
- **Tab-Titel beginnen mit `[DÉMO]`** (Showroom, Fahrzeugseiten, Garage).
- **Garage-Eingang** sagt ausdrücklich: kein Login, keine echten Daten; Seitenleiste wiederholt es.
- Fiktive Fahrzeuge, Events und Partner tragen „Démo“; die drei echten Fahrzeuge „à confirmer“.
- Alle Formulare: „Utilisez uniquement des données fictives, p. ex. test@example.com“.
- `noindex, nofollow` auf allen Seiten: Suchmaschinen sollen die Demo nicht aufnehmen.

## Welche Daten enthalten sind
| Art | Inhalt | Herkunft |
|---|---|---|
| Echt, öffentlich | Firmenname, Adresse, Telefon, E-Mail, Öffnungszeiten, Lucas Name als Geschäftsführer, Social-Links | aktuelle öffentliche Website |
| Echt, öffentlich | 3 Fahrzeugnamen + Fotos (direkt von Wix geladen, nicht kopiert) | aktuelle öffentliche Website |
| Fiktiv | 44 Fahrzeuge, 74 Kunden (`clientNN@example.com`), Anfragen, Statistiken, Events, Partner | `data/demo-seed.js` |
| Keine | Zugangsdaten, API-Schlüssel, Tokens, Supabase-URL, private Kundendaten | — |

Wenn Luca die echten Kontaktdaten oder Fotos im Test nicht sehen möchte: in `index.html` und `data/demo-seed.js` (Abschnitt `REAL`) ersetzen.

## Geprüft (automatischer Scan vor der Auslieferung)
- Kein Treffer für Schlüssel-Muster (`api_key`, `secret`, `password`, `sk_live`, JWT `eyJ…`, `supabase.co`).
- **Kein Netzwerkaufruf im Code** (`fetch`, `XMLHttpRequest`, `sendBeacon`): Formulare senden nichts. Externe Abrufe nur: Google Fonts, die drei Wix-Bilder und (seit v3) drei Unsplash-Platzhalterfotos (Unsplash-Lizenz, frei nutzbar, auf der Seite als „Photo provisoire“ gekennzeichnet).
- Alles Eingegebene bleibt im **eigenen Browser** des Testers (localStorage, IndexedDB). Andere Tester sehen es nicht. „Réinitialiser la démo“ löscht es.

## Für den Test mit Cameron und Luca
- Die Demo nicht mit echten Kundendaten „ausprobieren“, auch nicht kurz.
- Den Link nur gezielt teilen; Pages-Repositories sind öffentlich einsehbar.
- Vor einer echten Version: Phase B (Auth + MFA + RLS), siehe `04-ARCHITEKTUR.md`.
