import type { Vec2 } from "../../abstract-3d.js";

export const GEOMETRY_EPSILON = 1e-9;

/** Twice the signed area of the triangle, positive when it turns counterclockwise */
export const cross = (a: Vec2, b: Vec2, c: Vec2): number => (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);

/** Without repeated points, e.g. the first again at the end, or points on a straight line between their neighbors */
export function simplify(loop: ReadonlyArray<Vec2>): ReadonlyArray<Vec2> {
  const distinct = loop.filter((p, i) => {
    const prev = loop.at(i - 1)!;
    return Math.abs(p.x - prev.x) > GEOMETRY_EPSILON || Math.abs(p.y - prev.y) > GEOMETRY_EPSILON;
  });
  return distinct.filter((b, i) => Math.abs(cross(distinct.at(i - 1)!, b, distinct[(i + 1) % distinct.length]!)) > GEOMETRY_EPSILON);
}

/** By its signed area, the shoelace formula */
export const counterclockwise = (loop: ReadonlyArray<Vec2>): ReadonlyArray<Vec2> =>
  loop.reduce((area, p, i) => {
    const q = loop[(i + 1) % loop.length]!;
    return area + p.x * q.y - q.x * p.y;
  }, 0) >= 0
    ? loop
    : loop.toReversed();
