/**
 * Drift-Wächter für den Flutter-Export: Schlägt fehl, wenn Übungen, Moods
 * oder Narration geändert wurden, ohne `npx tsx scripts/exportFlutter.ts`
 * erneut auszuführen. Läuft nur, wenn der Geschwister-Checkout `innenzeit-app`
 * existiert (lokal immer, in fremder CI übersprungen).
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  FLUTTER_APP,
  buildMoodProfilesDart,
  buildNarrationJson,
  buildPracticesDart,
} from '../../scripts/exportFlutter.js';

const appExists = existsSync(FLUTTER_APP);
const HINT =
  'Export veraltet — im Recommender-Repo ausführen: npx tsx scripts/exportFlutter.ts';

describe.skipIf(!appExists)('Flutter-Export ist aktuell', () => {
  it('lib/data/practices.dart entspricht exercises.ts', () => {
    const onDisk = readFileSync(
      resolve(FLUTTER_APP, 'lib/data/practices.dart'),
      'utf8',
    );
    expect(onDisk, HINT).toBe(buildPracticesDart());
  });

  it('lib/data/mood_profiles.dart entspricht moods.ts', () => {
    const onDisk = readFileSync(
      resolve(FLUTTER_APP, 'lib/data/mood_profiles.dart'),
      'utf8',
    );
    expect(onDisk, HINT).toBe(buildMoodProfilesDart());
  });

  it('assets/data/narration.json entspricht narration.ts', () => {
    const onDisk = readFileSync(
      resolve(FLUTTER_APP, 'assets/data/narration.json'),
      'utf8',
    );
    expect(onDisk, HINT).toBe(buildNarrationJson());
  });
});
