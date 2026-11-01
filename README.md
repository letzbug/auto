# EAU DE PÉTROLE — L’essence des légendes
### Phase A · WOW-Demo · Stand v3 (visuelles Redesign) · Konzept & Prototyp: frankG × cameron

Klickbarer Prototyp für Luca (Eau de Pétrole, Steinfort). **Alle Daten sind Demodaten.**
Kein Build, keine Installation, keine Abhängigkeiten außer Google Fonts.

| Bereich | Datei | Inhalt |
|---|---|---|
| Showroom | `index.html` | Halle, Drehscheibe, Filter, Katalog, Suche, Suchauftrag, Notify-Me, Events, Partner, La maison |
| Fahrzeugseite | `voiture.html?id=<slug>` | Galerie, Herstellerplakette, Lucas Stimme, „Les Notes d’une légende“, Historie mit Quellen |
| Central Garage | `garage/index.html` | Cockpit, Market Radar, Sammlung, Werkstattkarte mit „Publier“, Anfragen, Events, Partner, Protokoll |

**Schnellstart:** `index.html` per Doppelklick öffnen geht, die volle Demo (Garage ↔ Showroom live
synchronisiert, Kamera, Mikrofon) läuft aber nur über HTTPS, also über GitHub Pages. Anleitung: `docs/01-GITHUB-PAGES.md`.

**Präsentationstipp:** Showroom und Garage in zwei Fenstern nebeneinander öffnen. In der Garage ein
Fahrzeug anlegen und „Publier“ drücken: es rollt im Showroom auf die Drehscheibe.

## Dokumente
- `docs/01-GITHUB-PAGES.md` — Veröffentlichen in 5 Minuten, ohne lokale Installation
- `docs/02-DEMO-FUNKTIONEN.md` — Was funktioniert, mit Klickpfad für den Termin bei Luca
- `docs/03-NICHT-VERBUNDEN.md` — Was in der Demo simuliert ist und für die Live-Version fehlt
- `docs/04-ARCHITEKTUR.md` — Architektur der Live-Version (Cloudflare + Supabase), SEO, Sicherheit, Kosten
- `docs/05-DECISIONS-LUCA.md` — Offene Entscheidungen für Luca (auf Französisch, zum Weitergeben)
- `docs/06-PHOTO-BRIEF.md` — Foto-Briefing für Luca (auf Französisch)
- `docs/07-DEMO-SICHERHEIT.md` — Woran man die Demo erkennt, welche Daten enthalten sind, Prüfergebnis
- `docs/08-VISUELLES-REDESIGN.md` — Was sich in v3 sichtbar geändert hat, Platzhalter, benötigte Fotos
- `supabase/schema-draft.sql` — Datenbank-Entwurf mit RLS (ungetestet, Phase B)

## Struktur
```
index.html · voiture.html · garage/index.html
assets/css/      tokens (2 Varianten) · base · showroom · vehicle · garage
assets/js/core/  util · i18n · match (Regeln, Node-testbar) · media · store (Demo-API) · chrome
assets/js/showroom/  turntable · forms · audio-player · showroom · vehicle
assets/js/garage/    analytics (Node-testbar) · charts · garage · views-*
assets/i18n/     fr (vollständig) · de · en (Website vollständig, Garage teilweise, Rückfall auf FR)
data/demo-seed.js    Demodaten (3 Fahrzeuge der aktuellen Website + 44 fiktive)
```

## Stand v3 (visuelles Redesign, Funktionen unverändert)
Fotografische Hallenszene statt gezeichneter Kulisse, Bühne mit echter Tiefe für ganze Fotos und freigestellte PNGs, keine gezeichneten Autos mehr, Magazin-Typografie, neuer Look für Fahrzeugseite, Partner, La maison und Central Garage. Details: `docs/08-VISUELLES-REDESIGN.md`. Eigene Fotos in `assets/photos/` ersetzen die Platzhalter automatisch. v2 liegt als `eau-de-petrole-experience-v2-sicherung.zip` daneben.

## Stand v2 (Änderungen gegenüber v1)
Grundlage ist v1 unverändert weitergebaut; v1 liegt als `eau-de-petrole-experience-v1-sicherung.zip` daneben.
- **Zahlen erklärt:** Cockpit-Block „Lire ces trois chiffres sans se tromper“ (Recherches / Chercheurs uniques / Personnes, je mit Frage, Definition und Lesehilfe, Live-Beispiel des meistgesuchten Modells, Warnung „nicht addieren“). Market Radar: Erklärung unter jedem Wert, Lesesatz, Legende unter den Tabellen.
- **Notify-Me im Radar:** neue Zeile „Prévenues à la prochaine publication“ (bestätigte Alarme aller Zeiträume für dieses Modell).
- **Demo eindeutig:** feste Plakette „DÉMO, sans sécurité“ auf allen Seiten, Tab-Titel `[DÉMO]`, Formulare und Garage-Eingang verlangen fiktive Daten. Neues Dokument `07-DEMO-SICHERHEIT.md`.

## Status der Prioritäten
1. Central Garage (Cockpit, Fahrzeugdatenbank, Fotos, Audio, Publier) — fertig, getestet.
2. Market Radar (Suchen, Nachfrage, Modelle ohne Bestand, Notify-Me-Abgleich) — fertig, getestet.
3. Drehscheibe aktualisiert sich sofort nach „Publier“ (anderer Tab im selben Browser) — getestet.
4. Events, Partner, Anfragen bearbeitbar — fertig.
5. ZIP und Dokumentation — dieses Paket.
