/**
 * Positions-Glyphs im Innenzeit-Stil — als geometrische Primitive statt
 * SVG-Pfaden, damit dieselbe Quelle deterministisch in beide Plattformen
 * exportiert werden kann (Web rendert SVG, Flutter einen CustomPainter).
 *
 * Zwei Stile zur Team-Entscheidung (Übungs-Tab zeigt beide):
 *  - Stil A „Silhouette": reduzierte Strichfigur (Kopfkreis + wenige Linien),
 *    Strichstärke ≙ w300-Typografie, runde Kappen.
 *  - Stil B „Abstrakt": rein geometrische Andeutung (Kreis = Kopf/Präsenz,
 *    eine Grundlinie, eine Richtungslinie).
 *
 * Raster: 100 × 100, Grundlinie bei y=88. Farbe/Strichstärke setzen die
 * Renderer (Akzentfarbe, ~5 Einheiten, runde Enden).
 */

export type GlyphPrimitive =
  | { circle: { cx: number; cy: number; r: number } }
  | { line: [number, number][] };

export type GlyphStyle = 'silhouette' | 'abstrakt';

export type GlyphPosition = 'sitzen' | 'liegen' | 'stehen' | 'gehen' | 'frei';

export const POSITION_GLYPHS: Record<
  GlyphStyle,
  Record<GlyphPosition, GlyphPrimitive[]>
> = {
  silhouette: {
    // Aufrechter Sitz, angedeutetes Sitzmöbel-los: Ober­körper senkrecht,
    // Ober-/Unterschenkel im rechten Winkel, Grundlinie.
    sitzen: [
      { circle: { cx: 44, cy: 24, r: 9 } },
      { line: [[44, 33], [44, 62]] }, // Rumpf
      { line: [[44, 62], [66, 62]] }, // Oberschenkel
      { line: [[66, 62], [66, 88]] }, // Unterschenkel
      { line: [[24, 88], [84, 88]] }, // Boden
    ],
    // Rückenlage: Kopf links, gestreckter Körper, Boden.
    liegen: [
      { circle: { cx: 22, cy: 74, r: 9 } },
      { line: [[31, 76], [86, 76]] }, // Körper
      { line: [[12, 88], [92, 88]] }, // Boden
    ],
    // Stand: senkrechte Achse, angedeutete Beine.
    stehen: [
      { circle: { cx: 50, cy: 20, r: 9 } },
      { line: [[50, 29], [50, 60]] }, // Rumpf
      { line: [[50, 60], [42, 88]] }, // Bein
      { line: [[50, 60], [58, 88]] }, // Bein
      { line: [[26, 88], [74, 88]] }, // Boden
    ],
    // Frei: Präsenz über dem Boden, ohne Beine und ohne Kontakt — die
    // Achse endet in der Luft. Sagt „keine vorgegebene Haltung", ohne eine
    // der anderen zu imitieren.
    frei: [
      { circle: { cx: 50, cy: 34, r: 9 } },
      { line: [[50, 43], [50, 64]] }, // Achse, endet frei
      { line: [[24, 88], [76, 88]] }, // Boden
    ],
    // Gehen: leicht geneigte Achse, Schrittstellung, Boden.
    gehen: [
      { circle: { cx: 52, cy: 20, r: 9 } },
      { line: [[50, 29], [46, 58]] }, // Rumpf, minimal geneigt
      { line: [[46, 58], [30, 86]] }, // hinteres Bein
      { line: [[46, 58], [64, 84]] }, // vorderes Bein
      { line: [[64, 84], [70, 88]] }, // Fuß setzt auf
      { line: [[16, 88], [84, 88]] }, // Boden
    ],
  },
  abstrakt: {
    // Kreis über kurzer Senkrechten auf halber Höhe: ruhendes Aufrecht.
    sitzen: [
      { circle: { cx: 50, cy: 38, r: 10 } },
      { line: [[50, 48], [50, 70]] },
      { line: [[32, 70], [68, 70]] }, // Sitzebene
      { line: [[24, 88], [76, 88]] },
    ],
    // Kreis ruht direkt auf der Linie: vollständige Ablage.
    liegen: [
      { circle: { cx: 34, cy: 78, r: 10 } },
      { line: [[46, 82], [82, 82]] },
      { line: [[16, 88], [88, 88]] },
    ],
    // Kreis hoch über langer Senkrechter: volle Aufrichtung.
    stehen: [
      { circle: { cx: 50, cy: 26, r: 10 } },
      { line: [[50, 36], [50, 88]] },
      { line: [[28, 88], [72, 88]] },
    ],
    // Kreis mit Richtungslinie nach vorn: Bewegung.
    gehen: [
      { circle: { cx: 42, cy: 30, r: 10 } },
      { line: [[42, 40], [50, 88]] },
      { line: [[50, 64], [70, 82]] }, // Richtungsimpuls
      { line: [[20, 88], [80, 88]] },
    ],
    // Frei: schwebender Kreis über der Grundlinie — Präsenz ohne Form.
    frei: [
      { circle: { cx: 50, cy: 40, r: 10 } },
      { line: [[50, 50], [50, 66]] },
      { line: [[26, 88], [74, 88]] },
    ],
  },
};
