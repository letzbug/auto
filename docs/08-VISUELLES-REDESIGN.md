# Stand v3: visuelles Redesign (Funktionen unverändert)

## Was sich sichtbar geändert hat
**Showroom / Hero**
- Gezeichnete Kulisse entfernt (Backsteinmuster, Stahlträger, Emaille-Lampe, CSS-Drehteller). Stattdessen eine **fotografische Hallenszene**: echtes Foto mit Farbetalonierung je Variante, Lichtkegel, Bodenverlauf, Filmkorn und Vignette.
- **Eröffnung:** Schwarzbild mit Markenname, dann öffnet sich die Halle und die Sammlung dreht ins Licht. Das ist der einzige automatische Effekt.
- **Drehscheibe als Präsentationsbühne:** das gewählte Auto groß im Licht, die Nachbarn links und rechts in echter 3D-Perspektive zurückgesetzt, zum Zentrum gedreht, dunkler und mit Tiefenunschärfe. Übergänge langsamer, mit leichtem Absenken des Lichts beim Drehen.
- **Zwei Darstellungsarten pro Fahrzeug:**
  - *Ganzes Foto* (heute): die Bildränder laufen weich in die Dunkelheit der Halle aus.
  - *Freigestelltes PNG* (sobald vorhanden): das Auto steht auf dem Hallenboden, mit Kontaktschatten und dezenter Bodenspiegelung. Im Garage wird ein transparentes PNG automatisch erkannt.
- **Keine gezeichneten Autos mehr.** Fahrzeuge ohne Foto erscheinen nur im Katalog, als typografische Karte („Photographie à venir“). Die Bühne zeigt ausschließlich fotografierte Fahrzeuge (Zähler: „3 photographiées sur le plateau, toutes dans le catalogue“).
- **Reduzierte Oberfläche:** Wortmarke statt Kasten, Fahrzeugname groß im Magazinsatz, Meta-Zeile, ein unterstrichener Link statt Knopf. Rechts ein feiner **Drehscheiben-Zeiger** (Bogen mit einem Strich pro Auto, der aktive bleibt oben). Filter und Suche stehen nicht mehr im Hero, sondern in einer ruhigen Leiste darunter.
- Formulare im Showroom: nur noch feine Linien, keine Kästen. Knöpfe als Pillen.

**Fahrzeugseite:** Foto vollflächig mit Titel im Bild (Broschürenstil), darunter Preis, Aktionen und eine schlichte technische Tabelle. Die genietete Plakette wurde entfernt. Audio-Player reduziert (Messingring, feine Wellenform), Noten-Pyramide mit Messing-Verbindungslinien.

**Events / Partner / La maison:** Partner als ruhiges Adressbuch statt Emailleschilder. La maison mit großem Hochformatfoto statt Platzhalterkasten. Mehr Weißraum, größere Bodoni-Titel.

**Central Garage:** Eingang über einem Hallenfoto. Tiefschwarze Flächen mit Messingkanten statt Kästen, Bodoni-Titel, mehr Luft, Tabellen ohne Rahmen, größere Fahrzeugvorschauen („Collection Manager“). Veröffentlichung zeigt das Foto, das „ins Licht“ kommt. Rundinstrumente und Radar bleiben, im neuen Rahmen.

## Was noch Platzhalter ist
| Bereich | Heute | Ersetzen durch |
|---|---|---|
| Hallenfoto (Hero) | Unsplash, Ben Elliott (gekennzeichnet) | `assets/photos/halle.jpg` |
| Foto „La maison“ | Unsplash, Job Vermeulen | `assets/photos/maison.jpg` |
| Garage-Eingang | Unsplash, Cristian Pineda | `assets/photos/halle-nuit.jpg` |
| Fahrzeugfotos auf der Bühne | 3 Fotos von Lucas Wix-Seite (ganze Fotos, nicht freigestellt) | freigestellte PNGs über den Garage-Upload |
| 44 fiktive Fahrzeuge | typografische Karte | echte Fotos |
| Fotomaterial-Prüfung | **von mir nicht gesehen** (s. u.) | Sichtprüfung durch Frank |

Datei in `assets/photos/` ablegen → wird automatisch statt des Platzhalters geladen (`data/media-manifest.js`, dort stehen auch Alternativen).

**Ehrlicher Hinweis:** Meine Bauumgebung hat keinen Internetzugang. Ich konnte die Unsplash-Platzhalter und Lucas Wix-Fotos deshalb **nicht ansehen**. Die Auswahl beruht auf den Bildbeschreibungen („a group of cars parked next to each other in a garage“). Die Komposition habe ich mit echten Ersatzfotos getestet. Bitte die Platzhalter im Browser anschauen; im Manifest stehen je Platz Alternativen, Tausch = eine Zeile.

## Welche Bilder es für die volle Wirkung braucht
Siehe `06-PHOTO-BRIEF.md` (französisch, für Luca). Kurz:
1. **Halle, 1 Hauptbild:** Querformat, mindestens 4000 px breit, Kamera auf ca. 1,2 m, leicht unter Augenhöhe, Blick in die Tiefe der Halle, 2–4 Autos seitlich und hinten, **Mitte frei** (dort steht die Bühne). Abends mit den eigenen Lampen, ohne Blitz, Stativ, RAW. Eine Variante wärmer (Heritage), eine kühler/dunkler (Stage).
2. **Je Auto, freigestellt:** ¾ vorne als Hauptbild, dazu Profil und ¾ hinten. Immer gleicher Ort, gleiche Kamerahöhe (ca. 1 m), gleiche Brennweite (50–85 mm, keine Weitwinkelverzerrung), Auto füllt ca. 80 % der Bildbreite, weiches Licht von vorne oben. Freistellen als **PNG mit transparentem Hintergrund, 3000 px Breite**, Reifen vollständig sichtbar, Schatten NICHT mitfreistellen (die Bühne erzeugt ihn).
3. **Details:** Innenraum, Motor, ein Erkennungsdetail, für Galerie und Noten.
