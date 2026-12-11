import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { Bounds3, Group, GroupType, Mesh, Relation, Scene, Vec2, Vec3 } from "../../../abstract-3d.js";
import {
  bounds3Center,
  dimensionConvertToTypeMesh,
  dimensionPlacements,
  groupTextBackgrounds,
  isZero,
  sceneTextHeight,
  vec2,
  vec3,
  vec3TransRot,
  vec3Zero,
} from "../../../abstract-3d.js";
import { cylinderRimPoint, edgeKey, loopLines, patternFaces, stripedGeometry } from "../../shared/pattern-faces.js";
import { CYLINDER_SEGMENTS } from "../../shared/three-geometry.js";

/**
 * Scene → flat items with world matrices, with no GPU objects, so everything here is testable in Node; groups transform as the r3f renderer's
 * react-group.tsx
 */

/** How the item's geometry is drawn */
export type Role = "solid" | "text" | "line" | "image";
/** What the item belongs to, which decides its material and whether it's shown */
export type Style = "group" | "dimension" | "relation" | "outline";

/** What a pointer event on an item is about, and what hover and selection apply to */
export type Target =
  | {
      readonly kind: "group";
      readonly id: string;
      readonly root: number;
      readonly rootData: Record<string, string> | undefined;
      /** The top-level group's type, which the viewer's `visibleTypes` are */
      readonly type?: GroupType;
      /** The top-level group's own extent, boxed when it's selected */
      readonly bounds?: Bounds3;
      /** How it's boxed when it's selected, see the group's `selection` */
      readonly selection?: "box" | "solids";
    }
  | { readonly kind: "dimension"; readonly id: string | undefined }
  | { readonly kind: "relation"; readonly relation: Relation };

export type Item = {
  readonly mesh: Mesh;
  readonly role: Role;
  readonly style: Style;
  /** World matrix, or for an animated item its matrix relative to its animation's group */
  readonly matrix: Matrix4;
  readonly target: number;
  /** The data of the group the mesh is in */
  readonly data: Record<string, string> | undefined;
  readonly animation: number | undefined;
};

export type Animation = {
  readonly parent: number | undefined;
  /** The matrix of the group's parent, in world space or relative to the parent animation's group */
  readonly base: Matrix4;
  readonly pos: Vec3;
  readonly rot: Vec3;
  /** Radians per second around x, y and z */
  readonly speed: Vec3;
};

export type CompiledScene = {
  readonly items: ReadonlyArray<Item>;
  readonly targets: ReadonlyArray<Target>;
  readonly animations: ReadonlyArray<Animation>;
  /** World matrix of the scene's root, from its deprecated center and rotation */
  readonly matrix: Matrix4;
  /** World matrix of each top-level group */
  readonly roots: ReadonlyArray<Matrix4>;
  /** The height of the scene's texts without a font size, see `sceneTextHeight` */
  readonly textHeight: number;
};

/** `outline` is how far a relation's slab's outline reaches past it */
type Output = { readonly items: Array<Item>; readonly animations: Array<Animation>; readonly outline: number };
type ItemBase = Pick<Item, "style" | "target" | "data" | "animation">;

/** Of the scene's text height, as wide as the insertion symbol's edge */
const outlineWidth = 0.08;
/** Of a relation's slab's shorter side, its corners' radius */
const slabRounding = 0.04;
/** Straight segments per rounded corner */
const cornerSteps = 6;

/** Targets are the top-level groups, then the dimensions, then the relations; the dimensions' texts `dimensionTextHeight` high, else the scene's */
export function compileScene(scene: Scene, createGroupId?: (g: Group) => string, dimensionTextHeight?: number): CompiledScene {
  const out: Output = { items: [], animations: [], outline: outlineWidth * sceneTextHeight(scene.groups) };
  const center = bounds3Center(scene.bounds);
  const matrix = new Matrix4().makeTranslation(-center.x, -center.y, -center.z);
  const dimensions = scene.dimensions?.dimensions ?? [];
  const relations = scene.relations ?? [];
  const targets: ReadonlyArray<Target> = [
    ...scene.groups.map((g, root): Target => ({
      kind: "group",
      id: createGroupId?.(g) ?? "",
      root,
      rootData: g.data,
      type: g.type,
      bounds: g.bounds,
      selection: g.selection,
    })),
    ...dimensions.map((d): Target => ({ kind: "dimension", id: d.id })),
    ...relations.map((relation): Target => ({ kind: "relation", relation })),
  ];
  const textHeight = sceneTextHeight(scene.groups);
  scene.groups.forEach((g, i) => addGroup(out, groupTextBackgrounds(g, textHeight), matrix, undefined, "group", i));
  const dimensionHeight = dimensionTextHeight ?? textHeight;
  const placements = dimensionPlacements(dimensions, dimensionHeight);
  dimensions.forEach((dimension, i) => {
    const mesh = dimensionConvertToTypeMesh(dimension, scene.dimensions?.material, dimensionHeight, placements[i]);
    const base = { style: "dimension", target: scene.groups.length + i, data: undefined, animation: undefined } as const;
    addMeshes(out, mesh.meshes, matrix.clone().multiply(transform(mesh.pos, mesh.rot)), base);
  });
  relations.forEach((relation, i) =>
    relation.groups?.forEach((g) => addGroup(out, g, matrix, undefined, "relation", scene.groups.length + dimensions.length + i))
  );
  return { ...out, targets, matrix, roots: scene.groups.map((g) => matrix.clone().multiply(transform(g.pos, g.rot))), textHeight: dimensionHeight };
}

function addGroup(out: Output, g: Group, parent: Matrix4, parentAnimation: number | undefined, style: "group" | "relation", target: number): void {
  const animation = g.animation ? out.animations.push(createAnimation(g, parent, parentAnimation)) - 1 : parentAnimation;
  // An animated group's items are relative to it, so its animation can move them
  const matrix = g.animation ? new Matrix4() : parent.clone().multiply(transform(g.pos, g.rot));
  addMeshes(out, g.meshes ?? [], matrix, { style, target, data: g.data, animation });
  g.groups?.forEach((child) => addGroup(out, child, matrix, animation, style, target));
}

function addMeshes(out: Output, meshes: ReadonlyArray<Mesh>, matrix: Matrix4, base: ItemBase): void {
  meshes.forEach((mesh) => {
    // A relation's box as a rounded slab, outlined
    const slab = base.style === "relation" && mesh.geometry.type === "Box" && !mesh.geometry.holes?.length;
    out.items.push({ ...base, mesh: slab ? createRoundedSlab(mesh, 0) : mesh, role: getRole(mesh), matrix });
    if (slab) {
      out.items.push({ ...base, style: "outline", mesh: createRoundedSlab(mesh, out.outline), role: "solid", matrix });
    }
    createPatternOutline(mesh).forEach((line) => out.items.push({ ...base, mesh: line, role: "line", matrix }));
  });
}

/** Of a striped solid's outline, in pixels */
const patternOutlineThickness = 1.5;

/**
 * The edges of a geometry of a stripes material as lines in its color, e.g. a maintenance area's outline: a box's twelve, a cylinder's rims at its
 * geometry's corners, and a partial one's cut sides' edges, the other geometries' faces' own edges and their holes' once each
 */
function createPatternOutline(mesh: Mesh): ReadonlyArray<Mesh> {
  const g = stripedGeometry(mesh);
  if (!g) {
    return [];
  }
  const line = (start: Vec3, end: Vec3): Mesh => ({
    material: mesh.material,
    geometry: { type: "Line", start, end, thickness: patternOutlineThickness },
  });
  if (g.type === "Plane" || g.type === "Shape" || g.type === "Polygon") {
    const segments = patternFaces(g, vec3Zero, vec3Zero, CYLINDER_SEGMENTS).flatMap((face) =>
      [face.points, ...(face.holes ?? [])].flatMap((loop, l) => {
        const points = loopLines(loop, face.normal, CYLINDER_SEGMENTS);
        return points.flatMap((p, i) => (l === 0 && face.edges?.[i] === false ? [] : [[p, points[(i + 1) % points.length] ?? p] as const]));
      })
    );
    // An edge two faces share, e.g. a shape's side's and its wall's, once
    const keys = segments.map(([a, b]) => edgeKey(a, b));
    return segments.filter((_, i) => keys.indexOf(keys[i] ?? "") === i).map(([a, b]) => line(a, b));
  }
  const edges: Array<readonly [Vec3, Vec3]> = [];
  if (g.type === "Box") {
    const { x, y, z } = g.size;
    const half = (sx: number, sy: number, sz: number): Vec3 => vec3((sx * x) / 2, (sy * y) / 2, (sz * z) / 2);
    for (const [a, b] of [
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ] as const) {
      edges.push([half(-1, a, b), half(1, a, b)], [half(a, -1, b), half(a, 1, b)], [half(a, b, -1), half(a, b, 1)]);
    }
  } else {
    const { radius, radiusEnd = radius, length, angleStart = 0, angleLength = Math.PI * 2 } = g;
    const half = length / 2;
    // The rims' corners where the geometry's are
    const angle = (k: number): number => angleStart + (angleLength * k) / CYLINDER_SEGMENTS;
    for (const [r, y] of [
      [radius, -half],
      [radiusEnd, half],
    ] as const) {
      if (r > 0) {
        for (let k = 0; k < CYLINDER_SEGMENTS; k++) {
          edges.push([cylinderRimPoint(r, y, angle(k)), cylinderRimPoint(r, y, angle(k + 1))]);
        }
      }
    }
    if (!isZero(Math.PI * 2 - Math.abs(angleLength))) {
      edges.push([vec3(0, -half, 0), vec3(0, half, 0)]);
      for (const a of [angle(0), angle(CYLINDER_SEGMENTS)]) {
        edges.push(
          [vec3(0, -half, 0), cylinderRimPoint(radius, -half, a)],
          [vec3(0, half, 0), cylinderRimPoint(radiusEnd, half, a)],
          [cylinderRimPoint(radius, -half, a), cylinderRimPoint(radiusEnd, half, a)]
        );
      }
    }
  }
  const rot = g.rot ?? vec3Zero;
  return edges.map(([start, end]) => line(vec3TransRot(start, g.pos, rot), vec3TransRot(end, g.pos, rot)));
}

/** A box as a rounded rectangle across its thinnest side, extruded through it, grown by `grow` on every side, e.g. for its outline */
function createRoundedSlab(mesh: Mesh, grow: number): Mesh {
  const g = mesh.geometry as Extract<Mesh["geometry"], { readonly type: "Box" }>;
  const { x, y, z } = g.size;
  // The shape's x and y along the box's broader sides, turned there before the box's own turn
  const [width, height, thickness, turn] =
    x <= y && x <= z ? [z, y, x, vec3(0, Math.PI / 2, 0)] : y <= z ? [x, z, y, vec3(-Math.PI / 2, 0, 0)] : [x, y, z, vec3Zero];
  const r = slabRounding * Math.min(width, height) + grow;
  const [w, h] = [width + 2 * grow, height + 2 * grow];
  const points: Array<Vec2> = [];
  for (let corner = 0; corner < 4; corner++) {
    const [cx, cy] = [(corner === 0 || corner === 3 ? 1 : -1) * (w / 2 - r), (corner < 2 ? 1 : -1) * (h / 2 - r)];
    for (let step = 0; step <= cornerSteps; step++) {
      const angle = ((corner + step / cornerSteps) * Math.PI) / 2;
      points.push(vec2(cx + r * Math.cos(angle), cy + r * Math.sin(angle)));
    }
  }
  quaternion.setFromEuler(euler.set(g.rot?.x ?? 0, g.rot?.y ?? 0, g.rot?.z ?? 0)).multiply(turned.setFromEuler(euler.set(turn.x, turn.y, turn.z)));
  euler.setFromQuaternion(quaternion);
  return { ...mesh, geometry: { type: "Shape", points, pos: g.pos, rot: vec3(euler.x, euler.y, euler.z), thickness: thickness + 2 * grow } };
}

/** The item's world matrix at `seconds` into its animations, written to `out` */
export function getItemMatrix(compiled: CompiledScene, item: Item, seconds: number, out: Matrix4): Matrix4 {
  return item.animation === undefined
    ? out.copy(item.matrix)
    : getAnimationMatrix(compiled.animations, item.animation, seconds, out).multiply(item.matrix);
}

function getAnimationMatrix(animations: ReadonlyArray<Animation>, index: number, seconds: number, out: Matrix4): Matrix4 {
  const a = animations[index]!;
  const rot = vec3(a.rot.x + a.speed.x * seconds, a.rot.y + a.speed.y * seconds, a.rot.z + a.speed.z * seconds);
  out.copy(a.base).multiply(transform(a.pos, rot, scratch));
  return a.parent === undefined ? out : out.premultiply(getAnimationMatrix(animations, a.parent, seconds, new Matrix4()));
}

/** The r3f renderer turned an animated group by its rotation per duration in milliseconds */
function createAnimation(g: Group, parent: Matrix4, parentAnimation: number | undefined): Animation {
  const { rot } = g.animation!.transform;
  const perSecond = 1000 / g.animation!.duration;
  return {
    parent: parentAnimation,
    base: parent.clone(),
    pos: g.pos,
    rot: g.rot ?? vec3Zero,
    speed: vec3(rot.x * perSecond, rot.y * perSecond, rot.z * perSecond),
  };
}

function getRole(mesh: Mesh): Role {
  switch (mesh.geometry.type) {
    case "Text":
      return "text";
    case "Line":
    case "CulledLine":
      return "line";
    case "Image":
      return "image";
    default:
      return "solid";
  }
}

const scratch = new Matrix4();
const euler = new Euler();
const quaternion = new Quaternion();
const turned = new Quaternion();
const position = new Vector3();
const scale = new Vector3();

/** Translation, then XYZ Euler rotation, then scale, as on a three.js Object3D */
export function transform(pos: Vec3, rot: Vec3 | undefined, out = new Matrix4(), size?: Vec3): Matrix4 {
  quaternion.setFromEuler(euler.set(rot?.x ?? 0, rot?.y ?? 0, rot?.z ?? 0));
  return out.compose(position.set(pos.x, pos.y, pos.z), quaternion, scale.set(size?.x ?? 1, size?.y ?? 1, size?.z ?? 1));
}
