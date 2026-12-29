# Quellen der Hinweise

## Präparate

Stand: Dezember 2026. Die App gibt Fakten daraus in eigenen Worten wieder, für alle gleich. Sie vergleicht sie nicht mit dem, was jemand einnimmt.

- Bundesinstitut für Risikobewertung (BfR): Höchstmengen für [Magnesium](https://www.bfr.bund.de/cm/343/bfr-bewertet-empfohlene-tageshoechstmenge-fuer-die-aufnahme-von-magnesium-ueber-nahrungsergaenzungsmittel.pdf), [Vitamin D und K2](https://www.bfr.bund.de/cm/343/hochdosierte-nahrungsergaenzungsmittel-mit-vitamin-d-koennen-langfristig-die-gesundheit-beeintraechtigen.pdf) und [Vitamin B12](https://www.bfr.bund.de/cm/343/vitamin-b12-bei-pflanzenbasierter-ernaehrung-besonders-auf-eine-angemessene-versorgung-achten.pdf), [Omega-3 und Vorhofflimmern](https://www.bfr.bund.de/cm/343/praeparate-mit-omega-3-fettsaeuren-koennen-bei-herzpatienten-das-risiko-fuer-vorhofflimmern-erhoehen.pdf)
- BfR: [Tabelle der Höchstmengen](https://www.bfr.bund.de/cm/343/hoechstmengenempfehlungen-des-bfr.pdf), je Tagesportion eines Präparats: Vitamin D 20 µg, K2 25 µg, B12 25 µg, Zink 6,5 mg, Selen 40 µg, Magnesium 250 mg, Eisen 6 mg, Calcium 500 mg, Vitamin C 250 mg. Für B1 gibt es keine
- Bedarf am Tag nach DGE und ÖGE: [Verbraucherzentrale](https://www.verbraucherzentrale.de/node/39095), gesundheit.gv.at: [Mineralstoffe](https://www.gesundheit.gv.at/leben/ernaehrung/info/mineralstoffe-tagesbedarf.html), [Vitamine](https://www.gesundheit.gv.at/leben/ernaehrung/info/tagesbedarf-vitamine.html)
- Omega-3: [BfR, Fragen und Antworten](https://www.bfr.bund.de/fragen-und-antworten/thema/omega-3-fettsaeuren-wichtig-aber-in-ma%C3%9Fen/), Richtwert 250 mg EPA + DHA: [EFSA](https://www.efsa.europa.eu/en/press/news/120727)
- Protein: [Verbraucherzentrale](https://www.verbraucherzentrale.de/node/7513) und Positionspapier der DGE von 2020
- Verbraucherzentrale: [Kreatin](https://www.verbraucherzentrale.de/node/8089), [Selen](https://www.verbraucherzentrale.de/node/17732), [Zink](https://www.verbraucherzentrale.de/node/13390), [Eisen](https://www.verbraucherzentrale.de/wissen/lebensmittel/nahrungsergaenzungsmittel/eisen-qualitaet-nicht-quantitaet-ist-die-frage-8026), [Calcium](https://www.verbraucherzentrale.de/node/8048), [Vitamin C](https://www.verbraucherzentrale.de/node/1915), [Omega-3](https://www.verbraucherzentrale.de/omega-3)
- apotheken.de: [Zink, Einnahme und Wechselwirkungen](https://apotheken.de/medikamente/wirkstoffe/13639-zink)

Der Abstand zwischen Zink, Selen und Magnesium ist nicht klar belegt. Die App nennt ihn deshalb „vorsorglich, kein Muss“.

## Haltung

- Deutsche Gesetzliche Unfallversicherung (DGUV): [Check-up Bildschirmarbeitsplatz](https://publikationen.dguv.de/widgets/pdf/download/article/4018), Berufsgenossenschaft der Bauwirtschaft: [Bildschirmarbeit](https://www.bgbau.de/fileadmin/Medien-Objekte/Medien/Bausteine/a_023/a_023.pdf): Abstand, Höhe, Wechsel der Sitzhaltung
- Slater und andere, 2019: ["Sit Up Straight": Time to Re-evaluate](https://pubmed.ncbi.nlm.nih.gov/31366294/): keine starken Belege für die eine richtige Haltung
- Übersichtsarbeit von 2024: [Dehnen und Kräftigen bei Haltungsabweichungen](https://pmc.ncbi.nlm.nih.gov/articles/PMC11150224/): Kräftigen half, Dehnen allein nicht
- Übersichtsarbeit von 2024: [Übungen bei Kopfvorhaltung, runden Schultern und Rundrücken](https://pmc.ncbi.nlm.nih.gov/articles/PMC10832142/)

Die Verknüpfung mit Alltagsmomenten und die kurzen Übungen sind allgemeine Vorschläge dieses Projekts, keine geprüfte Therapie.

Etwas ist falsch oder veraltet? Öffne bitte ein Issue mit der Quelle.

## Gewichte und Wiederholungen

- American College of Sports Medicine, 2009: [Progression models in resistance training for healthy adults](https://pubmed.ncbi.nlm.nih.gov/19204579/): für Einsteiger ein Gewicht, mit dem 8 bis 12 Wiederholungen gehen, und 2 bis 10 % mehr, sobald 1 bis 2 Wiederholungen über dem Ziel klappen

Die Startgewichte in `load.part.js` sind eigene, vorsichtige Schätzungen als Anteil am Körpergewicht, keine geprüften Normwerte. Hast du ähnliche Übungen eingetragen, zählen deine eigenen Sätze mehr. Unter 18 Jahren schätzt die App keine Gewichte.

## Trainingsvorschlag und Dauer

Auswahl, Reihenfolge und Pausen in `day.part.js` sind eigene, einfache Regeln: Muskeln von gestern und heute ruhen, wer lange nicht dran war und wenig Sätze hatte, kommt zuerst. Die Dauer ist geschätzt, aus etwa 4 Sekunden je Wiederholung, deiner Satzpause und der Zeit für den Wechsel. Ab 3 eingetragenen Trainings rechnet die App mit deinem eigenen Tempo.

## Trends im Fitness-Überblick

Die Trendlinie ist eine lineare Regression über alle Tage im Zeitraum. Farbig wird sie nur, wenn sie sich deutlich vom Auf und Ab der Werte abhebt und mindestens 3 % ausmacht. Grün und Orange beschreiben die Richtung und sind keine medizinische Bewertung.
