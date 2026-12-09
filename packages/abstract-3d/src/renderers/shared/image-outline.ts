import type { Component } from "abstract-image";
import { type ImageMesh, type Vec3, vec2Scale, vec3, vec3Add, vec3Rot, vec3RotCombine, vec3TransRot, vec3Zero } from "../../abstract-3d.js";

/** A line of an image's drawing in the scene: a line component's two points, or a polyline, polygon, rectangle or ellipse, closed but for a polyline */
export type ImageOutline = { readonly kind: "line" | "polyline"; readonly points: ReadonlyArray<Vec3>; readonly closed: boolean };

/** The sides an image's ellipse is drawn with */
const ELLIPSE_SIDES = 16;

/**
 * The lines of an AbstractImage's drawing where they are in the scene, and its top left corner, the plane they lie in; a Url image has none. Text and
 * bitmaps in the drawing are left out
 */
export function imageOutlines(
  i: ImageMesh,
  parentPos: Vec3,
  parentRot: Vec3
): { readonly pos: Vec3; readonly outlines: ReadonlyArray<ImageOutline> } {
  // A flipped image runs the other way from the opposite corner
  const sign = vec3(i.flip?.x ? -1 : 1, i.flip?.y ? -1 : 1, 1);
  const half = vec2Scale(i.size, 0.5);
  const offset = vec3Rot(vec3(-half.x * sign.x, half.y * sign.y, 0), vec3Zero, i.rot ?? vec3Zero);
  const pos = vec3TransRot(vec3Add(i.pos, offset), parentPos, parentRot);
  if (i.image.type !== "AbstractImage") {
    return { pos, outlines: [] };
  }
  const rot = vec3RotCombine(parentRot, i.rot ?? vec3Zero);
  const scale = { x: (sign.x * i.size.x) / i.image.image.size.width, y: (-sign.y * i.size.y) / i.image.image.size.height };
  const p = (x: number, y: number): Vec3 => vec3TransRot(vec3(x * scale.x, y * scale.y, 0), pos, rot);

  const outlines = (comp: Component): ReadonlyArray<ImageOutline> => {
    switch (comp.type) {
      case "group":
        return comp.children.flatMap(outlines);
      case "line":
        return [{ kind: "line", points: [p(comp.start.x, comp.start.y), p(comp.end.x, comp.end.y)], closed: false }];
      case "polyline":
        return [{ kind: "polyline", points: comp.points.map((q) => p(q.x, q.y)), closed: false }];
      case "polygon":
        return [{ kind: "polyline", points: comp.points.map((q) => p(q.x, q.y)), closed: true }];
      case "ellipse": {
        const r1 = Math.abs(comp.bottomRight.x - comp.topLeft.x) / 2.0;
        const r2 = Math.abs(comp.topLeft.y - comp.bottomRight.y) / 2.0;
        const points = Array.from({ length: ELLIPSE_SIDES }, (_, n) => {
          const t = (2 * Math.PI * n) / ELLIPSE_SIDES;
          return p(comp.topLeft.x + r1 + r1 * Math.cos(t), comp.topLeft.y + r2 + r2 * Math.sin(t));
        });
        return [{ kind: "polyline", points, closed: true }];
      }
      case "rectangle": {
        const { topLeft: tl, bottomRight: br } = comp;
        return [{ kind: "polyline", points: [p(tl.x, tl.y), p(br.x, tl.y), p(br.x, br.y), p(tl.x, br.y)], closed: true }];
      }
      default:
        return [];
    }
  };
  return { pos, outlines: i.image.image.components.flatMap(outlines) };
}
