# Noch nicht verbunden (Demo ≠ Produktion)

| Funktion | In der Demo | Live-Version (Phase B) |
|---|---|---|
| Daten | localStorage + IndexedDB, pro Browser | Supabase Postgres + Storage (EU-Region) |
| Anmeldung Garage | **keine**, klar gekennzeichnet | Supabase Auth mit MFA, Rollen, RLS |
| Automatische Veröffentlichung | Tab-Synchronisation im selben Browser | Datenbank → Worker rendert Seite sofort, Sitemap dynamisch |
| E-Mails (Double-Opt-in, Alarme) | simuliert, Protokoll im Garage | Transaktionsmail-Dienst (z. B. Postmark, Brevo, Resend) über Worker |
| Bildverarbeitung | im Browser verkleinert (1600 px + 420 px) | Upload in Storage, Varianten serverseitig; Hintergrund freistellen nur mit externem Dienst |
| Fotos der 3 echten Autos | direkt von Wix geladen | in Storage übernommen |
| Statistik | erzeugte Demodaten + eigene Klicks | Server-Ereignisse, datensparsam, Einwilligungsfrage geklärt |
| KI-Textentwurf aus Sprachmemo | Knopf deaktiviert | optional, Luca prüft immer vor dem Veröffentlichen |
| Push-Benachrichtigungen, Kundenkonto im Passport | nicht enthalten | Phase C |
| Rechtstexte (Impressum, Datenschutz) | Platzhalter | vor Livegang zu erstellen |
| Hallenfoto | erzeugte Backsteinkulisse | echtes Foto (siehe Foto-Briefing) |
| Übersetzungen Garage DE/EN | teilweise, Rückfall auf FR | vollständig, falls gewünscht |
| Fahrzeugtexte mehrsprachig | nur FR | Felder je Sprache |
