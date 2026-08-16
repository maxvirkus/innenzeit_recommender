import type { Exercise } from './types.js';

/**
 * Kanonische Satz-Teilung — die EINZIGE Stelle, an der Anleitungstext in
 * gesprochene Zeilen zerlegt wird. Muss identisch bleiben mit der Teilung,
 * mit der das Audio generiert wurde (scripts/generateNarration.ts nutzt
 * dieselbe Funktion). Die Player teilen NICHT mehr selbst: Sie lesen das
 * beim Export mitgeschriebene `step`-Feld je Narration-Zeile.
 */
export function splitSentences(text: string): string[] {
  const parts = text.match(/[^.!?]+[.!?]+["“”»]?/g);
  const trimmed = (parts ?? [text]).map((s) => s.trim()).filter(Boolean);
  return trimmed.length > 0 ? trimmed : [text.trim()];
}

/**
 * Ordnet jede Narration-Zeile ihrem Anleitungsschritt zu (0-basiert).
 * Liefert `null`, wenn die Satz-Teilung nicht zur Zeilenzahl des Audios
 * passt — dann ist die Narration veraltet und muss regeneriert werden
 * (der Validator macht daraus einen harten Fehler).
 */
export function assignStepIndexes(
  exercise: Exercise,
  lineCount: number,
): number[] | null {
  const counts = exercise.instructions.map(
    (step) => splitSentences(step.text).length,
  );
  const total = counts.reduce((a, b) => a + b, 0);
  if (total !== lineCount) return null;
  const result: number[] = [];
  counts.forEach((count, stepIndex) => {
    for (let i = 0; i < count; i++) result.push(stepIndex);
  });
  return result;
}
