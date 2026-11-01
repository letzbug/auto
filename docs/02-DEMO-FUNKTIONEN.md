# Was in der Demo funktioniert

## Klickpfad für den Termin bei Luca (ca. 8 Minuten)
1. **Showroom öffnen.** Die Lampe geht an, die Drehscheibe dreht sich ins Licht. Ziehen, Pfeiltasten, Trackpad.
2. **Variante wechseln** (Demo-Balken): *The Stage* ↔ *Heritage Garage*. Luca entscheidet, nur eine bleibt.
3. **Giulia Sprint GT Veloce öffnen** (fiktives Vorzeigeauto): Plakette, „Écouter Luca raconter cette voiture“, die drei Noten, Historie mit Quellenangabe.
4. **Suche:** „Volkswagen / Käfer / 1965–1975“ → „Nous recherchons votre voiture de rêve.“ → Suchauftrag oder Notify-Me (Double-Opt-in simuliert).
5. **Central Garage** im zweiten Fenster: Cockpit (Instrumente schwenken beim Öffnen), dann **Market Radar** → VW Käfer: „Demande élevée – véhicule recherché, non disponible.“
6. Im Radar **„Ajouter une voiture“** → Werkstattkarte ist vorausgefüllt. Foto per Handy/Kamera-Assistent, Stimme aufnehmen, **Publier**.
7. Zurück zum Showroom-Fenster: das Auto rollt auf die Drehscheibe, mit „Nouveau“. In *Demandes → E-mails* stehen die simulierten Benachrichtigungen.

## Funktionen
**Showroom:** virtualisierte Drehscheibe (max. 7 Fahrzeuge im DOM, auch bei 100+), Filter Marke/Epoche/Preis/Status, Freitextsuche, Katalogansicht mit Nachladen, Suche mit Ergebnissen oder Traumauto-Karte, Suchauftrag, Notify-Me mit simuliertem Double-Opt-in, Events (kommend/vergangen), Partner, Öffnungszeiten, FR/DE/EN.
**Fahrzeugseite:** teilbare URL, Galerie mit Tastatur, Herstellerplakette, Audio-Player (Play, Pause, Lautstärke, Stumm, Fortschritt, Transkript), Noten mit Quellen, Historie, Zustand/Restaurierung, ähnliche Fahrzeuge, Besichtigungsanfrage, Teilen, strukturierte Daten (schema.org/Car).
**Central Garage:** Cockpit (4 Instrumente, 7 Zählwerke, Verlauf, meistgesehen, Marken, Suchen ohne Treffer, Definitionen), Zeitraum Heute/7/30/90 Tage/Jahr/frei.
**Market Radar:** Radar, Fokuskarte, Signale ab 3 verschiedenen Personen, „gesucht aber nicht da“, Top 10 mit Trend, Epochen, Budgets, Bestand vs. Nachfrage je Marke, Abgleich Fahrzeug ↔ Aufträge/Alarme, Übersicht Suchaufträge.
**Werkstattkarte:** Pflichtfelder mit Prüfliste (keine Veröffentlichung ohne Pflichtangaben), Fotos (Drag & Drop, automatische Web- und Vorschaubilder, Reihenfolge, Titelbild, Perspektiven), Kamera-Assistent mit Schablone, Sprachaufnahme mit Pegel oder Datei-Upload, Noten mit Quelle, Historie, Technik, Preis/„sur demande“, interne Felder (Einkaufspreis, Lieferant, Notizen, Marge), Vorschau, Publier, Reservieren, Verkauft, Archivieren, Entwurf löschen.
**Anfragen:** Suchaufträge (Status, Fahrzeug zuordnen), Besichtigungen, Alarme (maskiert, deaktivieren, DSGVO-Löschung), simulierter Versandprotokoll mit Duplikatschlüssel. **Events/Partner:** anlegen, bearbeiten, Sichtbarkeit, Reihenfolge, Bilder/Logos. **Protokoll** aller wichtigen Änderungen.

## Geprüfte Regeln (in Node getestet)
- Benachrichtigungen nur bei der **ersten** Veröffentlichung; Bearbeiten löst nichts aus (Duplikatschlüssel Alarm:Fahrzeug).
- Interne Felder werden in der öffentlichen Lesefunktion entfernt, nicht nur ausgeblendet.
- Radar trennt **Suchvorgänge**, **eindeutige Suchende** (Sitzungen) und **Personen** (E-Mail, dedupliziert über Auftrag + Alarm + Besichtigung). Kein Trend unter 5 Suchenden je Zeitraum, mindestens 30 % Veränderung.

## Die Zahlen richtig lesen (Beispiel VW Käfer, 30 Tage, Demodaten)
| Zahl | Bedeutet | Bedeutet NICHT |
|---|---|---|
| **64 Suchvorgänge** | 64-mal wurde eine Suche nach Käfer gestartet, Wiederholungen eingeschlossen | 64 Interessenten |
| **37 eindeutige Suchende** | 37 verschiedene anonyme Besuche (Browser-Sitzungen) haben danach gesucht | 37 Personen oder Kunden (eine Person auf zwei Geräten zählt doppelt) |
| **3 Personen** | 3 verschiedene E-Mail-Adressen mit Suchauftrag, bestätigtem Alarm oder Besichtigung; doppelte Kontakte zählen einmal | eine Teilmenge der 37 (Kontakte kommen auch ohne Suche) |

Vorsichtige Lesart für Luca: **3 erreichbare potenzielle Käufer**, dazu ein breiteres Interesse, das sich erst bestätigen muss. Die Werte nicht addieren und nicht als Konversionsrate lesen. Genau so steht es jetzt im Cockpit und im Radar.
