# Dokumentations-Index

| Dokument | Inhalt |
|---|---|
| [uebungs-systematik.md](uebungs-systematik.md) | Die drei Prüfebenen der Übungsqualität (Validator, Rubrik-Review, Team-Review) + Lebenszyklus jeder Übungs-Änderung — **hier zuerst lesen vor Änderungen an `src/data/`** |
| [uebungs-report.json](uebungs-report.json) | Validator-Report (committet, Drift-geprüft durch `npm test`) |
| [uebungs-review/](uebungs-review/) | Rubrik-Reviews je Übung (LLM, sechs Kriterien) — entsteht per `scripts/reviewExercises.ts` |
| [empfehlungssystem.md](empfehlungssystem.md) · [empfehlungssystem-team.md](empfehlungssystem-team.md) | Konzept des Recommenders (technisch / Team-Fassung) |
| [chat-guide-konzept.md](chat-guide-konzept.md) | Konzept des LLM-Guides (`api/chat.ts`) |
| [algorithmus-visualisierung.md](algorithmus-visualisierung.md) | Visualisierung des Scorings |

**Twin-Repo-Kontrakt:** Dieses Repo ist die *Quelle* von Algorithmus und
Übungsdaten; die iOS-App (`../innenzeit-app`) trägt den 1:1-Dart-Port und
generierte Kataloge. Nach Änderungen an `src/domain/` oder `src/data/`:
`npx tsx scripts/exportFlutter.ts` + `npx tsx scripts/generateGoldenFixtures.ts`,
dann dort `flutter test` — `npm test` hier bricht bei vergessenem Schritt.
Produkt-Gesamtwissen (Vision, Strategie, Roadmap, Launch): `../innenzeit-app/docs/`.
