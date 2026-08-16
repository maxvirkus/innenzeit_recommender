import type { PracticeFamily } from './types.js';

/**
 * Stille-Dramaturgie je Übungsfamilie (Team-Entscheidung 2026-08-16:
 * „beides, je Familie").
 *
 * Hintergrund: Die Ist-Analyse fand 70 Schritte in 19 Übungen mit 70–79 %
 * roher Stille — nicht falsch berechnet, aber undeklariert: Nichts sagt den
 * Hörenden, dass die Leere Absicht ist. Diese Politik macht Stille zur
 * erklärten Absicht:
 *
 *  - `kind` bestimmt, wie die Player eine bewusste Stille benennen
 *    („weiter atmen" / „spüre nach" / „bleib hier").
 *  - `visibleAfterSeconds`: ab dieser Stille-Länge zeigen die Player den
 *    Hinweis an. Atem-Familien tragen sich selbst (Rhythmus zählt), Spür-
 *    Familien brauchen früher ein Zeichen.
 *  - `wantsImpulses`: Familien, deren lange Holds in Phase 6 zusätzlich
 *    kurze gesprochene Zwischenimpulse erhalten sollen (Audio-Regenerierung
 *    nötig; bis dahin trägt der sichtbare Hinweis allein).
 *
 * Einzelne Schritte können die Familie per `InstructionStep.hold`
 * überstimmen.
 */
export interface StillnessPolicy {
  kind: 'atmen' | 'spüren' | 'halten';
  visibleAfterSeconds: number;
  wantsImpulses: boolean;
}

export const STILLNESS_POLICY: Record<PracticeFamily, StillnessPolicy> = {
  slow_breathing: { kind: 'atmen', visibleAfterSeconds: 20, wantsImpulses: false },
  activation_breathing: { kind: 'atmen', visibleAfterSeconds: 20, wantsImpulses: false },
  attention_focus: { kind: 'atmen', visibleAfterSeconds: 25, wantsImpulses: false },
  grounding: { kind: 'halten', visibleAfterSeconds: 15, wantsImpulses: false },
  body_scan: { kind: 'spüren', visibleAfterSeconds: 12, wantsImpulses: true },
  self_compassion: { kind: 'spüren', visibleAfterSeconds: 12, wantsImpulses: true },
  gratitude: { kind: 'spüren', visibleAfterSeconds: 15, wantsImpulses: true },
  visualization: { kind: 'spüren', visibleAfterSeconds: 15, wantsImpulses: true },
};

/** Deutsche Hinweiszeile je Stille-Art (identisch in App und Web). */
export const STILLNESS_LABELS: Record<StillnessPolicy['kind'], string> = {
  atmen: 'Stille — atme weiter in deinem Rhythmus',
  spüren: 'Stille — spüre nach',
  halten: 'Stille — bleib bei dieser Stelle',
};
