# Sicherheitslücke melden

Bitte **nicht** als öffentliches Issue. Öffne in diesem Repository **Security, Advisories, Report a vulnerability**. Die Meldung sieht nur der Betreuer des Projekts.

*English: Please report vulnerabilities privately through "Security, Advisories, Report a vulnerability" in this repository.*

Hilfreich sind: Version der App, was passiert, und wie man es nachstellt. Bitte keine echten Tokens, Adressen oder Gesundheitsdaten.

Das ist ein privates Projekt in der Freizeit. Feste Antwortzeiten gibt es nicht. Behoben wird immer nur die neueste Version.

## Was geschützt ist

- Zugangsschlüssel liegen mit dem Android Keystore verschlüsselt auf dem Handy und gehen nur an die Adresse, die du einträgst.
- Ohne https spricht die App nur mit Adressen im eigenen Netz.
- Updates installiert Android nur, wenn sie mit demselben Schlüssel signiert sind. Das gilt auch für die Uhr.
- Nachrichten zwischen Handy und Uhr kommen nur über die Google Play-Dienste an, und nur von der App mit demselben Schlüssel.
