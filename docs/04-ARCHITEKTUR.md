# Architektur der Live-Version

## Antwort auf die SEO-Frage
**Reines GitHub Pages reicht für den produktiven Katalog nicht.** Fahrzeugseiten, die erst im Browser per JavaScript
entstehen, werden von Google unzuverlässig erfasst, und Social-Media-Vorschauen (WhatsApp, Facebook) sehen gar nichts.
Ein Neubau der statischen Seiten bei jeder Veröffentlichung widerspricht der Anforderung „kein GitHub-Upload pro Fahrzeug“.

**Empfehlung:** Cloudflare (Pages für Dateien + ein Worker als Renderer) mit Supabase. Bleibt in Franks Werkzeugkasten,
kein Server, keine lokale Build-Umgebung.

```
Besucher ──► Cloudflare Worker  /                 → statische Startseite (Drehscheibe lädt JSON)
                                /voitures/<slug>  → HTML serverseitig aus Supabase, Cache 60 s
                                /sitemap.xml      → dynamisch aus veröffentlichten Fahrzeugen
                                /api/*            → Formulare: Validierung, Turnstile, Rate-Limit
                    │ Service-Key nur hier (Secret)
                    ▼
            Supabase: Postgres (RLS) · Auth (MFA) · Storage · DB-Webhook „vehicle published“
                    ▼
            Worker /jobs/notify → Abgleich Alarme → Mail-Dienst (Versandprotokoll, Duplikatschlüssel)
Luca ──► garage.eaudepetrole.com (eigene Subdomain, statisch) ──► Supabase Auth + RLS
```

## Datenmodell (Entwurf in `supabase/schema-draft.sql`)
- `vehicles` (öffentlich lesbar nur bei Status published/reserved/sold) und **`vehicle_private`** (Einkaufspreis, Lieferant, Notizen) als **eigene Tabelle** ohne öffentliche Policy. So kann kein Spaltenfehler interne Daten leaken.
- `vehicle_media`, `mandates`, `visit_requests`, `alerts`, `outbox`, `events`, `partners`, `search_events`, `audit_log`.
- Neue Tabellen erhalten **explizite minimale GRANTs** (anon: nichts außer der öffentlichen View; authenticated: nur über Rollen-Policies).

## Sicherheit (überprüfbar, keine absolute Garantie)
Supabase Auth + MFA (TOTP), Rolle `staff` in `app_metadata`, RLS auf jeder Tabelle, keine Schlüssel im Frontend außer dem Anon-Key,
Formulare nur über Worker (Turnstile, Rate-Limit pro IP, Größenlimits), Upload-Prüfung (MIME, Größe, Bildneukodierung),
Storage-Buckets privat mit signierten URLs für interne Dokumente, tägliche Backups (Supabase-Plan prüfen) + monatlicher Export,
Audit-Log per Trigger, Sicherheitsprüfung vor Livegang. **Restrisiken:** kompromittiertes Gerät von Luca, Phishing,
Fehlkonfiguration bei späteren Änderungen. Gegenmaßnahmen: MFA Pflicht, RLS-Tests im Repository, Review vor jedem Deploy.

## Statistik und Datenschutz
Suchvorgänge können ohne Personenbezug gezählt werden. **„Eindeutige Suchende“ braucht eine Sitzungskennung.**
Ob dafür eine Einwilligung nötig ist (ePrivacy/DSGVO in Luxemburg), muss vor dem Livegang geprüft werden. Datensparsame
Variante: tägliche, gesalzene, nicht rückrechenbare Kennung ohne Cookie; sonst nur Suchvorgänge ohne Eindeutigkeit.
Mandate, Alarme und Besichtigungen beruhen auf ausdrücklicher Einwilligung (Text und Version werden gespeichert).

## Skalierung
Drehscheibe lädt eine schlanke Liste (ID, Name, Jahr, Preis, Status, Vorschaubild), Details erst auf der Fahrzeugseite.
Bilder in 420/1600 px (später AVIF/WebP über Cloudflare Images oder Storage-Transform). 100 Fahrzeuge ≈ 30–50 KB JSON.
Kosten: Cloudflare und Supabase im Gratisrahmen realistisch für den Start; Mail-Dienst wenige Euro pro Monat;
Supabase Pro (ca. 25 USD/Monat) sobald tägliche Backups und kein Pausieren nötig sind. Preise vor Angebot prüfen.

## Phasen
**A** (diese Demo) → Lucas Freigabe von Variante, Sprachen, Preisen → **B** Produktion (ca. die Hälfte des Aufwands liegt in
Auth, RLS, Mail, Tests) → **C** Pétrole Passport (PWA: Fahrzeug einreichen mit Foto-Assistent, eigene Alarme, später Push).
