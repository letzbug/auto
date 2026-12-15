# Recherches Europe · optionale automatische Suche

Die manuellen Links funktionieren sofort. Eine regelmäßige Suche benötigt einen Websuchdienst und einen Zeitplan. Hier ist Brave Search als austauschbarer Anbieter vorbereitet. Ein Suchlauf liefert mögliche Fundstellen auf öffentlich indexierten Seiten. Login-Foren, gesperrte Seiten und vollständige Marktplatzbestände werden damit nicht abgedeckt.

## Einrichten

1. Im eigenen Supabase-Projekt nach dem Basisschema einmal `02-watch.sql` ausführen. Die Zusatzfunktionen sind nur für den Server vorgesehen.
2. Unter Edge Functions zwei Secrets hinterlegen. `BRAVE_SEARCH_KEY` ist der API-Schlüssel für die Websuche. `EDP_WATCH_SECRET` ist eine lange, zufällige Zeichenfolge, zum Beispiel 32 kryptographisch zufällige Bytes als Hex. Kein Schlüssel gehört in Git, in die Website oder in das SQL für Cron. Der Worker verwendet außerdem die Supabase-Laufzeitvariablen `SUPABASE_URL` und `SUPABASE_SERVICE_ROLE_KEY`. Prüfen, ob diese im ausgewählten Projekt verfügbar sind.
3. Die Funktion `edp-watch` mit dem Inhalt von `functions/edp-watch/index.ts` über das Supabase-Dashboard bereitstellen. Ausschließlich bei dieser Funktion die eingebaute JWT-Prüfung für den externen Zeitplan abschalten. Die Funktion prüft selbst den Header `X-EDP-Secret`, erlaubt ausschließlich POST und bleibt bei fehlendem Geheimnis geschlossen. Der Browser ruft sie nie direkt auf.
4. In der eigenen `config.js` jetzt `marketWatch: true` setzen. In **Recherches Europe** einen Testauftrag bearbeiten, die automatische Suche aktivieren und speichern. Es werden nur aktivierte, offene Mandate oder Mandate in Verhandlung abgefragt.
5. Über die Testfunktion des Dashboards mit POST, dem Secret-Header und leerem JSON-Objekt testen. Die Antwort liefert die Anzahl der Suchabfragen, neuer Links und Fehler. Bei einem Fehler API-Guthaben, Schlüssel, Funktionsprotokoll und Berechtigungen prüfen. Vor einem Dauerauftrag Kosten, Vertragsbedingungen, Speicherrechte für Ergebnistitel und Links, Regionen und Datenflüsse klären.
6. Für den Zeitplan Cron, pg_net und Vault aktivieren. In Vault `edp_watch_url` mit dem vollständigen HTTPS-Endpunkt der Funktion und `edp_watch_secret` mit demselben Wert wie das Funktionsgeheimnis anlegen. `03-cron.sql` einmal ausführen. Die Beispielplanung startet stündlich zur Minute 17 und bedient bis zu vier fällige Aufträge pro Lauf. Erfolgreich geprüfte Aufträge pausieren mindestens 23 Stunden. Die Zeit bezieht sich auf den Datenbankserver.

## Ergebnisse und Grenzen

Pro Auftrag werden zwei wechselnde Gruppen europäischer Fahrzeugbörsen und eine Suche nach öffentlichen Clubs und Foren abgefragt. Das sind bis zu drei kostenpflichtige Suchabfragen je Auftrag und Durchlauf, bei Fehlern sind Wiederholungen möglich. Der Anbieter erhält Marke, Modell, Baujahre und Suchoperatoren. In diese Felder gehören ausschließlich Fahrzeugmerkmale. Kundenname, Kontakt, Notizen und Budget bleiben in der Garage.

Treffer landen als **À vérifier** im zugehörigen Auftrag. Gleiche bereinigte URLs werden pro Auftrag nur einmal eingefügt. **Écartée** behält den Link zur Dublettenprüfung. Ein gelöschter Treffer kann erneut gefunden werden. Weder ein Kaufangebot noch eine E-Mail wird automatisch verschickt. Einen einzelnen Auftrag durch Deaktivieren der Suche oder Status **Clos** anhalten. Den gesamten Zeitplan kann man im SQL Editor abschalten.

```sql
select cron.unschedule('edp-car-search');
```

Eine Änderung von `marketWatch` allein pausiert keinen bereits laufenden Server-Zeitplan.

[Brave Search API](https://api-dashboard.search.brave.com/app/documentation/web-search/get-started) · [Supabase Zeitplanung](https://supabase.com/docs/guides/functions/schedule-functions) · [Funktionsgeheimnisse](https://supabase.com/docs/guides/functions/secrets)
