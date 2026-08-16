import { useEffect, useMemo, useState } from 'react';
import uebungsReport from '../../docs/uebungs-report.json';
import { POSITION_GLYPHS, type GlyphStyle } from '../assets/positionGlyphs';
import { EXERCISES } from '../data/exercises';
import { STILLNESS_LABELS, STILLNESS_POLICY } from '../domain/stillness';
import type { Exercise, ExercisePosition } from '../domain/types';
import { ExercisePlayer } from './ExercisePlayer';

/**
 * Übungs-Tab der Übungs-Systematik: alle 24 Übungen als Kacheln mit
 * Validator-Ampel, Detailansicht mit Timing-Leisten (gesprochen vs. Stille),
 * Positions-Glyphs in beiden Stilen (A/B-Entscheidung des Teams), Audio-
 * Player und Team-Feedback je Übung und Schritt. Nur im Demonstrator —
 * die iOS-App bekommt ausschließlich das finale Produkt.
 */

interface FeedbackRow {
  id: string;
  created_at: string;
  exercise_id: string;
  step_index: number | null;
  rating: number | null;
  categories: string[];
  comment: string | null;
  glyph_style: string | null;
  author: string | null;
}

const CATEGORY_LABELS: Record<string, string> = {
  text_unklar: 'Text unklar',
  stille_zu_lang: 'Stille zu lang',
  stille_zu_kurz: 'Stille zu kurz',
  betonung_falsch: 'Betonung falsch',
  position_unklar: 'Position unklar',
  fachlich_fragwuerdig: 'Fachlich fragwürdig',
};

const POSITION_LABELS: Record<ExercisePosition, string> = {
  sitzen: 'Sitzen',
  liegen: 'Liegen',
  stehen: 'Stehen',
  gehen: 'Gehen',
  sitzen_oder_liegen: 'Sitzen oder Liegen',
  frei: 'Frei',
};

function glyphKeysFor(position: ExercisePosition): ('sitzen' | 'liegen' | 'stehen' | 'gehen')[] {
  if (position === 'sitzen_oder_liegen') return ['sitzen', 'liegen'];
  if (position === 'frei') return [];
  return [position];
}

/** Rendert ein Glyph aus den geteilten Primitiven als Inline-SVG. */
function Glyph({
  position,
  style,
  size = 26,
}: {
  position: 'sitzen' | 'liegen' | 'stehen' | 'gehen';
  style: GlyphStyle;
  size?: number;
}) {
  const prims = POSITION_GLYPHS[style][position];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-label={position}
    >
      {prims.map((p, i) =>
        'circle' in p ? (
          <circle key={i} cx={p.circle.cx} cy={p.circle.cy} r={p.circle.r} />
        ) : (
          <polyline key={i} points={p.line.map(([x, y]) => `${x},${y}`).join(' ')} />
        ),
      )}
    </svg>
  );
}

type Report = typeof uebungsReport;
type ExerciseReport = Report['exercises'][number];

function reportFor(id: string): ExerciseReport | undefined {
  return uebungsReport.exercises.find((e) => e.id === id);
}

function ampel(r: ExerciseReport | undefined): 'rot' | 'gelb' | 'gruen' {
  if (!r || r.errors.length > 0) return 'rot';
  if (r.warnings.length > 0) return 'gelb';
  return 'gruen';
}

export function ExercisesPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = async () => {
    try {
      const res = await fetch('/api/exercise-feedback');
      if (res.ok) {
        const data = (await res.json()) as { feedback: FeedbackRow[] };
        setFeedback(data.feedback);
      }
    } catch {
      /* Demonstrator ohne Backend: Tab bleibt nutzbar, nur ohne Feedback. */
    }
    setLoaded(true);
  };
  useEffect(() => {
    void load();
  }, []);

  const selected = EXERCISES.find((e) => e.id === selectedId) ?? null;

  return (
    <div className="ex-page">
      <h2>Übungen</h2>
      <p className="muted">
        Übungs-Systematik: Validator-Ampel, Timing je Schritt (gesprochen vs.
        Stille), Positions-Cues in beiden Stilen und euer Feedback — je Übung
        und je Schritt. Report vom {uebungsReport.generatedAt}.
      </p>
      {!selected ? (
        <div className="ex-grid">
          {EXERCISES.map((e) => {
            const r = reportFor(e.id);
            const fb = feedback.filter((f) => f.exercise_id === e.id);
            const ratings = fb.filter((f) => f.rating != null);
            const avg =
              ratings.length > 0
                ? (
                    ratings.reduce((a, f) => a + (f.rating ?? 0), 0) /
                    ratings.length
                  ).toFixed(1)
                : null;
            return (
              <button
                key={e.id}
                className="ex-tile"
                onClick={() => setSelectedId(e.id)}
              >
                <span className={`ex-dot ex-${ampel(r)}`} />
                <span className="ex-tile-title">{e.title}</span>
                <span className="ex-tile-meta">
                  {e.durationMinutes} Min · {POSITION_LABELS[e.position]}
                </span>
                <span className="ex-tile-glyphs">
                  {glyphKeysFor(e.position).map((g) => (
                    <Glyph key={g} position={g} style="silhouette" size={22} />
                  ))}
                </span>
                <span className="ex-tile-meta">
                  {r && r.warnings.length > 0
                    ? `${r.warnings.length} Hinweis${r.warnings.length === 1 ? '' : 'e'}`
                    : 'Validator grün'}
                  {avg ? ` · Ø ${avg} (${ratings.length})` : loaded ? ' · noch kein Feedback' : ''}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <ExerciseDetail
          exercise={selected}
          report={reportFor(selected.id)}
          feedback={feedback.filter((f) => f.exercise_id === selected.id)}
          onBack={() => setSelectedId(null)}
          onSubmitted={() => void load()}
        />
      )}
    </div>
  );
}

function ExerciseDetail({
  exercise,
  report,
  feedback,
  onBack,
  onSubmitted,
}: {
  exercise: Exercise;
  report: ExerciseReport | undefined;
  feedback: FeedbackRow[];
  onBack: () => void;
  onSubmitted: () => void;
}) {
  const policy = STILLNESS_POLICY[exercise.family];
  const [rating, setRating] = useState<number | null>(null);
  const [stepIndex, setStepIndex] = useState<number | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [glyphVote, setGlyphVote] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [author, setAuthor] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  const maxBudget = useMemo(
    () => Math.max(...exercise.instructions.map((s) => s.durationSeconds)),
    [exercise],
  );

  const submit = async () => {
    setStatus(null);
    const res = await fetch('/api/exercise-feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        exerciseId: exercise.id,
        stepIndex,
        rating,
        categories,
        comment,
        glyphStyle: glyphVote,
        author,
      }),
    }).catch(() => null);
    if (res?.ok) {
      setStatus('Danke — gespeichert.');
      setRating(null);
      setCategories([]);
      setComment('');
      setStepIndex(null);
      onSubmitted();
    } else {
      setStatus('Speichern fehlgeschlagen (eingeloggt?).');
    }
  };

  return (
    <div className="card ex-detail">
      <button className="ex-back" onClick={onBack}>
        ← Alle Übungen
      </button>
      <h3>{exercise.title}</h3>
      <p className="muted">{exercise.description}</p>
      <p className="ex-badges">
        <span className="badge">{exercise.family}</span>
        <span className="badge">{exercise.durationMinutes} Min</span>
        <span className="badge">{POSITION_LABELS[exercise.position]}</span>
        <span className="badge">Intensität {exercise.intensity}</span>
        <span className="badge">Tiefe {exercise.depthCategory}</span>
        <span className="badge">Risiko {exercise.contraindicationRisk}</span>
        <span className="badge">
          Stille: {STILLNESS_LABELS[policy.kind]} (ab {policy.visibleAfterSeconds}s
          {policy.wantsImpulses ? ', Impulse geplant' : ''})
        </span>
      </p>

      {report && (report.errors.length > 0 || report.warnings.length > 0) && (
        <div className="ex-findings">
          {report.errors.map((e, i) => (
            <p key={`e${i}`} className="ex-error">✕ {e}</p>
          ))}
          {report.warnings.map((w, i) => (
            <p key={`w${i}`} className="ex-warning">△ {w}</p>
          ))}
        </div>
      )}

      <h4>Positions-Cue — Stilentscheidung A/B</h4>
      <div className="ex-glyph-compare">
        {(['silhouette', 'abstrakt'] as GlyphStyle[]).map((style) => (
          <div key={style} className="ex-glyph-option">
            <div className="ex-glyph-row">
              {glyphKeysFor(exercise.position).map((g) => (
                <Glyph key={g} position={g} style={style} size={44} />
              ))}
              {glyphKeysFor(exercise.position).length === 0 && (
                <span className="muted">frei — kein Glyph</span>
              )}
            </div>
            <span className="muted">
              Stil {style === 'silhouette' ? 'A · Silhouette' : 'B · Abstrakt'}
            </span>
          </div>
        ))}
      </div>

      <h4>Schritte &amp; Timing</h4>
      <div className="ex-steps">
        {exercise.instructions.map((step, i) => {
          const sr = report?.steps.find((s) => s.index === i);
          const speakPct = sr ? (100 * sr.speakSeconds) / sr.budgetSeconds : 0;
          const widthPct = (100 * step.durationSeconds) / maxBudget;
          return (
            <div key={i} className="ex-step">
              <div className="ex-step-head">
                <span className="ex-step-num">{i + 1}</span>
                {step.position && (
                  <span className="ex-step-pos">
                    → {POSITION_LABELS[step.position]}
                  </span>
                )}
                <span className="muted">
                  {sr
                    ? `${sr.speakSeconds}s gesprochen · ${sr.pauseSeconds}s Stille / ${sr.budgetSeconds}s`
                    : `${step.durationSeconds}s`}
                </span>
                {sr?.flags.map((f) => (
                  <span key={f} className={`ex-flag ex-flag-${f}`}>
                    {f}
                  </span>
                ))}
              </div>
              <div className="ex-bar" style={{ width: `${widthPct}%` }}>
                <div className="ex-bar-speak" style={{ width: `${speakPct}%` }} />
              </div>
              <p className="ex-step-text">{step.text}</p>
            </div>
          );
        })}
      </div>

      <h4>Anhören</h4>
      <ExercisePlayer exercise={exercise} />

      <h4>Feedback</h4>
      <div className="ex-feedback-form">
        <div className="ex-form-row">
          <label>Gesamturteil:</label>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              className={`ex-rate ${rating === n ? 'active' : ''}`}
              onClick={() => setRating(rating === n ? null : n)}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="ex-form-row">
          <label>Bezug:</label>
          <select
            value={stepIndex ?? ''}
            onChange={(e) =>
              setStepIndex(e.target.value === '' ? null : Number(e.target.value))
            }
          >
            <option value="">Ganze Übung</option>
            {exercise.instructions.map((_, i) => (
              <option key={i} value={i}>
                Schritt {i + 1}
              </option>
            ))}
          </select>
        </div>
        <div className="ex-form-row ex-cats">
          {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
            <label key={key} className="ex-cat">
              <input
                type="checkbox"
                checked={categories.includes(key)}
                onChange={(e) =>
                  setCategories((prev) =>
                    e.target.checked
                      ? [...prev, key]
                      : prev.filter((c) => c !== key),
                  )
                }
              />
              {label}
            </label>
          ))}
        </div>
        <div className="ex-form-row">
          <label>Glyph-Stil:</label>
          <select
            value={glyphVote ?? ''}
            onChange={(e) => setGlyphVote(e.target.value || null)}
          >
            <option value="">keine Angabe</option>
            <option value="silhouette">A · Silhouette</option>
            <option value="abstrakt">B · Abstrakt</option>
          </select>
        </div>
        <textarea
          placeholder="Was fällt dir auf? (optional)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={3}
        />
        <div className="ex-form-row">
          <input
            placeholder="Name (optional)"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
          />
          <button className="primary" onClick={() => void submit()}>
            Feedback senden
          </button>
          {status && <span className="muted">{status}</span>}
        </div>
      </div>

      {feedback.length > 0 && (
        <>
          <h4>Team-Feedback ({feedback.length})</h4>
          <div className="ex-feedback-list">
            {feedback.map((f) => (
              <div key={f.id} className="ex-feedback-item">
                <span className="muted">
                  {new Date(f.created_at).toLocaleDateString('de-DE')}
                  {f.author ? ` · ${f.author}` : ''}
                  {f.step_index != null ? ` · Schritt ${f.step_index + 1}` : ''}
                  {f.rating != null ? ` · ${f.rating}/5` : ''}
                  {f.glyph_style ? ` · Stil ${f.glyph_style === 'silhouette' ? 'A' : 'B'}` : ''}
                </span>
                {f.categories.length > 0 && (
                  <span className="ex-badges">
                    {f.categories.map((c) => (
                      <span key={c} className="badge">
                        {CATEGORY_LABELS[c] ?? c}
                      </span>
                    ))}
                  </span>
                )}
                {f.comment && <p>{f.comment}</p>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
