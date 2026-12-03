import type { Material, Vec2, Vec3 } from "../../../abstract-3d.js";
import { stripes, vec3Dot, vec3Scale, vec3Zero, vec3ZMean } from "../../../abstract-3d.js";
import { rgbGrayScale } from "../../../utils.js";
import type { PatternFace, Striped } from "../../shared/pattern-faces.js";
import { loopLines, patternFaces } from "../../shared/pattern-faces.js";
import { classNames } from "../class-names.js";
import { svgHash } from "../svg-encoding.js";
import type { SvgOptions, zOrderElement } from "./shared.js";
import { getArea, gray, isOpaque, minArea, stBW, zElem } from "./shared.js";

/** Of a striped cylinder's curved side, and of its arcs in as many lines for the same angle */
const sides = 16;
/** Of the stripes' spacing, their width */
const stripeWidth = 0.1;

/**
 * A geometry of a stripes material by its faces toward the viewer, of the dxf renderer's: each in its material's color at its opacity, outlined along
 * the solid's own edges, a facet of a cylinder's curved side only along its own edges, under its stripes, a pattern laid in its plane as it's seen,
 * from its origin or else the scene's in its plane, so the stripes of solids side by side line up, leaving out its holes. Ordered by their outlines,
 * as faces with holes are, not split
 */
export function striped(
  g: Striped,
  point: (x: number, y: number) => Vec2,
  material: Material,
  opts: SvgOptions,
  parentPos: Vec3,
  parentRot: Vec3
): ReadonlyArray<zOrderElement> {
  const color = opts.gray_scale ? rgbGrayScale(material.normal) : material.normal;
  const opacity = material.opacity ?? 1;
  const [fill, stroke] = opts.only_stroke ? [opts.background, opts.gray_scale ? gray : material.normal] : [color, color];
  const [spacing, width] = [stripes.spacing, stripes.spacing * stripeWidth];
  const angle = (stripes.angle * 180) / Math.PI;
  // The angle a cylinder's facets share, all the way round for a whole one
  const angleLength = Math.abs(g.type === "Cylinder" ? (g.angleLength ?? Math.PI * 2) : Math.PI * 2);
  const whole = angleLength >= Math.PI * 2 - 1e-6;
  const span = whole ? Math.PI * 2 : angleLength;
  const faces = patternFaces(g, parentPos, parentRot, sides);
  const facets = faces.filter((f) => f.facet);
  const beside = (k: number): PatternFace | undefined => (whole ? facets[(k + facets.length) % facets.length] : facets[k]);
  return faces.flatMap((face) => {
    // Only the faces toward the viewer, as the three.js viewer draws a see-through solid's nearest surface, so the far side's stripes don't cross
    // the near side's
    if (!isToward(face)) {
      return [];
    }
    // Its arcs in as many lines a turn as the curved side has facets
    const lines = (loop: PatternFace["points"]): ReadonlyArray<Vec3> => loopLines(loop, face.normal, (sides * Math.PI * 2) / span);
    const outline = lines(face.points);
    // Seen edge on, it's only a line along the other faces' edges
    if (Math.abs(getArea(outline)) < minArea) {
      return [];
    }
    const from = face.origin ?? vec3Scale(face.normal, vec3Dot(face.points[0]?.pos ?? vec3Zero, face.normal));
    const origin = point(from.x, from.y);
    const matrix = [face.u.x, -face.u.y, face.v.x, -face.v.y, origin.x, origin.y].map(round).join(" ");
    // A stripe along each edge of the tile across them, half in it
    const tile = `patternUnits="userSpaceOnUse" width="${round(spacing)}" height="${round(spacing)}" patternTransform="matrix(${matrix}) rotate(${round(angle)})"><rect width="${round(spacing)}" height="${round(width / 2)}" fill="${stroke}"/><rect y="${round(spacing - width / 2)}" width="${round(spacing)}" height="${round(width / 2)}" fill="${stroke}"/></pattern>`;
    const id = `a3d-pattern-${svgHash(tile)}`;
    const onScreen = (loop: ReadonlyArray<Vec3>): ReadonlyArray<string> =>
      loop.map((p) => point(p.x, p.y)).map((sp) => `${sp.x.toFixed(0)},${sp.y.toFixed(0)}`);
    const screen = onScreen(outline);
    // Its holes as more loops of the same path, which the even-odd rule leaves out
    const d = [screen, ...(face.holes ?? []).map((h) => onScreen(lines(h)))].map((loop) => `M${loop.join("L")}z`).join("");
    const holed = face.holes?.length ? ` fill-rule="evenodd"` : "";
    const outlined = face.facet || face.edges ? ` stroke="none"` : ` class="${classNames.stroke}" stroke="${stroke}" stroke-width="${stBW}"`;
    const base = `<path d="${d}" fill="${fill}" fill-opacity="${Number(opacity.toFixed(1))}"${holed}${outlined}/>`;
    // A facet's own edges: along the rims, and to a facet beside it that isn't drawn or a cut side, where the curved side's outline is, as the
    // edges between the facets drawn aren't the solid's; else the face's own edges, e.g. not where a polygon's triangles meet
    const k = facets.indexOf(face);
    const edges = face.facet ? [true, !isToward(beside(k + 1)), true, !isToward(beside(k - 1))] : (face.edges ?? []);
    const edgesD = edges.flatMap((edge, i) => (edge ? [`M${screen[i]}L${screen[(i + 1) % screen.length]}`] : [])).join("");
    const edgesPath = edgesD ? `<path class="${classNames.stroke}" d="${edgesD}" fill="none" stroke="${stroke}" stroke-width="${stBW}"/>` : "";
    return [
      zElem(
        `<pattern id="${id}" ${tile}${base}<path d="${d}" fill="url(#${id})"${holed}/>${edgesPath}`,
        vec3ZMean(...outline),
        outline,
        isOpaque(fill, opacity) && !face.holes?.length
      ),
    ];
  });
}

/** Whether a face is toward the viewer, which a missing one isn't, a two-sided one unless it's seen edge on */
const isToward = (face: PatternFace | undefined): boolean => face !== undefined && (face.twoSided ? Math.abs(face.normal.z) : face.normal.z) > 1e-6;

const round = (n: number): number => Math.round(n * 1e4) / 1e4;
