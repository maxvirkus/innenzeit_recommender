/**
 * Generates golden fixtures for the Dart port of the recommender.
 *
 * Runs the TS recommender over a representative grid of inputs (mood combos ×
 * time of day × settings × history/rotation states) and writes the full
 * expected output to `innenzeit-app/test/fixtures/recommender_golden.json`.
 * The Dart parity test replays every case through the ported algorithm and
 * asserts identical results.
 *
 * Run from the repo root:  npx tsx scripts/generateGoldenFixtures.ts
 * Re-run after any change to src/domain/ or src/data/, then re-run the Dart
 * tests. The vitest in flutterExport.test.ts style keeps this honest via
 * `npm test` (goldenFixtures.test.ts).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { recommendExercises } from '../src/domain/recommender.js';
import type { RecommenderInput } from '../src/domain/recommender.js';
import type {
  MoodId,
  SessionFeedback,
  TimeOfDay,
  UserSettings,
} from '../src/domain/types.js';

export const FIXTURE_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../../innenzeit-app/test/fixtures/recommender_golden.json',
);

const ALL_TIMES: TimeOfDay[] = ['morning', 'midday', 'evening'];
const ALL_MOODS: MoodId[] = [
  'peaceful',
  'happy',
  'content',
  'energized',
  'neutral',
  'tired',
  'heavy',
  'sad',
  'stressed',
];

const MOOD_COMBOS: MoodId[][] = [
  ...ALL_MOODS.map((m) => [m]),
  ['stressed', 'tired'],
  ['sad', 'heavy'],
  ['heavy', 'happy'],
  ['tired', 'content'],
  ['stressed', 'sad', 'tired'],
  ['peaceful', 'content', 'happy'],
  ['energized', 'happy'],
  ['neutral', 'tired'],
  ['sad', 'heavy', 'stressed'],
  ['energized', 'stressed'],
  [],
];

const SETTINGS_VARIANTS: Record<string, UserSettings | undefined> = {
  default: undefined,
  goals_calm_focus: {
    longTermGoals: ['calm', 'focus'],
    breathworkExperience: 'none',
    meditationExperience: 'none',
    practiceIntensity: 'balanced',
  },
  intense_experienced: {
    longTermGoals: ['energy', 'deep_experience'],
    breathworkExperience: 'regular',
    meditationExperience: 'regular',
    practiceIntensity: 'intense',
  },
  gentle_some_experience: {
    longTermGoals: ['sleep', 'self_compassion'],
    breathworkExperience: 'some',
    meditationExperience: 'some',
    practiceIntensity: 'gentle',
  },
  balanced_meditator: {
    longTermGoals: ['emotional_processing'],
    breathworkExperience: 'none',
    meditationExperience: 'regular',
    practiceIntensity: 'balanced',
  },
};

const HISTORY: SessionFeedback[] = [
  {
    practiceId: 'box_breathing',
    family: 'slow_breathing',
    selectedMoodIds: ['stressed'],
    profile: { valence: -2, energy: -1, stress: 2, heaviness: 1, stability: -1 },
    stateGoal: 'stress_reduction',
    longTermGoals: ['calm'],
    rating: 5,
    completed: true,
    timestamp: '2026-08-01T10:00:00.000Z',
  },
  {
    practiceId: 'body_scan',
    family: 'body_scan',
    selectedMoodIds: ['tired'],
    profile: { valence: -1, energy: -2, stress: 0, heaviness: 1, stability: -1 },
    stateGoal: 'gentle_activation',
    longTermGoals: ['calm'],
    rating: 2,
    stoppedEarly: true,
    timestamp: '2026-08-03T21:00:00.000Z',
  },
  {
    practiceId: 'gratitude_reflection',
    family: 'gratitude',
    selectedMoodIds: ['content'],
    profile: { valence: 2, energy: 0, stress: -1, heaviness: -1, stability: 2 },
    stateGoal: 'positive_integration',
    longTermGoals: ['calm'],
    rating: 4,
    completed: true,
    feltWorse: false,
    timestamp: '2026-08-05T08:30:00.000Z',
  },
  {
    practiceId: 'five_four_three_two_one',
    family: 'grounding',
    selectedMoodIds: ['stressed', 'sad'],
    profile: { valence: -2, energy: -1, stress: 2, heaviness: 2, stability: -2 },
    stateGoal: 'grounding',
    longTermGoals: ['stress_resilience'],
    rating: 1,
    feltWorse: true,
    timestamp: '2026-08-07T19:00:00.000Z',
  },
];

interface FixtureCase {
  name: string;
  input: {
    selectedMoodIds: MoodId[];
    timeOfDay: TimeOfDay;
    userSettings?: UserSettings;
    history?: SessionFeedback[];
    recentlyServed?: string[];
  };
}

function buildCases(): FixtureCase[] {
  const cases: FixtureCase[] = [];

  // Mood combos × times, default settings.
  for (const moods of MOOD_COMBOS) {
    for (const time of ALL_TIMES) {
      cases.push({
        name: `moods=[${moods.join('+') || 'none'}] time=${time} settings=default`,
        input: { selectedMoodIds: moods, timeOfDay: time },
      });
    }
  }

  // Settings variants × a focused mood subset × two times.
  const settingsMoods: MoodId[][] = [
    ['stressed'],
    ['tired'],
    ['peaceful'],
    ['sad', 'heavy'],
    ['energized'],
    ['neutral'],
  ];
  for (const [label, settings] of Object.entries(SETTINGS_VARIANTS)) {
    if (!settings) continue;
    for (const moods of settingsMoods) {
      for (const time of ['morning', 'evening'] as TimeOfDay[]) {
        cases.push({
          name: `moods=[${moods.join('+')}] time=${time} settings=${label}`,
          input: {
            selectedMoodIds: moods,
            timeOfDay: time,
            userSettings: settings,
          },
        });
      }
    }
  }

  // History-driven personal evidence + rotation.
  const historyMoods: MoodId[][] = [['stressed'], ['content'], ['tired', 'sad']];
  for (const moods of historyMoods) {
    cases.push({
      name: `moods=[${moods.join('+')}] time=midday history=full`,
      input: { selectedMoodIds: moods, timeOfDay: 'midday', history: HISTORY },
    });
  }
  cases.push({
    name: 'rotation: recentlyServed top ids, stressed midday',
    input: {
      selectedMoodIds: ['stressed'],
      timeOfDay: 'midday',
      recentlyServed: ['four_six_breathing', 'grounding_breath', 'box_breathing'],
    },
  });
  cases.push({
    name: 'rotation: history fallback (no recentlyServed), stressed midday',
    input: {
      selectedMoodIds: ['stressed'],
      timeOfDay: 'midday',
      history: HISTORY,
      recentlyServed: [],
    },
  });

  return cases;
}

export function buildGoldenJson(): string {
  const out = buildCases().map(({ name, input }) => {
    const r = recommendExercises(input as RecommenderInput);
    return {
      name,
      input,
      expected: {
        profile: r.profile,
        stateGoal: r.stateGoal,
        primaryId: r.primary?.id ?? null,
        alternativeIds: r.alternatives.map((a) => a.id),
        excluded: r.excludedExercises.map((e) => ({
          id: e.exercise.id,
          reason: e.reason,
        })),
        ranking: r.scoredExercises.map((s) => ({
          id: s.exercise.id,
          score: s.score,
        })),
        scoreGap: Number.isFinite(r.scoreGap) ? r.scoreGap : null,
        hasCloseAlternative: r.hasCloseAlternative,
        caution: r.caution,
      },
    };
  });
  return JSON.stringify(out, null, 1);
}

function main(): void {
  mkdirSync(dirname(FIXTURE_PATH), { recursive: true });
  const json = buildGoldenJson();
  writeFileSync(FIXTURE_PATH, json);
  console.log(
    `wrote ${FIXTURE_PATH} (${JSON.parse(json).length} golden cases)`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}
