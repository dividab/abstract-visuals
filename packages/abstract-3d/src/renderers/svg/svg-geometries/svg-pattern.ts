import type { Box, Cylinder, Material, Pattern, Vec2, Vec3 } from "../../../abstract-3d.js";
import { vec3Add, vec3Cross, vec3Dot, vec3Length, vec3Normalize, vec3Scale, vec3Sub, vec3Zero, vec3ZMean } from "../../../abstract-3d.js";
import { rgbGrayScale } from "../../../utils.js";
import type { PatternFace } from "../../shared/pattern-faces.js";
import { patternFaces } from "../../shared/pattern-faces.js";
import { classNames } from "../class-names.js";
import { svgHash } from "../svg-encoding.js";
import type { SvgOptions, zOrderElement } from "./shared.js";
import { getArea, gray, isOpaque, minArea, stBW, zElem } from "./shared.js";

/** Of a patterned cylinder's curved side, and of its arcs in as many lines for the same angle */
const sides = 16;
/** Of the stripes' spacing, their width */
const stripeWidth = 0.1;

/**
 * A patterned box or cylinder by its faces toward the viewer, of the dxf renderer's: each in its material's color at its opacity, outlined, a facet
 * of a cylinder's curved side only along its own edges, under its stripes, a pattern laid in its plane as it's seen, from its origin or else the
 * scene's in its plane, so the stripes of solids side by side line up. Ordered by their outlines, as faces with holes are, not split
 */
export function patterned(
  g: Box | Cylinder,
  pattern: Pattern,
  point: (x: number, y: number) => Vec2,
  material: Material,
  opts: SvgOptions,
  parentPos: Vec3,
  parentRot: Vec3
): ReadonlyArray<zOrderElement> {
  const color = opts.gray_scale ? rgbGrayScale(material.normal) : material.normal;
  const opacity = material.opacity ?? 1;
  const [fill, stroke] = opts.only_stroke ? [opts.background, opts.gray_scale ? gray : material.normal] : [color, color];
  const [spacing, width] = [pattern.spacing, pattern.spacing * stripeWidth];
  const angle = ((pattern.angle ?? Math.PI / 4) * 180) / Math.PI;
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
    // An arc in lines from its start, about its center to the left of the way it goes for a positive bulge
    const outline = face.points.flatMap((p, i): ReadonlyArray<Vec3> => {
      const chord = vec3Sub(face.points[(i + 1) % face.points.length]?.pos ?? p.pos, p.pos);
      const c = vec3Length(chord);
      if (p.bulge === 0 || c === 0) {
        return [p.pos];
      }
      const sweep = 4 * Math.atan(p.bulge);
      const r = (c * (1 + p.bulge * p.bulge)) / (4 * Math.abs(p.bulge));
      const left = vec3Scale(vec3Normalize(vec3Cross(face.normal, chord)), Math.sign(p.bulge) * (r - (Math.abs(p.bulge) * c) / 2));
      const arcCenter = vec3Add(vec3Add(p.pos, vec3Scale(chord, 0.5)), left);
      const from = vec3Sub(p.pos, arcCenter);
      const steps = Math.max(1, Math.round((sides * Math.abs(sweep)) / span));
      return Array.from({ length: steps }, (_, k) => {
        const a = (sweep * k) / steps;
        return vec3Add(arcCenter, vec3Add(vec3Scale(from, Math.cos(a)), vec3Scale(vec3Cross(face.normal, from), Math.sin(a))));
      });
    });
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
    const screen = outline.map((p) => point(p.x, p.y)).map((s) => `${s.x.toFixed(0)},${s.y.toFixed(0)}`);
    const d = `M${screen.join("L")}z`;
    const outlined = face.facet ? ` stroke="none"` : ` class="${classNames.stroke}" stroke="${stroke}" stroke-width="${stBW}"`;
    const base = `<path d="${d}" fill="${fill}" fill-opacity="${Number(opacity.toFixed(1))}"${outlined}/>`;
    // A facet's own edges: along the rims, and to a facet beside it that isn't drawn or a cut side, where the curved side's outline is, as the
    // edges between the facets drawn aren't the solid's
    const k = facets.indexOf(face);
    const edges = face.facet ? [true, !isToward(beside(k + 1)), true, !isToward(beside(k - 1))] : [];
    const edgesD = edges.flatMap((edge, i) => (edge ? [`M${screen[i]}L${screen[(i + 1) % screen.length]}`] : [])).join("");
    const edgesPath = edgesD ? `<path class="${classNames.stroke}" d="${edgesD}" fill="none" stroke="${stroke}" stroke-width="${stBW}"/>` : "";
    return [
      zElem(
        `<pattern id="${id}" ${tile}${base}<path d="${d}" fill="url(#${id})"/>${edgesPath}`,
        vec3ZMean(...outline),
        outline,
        isOpaque(fill, opacity)
      ),
    ];
  });
}

/** Whether a face is toward the viewer, which a missing one isn't */
const isToward = (face: PatternFace | undefined): boolean => face !== undefined && face.normal.z > 1e-6;

const round = (n: number): number => Math.round(n * 1e4) / 1e4;
