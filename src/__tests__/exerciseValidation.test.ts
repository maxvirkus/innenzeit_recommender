/**
 * CI-Gate der Übungs-Systematik: Validator-Fehler brechen den Build;
 * der committete Report muss zum aktuellen Datenstand passen (Drift-Wächter
 * wie beim Flutter-Export).
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  REPORT_PATH,
  buildValidationReport,
} from '../../scripts/validateExercises.js';

describe('Übungs-Validator', () => {
  const report = buildValidationReport();

  it('keine Übung verletzt ihren Kontrakt (Fehler = 0)', () => {
    const broken = report.exercises
      .filter((e) => e.errors.length > 0)
      .map((e) => `${e.id}: ${e.errors.join(' | ')}`);
    expect(broken, broken.join('\n')).toEqual([]);
  });

  it.skipIf(!existsSync(REPORT_PATH))(
    'docs/uebungs-report.json ist aktuell',
    () => {
      const onDisk = JSON.parse(readFileSync(REPORT_PATH, 'utf8'));
      const fresh = { ...report, generatedAt: onDisk.generatedAt };
      expect(
        onDisk,
        'Report veraltet — ausführen: npx tsx scripts/validateExercises.ts',
      ).toEqual(fresh);
    },
  );
});
