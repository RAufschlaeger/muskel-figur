# OpenClaw-Agenten verbinden

> **Freiwillig.** Der Chat ist am Anfang aus. Ohne ihn funktioniert alles andere genauso, und nichts geht an eine KI. Ein- und ausschalten kannst du ihn in der App über das Schloss oben rechts, **Chat mit deiner KI**. Aus heißt: Die Seite ist weg, und dein Agent bekommt nichts mehr mitgeteilt. Dein Zugang bleibt gespeichert, bis du ihn im Chat löschst.

Die App spricht mit deinem Agenten über die OpenAI-kompatible Schnittstelle des OpenClaw-Gateways. Auf dem Weg dorthin schützt dich [Tailscale](https://tailscale.com): Das Gateway ist dann nur für deine eigenen Geräte erreichbar.

> **Wichtig:** Das Gateway-Token gibt vollen Zugriff auf dein Gateway. Schreib es in keinen Chat und in kein Issue, und stelle das Gateway nie offen ins Internet (kein Port-Forwarding, kein Tailscale Funnel). Läuft OpenClaw auf einem Rechner deiner Arbeit, kläre vorher, ob du Tailscale dort nutzen darfst.

## 1. Schnittstelle einschalten

Auf dem Rechner mit OpenClaw:

```sh
openclaw config set gateway.http.endpoints.chatCompletions.enabled true
openclaw config get gateway.port      # meist 18789
openclaw gateway restart
```

In `~/.openclaw/openclaw.json` sollte danach stehen:

```json5
{
  gateway: {
    bind: "loopback",
    auth: { mode: "token", token: "…" },
    http: { endpoints: { chatCompletions: { enabled: true } } }
  }
}
```

Lieber deinen Agenten machen lassen? In der App steht unter **Chat, Mein OpenClaw-Agent** eine fertige Nachricht zum Kopieren.

## 2. Über Tailscale erreichbar machen

1. Installiere Tailscale auf dem Rechner und auf dem Handy und melde beide mit **demselben Konto** an.
2. Sieh nach, was schon läuft, und gib OpenClaw einen **eigenen Port**. Sonst verdrängt es vielleicht einen anderen Dienst:

```sh
tailscale serve status
tailscale serve --bg --https=8443 http://127.0.0.1:18789
```

Ersetze `18789` durch deinen Port aus Schritt 1. Deine Adresse ist jetzt `https://<rechner>.<netz>.ts.net:8443`. Den Namen zeigt `tailscale serve status`.

3. Prüfe es auf dem Rechner. Ohne Token muss `401` kommen:

```sh
curl -s -o /dev/null -w "%{http_code}\n" https://<rechner>.<netz>.ts.net:8443/v1/models
```

## 3. In der App eintragen

1. Schalte Tailscale auf dem Handy ein. Oben erscheint ein Schlüssel.
2. Tippe auf das Schloss oben rechts, schalte **Chat mit deiner KI** ein und öffne **Chat, Mein OpenClaw-Agent**.
3. **Adresse:** die Adresse mit `:8443`.
4. **Gateway-Token:** der Wert von `gateway.auth.token` aus `~/.openclaw/openclaw.json`. Übertrage ihn am besten mit einem Passwortmanager.
5. Wähle, was der Chat aus der App bekommt.
6. Tippe auf **Speichern und prüfen**. Danach stehen unter **Agent** deine Agenten zur Auswahl, zum Beispiel `openclaw/main` oder `openclaw/health`. Tippe auf einen davon. Bei mehreren Agenten ist das Pflicht.

### Ein eigener Agent für Gesundheit

Mit einem eigenen Agenten bleiben Gesundheitsdaten von deinen übrigen Gesprächen getrennt. Auf dem Rechner mit OpenClaw:

```sh
openclaw agents add health
```

Der Assistent fragt nach Arbeitsbereich und Modell. Mit einem lokalen Modell, zum Beispiel über Ollama, verlassen die Daten deinen Rechner nicht. In der App heißt der Agent dann `openclaw/health`.

## 4. Was der Agent erfährt

- Mit deinen Fragen gehen die Daten mit, die du in Schritt 5 gewählt hast.
- Ist **Eingaben automatisch mitteilen** an, schickt die App ihm nach neuen Einträgen den aktuellen Stand. Er soll ihn in `muskel-figur.md` in seinem Arbeitsbereich ablegen. So weiß er auch außerhalb der App Bescheid.
- Mit demselben Schalter bekommt er nach jedem Training die Zusammenfassung als Text und das Bild mit den beanspruchten Muskeln.
- Unter **Fitness, Fotos** kannst du Haltungs- und Fortschrittsfotos von ihm einordnen lassen. Er bekommt die Fotos des Tages und zum Vergleich die vom letzten Mal. Ist er nicht erreichbar, wartet die Anfrage, und die App versucht es alle 3 Minuten, solange sie offen ist.
- Andere Fotos sieht er nur, wenn du sie ihm schickst. Dafür braucht er ein Modell, das Bilder versteht. Bei Ollama zeigt `ollama show <modell>` dann „vision“.

## 5. Bilder in beide Richtungen

**Fotos an den Agenten.** Kann das Modell Bilder, muss es auch OpenClaw wissen. Steht das Modell von Hand in der Konfiguration, gehört `"image"` zu seinen Eingaben. Sonst verwirft OpenClaw das Foto ohne Meldung, und der Agent sieht nur das Wort „Foto“. `0` ist die Position des Modells in der Liste:

```sh
openclaw config get models.providers.ollama.models
openclaw config set 'models.providers.ollama.models[0].input' '["text","image"]' --strict-json
```

`agents.defaults.imageModel` hilft auf diesem Weg nicht (geprüft mit OpenClaw 2026.12.22).

**Bilder vom Agenten.** Die Schnittstelle überträgt nur Text, Anhänge gehen verloren. Die App bittet den Agenten deshalb um eines von beiden:

- **Zeichnungen** als SVG direkt in der Antwort.
- **Bilddateien** mit vollem Pfad: `![Titel](/voller/pfad/bild.png)`. Die App holt sie mit deinem Token vom selben Gateway. Es gibt nur Dateien aus erlaubten Ordnern heraus, vor allem dem Arbeitsbereich. Möglich sind PNG, JPG, WebP, GIF, SVG und HTML-Dateien mit einer SVG-Zeichnung.

Adressen im Internet öffnet die App nicht von selbst, und in Bildern läuft kein Skript.

## 6. Eintragen per Chat

Schreib zum Beispiel „3 × 10 Rudern mit 40 kg“, „Ich wiege 72,4 kg“ oder „Zink genommen“. Einfache Sätze liest die App selbst. Bei allem anderen kann dein Agent einen Vorschlag anhängen, als Block mit `eintrag` und JSON:

````
```eintrag
{"art":"training","tag":"2026-12-28","uebung":"Rudern","saetze":[{"wdh":10,"kg":40}]}
```
````

Eingetragen wird erst, wenn du auf **Eintragen** tippst. Möglich sind nur Sätze bekannter Übungen, ein Gewicht und ein Haken bei Mitteln, die schon im Plan stehen. Mengen und Medikamente kann der Agent so nicht ändern.

### Neue Übungen

Sag deinem Agenten zum Beispiel „Nimm Wandsitz als neue Übung auf, mit Anleitung“. Er antwortet mit einem Block je Übung:

````
```uebung
{"name":"Wandsitz","gruppe":"Beine","zaehlt":"sekunden","je_seite":false,"muskeln":["quads","gesaess"],"hinweis":"Rücken an der Wand","schritte":["Rücken an die Wand, Füße zwei Schritte davor.","Heruntergleiten, bis die Oberschenkel waagerecht sind.","Halten, dann langsam hoch."],"achte":"Die Knie bleiben über den Füßen.","aehnlich":"Kniebeugen"}
```
````

- `zaehlt`: `wdh_kg`, `wdh`, `sekunden`, `sekunden_kg` oder `minuten`
- `muskeln`: Kürzel aus `data.part.js`, der wichtigste zuerst. Damit kommt die Übung auch in die Tagesvorschläge
- `aehnlich`: eine Übung der App, deren Zeichnung passt. Sonst bleibt es bei der Anleitung in Worten

In die App kommt sie erst, wenn du auf **Hinzufügen** tippst. Danach steht sie unter **Übungen** und lässt sich dort ändern oder löschen. Eine Liste, die der Agent in eine eigene Datei schreibt, liest die App nicht.

### Sprechen statt tippen

Ist das Textfeld leer, steht rechts ein Mikrofon. Tippe darauf und sprich, der Text wird danach gleich verschickt. Mit dem Quadrat brichst du ab, das Verstandene bleibt dann im Feld. Antworten auf gesprochene Fragen liest das Handy vor, abschaltbar mit dem Lautsprecher oben.

## 7. Trainingsvorschlag vom Agenten

Ist **Training und Verlauf** freigegeben, fragt die App deinen Agenten an Tagen ohne Training einmal nach einem Vorschlag für heute, und wieder, wenn du die Dauer oder die Muskeln änderst oder auf **Anderer Vorschlag** tippst. Bis er antwortet, steht dort der Vorschlag der App. Abschalten kannst du das unter dem Vorschlag auf der Seite **Übungen**.

Er bekommt die Liste der Übungen, die letzten Trainings und die Pausen der Muskeln, und antwortet so:

````
```plan
{"kurz":"Heute vor allem Beine und Rücken.","uebungen":[{"id":"kniebeugen","saetze":4,"grund":"4 Tage Pause"}]}
```
````

Die App nimmt nur Übungen, die sie kennt, höchstens eine schwere Hebeübung und höchstens 4 Sätze je Übung, und gleicht die Dauer an. Gewichte und Wiederholungen rechnet sie selbst aus deinen letzten Sätzen. Passt die Antwort nicht, bleibt der Vorschlag der App.

## 8. Erfolge vom Agenten

Neue Bestwerte, Wochenziele und runde Zahlen erkennt die App selbst. Dein Agent darf zusätzlich etwas vorschlagen, im Chat oder wenn er nach neuen Einträgen den Stand bekommt:

````
```feier
{"titel":"Vier Wochen dran","text":"Du trainierst seit vier Wochen regelmäßig."}
```
````

Mit `"art":"anstoss"` wird daraus ein kleiner Anstoß ohne Konfetti. Ist die App offen, blendet sie ihn ein, sonst kommt eine Mitteilung (von 8 bis 22 Uhr, höchstens eine am Tag). Links und Lob für Gewicht, Essen oder Tabletten zeigt die App nicht an. Abschalten kannst du das unter **Verlauf > Erfolge**.

Damit das auch ohne Chat klappt, muss **Eingaben automatisch mitteilen** an sein. Geschickt wird der Stand, wenn du die App öffnest oder etwas einträgst.

## Wenn etwas nicht klappt

| Meldung | Ursache |
|---|---|
| Adresse nicht gefunden | Tailscale ist auf dem Handy aus, oder es ist ein anderes Konto |
| Der Dienst ist nicht erreichbar | Das Gateway läuft nicht, oder Schritt 2 fehlt |
| Schlüssel wurde abgelehnt (401) | Token falsch kopiert, ohne Anführungszeichen und Leerzeichen einfügen |
| Nicht gefunden (404) | Schnittstelle noch aus, oder die Adresse zeigt auf einen anderen Dienst |
| Multiple agents are configured (400) | In der App einen Agenten auswählen |
| „Hier ist das Bild“, aber keines da | Der Agent hat es angehängt. Schreib: „Zeichne es als SVG direkt in die Antwort“ |
| Bild nicht gefunden (404) | Die Datei liegt nicht im Arbeitsbereich, oder der Pfad stimmt nicht |
| Agent sieht kein Foto | Siehe Abschnitt 5 |
| Gerade nicht erreichbar | Meist ist Tailscale auf dem Handy aus. Oben in der Statusleiste fehlt dann der Schlüssel |
| Lange keine Antwort | Ein lokales Modell lädt beim ersten Mal. Die App wartet bis zu 10 Minuten |

**Token ist irgendwo gelandet, wo es nicht hingehört?** Ersetze es und trage das neue in der App ein:

```sh
openclaw config set gateway.auth.token "$(openssl rand -hex 24)"
openclaw gateway restart
```

## Ohne OpenClaw

Unter **Chat, Anderer Server** geht jeder Server mit OpenAI-kompatibler Schnittstelle, zum Beispiel Ollama (`http://<ip>:11434`). Ohne https erlaubt die App nur Adressen im eigenen Netz.
