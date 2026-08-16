/**
 * Inhaltliche Stimmigkeits-Prüfung (Säule 3 der Übungs-Systematik):
 * Claude bewertet jede Übung gegen eine feste Rubrik und liefert
 * schrittgenaue Findings als committete JSONs — wiederholbar, diffbar,
 * im Übungs-Tab anzeigbar. Findings sind Vorschläge; das Team bestätigt
 * oder verwirft sie.
 *
 *   ANTHROPIC_API_KEY=… npx tsx scripts/reviewExercises.ts [--only=id1,id2]
 */
import Anthropic from '@anthropic-ai/sdk';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXERCISES } from '../src/data/exercises.js';
import { STILLNESS_POLICY } from '../src/domain/stillness.js';

const OUT_DIR = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../docs/uebungs-review',
);

const RUBRIK = `Du prüfst eine geführte Achtsamkeits-Übung (deutsch) einer
ruhigen, druckfreien App. Bewerte je Kriterium 1–5 und nenne konkrete,
schrittbezogene Findings (stepIndex 0-basiert). Kriterien:

1. fachlich: Ist die Technik korrekt beschrieben (z. B. Box-Breathing 4-4-4-4,
   Physiological Sigh = doppelte Einatmung + langes Ausatmen)?
2. sicherheit: Passen Formulierungen zu Risiko/Atemtechnik? Keine
   Heilversprechen, keine Überforderung Verletzlicher?
3. didaktik: Ankommen → Kern → Ausklang; kein Schritt setzt Unerklärtes
   voraus; Wiederholungen sinnvoll?
4. metadaten: Deckt der Text Position, Dauer, Zustandsziele?
5. ton: Ruhig, einladend, konsistente Du-Anrede, Innenzeit-Duktus (kein
   Imperativ-Stakkato, keine Esoterik-Floskeln)?
6. stille: Passt die deklarierte Stille-Art zur Anweisung des Schritts?

Antworte NUR mit JSON:
{"scores":{"fachlich":n,"sicherheit":n,"didaktik":n,"metadaten":n,"ton":n,
"stille":n},"findings":[{"stepIndex":n|null,"kriterium":"...",
"befund":"konkret, ein Satz","vorschlag":"konkrete Umformulierung oder
Maßnahme"}],"gesamturteil":"ein Satz"}`;

async function main() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('ANTHROPIC_API_KEY fehlt — Skript lokal mit Key ausführen.');
    process.exit(1);
  }
  const anthropic = new Anthropic({ apiKey });
  mkdirSync(OUT_DIR, { recursive: true });

  const onlyArg = process.argv.find((a) => a.startsWith('--only'));
  const only = onlyArg
    ? new Set(
        (onlyArg.split('=')[1] ?? '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      )
    : null;
  const targets = EXERCISES.filter((e) => !only || only.has(e.id));

  for (const e of targets) {
    const policy = STILLNESS_POLICY[e.family];
    const payload = {
      id: e.id,
      title: e.title,
      description: e.description,
      durationMinutes: e.durationMinutes,
      family: e.family,
      position: e.position,
      stateGoals: e.stateGoals,
      intensity: e.intensity,
      emotionalDepth: e.emotionalDepth,
      contraindicationRisk: e.contraindicationRisk,
      breathTechnique: e.breathTechnique,
      stillePolitik: policy,
      schritte: e.instructions.map((s, i) => ({
        stepIndex: i,
        durationSeconds: s.durationSeconds,
        position: s.position ?? null,
        hold: s.hold ?? null,
        text: s.text,
      })),
    };
    process.stdout.write(`Review ${e.id}… `);
    const res = await anthropic.messages.create({
      model: 'claude-sonnet-5',
      max_tokens: 2000,
      system: RUBRIK,
      messages: [{ role: 'user', content: JSON.stringify(payload) }],
    });
    const text = res.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
    try {
      const parsed = JSON.parse(text.slice(text.indexOf('{')));
      writeFileSync(
        resolve(OUT_DIR, `${e.id}.json`),
        JSON.stringify(
          { reviewedAt: new Date().toISOString().slice(0, 10), ...parsed },
          null,
          1,
        ),
      );
      console.log('ok');
    } catch {
      console.log('Antwort nicht parsebar — übersprungen');
    }
  }
}

void main();
