import { describe, expect, it } from "vitest";
import type { Scene } from "../../abstract-3d.js";
import {
  alignedDimension,
  box,
  cylinder,
  group,
  image,
  lathe,
  line,
  plane,
  polygon,
  roundHole,
  shape,
  text,
  vec2,
  vec3,
  vec3TransRot,
  vec3Zero,
} from "../../abstract-3d.js";
import type { SvgView } from "./svg-geometries/shared.js";
import { render } from "./svg.js";

const teal = { normal: "rgb(43, 103, 119)" };
/** Two units side by side, the first with a closed cylinder toward the viewer on its front, as a thumbnail's */
const scene: Scene = {
  bounds: { min: vec3(-100, -50, -50), max: vec3(200, 50, 50) },
  groups: [
    group([box(vec3(100, 100, 100), teal, vec3(-50, 0, 0)), cylinder(vec3(-50, 0, 55), 10, 10, teal, vec3(Math.PI / 2, 0, 0))]),
    group([box(vec3(200, 100, 100), teal, vec3(100, 0, 0))]),
  ],
};

describe("render", () => {
  it("draws a sketch on a see-through background as one path of outlines per color, and a cylinder toward the viewer as only its circle", () => {
    const { image } = render(scene, { only_stroke: true, stroke_thickness: 3 });
    expect(image.match(/<[a-z]+ /g)).toEqual(["<svg ", "<path ", "<circle "]);
    expect(image).toContain(
      `<path class="a3d-stroke" d="M-148,52v-100h100v100zM-48,52v-100h200v100z" fill="none" stroke="rgb(43, 103, 119)" stroke-width="3"/>`
    );
  });

  it("draws a box's rounded corners as lines within half a unit of their quarter circle", () => {
    const rounded: Scene = {
      bounds: { min: vec3(-50, -50, -50), max: vec3(50, 50, 50) },
      groups: [group([box(vec3(100, 100, 100), teal, vec3Zero, vec3Zero, [], 10)])],
    };
    expect(render(rounded).image).toContain(
      `<path d="M-49,42v-81l2-5l3-3l5-2h81l5,2l3,3l2,5v81l-2,5l-3,3l-5,2h-81l-5-2l-3-3z" fill="rgb(43, 103, 119)"/>`
    );
  });

  it("draws a cylinder as its outline, by arcs, not its facets, with its end toward the viewer, when nothing is drawn between them", () => {
    const pipe: Scene = {
      bounds: { min: vec3(-50, -10, -10), max: vec3(50, 10, 10) },
      groups: [group([cylinder(vec3Zero, 10, 100, teal, vec3(0, 0, Math.PI / 2))])],
    };
    const options = { only_stroke: true, stroke_thickness: 1 };
    // Side on, its ends are lines; turned toward the viewer, the near end is drawn over it
    expect(render(pipe, options).image.match(/<[a-z]+ /g)).toEqual(["<svg ", "<path "]);
    const turned = render(pipe, { ...options, view: vec3(0.5, 0.5, 0) }).image;
    expect(turned.match(/<[a-z]+ /g)).toEqual(["<svg ", "<path ", "<path "]);
    // Its ends' far halves, each half an ellipse, turning clockwise on screen
    expect(turned).toMatch(/d="M[^"]*L[^"]*A10 [\d.]+ [-\d.]+ 0 1 [^"]*L[^"]*A10 [\d.]+ [-\d.]+ 0 1 [^"]*z"/);
  });

  it("draws a lathe whose profile goes one way along its axis, e.g. an arrow, as its sections' outlines, not its facets", () => {
    const profile = [vec2(0, 0), vec2(20, 0), vec2(20, 90), vec2(45, 90), vec2(0, 160)];
    const arrow: Scene = {
      bounds: { min: vec3(-80, -50, -50), max: vec3(80, 50, 50) },
      groups: [group([lathe(vec3(-80, 0, 0), profile, teal, vec3(0, 0, -Math.PI / 2))])],
    };
    const { image } = render(arrow, { only_stroke: true, stroke_thickness: 1, view: vec3(0.6, 0.8, 0) });
    // The shaft's outline and its end, then the head's outline and its base, around the shaft
    expect(image.match(/<[a-z]+ /g)).toEqual(["<svg ", "<path ", "<path ", "<path ", "<path "]);
    expect(image.match(/ 1 [-\d]+,[-\d]+/g)?.length).toBeGreaterThan(4);
  });

  it("draws a turned face's hole in its plane, where its center is in 3D, also left of the scene's center", () => {
    const [pos, rot] = [vec3(-150, 0, 0), vec3(0.4, -0.6, 0.3)];
    const center = vec3TransRot(vec3(-30, 20, 0), pos, rot);
    const holed: Scene = {
      bounds: { min: vec3(-260, -120, -120), max: vec3(0, 120, 120) },
      groups: [
        group([plane(pos, vec2(160, 140), teal, rot, [roundHole(vec2(-30, 20), 15)]), line(center, vec3(center.x + 1, center.y, center.z), 1, teal)]),
      ],
    };
    const image = render(holed, { only_stroke: true, stroke_thickness: 1 }).image;
    const [e = NaN, f = NaN] = /<circle[^>]* r="15" transform="matrix\(\S+ \S+ \S+ \S+ (\S+) (\S+)\)"/.exec(image)?.slice(1).map(Number) ?? [];
    const [x1 = NaN, y1 = NaN] = /<line[^>]* x1="(-?\d+)" y1="(-?\d+)"/.exec(image)?.slice(1).map(Number) ?? [];
    expect(Math.abs(e - x1)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(f - y1)).toBeLessThanOrEqual(0.5);
  });

  it("draws a view from a rotation of the scene, the top's as the top view", () => {
    const options = { only_stroke: true, stroke_thickness: 1 };
    expect(render(scene, { ...options, view: vec3(Math.PI / 2, 0, 0) }).image).toBe(render(scene, { ...options, view: "top" }).image);
  });

  it("draws the dimensions whose view faces the camera: its own view's, the front's, top's and left's in an isometric from the top left", () => {
    const dimensioned: Scene = {
      ...scene,
      dimensions: {
        dimensions: [
          alignedDimension(vec3(-100, -50, 50), vec3(200, -50, 50), vec3(50, -80, 50), "101", ["front"]),
          alignedDimension(vec3(-100, 50, -50), vec3(200, 50, -50), vec3(50, 50, -80), "102", ["top"]),
          alignedDimension(vec3(-100, -50, -50), vec3(-100, -50, 50), vec3(-100, -80, 0), "103", ["left"]),
          alignedDimension(vec3(200, -50, -50), vec3(-100, -50, -50), vec3(50, -80, -50), "104", ["back"]),
        ],
        material: teal,
      },
    };
    const texts = (view: SvgView): ReadonlyArray<string> => render(dimensioned, { view }).image.match(/10\d(?=<)/g) ?? [];
    expect(texts("front")).toEqual(["101"]);
    expect(texts("back")).toEqual(["104"]);
    expect(texts(vec3(Math.atan(1 / Math.SQRT2), Math.PI / 4, 0))).toEqual(["101", "102", "103"]);
    expect(render(dimensioned, { view: vec3(Math.PI / 2, 0, 0) }).image).toBe(render(dimensioned, { view: "top" }).image);
  });

  it("leaves out what can't be seen: an image or an unstroked shape seen edge on, and an empty text", () => {
    const side = vec3(0, Math.PI / 2, 0);
    const hidden: Scene = {
      bounds: { min: vec3(-50, -50, -50), max: vec3(50, 50, 50) },
      groups: [
        group([
          image(vec3(100, 100, 0), teal, { type: "Url", url: "/picture.png" }, vec3Zero, side),
          shape([vec2(0, 0), vec2(10, 0), vec2(10, 10)], vec3Zero, teal, 0, side),
          text(vec3Zero, "", 10, teal),
          box(vec3(100, 100, 100), teal),
        ]),
      ],
    };
    expect(render(hidden, { only_stroke: true, stroke_thickness: 1 }).image.match(/<[a-z]+ /g)).toEqual(["<svg ", "<path "]);
  });

  it("draws a sketch on a background with each face its own path, as it covers the faces behind it, sharing their style in a group", () => {
    const { image } = render(scene, { only_stroke: true, stroke_thickness: 3, background: "rgb(255,255,255)" });
    expect(image.match(/<[a-z]+ /g)).toEqual(["<svg ", "<g ", "<path ", "<path ", "<circle "]);
  });

  it("draws a striped box's faces toward the viewer, each under its stripes laid in its plane, not the far side's crossing them", () => {
    const orange = { normal: "rgb(255, 150, 0)", opacity: 0.2 };
    const patterned = (view: SvgView): string =>
      render(
        {
          bounds: { min: vec3(-500, -400, -300), max: vec3(500, 400, 300) },
          groups: [group([box(vec3(1000, 800, 600), { ...orange, type: "stripes" })])],
        },
        { view }
      ).image;
    // Its front, the face and its stripes over it, 45° up across it as it's seen
    const front = patterned("front");
    expect(front.match(/<path /g)).toHaveLength(2);
    expect(front.match(/<pattern [^>]*patternTransform="matrix\(1 0 0 -1 [^)]*\) rotate\(45\)"/g)).toHaveLength(1);
    expect(patterned("top").match(/<pattern /g)).toHaveLength(1);
    // From the top left its front, top and left side
    expect(patterned(vec3(Math.atan(1 / Math.SQRT2), Math.PI / 4, 0)).match(/<pattern /g)).toHaveLength(3);
    expect(render({ bounds: { min: vec3(-1, -1, -1), max: vec3(1, 1, 1) }, groups: [group([box(vec3(2, 2, 2), orange)])] }).image).not.toContain(
      "<pattern"
    );
  });

  it("draws a striped quarter cylinder as a quarter, its curved side's facets striped and not outlined", () => {
    const { image } = render(
      {
        bounds: { min: vec3(0, -100, 0), max: vec3(200, 100, 200) },
        groups: [group([cylinder(vec3Zero, 200, 200, { ...teal, type: "stripes" }, vec3Zero, false, [], 0, Math.PI / 2)])],
      },
      { view: vec3(Math.atan(1 / Math.SQRT2), Math.PI / 4, 0) }
    );
    // Its ends, cut sides and facets seen from the top left, the ends and cut sides outlined, the facets not but along their own edges
    expect(image.match(/<pattern /g)?.length).toBeGreaterThan(4);
    expect(image).toMatch(/\{fill:rgb\(43, 103, 119\);fill-opacity:1;stroke:none\}/);
    expect(image).toMatch(/\{fill:rgb\(43, 103, 119\);fill-opacity:1;stroke:rgb\(43, 103, 119\);stroke-width:0\.7\}/);
  });

  it("outlines a striped cylinder's curved side along its rims and where it turns away, not between its facets", () => {
    const { image } = render({
      bounds: { min: vec3(-100, -100, -100), max: vec3(100, 100, 100) },
      groups: [group([cylinder(vec3Zero, 100, 200, { ...teal, type: "stripes" }, vec3Zero, false, [], 0, Math.PI * 2)])],
    });
    // From the front, its ends seen edge on: each facet toward the viewer its two rims' lines, the two at its sides also their outer edge
    const lines = (image.match(/<path [^>]*d="M[^"]*M[^"]*"/g) ?? []).map((tag) => tag.match(/M/g)?.length ?? 0).sort((a, b) => a - b);
    expect(lines).toEqual([2, 2, 2, 2, 2, 2, 3, 3]);
  });

  it("stripes a plane from either side leaving out its holes, and outlines a polygon's triangles only along its own edges", () => {
    const striped = { ...teal, type: "stripes" } as const;
    const bounds = { min: vec3(-100, -100, -100), max: vec3(100, 100, 100) };
    const holed = plane(vec3Zero, vec2(200, 100), striped, vec3Zero, [roundHole(vec2(0, 0), 20)]);
    for (const view of ["front", "back"] as const) {
      const { image } = render({ bounds, groups: [group([holed])] }, { view });
      expect([image.match(/<pattern /g)?.length, image.match(/fill="url\(#[^"]+\)" fill-rule="evenodd"/g)?.length]).toEqual([1, 1]);
    }
    // A square of two triangles, each outlined along its two sides of the square, not the diagonal they share
    const [a, b, c, d] = [vec3(-50, -50, 0), vec3(50, -50, 0), vec3(50, 50, 0), vec3(-50, 50, 0)];
    const { image } = render({ bounds, groups: [group([polygon([a, b, c, c, d, a], striped)])] });
    expect((image.match(/<path [^>]*d="M[^"]*M[^"]*"/g) ?? []).map((tag) => tag.match(/M/g)?.length)).toEqual([2, 2]);
  });
});
