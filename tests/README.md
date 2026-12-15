# Reproduzierbare lokale Prüfungen

Nur zur Weiterentwicklung. Für die fertige Website braucht der PC keine Installation.

Mit Node 24, Python 3 und den angegebenen Testabhängigkeiten im entpackten Projektstamm ausführen. Die Tests erzeugen ausschließlich fiktive Daten. Das Zielverzeichnis in diesem Beispiel liegt außerhalb des Webprojekts.

```sh
npm install --no-save jsdom@27.4.0 fake-indexeddb@6.2.9 @electric-sql/pglite@0.6.3
export EDP_TEST_DIR="$(mktemp -d)"
node tests/smoke.cjs
node tests/db.cjs
node tests/cloud.cjs
node tests/watch.cjs
python3 tests/receiver_check.py "$EDP_TEST_DIR/demoPack.json"
```

- **Smoke** ruft die Garage-Routen auf, füllt Kundenformulare aus, testet Volltextsuche, Aktivfilter, Fahrzeugverkauf, Zuordnung einer Anfrage, Wiedervorlage, italienische Auswahl und die Freistellung eines künstlichen Grün-Testmusters. Es erzeugt einen Händlerbrief, die Offline-HTML, den Player und die Datendatei. Für eine geänderte Player-Version `screen-shell.html` aus dem Testverzeichnis nach `setup/pi` kopieren.
- **DB** führt das Schema in einer flüchtigen PostgreSQL-Instanz aus. Auth-Identitäten und Storage-Tabellen sind nachgebildet. Geprüft werden Rollen, RLS, öffentliche Projektion, Sperren, Eingabewege, Versionskonflikte und Entzug veröffentlichter Medien.
- **Cloud** nutzt das eingebundene Supabase-Browser-SDK gegen simulierte Antworten und prüft Anmeldung, Rollenabweisung, zwei Browserinstanzen und Schutz vor Überschreiben.
- **Watch** prüft Zugriff, Suchbegriffe, Deduplizierung und API-Fehler ohne externen Abruf.
- **Receiver** prüft Paketformat, Prüfsummen, lokale Wiederverwendung, Schutz gegen defekte Updates und eingebettete Skripte. Das ist kein Test auf einem physischen Raspberry Pi.

## Ergänzungen der Version 5.1

Der Oberflächentest prüft zusätzlich die Übernahme älterer Beispieldaten, beide E-Mail-Felder, Adressen, Telefonlinks, Notizsuche, ausgeblendete IBAN sowie die Reihenfolge und Ablage der Fotos. Die Komprimierung beim Albumtest ist simuliert. Der Datenbanktest führt auch `04-comptes.sql` aus und trennt öffentliche, interne, zusätzliche Bank- und Displayrechte. Der SDK-Test simuliert eine zweite Sitzung und die getrennten Bankabfragen. Für den echten Betrieb die Konfiguration noch einmal im Zielprojekt mit Testkonten verifizieren.

## Herkunft

Ausgangsmaterial sind Franks `auto-main` für die Website und `edp-main` für den TV-Entwurf. Das Skript `assets/js/showroom/turntable.js` ist bytegleich mit der Vorlage. Vergleich bei der Paketierung per `cmp`. Markenbilder, Motive, Fahrzeugfotos und Adressangaben stammen von [Eau de Pétrole](https://www.eaudepetrole.com/) und den mitgelieferten Fahrzeugverweisen. Die Abbildungen und Texte sind zur Abstimmung mit der Maison vorgesehen. Rechte und Aktualität vor Weitergabe oder öffentlicher Nutzung klären.

Die statischen Browserbibliotheken liegen lokal bei. Montserrat Variable (Fontsource), pdf-lib 1.17.1, qrcode-generator 2.0.4 und Supabase JS 2.120.0. Lizenzen in `lib`. Die Pi-Vorlage und USB-Datei enthalten die Schrift lokal. Für eine Weitergabe die Lizenz mitliefern.
