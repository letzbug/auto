# Raspberry Pi · Ausstellung

Der Pi ruft die letzte Auswahl selbst über HTTPS ab. Kein eingehender Port und keine Portweiterleitung. Gespeichert wird ein lokaler Player mit Fotos und QR-Codes. Der Player selbst kommt aus `screen-shell.html`. Aus dem Netz übernimmt das Programm ausschließlich geprüfte JSON-Daten und eingebettete Bilder.

## Erster Start

Benötigt werden ein Pi mit grafischem Linux-Desktop, Chromium und Python ab 3.9. Im Folgenden läuft der Player als normaler, eigens für die Ausstellung eingerichteter Desktop-Benutzer. Die Installation erfolgt auf dem Pi.

1. In Supabase ein zweites Auth-Konto mit eigenem Passwort für das Display erstellen. Dieses Konto erhält ausschließlich die Rolle **screen**. Die Zeichenfolge in der SQL-Anweisung durch die tatsächliche User-ID ersetzen.

```sql
insert into public.edp_members(uid,role)
values ('UUID-DES-PI'::uuid,'screen');
```

2. Auf dem Pi `receiver.py` und `screen-shell.html` gemeinsam nach `~/edp` kopieren. Die folgenden Verzeichnisse und die Einstellungsdatei anlegen.

```sh
mkdir -p "$HOME/edp" "$HOME/.config/edp" "$HOME/.config/autostart"
chmod 700 "$HOME/.config/edp"
umask 077
touch "$HOME/.config/edp/screen.json"
chmod 600 "$HOME/.config/edp/screen.json"
nano "$HOME/.config/edp/screen.json"
```

Nur dort die vier Werte eintragen. Im Passwort enthaltene Anführungszeichen und Rückstriche müssen in JSON maskiert sein. Keine Zugangsdaten ins Webprojekt kopieren.

```json
{
  "url": "https://projektkennung.supabase.co",
  "publishableKey": "sb_publishable_HIER_ERSETZEN",
  "email": "display@example.com",
  "password": "EIGENES-DISPLAY-PASSWORT"
}
```

3. In der verbundenen Garage unter **Exposition** ein Programm speichern und mit **Raspberry Pi** übertragen. Die maximale Paketgröße beträgt 48 MB, je nach Projektlimits auch weniger. Der Datenbankeintrag wechselt erst nach dem Upload. Die Meldung in der Garage bestätigt die Ablage auf dem Server. Den tatsächlichen Empfang auf dem Gerät kontrollieren.
4. Bei bestehender Internetverbindung testen.

```sh
python3 "$HOME/edp/receiver.py" --once
ls -lh "$HOME/.local/share/edp/display.html"
python3 "$HOME/edp/receiver.py" --kiosk
```

Mit Strg+C im Terminal beenden. Im Dauerbetrieb prüft der Pi etwa alle 90 Sekunden auf Änderungen. Ein neues Paket wird mit der SHA-256-Prüfsumme verglichen, validiert und erst dann als neue Datei eingesetzt. Bei einem Fehler läuft die vorherige Auswahl weiter. Wird das Passwort geändert, auch die lokale Konfiguration ändern und den Empfänger neu starten.

## Automatischer Start in einer Desktop-Sitzung

Die folgende Datei einmal in einem Terminal des normalen Pi-Benutzers erzeugen. Das Beispiel verwendet die XDG-Autostart-Funktion der grafischen Sitzung.

```sh
cat > "$HOME/.config/autostart/eau-de-petrole.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Eau de Pétrole
Exec=/usr/bin/python3 "$HOME/edp/receiver.py" --kiosk
Terminal=false
EOF
```

Auf dem konkreten Pi prüfen, dass der Desktop nach dem Booten startet, die Sitzung Autostart unterstützt und das Display nicht in den Ruhezustand fällt. Das Programm startet den vorhandenen Player vor dem ersten Netzabruf. Bei Bedarf kann die Datei `~/.local/share/edp/display.html` auch direkt geöffnet werden.

## Abnahme vor dem Einsatz

- Ersten Abruf online durchführen. Fahrzeugreihenfolge und Bilder prüfen, QR-Code am Handy testen.
- Ein zweites Programm übertragen und den Wechsel kontrollieren.
- WLAN ausschalten, Stromversorgung ordnungsgemäß neu starten und das vollständige Programm offline ansehen. Für eine Ausstellung die USB-Datei als Reserve mitnehmen.
- Ein TV-Gerät ohne HTML-Browser spielt diesen Export nicht direkt vom Stick ab. In diesem Fall den Pi oder einen Laptop per HDMI verwenden.

Bisher wurde der Empfänger mit einem lokalen Datenpaket und simulierten Netzwerkantworten getestet. Das konkrete Pi-Modell, sein Desktop und der HDMI-Bildschirm sind noch zu prüfen.
