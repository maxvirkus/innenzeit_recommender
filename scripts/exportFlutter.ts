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
import { POSITION_GLYPHS } from '../src/assets/positionGlyphs.js';
import { EXERCISES } from '../src/data/exercises.js';
import { assignStepIndexes } from '../src/domain/narrationSteps.js';
import { STILLNESS_LABELS, STILLNESS_POLICY } from '../src/domain/stillness.js';
import { MOODS } from '../src/data/moods.js';
import { NARRATION } from '../src/data/narration.js';
import type {
  Exercise,
  ExercisePosition,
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

const POSITION_DART: Record<ExercisePosition, string> = {
  sitzen: 'sitzen',
  liegen: 'liegen',
  stehen: 'stehen',
  gehen: 'gehen',
  sitzen_oder_liegen: 'sitzenOderLiegen',
  frei: 'frei',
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
    .map((s) => {
      const extra = [
        s.position
          ? `        position: PracticePosition.${POSITION_DART[s.position]},`
          : null,
        s.hold ? `        holdKind: HoldKind.${s.hold.kind === 'spüren' ? 'spueren' : s.hold.kind},` : null,
      ]
        .filter(Boolean)
        .join('\n');
      return `      InstructionStep(\n        durationSeconds: ${s.durationSeconds},\n        text:\n            ${dart(s.text)},\n${extra ? extra + '\n' : ''}      ),`;
    })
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
    position: PracticePosition.${POSITION_DART[e.position]},
    targets: ${moodProfileDart(e.targets, '    ')},
${optional.join('\n')}${optional.length > 0 ? '\n' : ''}    instructions: [
${steps}
    ],
  ),`;
}

const practicesHeader = `// GENERATED — nicht von Hand bearbeiten.
// dart format off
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
// dart format off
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
    const exercise = EXERCISES.find((e) => e.id === id);
    // Explizites Zeile→Schritt-Mapping: die Player teilen Text nicht mehr
    // selbst (fragile Regex-Duplikation entfällt). Bricht das Mapping, ist
    // die Narration veraltet — der Validator macht daraus einen Fehler.
    const steps = exercise
      ? assignStepIndexes(exercise, n.lines.length)
      : null;
    narrationOut[id] = {
      durationSeconds: r(n.durationSeconds),
      lines: n.lines.map((l, li) => ({
        ...(steps ? { step: steps[li] } : {}),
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

export function buildStillnessDart(): string {
  const entries = (Object.keys(STILLNESS_POLICY) as PracticeFamily[])
    .map((family) => {
      const p = STILLNESS_POLICY[family];
      const kind = p.kind === 'spüren' ? 'spueren' : p.kind;
      return `  PracticeFamily.${family.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase())}: StillnessPolicy(\n    kind: HoldKind.${kind},\n    visibleAfterSeconds: ${p.visibleAfterSeconds},\n    wantsImpulses: ${p.wantsImpulses},\n  ),`;
    })
    .join('\n');
  const labels = (Object.keys(STILLNESS_LABELS) as (keyof typeof STILLNESS_LABELS)[])
    .map((k) => `  HoldKind.${k === 'spüren' ? 'spueren' : k}: ${dart(STILLNESS_LABELS[k])},`)
    .join('\n');
  return `// GENERATED — nicht von Hand bearbeiten.
// dart format off
// Quelle: innenzeit_recommender (src/domain/stillness.ts).
// Neu erzeugen mit:  npx tsx scripts/exportFlutter.ts  (im Recommender-Repo).

import 'models.dart';

/// Stille-Dramaturgie je Übungsfamilie (Team-Entscheidung: beides je
/// Familie — Spür-Familien bekommen später Zwischenimpulse, Atem-Familien
/// tragen sich selbst; sichtbarer Hinweis ab visibleAfterSeconds).
const Map<PracticeFamily, StillnessPolicy> stillnessPolicy = {
${entries}
};

/// Hinweiszeile je Stille-Art (identisch mit dem Web-Demonstrator).
const Map<HoldKind, String> stillnessLabels = {
${labels}
};
`;
}

export function buildGlyphsDart(): string {
  const styles = Object.entries(POSITION_GLYPHS)
    .map(([style, positions]) => {
      const posEntries = Object.entries(positions)
        .map(([pos, prims]) => {
          const parts = prims
            .map((prim) =>
              'circle' in prim
                ? `      GlyphCircle(${prim.circle.cx}, ${prim.circle.cy}, ${prim.circle.r}),`
                : `      GlyphLine([${prim.line.map(([x, y]) => `Offset(${x}, ${y})`).join(', ')}]),`,
            )
            .join('\n');
          return `    GlyphPosition.${pos}: [\n${parts}\n    ],`;
        })
        .join('\n');
      return `  GlyphStyle.${style}: {\n${posEntries}\n  },`;
    })
    .join('\n');
  return `// GENERATED — nicht von Hand bearbeiten.
// dart format off
// Quelle: innenzeit_recommender (src/assets/positionGlyphs.ts).
// Neu erzeugen mit:  npx tsx scripts/exportFlutter.ts  (im Recommender-Repo).

import 'dart:ui';

import 'position_glyph_types.dart';

/// Positions-Glyphs (Raster 100×100, Grundlinie y=88) in beiden Stilen —
/// die Stil-Entscheidung fällt im Übungs-Tab des Web-Demonstrators.
const Map<GlyphStyle, Map<GlyphPosition, List<GlyphPrimitive>>> positionGlyphs = {
${styles}
};
`;
}

function main(): void {
  const practicesPath = resolve(FLUTTER_APP, 'lib/data/practices.dart');
  writeFileSync(practicesPath, buildPracticesDart());
  console.log(`wrote ${practicesPath} (${EXERCISES.length} practices)`);

  const moodsPath = resolve(FLUTTER_APP, 'lib/data/mood_profiles.dart');
  writeFileSync(moodsPath, buildMoodProfilesDart());
  console.log(`wrote ${moodsPath} (${MOODS.length} mood profiles)`);

  const stillnessPath = resolve(FLUTTER_APP, 'lib/data/stillness_policy.dart');
  writeFileSync(stillnessPath, buildStillnessDart());
  console.log(`wrote ${stillnessPath}`);

  const glyphsPath = resolve(FLUTTER_APP, 'lib/data/position_glyphs.dart');
  writeFileSync(glyphsPath, buildGlyphsDart());
  console.log(`wrote ${glyphsPath}`);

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
