# Übungs-Systematik

Wie wir dauerhaft sicherstellen, dass Übungen „passen": Timing, Inhalt,
Position, Stille. Drei Prüfebenen plus ein definierter Lebenszyklus.

## Die drei Prüfebenen

**1 · Validator (maschinell, bricht den Build).**
`npx tsx scripts/validateExercises.ts` prüft jede Übung gegen ihren Kontrakt:
Zeile→Schritt-Mapping (explizit im Export, keine Regex-Duplikation mehr in
den Playern), Sprechzeit vs. Schritt-Budget (Rate 0,92), Schrittsumme =
Dauer, Satzschlusszeichen, Minutenangaben und Positions-Schlüsselwörter vs.
Metadaten. Ergebnis: `docs/uebungs-report.json` (committet, Drift-geprüft);
Fehler brechen `npm test`, Warnungen sind Arbeitsvorrat und im Übungs-Tab
sichtbar.

**2 · Rubrik-Review (LLM, wiederholbar, Mensch entscheidet).**
`ANTHROPIC_API_KEY=… npx tsx scripts/reviewExercises.ts` bewertet jede Übung
gegen sechs Kriterien (fachlich, Sicherheit, Didaktik, Metadaten, Ton,
Stille) mit schrittgenauen Findings → `docs/uebungs-review/<id>.json`.
Findings sind Vorschläge; das Team bestätigt oder verwirft sie über den
Übungs-Tab.

**3 · Team-Review (Übungs-Tab im Demonstrator).**
Tab „Übungen": alle 24 als Kacheln mit Validator-Ampel; Detail mit
Timing-Leisten (gesprochen vs. Stille je Schritt), Positions-Glyphs in
beiden Stilen (A/B-Entscheidung läuft über das Feedback-Formular), Audio-
Player und Feedback je Übung **und je Schritt** (Kategorien + Freitext,
bewusst ohne Zeitstempel) → Supabase-Tabelle `exercise_feedback`.

## Stille-Dramaturgie (Entscheidung 2026-08-16: beides, je Familie)

Stille ist deklarierte Absicht, kein arithmetischer Rest
(`src/domain/stillness.ts`): Jede Familie hat eine Stille-Art (atmen /
spüren / halten) und eine Sichtbarkeits-Schwelle — ab da zeigen beide
Player eine leise Hinweiszeile („Stille — spüre nach"). Spür-Familien
(`wantsImpulses`) erhalten in Phase 6 zusätzlich gesprochene
Zwischenimpulse (`InstructionStep.hold.impulses`, Audio-Regenerierung
nötig); der Validator listet die Kandidaten (`impuls-kandidat`).
Ist-Stand: 46 Impuls-Kandidaten in 10 Übungen.

## Positions-System

`Exercise.position` (sitzen · liegen · stehen · gehen · sitzen_oder_liegen ·
frei) + optionaler Wechsel je Schritt (`InstructionStep.position`). Die
Glyphs beider Stile leben als Primitive in `src/assets/positionGlyphs.ts`
und werden — wie alle Übungsdaten — in beide Plattformen exportiert. Die
iOS-App zeigt sie im Player (Crossfade bei Wechsel, Schritt-Haptik trägt
den Wechsel) und im „Wo & Wie" der Empfehlung.

## Lebenszyklus einer Übungs-Änderung

1. Text/Metadaten in `src/data/exercises.ts` ändern.
2. Audio (nur betroffene): `npm run generate:audio -- --only=<id>`.
3. `npx tsx scripts/validateExercises.ts` → Report grün?
4. `npx tsx scripts/exportFlutter.ts` und
   `npx tsx scripts/generateGoldenFixtures.ts`.
5. `npm test` hier und `flutter test` im App-Repo — die Drift-Wächter
   erzwingen 3–4, vergessene Schritte werden Testfehler.
6. Team-Review über den Übungs-Tab; erst dann gilt die Übung als
   freigegeben. Die iOS-App erhält ausschließlich diesen finalen Stand.
