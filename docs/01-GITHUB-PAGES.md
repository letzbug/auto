# GitHub Pages — in 5 Minuten online (nur Browser)

1. Auf github.com ein **neues Repository** anlegen, z. B. `eaudepetrole-demo`. Sichtbarkeit: *Private* geht nur mit bezahltem Plan für Pages; sonst *Public* (die Seiten haben `noindex`, enthalten aber Demodaten, keine echten Kundendaten).
2. Im Repository **Add file → Upload files**. Den **Inhalt** des ZIP-Ordners hineinziehen (also `index.html` auf oberster Ebene, nicht den Ordner selbst). **Commit changes**.
3. **Settings → Pages**: *Source* = „Deploy from a branch“, *Branch* = `main`, Ordner `/ (root)`, **Save**.
4. Nach 1–2 Minuten erscheint die Adresse, z. B. `https://<nutzer>.github.io/eaudepetrole-demo/`.
5. Testen: Showroom öffnen, im Demo-Balken „Ouvrir le Central Garage“ klicken, beide Fenster nebeneinander legen.

**Gut zu wissen**
- Die Demo speichert alles **im Browser** (localStorage + IndexedDB). Jeder Besucher hat seine eigene Kopie. „Réinitialiser la démo“ stellt den Ausgangszustand her.
- Kamera und Mikrofon funktionieren nur über **HTTPS** (GitHub Pages: ja; Doppelklick auf die Datei: nein).
- Die drei echten Fahrzeugfotos werden direkt von Lucas aktueller Wix-Seite geladen. Fällt eine Quelle aus, erscheint automatisch eine Silhouette.
- Updates: geänderte Dateien erneut per „Upload files“ hochladen.

**Sicherheit des Tests:** siehe `07-DEMO-SICHERHEIT.md` (keine Zugangsdaten, keine privaten Daten, Demo überall gekennzeichnet).
