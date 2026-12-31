# Sources of the notes

## Supplements

As of December 2026. The app explains in its own words when to take something: with food or on an empty stomach, and how far apart. More notes only show after a tap. Everything is the same for everybody and is not compared with what somebody takes. Most sources are in German.

- Verbraucherzentrale (consumer advice centers): [Using food supplements correctly](https://www.verbraucherzentrale.de/wissen/lebensmittel/nahrungsergaenzungsmittel/nahrungsergaenzungsmittel-richtig-verwenden-27747): best with a normal meal, magnesium spread over several, not together with medicines without advice from a doctor or pharmacy
- German Federal Institute for Risk Assessment (BfR): maximum amounts for [magnesium](https://www.bfr.bund.de/cm/343/bfr-bewertet-empfohlene-tageshoechstmenge-fuer-die-aufnahme-von-magnesium-ueber-nahrungsergaenzungsmittel.pdf), [vitamin D and K2](https://www.bfr.bund.de/cm/343/hochdosierte-nahrungsergaenzungsmittel-mit-vitamin-d-koennen-langfristig-die-gesundheit-beeintraechtigen.pdf) and [vitamin B12](https://www.bfr.bund.de/cm/343/vitamin-b12-bei-pflanzenbasierter-ernaehrung-besonders-auf-eine-angemessene-versorgung-achten.pdf), [omega-3 and atrial fibrillation](https://www.bfr.bund.de/cm/343/praeparate-mit-omega-3-fettsaeuren-koennen-bei-herzpatienten-das-risiko-fuer-vorhofflimmern-erhoehen.pdf)
- BfR: [table of maximum amounts](https://www.bfr.bund.de/cm/343/hoechstmengenempfehlungen-des-bfr.pdf), per daily portion of a product: vitamin D 20 µg, K2 25 µg, B12 25 µg, zinc 6.5 mg, selenium 40 µg, magnesium 250 mg, iron 6 mg, calcium 500 mg, vitamin C 250 mg. There is none for B1
- Omega-3: [BfR, questions and answers](https://www.bfr.bund.de/fragen-und-antworten/thema/omega-3-fettsaeuren-wichtig-aber-in-ma%C3%9Fen/)
- Verbraucherzentrale: [creatine](https://www.verbraucherzentrale.de/node/8089), [selenium](https://www.verbraucherzentrale.de/node/17732), [zinc](https://www.verbraucherzentrale.de/node/13390), [iron](https://www.verbraucherzentrale.de/wissen/lebensmittel/nahrungsergaenzungsmittel/eisen-qualitaet-nicht-quantitaet-ist-die-frage-8026), [calcium](https://www.verbraucherzentrale.de/node/8048), [vitamin C](https://www.verbraucherzentrale.de/node/1915), [omega-3](https://www.verbraucherzentrale.de/omega-3)
- apotheken.de: [zinc, intake and interactions](https://apotheken.de/medikamente/wirkstoffe/13639-zink)

The spacing between zinc, selenium and magnesium is not clearly proven. That is why the app calls it "as a precaution, not a must".

## Posture

- German Social Accident Insurance (DGUV): [check-up for screen work](https://publikationen.dguv.de/widgets/pdf/download/article/4018), BG BAU: [screen work](https://www.bgbau.de/fileadmin/Medien-Objekte/Medien/Bausteine/a_023/a_023.pdf): distance, height, changing how you sit
- DGUV: [lifting and carrying](https://dguv.de/medien/fb-handelundlogistik/pdf-dokumente/dguv-i-208-033_anhang4.pdf): close to the body, power from the legs, no twisting, both hands
- VBG: [working healthily at the PC](https://cdn.vbg.de/media/55be614a4d5d4572b338fe7c27afad8b/dld:attachment/04.2026_Info_Gesund_arbeiten_am-PC.pdf): change how you sit, get up often, walk over instead of writing
- Austrian health portal: [screen work](https://www.gesundheit.gv.at/leben/lebenswelt/beruf/arbeitsplatzgestaltung/bildschirmarbeit.html): breaks for the eyes, look out of the window
- Slater and others, 2019: ["Sit Up Straight": Time to Re-evaluate](https://pubmed.ncbi.nlm.nih.gov/31366294/): no strong evidence for one right posture
- Review from 2024: [stretching and strengthening for postural deviations](https://pmc.ncbi.nlm.nih.gov/articles/PMC11150224/): strengthening helped, stretching alone did not
- Review from 2024: [exercises for forward head, rounded shoulders and hyperkyphosis](https://pmc.ncbi.nlm.nih.gov/articles/PMC10832142/)

Tying them to moments of the day and the short exercises are general suggestions of this project, not a tested therapy.

Is something wrong or outdated? Please open an issue with the source.

## Weights and reps

- American College of Sports Medicine, 2009: [Progression models in resistance training for healthy adults](https://pubmed.ncbi.nlm.nih.gov/19204579/): for beginners a weight that allows 8 to 12 reps, and 2 to 10 % more once 1 to 2 reps above the goal work

The starting weights in `load.part.js` are careful estimates of this project as a share of body weight, not tested norms. If you have logged similar exercises, your own sets count more. Under 18 the app estimates no weights.

## Workout suggestion and length

Choice, order and rest in `day.part.js` are simple rules of this project: muscles from yesterday and today rest, and those not trained for long and with few sets come first. The length is an estimate from about 4 seconds per rep, your rest between sets and the time to change over. From 3 logged workouts on the app uses your own pace.

## Trends in the fitness overview

The trend line is a linear regression over all days in the period. It is only colored if it clearly stands out from the ups and downs of the values and amounts to at least 3 %. Green and orange describe the direction and are no medical judgement.
