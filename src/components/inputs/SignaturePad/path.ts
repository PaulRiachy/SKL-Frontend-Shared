// Pen strokes as SVG paths: curves through the middle of each pair of points (prototype agPadInit @1734).
export interface PenPoint {
  x: number;
  y: number;
}

const r = (n: number) => Math.round(n * 10) / 10;

/** One stroke. A tap (one point) is a dot: a zero-length line, which the round cap draws. */
export function strokePath(points: PenPoint[]): string {
  if (points.length === 0) {
    return '';
  }
  const [first] = points;
  let d = `M${r(first.x)} ${r(first.y)}`;
  if (points.length === 1) {
    return `${d}l0.01 0`;
  }
  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    const next = points[i + 1];
    d += `Q${r(p.x)} ${r(p.y)} ${r((p.x + next.x) / 2)} ${r((p.y + next.y) / 2)}`;
  }
  const last = points[points.length - 1];
  return `${d}L${r(last.x)} ${r(last.y)}`;
}
