# Eau de Pétrole · Version 5.3

**Für den ersten Rundgang bitte ausschließlich Testdaten verwenden.** Die Website stammt aus `auto-main`. Für die Ausstellung dient `edp-main` mit Lancia, Porsche und Peugeot als Vorlage. Beide Originalarchive bleiben unverändert.

## In zwei Minuten ausprobieren

1. ZIP entpacken und `index.html` öffnen. Oben führt **Central Garage** zum Arbeitsbereich. Direkt geht es über `garage/index.html` oder `admin.html`. Für den Test mit mehreren Seiten und Tabs dieselbe HTTPS-Adresse verwenden. Manche Browser trennen lokale HTML-Dateien oder blockieren deren Speicher.
2. In der Garage oben **Schiebedach** eingeben und Enter drücken. Marc Webers Akte enthält den Porsche 911 TE, seine Lancia-Anfrage, Anrufe, Notizen und Termine. Das Wort steht in einer Gesprächsnotiz. Auch Modell, Kennzeichen, Telefonnummer und einzelne Wörter mit oder ohne Akzent funktionieren.
3. Unter **Véhicules et achats** öffnet **Proposer à un marchand** einen bearbeitbaren Entwurf. PDF lokal erstellen, prüfen, beim Versand selbst anhängen. Keine Nachricht wird automatisch versendet.
4. Über **Exposition → Aperçu** die drei Originalfahrzeuge abspielen. Für ein italienisches Programm **Pays de la marque → Italie → Prendre cette sélection** wählen. Über die Pfeile sortieren und **Export USB** anklicken. Die einzelne exportierte HTML-Datei enthält Fotos, Schriften, QR-Grafiken und Player. Auf einen Stick kopieren und in einem Browser öffnen. **F** schaltet Vollbild, die Pfeile wechseln das Fahrzeug, die Leertaste pausiert. Das Display läuft ohne Netz. Zum Aufrufen eines QR-Ziels braucht das scannende Handy Internet. Ein Fernseher mit einfachem USB-Mediaplayer braucht einen Browser, Laptop oder Pi.
5. **Studio photo** öffnet ein JPEG, PNG oder WebP mit bis zu 35 MiB. Bei erkennbarem Grün am Rand startet die Freistellung automatisch. Hintergrund anklicken, Toleranz, weiche Kanten und Grünreflexe prüfen. Auf Chrom, Lack und durchsichtiges Glas achten. Bei grünen Fahrzeugen die Maske genau kontrollieren. Die Vorschau-Hintergründe werden nicht ins Bild gerendert. Das Ergebnis lässt sich als transparentes PNG speichern. Über **Fiche de destination → Envoyer au carrousel** wird die erste Galerieposition ersetzt. Das bisherige Bild bleibt erhalten. Entwürfe müssen anschließend veröffentlicht werden. Im Fahrzeugeditor die Änderungen über Speichern oder Veröffentlichen abschließen.

Die öffentliche Oberfläche ist auf Französisch, Deutsch und Englisch angelegt. Die neuen Garage-Funktionen sind französisch. Die vorhandenen englischen und deutschen Texte des alten Verwaltungsbereichs sind teilweise übersetzt. Die Alternativen zu den Rundinstrumenten stehen unter **Statistiques**.

## Kundenverwaltung in Version 5.1

- **Clients → Nouveau client** oder **Modifier**. Unter **Contact** stehen Vorname, Nachname bzw. Firma, Funktion, Kundentyp, Sprache, Festnetz, Mobiltelefon, Büro, Website, zwei E-Mail-Adressen, bevorzugter Kontaktweg und Erreichbarkeit. **Adresses** enthält Post- und optional Rechnungsadresse. **Dossier** enthält Kundennummer, interne Kontonummer, USt-ID, Handelsregister, Kundenbeginn, Geburtstag, Herkunft, Notizen und Kontaktfreigabe. Die interne Kontonummer ist für die Buchhaltung gedacht.
- Ein Klick auf eine Nummer startet die gewählte Telefon-App, auch in den Suchtreffern, bei Aufgaben und Werkstattterminen. Die Beispiele enthalten erfundene Nummern. Die Volltextsuche berücksichtigt beide Adressen und beide E-Mails. Vor automatischen Zuordnungen über die primäre oder zweite E-Mail den richtigen Ansprechpartner kontrollieren.
- **Clients → Marc Weber → Porsche 911 TE** zeigt ein Beispielalbum. Unter **Élise Muller → MG B Roadster → Ajouter des photos** neue Bilder aufnehmen oder mehrere JPEG-, PNG- oder WebP-Dateien auswählen, je bis 25 MiB. Das erste Bild ist das Titelbild. **Choisir comme couverture** wechselt es. **Enregistrer** übernimmt Änderungen. Die Anwendung speichert verkleinerte Bilder und Vorschaubilder. Originale separat aufbewahren. Entfernen löst die Verknüpfung in der Akte. Die Mediendatei bleibt bis zur gesonderten Bereinigung im Speicher. Zur Veröffentlichung weiterhin das Fotostudio im Fahrzeugbestand nutzen.
- **Coordonnées bancaires** öffnet Kontoinhaber, Bank, IBAN und BIC separat. In der Demo ausschließlich mit fiktiven Daten testen. Die Bankdaten liegen im Sitzungsspeicher des Tabs. Beim erneuten Öffnen der Funktion sind nur die letzten vier Stellen der IBAN sichtbar. **Afficher et modifier** öffnet die vollständigen Angaben. **Effacer** entfernt sie nach Rückfrage. Das Formular kontrolliert die IBAN-Prüfsumme, keine Bank oder Inhaberschaft. Niemals PINs, Zugangsdaten, IBANs oder Kartendaten in allgemeine Notizen oder suchbare Felder schreiben.
- Die Website ersetzt bei einem Update auf derselben Adresse keine eigenen Einträge. Nur unveränderte Demo-Beispiele aus Version 5.0 bekommen Kontaktdaten. Die Demo darf ausschließlich mit erfundenen Daten verwendet werden. Allein eine private Webadresse aktiviert keine Supabase-Synchronisierung.

## Was wo gespeichert wird

| Bereich | Verhalten |
|---|---|
| Demo | Lokale Beispieldaten ohne Login. Nur dieser Browser, dieses Profil und dieselbe Webadresse. Auf dem PC setzt **Réinitialiser la démo** die neue Demo samt Medien nach Rückfrage zurück. |
| Echtbetrieb | Eigener Supabase-Zugang, freigeschaltete Konten, gemeinsame Datenbank und private Medien. Ein Wechsel zu Supabase übernimmt keine lokalen Daten. Der Bestand beginnt leer. |
| Termine | Pro Fahrzeug nur beauftragte Dienste aktivieren, Datum und Vorlauf manuell wählen. Alte Termine unter Services à vérifier prüfen. Keine automatische Behördenabfrage. |
| Anfragen | Website-Anfragen erscheinen unter **Demandes**. Bei gleicher E-Mail gibt es eine Zuordnung. Prüfen und bei einer gemeinsamen oder abweichenden Adresse die Zuordnung im Eingang ändern. |
| Suchaufträge | Die Schaltflächen öffnen Google-Suchen nach Marke, Modell und Jahren, jeweils beschränkt auf eine Börse oder auf öffentliche Foren und Clubs. **Piste** speichert eine Fundstelle. Automatische Suche optional über die Serverfunktion. Preis, Verfügbarkeit, Farbe und Echtheit am Inserat prüfen. |
| Ausstellung | Pro Wagen bis zu drei Fotos mit Angaben aus dem Bestand. Keine CRM-Daten im Player. Die Option für das Netzwerk ist in der Demo deaktiviert. |
| Statistik | Historische Testzahlen, simulierte Bestätigungen und Alert-Mails gehören zur Demo. Im Echtbetrieb werden anonyme Browseraufrufe und Suchvorgänge nicht erfasst. „Prévenez-moi“ öffnet dort eine E-Mail. |

## Für GitHub Pages und die eigene Adresse

Der ZIP-Inhalt ist ohne Build nutzbar. Es ist kein Node oder Python auf dem Büro-PC nötig. Für eine getrennte Testadresse die Website-Dateien aus dem ZIP-Stamm samt `assets`, `data`, `garage` und `lib` ins Stammverzeichnis eines neuen Pages-Projekts kopieren. `index.html` muss direkt dort liegen. Der Ordner `setup`, die Tests und Anleitungen bleiben bei dir. Die statischen Dateien sind im Demo-Modus. Kein bestehendes Projekt überschreiben. Eine öffentlich geschaltete Demo ist für alle erreichbar.

Für den Echtbetrieb eine eigene, isolierte HTTPS-Adresse wählen. Auf einer gemeinsam genutzten Domain können fremde Skripte und Service Worker anderer Projekte dieselbe Browserherkunft teilen. Einstellungen und Kennwörter für den Pi, private Schlüssel und echte Kundenlisten dürfen niemals im Webordner oder im Git-Verlauf liegen.

## Supabase für Luca

1. Ein eigenes leeres Projekt in einer passenden EU-Region anlegen. Das Paket nutzt eigene Tabellen mit dem Präfix `edp_`. Bei einem vorhandenen Projekt zuerst Rechte und bestehende Storage-Regeln prüfen. Das alte Claude-Beispielschema ist keine Voraussetzung.
2. Im SQL Editor einmal `setup/supabase/01-schema.sql` ausführen. Die Installation läuft in einer Transaktion. Datenbank, Auth und Storage müssen aktiv sein. Die beiden Buckets bleiben privat. Keine allgemeine öffentliche Leseregel ergänzen.
3. Unter Authentication die öffentliche Registrierung abschalten. Ein persönliches E-Mail-Konto mit einem eigenen starken Passwort für Luca einrichten. Die User-ID aus Authentication im nächsten SQL einsetzen. Ein Konto alleine hat keine Personalrechte.

```sql
insert into public.edp_members(uid,role)
values ('UUID-VON-LUCA'::uuid,'staff');
```

4. Ausschließlich in der eigenen Kopie von `config.js` den Modus auf `"supabase"` stellen, die Projekt-URL ohne Schrägstrich am Ende und den **Publishable Key** einsetzen. Die Werte unten sind Platzhalter. Der geheime Schlüssel und das Passwort gehören nicht ins Frontend.

```js
window.EDP_CONFIG = Object.freeze({
  mode: "supabase",
  url: "https://projektkennung.supabase.co",
  publishableKey: "sb_publishable_HIER_ERSETZEN",
  marketWatch: false
});
```

5. Die Website neu bereitstellen. Auf dem Smartphone die Garage als Startbildschirm-Verknüpfung hinzufügen. Der Login wird nur im Arbeitsspeicher gehalten. Neuladen und 30 Minuten Inaktivität führen zum erneuten Login. Entwürfe vor einer längeren Pause speichern. Auf dem zweiten Gerät die Änderung über das Aktualisierungssymbol abrufen. Die automatische Abfrage läuft bei sichtbarer Seite ungefähr alle 45 Sekunden und pausiert beim Editieren. Bei einer Versionskollision Änderungen sichern und die Seite neu laden.
6. Zunächst mit erfundenen Daten testen. Einen Entwurf speichern und öffentlich auf Unsichtbarkeit prüfen. Veröffentlichen, Galerie und Anfrage in einem privaten Browserfenster testen, anschließend archivieren und den Zugang zu den Bildern erneut kontrollieren. Unberechtigte Nutzer, das Pi-Konto und ein abgemeldetes Gerät getrennt prüfen. Zum Entzug der Zugriffsrechte Mitgliedschaft entfernen und aktive Sitzungen beenden.

Die öffentliche Tabelle wird aus freigegebenen Feldern der veröffentlichten, reservierten und verkauften Wagen, sichtbaren Partner und Veranstaltungen erzeugt. Die drei redaktionellen Fahrzeugtexte, veröffentlichte Fotos und Audios sind öffentlich. Einkaufspreis, Lieferant und interne Notizen gehören ausschließlich in **Interne** bzw. in die Kundenakte. Eine Veröffentlichung kann bereits heruntergeladene Kopien nicht zurückholen.

Vor echten Kundendaten die Datenschutzhinweise, Foto- und Markenfreigaben, Empfänger, Aufbewahrung, Backups, Benutzerrechte und Löschabläufe mit Luca klären. Öffentliche Formulare besitzen Basisvalidierung und ein Limit pro Adresse. Vor öffentlichem Start zusätzlichen Schutz vor automatisiertem Missbrauch am Server vorsehen. Auf dem Host Sicherheitsheader für Einbettung, HTTPS und Caching setzen. Mehrfaktor-Login ist nicht Teil dieser Fassung. Nicht mehr genutzte Medien und frühere Displaypakete bleiben bis zur kontrollierten Bereinigung im privaten Speicher. Regelmäßig Bestand und Sicherungen prüfen. Diese Version lädt die Kundenakten nach der Anmeldung für die Suche in den Arbeitsspeicher. Bei wachsendem Datenbestand Last und Ladezeiten prüfen.

## Datenbankergänzung für 5.1

Nach dem Grundschema einmal `setup/supabase/04-comptes.sql` im SQL Editor des Projekts ausführen. Für bestehende 5.0-Projekte nur diese Ergänzung ausführen. Das Script ergänzt den eindeutigen Index für die Kundennummer und die separaten Banktabellen. Fotos und Kontaktangaben werden im vorhandenen Datenmodell geführt. Die optionale Suchfunktion ist unabhängig davon.

Bankdaten werden nur nach dem Öffnen des separaten Bereichs abgefragt. Für den Zugriff muss Luca sowohl Personalrechte als auch eine individuelle Freigabe besitzen. Im SQL Editor die echte UUID von Lucas Benutzerkonto einsetzen und die zusätzliche Freigabe nur bei Bedarf ausführen.

```sql
insert into public.edp_bank_users(uid)
values ('UUID-VON-LUCA'::uuid) on conflict do nothing;
```

Für einen Entzug die Zeile in `edp_bank_users` entfernen und aktive Sitzungen beenden. Im Echtbetrieb vor Verwendung zwei Konten mit und ohne Freigabe testen. Die Bankfelder werden separat als Datenbankeintrag gespeichert. Die Maskierung betrifft die Anzeige. Eine eigene Verschlüsselung der Feldwerte ist nicht eingebaut. Backups, Rollen, Speicherort und Aufbewahrung vor produktiver Nutzung prüfen. Der Entzug einer Berechtigung löscht keine bereits eingesehenen Kopien.

## Optionale Schritte

- **Automatische Suche** ist in `setup/supabase/SUCHE-DE.md` beschrieben.
- **Raspberry Pi** mit automatischem Abruf und Offline-Start ist in `setup/pi/START-DE.md` beschrieben.
- **Luca** findet eine kurze französische Anleitung in `LUCA-FR.md`.
- **Tests** und die verwendeten Komponenten sind in `tests/README.md` dokumentiert.

## Technische Referenzen

- [Supabase Auth mit Passwort](https://supabase.com/docs/guides/auth/passwords)
- [Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase API-Schlüssel](https://supabase.com/docs/guides/api/api-keys)
- [Storage-Zugriffsregeln](https://supabase.com/docs/guides/storage/security/access-control)

## Garage 5.3

Unter Historique → Ajouter lassen sich frühere Leistungen mit Datum, Fahrzeug, Werkstatt und Bericht erfassen. Jahr und Art filtern den Verlauf. Fehlende Einträge belegen keine ausgefallene Wartung.
„depot“ findet aktuelle Fahrzeuge bis zur bestätigten Rückgabe. Mode salon → Note rapide benötigt nur eine Notiz. Foto optional. Die Demo bleibt lokal. Mit Supabase zunächst online anmelden und die Garage geöffnet lassen. Neue Messenotizen werden bei Netzausfall verschlüsselt im Browser gepuffert und bei Wiederverbindung synchronisiert. Vor dem Löschen von Browserdaten den Abgleich prüfen. Kein Offline-Neustart. Kein SQL-Update gegenüber 5.2.
