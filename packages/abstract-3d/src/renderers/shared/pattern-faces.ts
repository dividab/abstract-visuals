import { exhaustiveCheck } from "ts-exhaustive-check";
import {
  type Box,
  type Cylinder,
  type Hole,
  type Mesh,
  type Plane,
  type Polygon,
  type Shape,
  type Vec3,
  isZero,
  vec2,
  vec3,
  vec3Add,
  vec3Cross,
  vec3Length,
  vec3Normalize,
  vec3Rot,
  vec3RotCombine,
  vec3Scale,
  vec3Sub,
  vec3TransRot,
  vec3Zero,
} from "../../abstract-3d.js";
import { counterclockwise, simplify } from "./shape-outline.js";

/** The geometries a stripes material stripes, those whose faces are flat, or a cylinder's curved side, which is unrolled */
export type Striped = Box | Cylinder | Plane | Shape | Polygon;

/** A mesh's geometry if its material's stripes are drawn on it */
export const stripedGeometry = (mesh: Mesh): Striped | undefined =>
  mesh.material.type === "stripes" &&
  (mesh.geometry.type === "Box" ||
    mesh.geometry.type === "Cylinder" ||
    mesh.geometry.type === "Plane" ||
    mesh.geometry.type === "Shape" ||
    mesh.geometry.type === "Polygon")
    ? mesh.geometry
    : undefined;

type Loop = ReadonlyArray<{ readonly pos: Vec3; readonly bulge: number }>;

/**
 * A flat face a pattern is drawn on: its outline counterclockwise about its normal, each point with the bulge of the edge to the next, as in DXF, the
 * tangent of a quarter of its arc's angle, positive counterclockwise about the normal; `u` and `v` are the right and up of the face as the front,
 * right or top view sees it, whichever it faces in the parent's axes, its up along its slope when it's tilted, the pattern's angle is from `u`
 * towards `v`: alike on opposite faces, and on every solid whichever way it's turned
 */
export type PatternFace = {
  readonly points: Loop;
  /** Loops in it the stripes leave out, e.g. a plane's holes */
  readonly holes?: ReadonlyArray<Loop>;
  readonly normal: Vec3;
  readonly u: Vec3;
  readonly v: Vec3;
  /** Where the stripes are counted from, the origin if none, e.g. where a cylinder's curved side is unrolled from, so its facets' stripes meet */
  readonly origin?: Vec3;
  /** A facet of a cylinder's curved side, whose edges aren't the solid's own, so they aren't outlined */
  readonly facet?: boolean;
  /** Seen from either side, e.g. a plane, or a shape without a thickness */
  readonly twoSided?: boolean;
  /** Which of its edges, from each point to the next, are the solid's own, outlined, all if none, e.g. not where a polygon's triangles meet */
  readonly edges?: ReadonlyArray<boolean>;
};

/** In the solid's own axes; a face with axes of its own keeps them, e.g. a curved side's facet as it's unrolled, else they're the views' */
type LocalFace = Omit<PatternFace, "u" | "v"> & Partial<Pick<PatternFace, "u" | "v">>;

/**
 * A box's six faces; a cylinder's ends, the cut sides of a partial one, and its curved side's `sides` facets; a plane; a shape's two sides and its
 * outline's walls, its holes' walls left plain; a polygon's quad or triangles: as the dxf renderer draws them, in the parent's coordinates
 */
export function patternFaces(g: Striped, parentPos: Vec3, parentRot: Vec3, sides: number): ReadonlyArray<PatternFace> {
  const pos = vec3TransRot(g.pos, parentPos, parentRot);
  const rot = vec3RotCombine(parentRot, g.rot ?? vec3Zero);
  const place = (loop: Loop): Loop => loop.map((p) => ({ pos: vec3TransRot(p.pos, pos, rot), bulge: p.bulge }));
  return localPatternFaces(g, sides).map((f) => {
    const normal = vec3Rot(f.normal, vec3Zero, rot);
    // The views' axes in the parent's, a face's front and back alike
    const level = Math.abs(normal.y) > 0.999;
    const facing = normal.x + normal.z < 0 ? vec3Scale(normal, -1) : normal;
    const u = f.u ? vec3Rot(f.u, vec3Zero, rot) : level ? vec3(1, 0, 0) : vec3Normalize(vec3Cross(vec3(0, 1, 0), facing));
    return {
      ...f,
      points: place(f.points),
      ...(f.holes ? { holes: f.holes.map(place) } : {}),
      normal,
      u,
      v: f.v ? vec3Rot(f.v, vec3Zero, rot) : level ? vec3(0, 0, -1) : vec3Cross(facing, u),
      ...(f.origin ? { origin: vec3TransRot(f.origin, pos, rot) } : {}),
    };
  });
}

/**
 * A loop's points with its arcs in lines, `steps` of them to a whole turn, at least one an arc: each from its start about its center to the left of
 * the way it goes about `normal` for a positive bulge
 */
export function loopLines(loop: Loop, normal: Vec3, steps: number): ReadonlyArray<Vec3> {
  return loop.flatMap((p, i): ReadonlyArray<Vec3> => {
    const chord = vec3Sub(loop[(i + 1) % loop.length]?.pos ?? p.pos, p.pos);
    const c = vec3Length(chord);
    if (p.bulge === 0 || c === 0) {
      return [p.pos];
    }
    const sweep = 4 * Math.atan(p.bulge);
    const r = (c * (1 + p.bulge * p.bulge)) / (4 * Math.abs(p.bulge));
    const left = vec3Scale(vec3Normalize(vec3Cross(normal, chord)), Math.sign(p.bulge) * (r - (Math.abs(p.bulge) * c) / 2));
    const center = vec3Add(vec3Add(p.pos, vec3Scale(chord, 0.5)), left);
    const from = vec3Sub(p.pos, center);
    const count = Math.max(1, Math.round((steps * Math.abs(sweep)) / (Math.PI * 2)));
    return Array.from({ length: count }, (_, k) => {
      const a = (sweep * k) / count;
      return vec3Add(center, vec3Add(vec3Scale(from, Math.cos(a)), vec3Scale(vec3Cross(normal, from), Math.sin(a))));
    });
  });
}

/** An edge's ends, either way round, to a thousandth */
export const edgeKey = (a: Vec3, b: Vec3): string =>
  [a, b]
    .map((p) => [p.x, p.y, p.z].map((n) => n.toFixed(3)).join())
    .sort((x, y) => x.localeCompare(y))
    .join("|");

/** A hole as a loop in the plane at `z`: a round one two half circles, a square one its corners */
const holeLoop = (h: Hole, z: number): Loop =>
  h.type === "RoundHole"
    ? [
        { pos: vec3(h.pos.x - h.radius, h.pos.y, z), bulge: 1 },
        { pos: vec3(h.pos.x + h.radius, h.pos.y, z), bulge: 1 },
      ]
    : [vec2(-1, -1), vec2(1, -1), vec2(1, 1), vec2(-1, 1)].map((c) => ({
        pos: vec3(h.pos.x + (c.x * h.size.x) / 2, h.pos.y + (c.y * h.size.y) / 2, z),
        bulge: 0,
      }));

/** Its flat faces, of a plane, a shape or a polygon */
function flatFaces(g: Plane | Shape | Polygon): ReadonlyArray<LocalFace> {
  switch (g.type) {
    case "Plane": {
      const [x, y] = [g.size.x / 2, g.size.y / 2];
      return [
        {
          ...straight(vec3(0, 0, 1), [vec3(-x, -y, 0), vec3(x, -y, 0), vec3(x, y, 0), vec3(-x, y, 0)]),
          ...(g.holes?.length ? { holes: g.holes.map((h) => holeLoop(h, 0)) } : {}),
          twoSided: true,
        },
      ];
    }
    case "Shape": {
      const outline = counterclockwise(simplify(g.points));
      if (outline.length < 3) {
        return [];
      }
      const half = Math.max(g.thickness, 0) / 2;
      const at = (z: number): ReadonlyArray<Vec3> => outline.map((p) => vec3(p.x, p.y, z));
      const holes = (z: number): Partial<LocalFace> => (g.holes?.length ? { holes: g.holes.map((h) => holeLoop(h, z)) } : {});
      if (half === 0) {
        return [{ ...straight(vec3(0, 0, 1), at(0)), ...holes(0), twoSided: true }];
      }
      // Each wall faces out of the counterclockwise outline
      const walls = outline.map((p, i) => {
        const q = outline[(i + 1) % outline.length] ?? p;
        return straight(vec3Normalize(vec3(q.y - p.y, p.x - q.x, 0)), [
          vec3(p.x, p.y, -half),
          vec3(q.x, q.y, -half),
          vec3(q.x, q.y, half),
          vec3(p.x, p.y, half),
        ]);
      });
      return [
        { ...straight(vec3(0, 0, 1), at(half)), ...holes(half) },
        { ...straight(vec3(0, 0, -1), at(-half).toReversed()), ...holes(-half) },
        ...walls,
      ];
    }
    case "Polygon": {
      // A quad for 4 points, else a list of triangles, as the other renderers draw it, each counterclockwise about its normal as it's given
      const [p0, p1, p2, p3] = g.points;
      const corners =
        g.points.length === 4 && p0 && p1 && p2 && p3
          ? [[p0, p1, p2, p3]]
          : Array.from({ length: Math.floor(g.points.length / 3) }, (_, i) => g.points.slice(i * 3, i * 3 + 3));
      // An edge two of its triangles share is inside it, not outlined
      const keys = corners.flatMap((c) => c.map((a, i) => edgeKey(a, c[(i + 1) % c.length] ?? a)));
      return corners.flatMap((c) => {
        const [a = vec3Zero, b = vec3Zero, d = vec3Zero] = c;
        const cross = vec3Cross(vec3Sub(b, a), vec3Sub(d, a));
        const edges = c.map((p, i) => keys.filter((k) => k === edgeKey(p, c[(i + 1) % c.length] ?? p)).length === 1);
        return vec3Length(cross) < 1e-9 ? [] : [{ ...straight(vec3Normalize(cross), c), twoSided: true, edges }];
      });
    }
    default:
      return exhaustiveCheck(g);
  }
}

const straight = (normal: Vec3, corners: ReadonlyArray<Vec3>): LocalFace => ({
  normal,
  points: corners.map((pos) => ({ pos, bulge: 0 })),
});

/** A point of a cylinder's rim, around its y axis, the angle from z towards x, counterclockwise about y, as three.js's cylinder */
export const cylinderRimPoint = (r: number, y: number, a: number): Vec3 => vec3(Math.sin(a) * r, y, Math.cos(a) * r);

function localPatternFaces(g: Striped, sides: number): ReadonlyArray<LocalFace> {
  if (g.type === "Plane" || g.type === "Shape" || g.type === "Polygon") {
    return flatFaces(g);
  }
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
