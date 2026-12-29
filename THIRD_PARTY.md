# Fremde Bestandteile, Quellen und Marken

## In der App

Kein fremder Code, keine Bibliothek, keine Schriftart, keine fremden Bilder. Körperfigur, Übungszeichnungen und Symbole wurden für dieses Projekt als Pfade und Formeln geschrieben. Große Teile des Projekts sind mit Hilfe einer KI (Claude von Anthropic) entstanden.

Die Pfade wurden am 28.12.2026 mit diesen Sammlungen verglichen: Lucide, Feather, Tabler, Material Design Icons, Heroicons, Bootstrap Icons, Phosphor, react-body-highlighter, react-native-body-highlighter, body-highlighter, react-muscle-highlighter und body-muscles. Gleich waren nur kurze, übliche Formen wie abgerundete Ecken. Das ist ein Abgleich, keine Rechtsberatung.

## Zum Bauen und Testen

Diese Werkzeuge liegen nicht im Repository. Wer baut, lädt sie selbst und nimmt ihre Bedingungen an.

| Werkzeug | Zweck | Lizenz |
|---|---|---|
| Android SDK (Plattform 34, build-tools) | `android.jar`, `aapt2`, `d8`, `apksigner` | Android Software Development Kit License Agreement, Teile unter Apache 2.0 und BSD |
| JDK, zum Beispiel Eclipse Temurin | Java übersetzen | GPL 2.0 mit Classpath Exception |
| Python | Bauen, Entwickeln | PSF License |
| cryptography | APK signieren | Apache 2.0 oder BSD-3-Clause |
| Playwright | Test der Oberfläche | Apache 2.0 |
| actions/checkout, setup-java, setup-python, upload-artifact, download-artifact | GitHub-Workflow | MIT |

Die Verbindung zur Uhr nutzt die Google Play-Dienste, die auf Handy und Uhr schon installiert sind. Googles Bibliothek dafür ist nicht enthalten: `Wear.java` und `WearIn.java` sind selbst geschrieben. Namen und Nummern der Aufrufe stehen in den Schnittstellen des Projekts [microG](https://github.com/microg/GmsCore) (Apache 2.0). Code daraus wurde nicht übernommen.

`stubs/java/lang/invoke/LambdaMetafactory.java` ist eine eigene, leere Hülle. Sie hilft nur dem Compiler und ist nicht in der App.

## Fakten in den Hinweisen

Die Hinweise zu Präparaten sind in eigenen Worten geschrieben: [docs/QUELLEN.md](docs/QUELLEN.md)

## Marken

Android, Google, Google Play, Wear OS und Health Connect gehören Google LLC, Samsung, Samsung Health und Galaxy Watch gehören Samsung, Tailscale gehört Tailscale Inc. OpenClaw, Ollama, GitHub und weitere Namen gehören ihren Inhabern. Sie stehen hier nur, um zu sagen, womit die App zusammenarbeitet. Dieses Projekt hat keine Logos von ihnen übernommen, ist mit keinem von ihnen verbunden und wird von keinem unterstützt.
