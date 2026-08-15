/**
 * Exports the exercise catalogue, mood profiles and pre-generated narration
 * for the Flutter app (sibling checkout `innenzeit-app`, app at repo root):
 *
 *  - `lib/data/practices.dart` — the 24 exercises as Dart `Practice` objects,
 *    including *all* recommender scoring fields (stateGoals, family,
 *    mechanisms, evidenceProfile, targets, safety tags, …) so the Dart port
 *    of the algorithm runs on identical data.
 *  - `lib/data/mood_profiles.dart` — the 5-dimension profile per mood id
 *    (the app keeps its own hand-written display file for icons/labels).
 *  - `assets/data/narration.json` — line/word timestamps per exercise, used by
 *    the player for lyrics-style sync with the bundled MP3s.
 *
 * Run from the repo root:  npx tsx scripts/exportFlutter.ts
 * Re-run after changing exercises, moods or regenerating audio. The vitest in
 * `src/__tests__/flutterExport.test.ts` fails when the exported files drift
 * from the current data.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXERCISES } from '../src/data/exercises.js';
import { MOODS } from '../src/data/moods.js';
import { NARRATION } from '../src/data/narration.js';
import type {
  Exercise,
  MoodProfile,
  PracticeFamily,
  StateGoal,
} from '../src/domain/types.js';

export const FLUTTER_APP = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../innenzeit-app',
);

/** Recommender practice family → Flutter `PracticeCategory` enum value. */
const FAMILY_TO_CATEGORY: Record<PracticeFamily, string> = {
  slow_breathing: 'breath',
  activation_breathing: 'breath',
  grounding: 'grounding',
  attention_focus: 'meditation',
  self_compassion: 'meditation',
  body_scan: 'bodyScan',
  gratitude: 'journaling',
  visualization: 'visualization',
};

/** Short German benefit tags derived from the exercise's state goals. */
const STATE_GOAL_BENEFIT: Record<StateGoal, string> = {
  grounding: 'Erdet dich',
  stress_reduction: 'Reduziert Stress',
  gentle_activation: 'Aktiviert sanft',
  focus: 'Fördert Fokus',
  emotional_support: 'Unterstützt emotional',
  positive_integration: 'Stärkt Positives',
  evening_regulation: 'Beruhigt am Abend',
};

function intensityName(e: Exercise): string {
  if (e.intensity >= 3) return 'tief';
  if (e.intensity === 2) return 'moderat';
  return 'sanft';
}

/** `stress_reduction` → `stressReduction` (Dart enum value names). */
function camel(s: string): string {
  return s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
}

/** Escapes a string for a single-quoted Dart literal. */
function dart(s: string): string {
  return `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\$/g, '\\$')}'`;
}

/** Formats a number as a Dart double literal. */
function dartDouble(n: number): string {
  return Number.isInteger(n) ? `${n}` : `${n}`;
}

function moodProfileDart(p: MoodProfile, indent: string): string {
  return (
    `MoodProfile(\n` +
    `${indent}  valence: ${dartDouble(p.valence)},\n` +
    `${indent}  energy: ${dartDouble(p.energy)},\n` +
    `${indent}  stress: ${dartDouble(p.stress)},\n` +
    `${indent}  heaviness: ${dartDouble(p.heaviness)},\n` +
    `${indent}  stability: ${dartDouble(p.stability)},\n` +
    `${indent})`
  );
}

function practiceDart(e: Exercise): string {
  const benefits = e.stateGoals.map((g) => dart(STATE_GOAL_BENEFIT[g]));
  const steps = e.instructions
    .map(
      (s) =>
        `      InstructionStep(\n        durationSeconds: ${s.durationSeconds},\n        text:\n            ${dart(s.text)},\n      ),`,
    )
    .join('\n');
  const stateGoals = e.stateGoals.map((g) => `StateGoal.${camel(g)}`);
  const longTermGoals = e.longTermGoals.map((g) => `LongTermGoal.${camel(g)}`);
  const mechanisms = e.mechanisms.map((m) => `Mechanism.${camel(m)}`);
  const ev = e.evidenceProfile;
  const optional: string[] = [];
  if (e.breathTechnique) {
    optional.push(
      `    breathTechnique: BreathTechnique.${camel(e.breathTechnique)},`,
    );
  }
  if (e.timeAffinity) {
    optional.push(`    timeAffinity: TimeAffinity.${e.timeAffinity},`);
  }
  if (e.environment && e.environment !== 'anywhere') {
    optional.push(
      `    environment: PracticeEnvironment.${camel(e.environment)},`,
    );
  }
  return `  Practice(
    id: ${dart(e.id)},
    title: ${dart(e.title)},
    category: PracticeCategory.${FAMILY_TO_CATEGORY[e.family]},
    durationMinutes: ${e.durationMinutes},
    intensity: Intensity.${intensityName(e)},
    description: ${dart(e.description)},
    benefits: [${benefits.join(', ')}],
    audioAvailable: true,
    stateGoals: [${stateGoals.join(', ')}],
    longTermGoals: [${longTermGoals.join(', ')}],
    family: PracticeFamily.${camel(e.family)},
    mechanisms: [${mechanisms.join(', ')}],
    evidenceProfile: EvidenceProfile(
      evidenceStrength: ${ev.evidenceStrength},
      mechanismFit: ${ev.mechanismFit},
      populationFit: ${ev.populationFit},
      appSuitability: ${ev.appSuitability},
      safetyConfidence: ${ev.safetyConfidence},
    ),
    contraindicationRisk: ${e.contraindicationRisk},
    activationLevel: ${e.intensity},
    emotionalDepth: ${e.emotionalDepth},
    depthCategory: DepthCategory.${e.depthCategory},
    targets: ${moodProfileDart(e.targets, '    ')},
${optional.join('\n')}${optional.length > 0 ? '\n' : ''}    instructions: [
${steps}
    ],
  ),`;
}

const practicesHeader = `// GENERATED — nicht von Hand bearbeiten.
// Quelle: innenzeit_recommender (src/data/exercises.ts).
// Neu erzeugen mit:  npx tsx scripts/exportFlutter.ts  (im Recommender-Repo).

import 'models.dart';

/// Die 24 Übungen des Innenzeit-Recommenders, mit allen Scoring-Feldern des
/// Algorithmus und zeitlich bemessenen Anleitungsschritten. Passende
/// Voice-Over liegen in \`assets/audio/<id>.mp3\`, die Zeilen-/Wort-Zeitmarken
/// in \`assets/data/narration.json\`.
const List<Practice> practices = [
`;

export function buildPracticesDart(): string {
  return practicesHeader + EXERCISES.map(practiceDart).join('\n') + '\n];\n';
}

export function buildMoodProfilesDart(): string {
  const entries = MOODS.map(
    (m) => `  ${dart(m.id)}: ${moodProfileDart(m.profile, '  ')},`,
  ).join('\n');
  return `// GENERATED — nicht von Hand bearbeiten.
// Quelle: innenzeit_recommender (src/data/moods.ts).
// Neu erzeugen mit:  npx tsx scripts/exportFlutter.ts  (im Recommender-Repo).

import 'models.dart';

/// 5-Dimensionen-Profil je Stimmungs-ID (Basis von calculateMoodProfile).
/// Anzeige-Daten (Label, Icon) liegen handgeschrieben in \`moods.dart\`.
const Map<String, MoodProfile> moodProfiles = {
${entries}
};
`;
}

// Narration JSON: keep only what the player needs, timestamps at ms precision.
export function buildNarrationJson(): string {
  const r = (n: number) => Math.round(n * 1000) / 1000;
  const narrationOut: Record<string, unknown> = {};
  for (const [id, n] of Object.entries(NARRATION)) {
    narrationOut[id] = {
      durationSeconds: r(n.durationSeconds),
      lines: n.lines.map((l) => ({
        text: l.text,
        start: r(l.startSeconds),
        end: r(l.endSeconds),
        words: (l.words ?? []).map((w) => ({
          text: w.text,
          start: r(w.startSeconds),
          end: r(w.endSeconds),
        })),
      })),
    };
  }
  return JSON.stringify(narrationOut);
}

function main(): void {
  const practicesPath = resolve(FLUTTER_APP, 'lib/data/practices.dart');
  writeFileSync(practicesPath, buildPracticesDart());
  console.log(`wrote ${practicesPath} (${EXERCISES.length} practices)`);

  const moodsPath = resolve(FLUTTER_APP, 'lib/data/mood_profiles.dart');
  writeFileSync(moodsPath, buildMoodProfilesDart());
  console.log(`wrote ${moodsPath} (${MOODS.length} mood profiles)`);

  const jsonPath = resolve(FLUTTER_APP, 'assets/data/narration.json');
  mkdirSync(dirname(jsonPath), { recursive: true });
  const json = buildNarrationJson();
  writeFileSync(jsonPath, json);
  console.log(
    `wrote ${jsonPath} (${Object.keys(JSON.parse(json)).length} narrations)`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
