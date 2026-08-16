import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createClient } from '@supabase/supabase-js';
import { requireAuth } from './_auth.js';

/**
 * Team-Feedback zur Übungs-Systematik: Bewertungen je Übung und optional je
 * Schritt (ohne Zeitstempel-Granularität — Team-Entscheidung 2026-08-16).
 * Passwortgeschützt wie alle Demonstrator-Endpunkte.
 */

function getSupabase() {
  const url =
    process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

const CATEGORIES = new Set([
  'text_unklar',
  'stille_zu_lang',
  'stille_zu_kurz',
  'betonung_falsch',
  'position_unklar',
  'fachlich_fragwuerdig',
]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!requireAuth(req, res)) return;
  const supabase = getSupabase();
  if (!supabase) {
    res.status(500).json({ error: 'Supabase ist nicht konfiguriert' });
    return;
  }

  if (req.method === 'GET') {
    const exerciseId =
      typeof req.query.exerciseId === 'string' ? req.query.exerciseId : null;
    let query = supabase
      .from('exercise_feedback')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(300);
    if (exerciseId) query = query.eq('exercise_id', exerciseId);
    const { data, error } = await query;
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.status(200).json({ feedback: data ?? [] });
    return;
  }

  if (req.method === 'POST') {
    const body = req.body as {
      exerciseId?: string;
      stepIndex?: number | null;
      rating?: number | null;
      categories?: string[];
      comment?: string;
      glyphStyle?: string | null;
      author?: string;
    };
    if (!body?.exerciseId) {
      res.status(400).json({ error: 'exerciseId ist erforderlich' });
      return;
    }
    const categories = (body.categories ?? []).filter((c) =>
      CATEGORIES.has(c),
    );
    const rating =
      typeof body.rating === 'number' && body.rating >= 1 && body.rating <= 5
        ? Math.round(body.rating)
        : null;
    if (rating === null && categories.length === 0 && !body.comment?.trim()) {
      res.status(400).json({ error: 'Leeres Feedback' });
      return;
    }
    const { error } = await supabase.from('exercise_feedback').insert({
      exercise_id: body.exerciseId,
      step_index:
        typeof body.stepIndex === 'number' ? body.stepIndex : null,
      rating,
      categories,
      comment: body.comment?.trim().slice(0, 2000) || null,
      glyph_style:
        body.glyphStyle === 'silhouette' || body.glyphStyle === 'abstrakt'
          ? body.glyphStyle
          : null,
      author: body.author?.trim().slice(0, 60) || null,
    });
    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }
    res.status(200).json({ ok: true });
    return;
  }

  res.status(405).json({ error: 'Nur GET/POST' });
}
