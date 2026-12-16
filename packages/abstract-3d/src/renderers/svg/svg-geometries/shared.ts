import type { Vec2, Vec3, View } from "../../../abstract-3d.js";
import { vec3TransRot, vec3Zero } from "../../../abstract-3d.js";
import type { SvgCylinder } from "../svg-encoding.js";

/**
 * An element and its mean depth, and the points it covers in view space (x right, y up, z toward the viewer), by which it's ordered when given,
 * whether it hides what's behind it, and the style of a plain polygon, without holes, by which it's drawn as a path, also its pieces when it's split.
 * `edges` is of a piece, whether the edge from each point to the next is the polygon's own, not a cut. `cylinder` is of a facet of a cylinder or
 * cone, drawn natively instead of its facets where nothing else is drawn between them
 */
export type zOrderElement = {
  readonly element: string;
  readonly zOrder: number;
  readonly polygon?: ReadonlyArray<Vec3>;
  readonly opaque?: boolean;
  readonly style?: PolygonStyle;
  readonly edges?: ReadonlyArray<boolean>;
  readonly cylinder?: SvgCylinder;
};
export type PolygonStyle = { readonly fill: string; readonly opacity: number; readonly stroke: string; readonly strokeWidth: number };
export const zElem = (
  element: string,
  zOrder: number,
  polygon?: ReadonlyArray<Vec3>,
  opaque?: boolean,
  style?: PolygonStyle,
  cylinder?: SvgCylinder
): zOrderElement => ({ element, zOrder, polygon, opaque, style, cylinder });

/** Whether a fill hides what's behind it: fully opaque, and not transparent, e.g. a sketch's default background */
export const isOpaque = (fill: string, opacity: number): boolean => opacity >= 1 && !/^(transparent|none|rgba\(.*,\s*0(\.0*)?\s*\))$/.test(fill);

/** Of a face on screen, in the scene's units squared, below which it's seen edge on */
export const minArea = 1e-6;

/** Twice the signed area of a polygon on screen */
export function getArea(points: ReadonlyArray<Vec2>): number {
  return points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length]!;
    return sum + p.x * q.y - q.x * p.y;
  }, 0);
}

export const stBW = 0.7;
export const stN = 0.1;

export const gray = "rgb(40, 40, 40)";
export const white = "rgb(255, 255, 255)";
export const transparent = "rgba(255, 255, 255, 0)";
export const black = "rgb(15, 15, 15)";

export type ImageDataUri = `data:image/png;base64,${string}` | `data:image/jpeg;base64,${string}` | `data:image/svg+xml,${string}`;

/**
 * A view, or the scene's rotation from the front as it's seen, drawn with the dimensions whose view faces it, e.g. `vec3(Math.atan(1 / Math.SQRT2),
 * Math.PI / 4, 0)` isometric from the top left, showing the front, the top and the left side foreshortened alike, with the front's, top's and left's
 * dimensions, or `-Math.PI / 4` from the top right
 */
export type SvgView = View | Vec3;

export type SvgOptions = {
  readonly view: SvgView;
  readonly stroke_thickness: number;
  readonly only_stroke: boolean;
  readonly gray_scale: boolean;
  readonly background: string;
  readonly rotation: number;
  readonly imageBg: boolean;

  readonly font: string;
  readonly imageDataByUrl: Record<string, ImageDataUri>;
  /** Its svg's class besides `classNames.root`, e.g. sized to fill its box */
  readonly className: string;
};

export function svgTrsMatrix(translation: Vec2, rotation: Vec3, scale?: Vec2): string {
  const xRot = vec3TransRot({ x: 1, y: 0, z: 0 }, vec3Zero, rotation);
  const yRot = vec3TransRot({ x: 0, y: -1, z: 0 }, vec3Zero, rotation);

  const x2D = { x: xRot.x, y: -xRot.y };
  const y2D = { x: yRot.x, y: -yRot.y };

  const sx = scale?.x ?? 1;
  const sy = scale?.y ?? 1;

  const a = x2D.x * sx;
  const b = x2D.y * sx;
  const c = y2D.x * sy;
  const d = y2D.y * sy;
  const e = translation.x;
  const f = translation.y;

  return `matrix(${svgNum(a)} ${svgNum(b)} ${svgNum(c)} ${svgNum(d)} ${svgNum(e)} ${svgNum(f)})`;
}

const svgNum = (num: number): string => {
  // Six decimals, without trailing zeros
  return String(Math.round(num * 1e6) / 1e6);
};
