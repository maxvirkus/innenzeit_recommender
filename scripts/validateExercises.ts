/**
 * Übungs-Validator — die maschinelle Hälfte der Übungs-Systematik.
 *
 * Prüft jede Übung gegen ihren Kontrakt (Struktur, Timing, Sprache,
 * Positions-Konsistenz) und schreibt einen Report, den der Übungs-Tab des
 * Demonstrators anzeigt. Fehler brechen `npm test`
 * (src/__tests__/exerciseValidation.test.ts); Warnungen sind Arbeitsvorrat.
 *
 * Run:  npx tsx scripts/validateExercises.ts
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXERCISES } from '../src/data/exercises.js';
import { NARRATION } from '../src/data/narration.js';
import { assignStepIndexes, splitSentences } from '../src/domain/narrationSteps.js';
import { STILLNESS_POLICY } from '../src/domain/stillness.js';
import type { Exercise } from '../src/domain/types.js';

export const REPORT_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../docs/uebungs-report.json',
);

/** Wiedergaberate der Player — Sprechzeiten werden real gerechnet. */
const SPEECH_RATE = 0.92;

export interface StepReport {
  index: number;
  budgetSeconds: number;
  speakSeconds: number;
  pauseSeconds: number;
  holdKind: 'atmen' | 'spüren' | 'halten';
  flags: string[];
}

export interface ExerciseReport {
  id: string;
  title: string;
  family: string;
  position: string;
  errors: string[];
  warnings: string[];
  steps: StepReport[];
}

const NUMBER_WORDS: Record<string, number> = {
  eine: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8,
};

function checkExercise(e: Exercise): ExerciseReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const steps: StepReport[] = [];
  const policy = STILLNESS_POLICY[e.family];

  // Struktur: Schrittsumme = Übungsdauer.
  const total = e.instructions.reduce((a, s) => a + s.durationSeconds, 0);
  if (total !== e.durationMinutes * 60) {
    errors.push(
      `Schrittsumme ${total}s ≠ Übungsdauer ${e.durationMinutes * 60}s`,
    );
  }

  // Sprache: Jeder Schritt endet mit Satzschlusszeichen (Voraussetzung der
  // Zeitmarken-Zuordnung) und enthält keinen Markdown-Rest.
  e.instructions.forEach((s, i) => {
    if (!/[.!?]["“”»]?\s*$/.test(s.text)) {
      errors.push(`Schritt ${i + 1}: endet nicht mit Satzschlusszeichen`);
    }
    if (/[*_#`]/.test(s.text)) {
      warnings.push(`Schritt ${i + 1}: Markdown-Zeichen im Text`);
    }
    splitSentences(s.text).forEach((sentence) => {
      if (sentence.length > 220) {
        warnings.push(
          `Schritt ${i + 1}: sehr langer Satz (${sentence.length} Zeichen) – TTS-Betonung leidet`,
        );
      }
    });
  });

  // Konsistenz: Minutenangaben im Text vs. Metadaten.
  const allText = e.instructions.map((s) => s.text).join(' ');
  const minuteMatch = allText.match(/(eine|zwei|drei|vier|fünf|\d+)\s+Minuten?/i);
  if (minuteMatch) {
    const mentioned =
      NUMBER_WORDS[minuteMatch[1].toLowerCase()] ?? Number(minuteMatch[1]);
    if (Number.isFinite(mentioned) && mentioned !== e.durationMinutes) {
      warnings.push(
        `Text nennt „${minuteMatch[0]}", Übung dauert ${e.durationMinutes} Minuten`,
      );
    }
  }

  // Positions-Konsistenz: Schlüsselwörter im Text vs. Deklaration.
  const t = allText.toLowerCase();
  const mentionsLiegen = /leg(e)? dich|im liegen|auf den rücken/.test(t);
  const mentionsSitzen = /setz dich|aufrecht hin|im sitzen/.test(t);
  const mentionsGehen = /geh ein paar schritte|beim gehen|schritt für schritt geh/.test(t);
  if (mentionsLiegen && e.position === 'sitzen') {
    warnings.push('Text erwähnt Liegen, Position ist „sitzen"');
  }
  if (mentionsSitzen && e.position === 'liegen') {
    warnings.push('Text erwähnt Sitzen, Position ist „liegen"');
  }
  if (mentionsGehen && e.position !== 'gehen' && e.position !== 'frei') {
    warnings.push('Text erwähnt Gehen, Position ist nicht „gehen"');
  }

  // Timing: expliziter Pausen-Plan gegen die Narration.
  const narration = NARRATION[e.id];
  if (!narration) {
    errors.push('Keine Narration vorhanden');
  } else {
    const mapping = assignStepIndexes(e, narration.lines.length);
    if (!mapping) {
      errors.push(
        `Zeile→Schritt-Mapping bricht (${narration.lines.length} Audio-Zeilen) — Narration regenerieren`,
      );
    } else {
      let li = 0;
      e.instructions.forEach((step, k) => {
        const i0 = li;
        while (li < mapping.length && mapping[li] === k) li++;
        const speak =
          (narration.lines[li - 1].endSeconds -
            narration.lines[i0].startSeconds) /
          SPEECH_RATE;
        const pause = step.durationSeconds - speak;
        const holdKind = step.hold?.kind ?? policy.kind;
        const flags: string[] = [];
        if (pause < 0) {
          flags.push('überzogen');
          errors.push(
            `Schritt ${k + 1}: spricht ${speak.toFixed(1)}s bei ${step.durationSeconds}s Budget`,
          );
        } else if (pause < 2 && step.durationSeconds >= 10) {
          flags.push('kein-atemraum');
          warnings.push(
            `Schritt ${k + 1}: nur ${pause.toFixed(1)}s Stille — kein Atemraum`,
          );
        } else if (pause > 60 && pause > step.durationSeconds * 0.85) {
          // Extremfall jenseits der Familien-Politik: selbst als bewusste
          // Stille braucht das Zwischenimpulse (Phase 6).
          flags.push('extrem-leer');
          warnings.push(
            `Schritt ${k + 1}: ${pause.toFixed(0)}s Stille (${Math.round((100 * pause) / step.durationSeconds)} %) — braucht Zwischenimpulse`,
          );
        } else if (pause >= policy.visibleAfterSeconds) {
          flags.push('bewusste-stille');
          if (policy.wantsImpulses && pause > 30) {
            // Arbeitsvorrat Phase 6: Spür-Familien mit langen Holds sollen
            // gesprochene Zwischenimpulse erhalten.
            flags.push('impuls-kandidat');
            warnings.push(
              `Schritt ${k + 1}: ${pause.toFixed(0)}s bewusste Stille — Impuls-Kandidat (Phase 6)`,
            );
          }
        }
        steps.push({
          index: k,
          budgetSeconds: step.durationSeconds,
          speakSeconds: Math.round(speak * 10) / 10,
          pauseSeconds: Math.round(Math.max(0, pause) * 10) / 10,
          holdKind,
          flags,
        });
      });
    }
  }

  return {
    id: e.id,
    title: e.title,
    family: e.family,
    position: e.position,
    errors,
    warnings,
    steps,
  };
}

export function buildValidationReport() {
  const exercises = EXERCISES.map(checkExercise);
  return {
    generatedAt: new Date().toISOString().slice(0, 10),
    speechRate: SPEECH_RATE,
    totals: {
      exercises: exercises.length,
      withErrors: exercises.filter((e) => e.errors.length > 0).length,
      withWarnings: exercises.filter((e) => e.warnings.length > 0).length,
      errors: exercises.reduce((a, e) => a + e.errors.length, 0),
      warnings: exercises.reduce((a, e) => a + e.warnings.length, 0),
    },
    exercises,
  };
}

function main(): void {
  const report = buildValidationReport();
  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 1));
  console.log(
    `wrote ${REPORT_PATH}: ${report.totals.errors} Fehler, ${report.totals.warnings} Warnungen in ${report.totals.withWarnings}/${report.totals.exercises} Übungen`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
