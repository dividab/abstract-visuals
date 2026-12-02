import {
  type Box,
  type Cylinder,
  type Vec3,
  isZero,
  vec3,
  vec3Add,
  vec3Cross,
  vec3Normalize,
  vec3Rot,
  vec3RotCombine,
  vec3Scale,
  vec3Sub,
  vec3TransRot,
  vec3Zero,
} from "../../abstract-3d.js";

/**
 * A flat face a pattern is drawn on: its outline counterclockwise about its normal, each point with the bulge of the edge to the next, as in DXF, the
 * tangent of a quarter of its arc's angle, positive counterclockwise about the normal; `u` and `v` are the right and up of the face as the front,
 * right or top view sees it, whichever it faces in the parent's axes, its up along its slope when it's tilted, the pattern's angle is from `u`
 * towards `v`: alike on opposite faces, and on every solid whichever way it's turned
 */
export type PatternFace = {
  readonly points: ReadonlyArray<{ readonly pos: Vec3; readonly bulge: number }>;
  readonly normal: Vec3;
  readonly u: Vec3;
  readonly v: Vec3;
  /** Where the stripes are counted from, the origin if none, e.g. where a cylinder's curved side is unrolled from, so its facets' stripes meet */
  readonly origin?: Vec3;
  /** A facet of a cylinder's curved side, whose edges aren't the solid's own, so they aren't outlined */
  readonly facet?: boolean;
};

/** In the solid's own axes; a face with axes of its own keeps them, e.g. a curved side's facet as it's unrolled, else they're the views' */
type LocalFace = Omit<PatternFace, "u" | "v"> & Partial<Pick<PatternFace, "u" | "v">>;

/**
 * A box's six faces, or a cylinder's ends, the cut sides of a partial one, and its curved side's `sides` facets, as the dxf renderer draws it; in the
 * parent's coordinates
 */
export function patternFaces(g: Box | Cylinder, parentPos: Vec3, parentRot: Vec3, sides: number): ReadonlyArray<PatternFace> {
  const pos = vec3TransRot(g.pos, parentPos, parentRot);
  const rot = vec3RotCombine(parentRot, g.rot ?? vec3Zero);
  return localPatternFaces(g, sides).map((f) => {
    const normal = vec3Rot(f.normal, vec3Zero, rot);
    // The views' axes in the parent's, a face's front and back alike
    const level = Math.abs(normal.y) > 0.999;
    const facing = normal.x + normal.z < 0 ? vec3Scale(normal, -1) : normal;
    const u = f.u ? vec3Rot(f.u, vec3Zero, rot) : level ? vec3(1, 0, 0) : vec3Normalize(vec3Cross(vec3(0, 1, 0), facing));
    return {
      points: f.points.map((p) => ({ pos: vec3TransRot(p.pos, pos, rot), bulge: p.bulge })),
      normal,
      u,
      v: f.v ? vec3Rot(f.v, vec3Zero, rot) : level ? vec3(0, 0, -1) : vec3Cross(facing, u),
      ...(f.origin ? { origin: vec3TransRot(f.origin, pos, rot) } : {}),
      ...(f.facet ? { facet: true } : {}),
    };
  });
}

const straight = (normal: Vec3, corners: ReadonlyArray<Vec3>): LocalFace => ({
  normal,
  points: corners.map((pos) => ({ pos, bulge: 0 })),
});

/** A point of a cylinder's rim, around its y axis, the angle from z towards x, counterclockwise about y, as three.js's cylinder */
export const cylinderRimPoint = (r: number, y: number, a: number): Vec3 => vec3(Math.sin(a) * r, y, Math.cos(a) * r);

function localPatternFaces(g: Box | Cylinder, sides: number): ReadonlyArray<LocalFace> {
  if (g.type === "Box") {
    const { x, y, z } = vec3Scale(g.size, 0.5);
    return [
      straight(vec3(0, 0, 1), [vec3(-x, -y, z), vec3(x, -y, z), vec3(x, y, z), vec3(-x, y, z)]),
      straight(vec3(0, 0, -1), [vec3(x, -y, -z), vec3(-x, -y, -z), vec3(-x, y, -z), vec3(x, y, -z)]),
      straight(vec3(1, 0, 0), [vec3(x, -y, z), vec3(x, -y, -z), vec3(x, y, -z), vec3(x, y, z)]),
      straight(vec3(-1, 0, 0), [vec3(-x, -y, -z), vec3(-x, -y, z), vec3(-x, y, z), vec3(-x, y, -z)]),
      straight(vec3(0, 1, 0), [vec3(-x, y, z), vec3(x, y, z), vec3(x, y, -z), vec3(-x, y, -z)]),
      straight(vec3(0, -1, 0), [vec3(-x, -y, -z), vec3(x, -y, -z), vec3(x, -y, z), vec3(-x, -y, z)]),
    ];
  }

  const angleStart = g.angleStart ?? 0;
  const angleLength = g.angleLength ?? Math.PI * 2;
  const [start, angle] = angleLength < 0 ? [angleStart + angleLength, -angleLength] : [angleStart, angleLength];
  const whole = isZero(Math.PI * 2 - angle) || angle > Math.PI * 2;
  const half = g.length / 2;
  const radiusEnd = g.radiusEnd ?? g.radius;
  // An end's arcs go counterclockwise about +y, clockwise about the bottom end's normal
  const ends = g.open
    ? []
    : [
        { r: radiusEnd, y: half, side: 1 },
        { r: g.radius, y: -half, side: -1 },
      ]
        .filter((e) => e.r > 0)
        .map((e) => ({
          normal: vec3(0, e.side, 0),
          points: whole
            ? [
                { pos: cylinderRimPoint(e.r, e.y, start), bulge: e.side },
                { pos: cylinderRimPoint(e.r, e.y, start + Math.PI), bulge: e.side },
              ]
            : [
                { pos: vec3(0, e.y, 0), bulge: 0 },
                { pos: cylinderRimPoint(e.r, e.y, start), bulge: e.side * Math.tan(angle / 4) },
                { pos: cylinderRimPoint(e.r, e.y, start + angle), bulge: 0 },
              ],
        }));
  // A partial cylinder's cut sides face away from the rest of it
  const cuts = whole
    ? []
    : [
        { a: start, side: -1 },
        { a: start + angle, side: 1 },
      ].map((c) => {
        const corners = [vec3(0, -half, 0), cylinderRimPoint(g.radius, -half, c.a), cylinderRimPoint(radiusEnd, half, c.a), vec3(0, half, 0)];
        return straight(vec3Scale(vec3(Math.cos(c.a), 0, -Math.sin(c.a)), c.side), c.side < 0 ? corners : corners.toReversed());
      });
  // The curved side's facets, each counted from where the side is unrolled from, along the rim from its start and up from its middle, so their stripes
  // meet at their edges; a tapered side's only nearly
  const chord = 2 * g.radius * Math.sin(angle / sides / 2);
  const facets =
    g.radius > 0
      ? Array.from({ length: sides }, (_, k): LocalFace => {
          const [a, b] = [start + (angle * k) / sides, start + (angle * (k + 1)) / sides];
          const corners = [
            cylinderRimPoint(g.radius, -half, a),
            cylinderRimPoint(g.radius, -half, b),
            cylinderRimPoint(radiusEnd, half, b),
            cylinderRimPoint(radiusEnd, half, a),
          ];
          const [first = vec3Zero, second = vec3Zero, , last = vec3Zero] = corners;
          const u = vec3Normalize(vec3Sub(second, first));
          const v = vec3Normalize(vec3Sub(last, first));
          return {
            ...straight(vec3Normalize(vec3Cross(u, v)), corners),
            u,
            v,
            origin: vec3Add(vec3Sub(first, vec3Scale(u, chord * k)), vec3Scale(v, half)),
            facet: true,
          };
        })
      : [];
  return [...ends, ...cuts, ...facets];
}
