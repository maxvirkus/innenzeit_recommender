/**
 * Drift-Wächter für die Golden-Fixtures des Dart-Ports: Schlägt fehl, wenn
 * sich src/domain/ oder src/data/ geändert hat, ohne die Fixtures neu zu
 * generieren (npx tsx scripts/generateGoldenFixtures.ts). Danach im App-Repo
 * `flutter test` laufen lassen, damit der Port nachzieht.
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import {
  FIXTURE_PATH,
  buildGoldenJson,
} from '../../scripts/generateGoldenFixtures.js';

describe.skipIf(!existsSync(FIXTURE_PATH))('Golden-Fixtures sind aktuell', () => {
  it('recommender_golden.json entspricht dem aktuellen Algorithmus', () => {
    const onDisk = readFileSync(FIXTURE_PATH, 'utf8');
    expect(
      onDisk,
      'Fixtures veraltet — ausführen: npx tsx scripts/generateGoldenFixtures.ts, danach flutter test im App-Repo',
    ).toBe(buildGoldenJson());
  });
});
