import { exhaustiveCheck } from "ts-exhaustive-check";
import { describe, expect, it } from "vitest";
import type { Mesh, Scene, Vec3, View } from "../../abstract-3d.js";
import {
  bounds3FromPosAndSize,
  bounds3Zero,
  box,
  circleCurve,
  cylinder,
  group,
  line,
  plane,
  polygon,
  roundHole,
  sceneTextHeight,
  shape,
  sphere,
  splineCurve,
  squareHole,
  stripes,
  text,
  tube,
  vec2,
  vec3,
  vec3Add,
  vec3Cross,
  vec3Dot,
  vec3Length,
  vec3Normalize,
  vec3Scale,
  vec3Sub,
  vec3TransRot,
  vec3Zero,
  views,
} from "../../abstract-3d.js";
import { DEFAULT_CIRCLE_SIDE_COUNT, dxfOCSXYAxis } from "./dxf-encoding/dxf-common.js";
import { render } from "./dxf.js";

const black = { normal: "rgb(0, 0, 0)" };
const striped = { normal: "rgb(255, 150, 0)", type: "stripes" } as const;

/** The entities of a DXF, each as its group codes and values, in order */
function entities(dxf: string): ReadonlyArray<ReadonlyArray<readonly [string, string]>> {
  const lines = dxf.split("\n").map((line) => line.trim());
  const pairs = Array.from({ length: Math.floor(lines.length / 2) }, (_, i) => [lines.at(i * 2) ?? "", lines.at(i * 2 + 1) ?? ""] as const);
  return pairs.reduce<Array<Array<readonly [string, string]>>>((acc, pair) => {
    if (pair[0] === "0") {
      acc.push([pair]);
    } else {
      acc.at(-1)?.push(pair);
    }
    return acc;
  }, []);
}

const value = (entity: ReadonlyArray<readonly [string, string]>, code: string): number => Number(entity.find(([c]) => c === code)?.[1]);

describe("dxf dimensions", () => {
  // A scene off the origin, so the DXF's coordinates differ from the scene's
  const scene: Scene = {
    bounds: bounds3FromPosAndSize(vec3(1000, 2000, 0), vec3(400, 200, 100)),
    groups: [{ pos: vec3(1000, 2000, 0), meshes: [box(vec3(400, 200, 100), black)] }],
    dimensions: {
      material: black,
      dimensions: [
        { measurementStart: vec3(800, 1900, 0), measurementEnd: vec3(1200, 1900, 0), linePosition: vec3(1000, 1800, 0), views: ["front"] },
      ],
    },
  };

  it("draws the dimension line through the measured points, where the DIMENSION entity says it is", () => {
    const all = entities(render(scene, { origin: "Center" }));
    const dimension = all.find((e) => e.at(0)?.[1] === "DIMENSION");
    expect(dimension).toBeDefined();
    const [x1, x2, y] = [value(dimension!, "13"), value(dimension!, "14"), value(dimension!, "20")];
    // The block's lines along x: the dimension line, at the entity's line position, from one measured point to the other
    const horizontal = all.filter((e) => e.at(0)?.[1] === "LINE" && Math.abs(value(e, "20") - value(e, "21")) < 1e-6);
    expect(
      horizontal.some(
        (e) =>
          Math.abs(value(e, "20") - y) < 1e-3 &&
          Math.min(value(e, "10"), value(e, "11")) <= Math.min(x1, x2) + 1e-3 &&
          Math.max(value(e, "10"), value(e, "11")) >= Math.max(x1, x2) - 1e-3
      )
    ).toBe(true);
    // Every line of the block lies within reach of the measured points and the dimension line
    const lines = all.filter((e) => e.at(0)?.[1] === "LINE");
    const xs = lines.flatMap((e) => [value(e, "10"), value(e, "11")]);
    const ys = lines.flatMap((e) => [value(e, "20"), value(e, "21")]);
    const margin = 200;
    expect(Math.min(...xs)).toBeGreaterThan(Math.min(x1, x2) - margin);
    expect(Math.max(...xs)).toBeLessThan(Math.max(x1, x2) + margin);
    expect(Math.min(...ys)).toBeGreaterThan(Math.min(y, value(dimension!, "23")) - margin);
    expect(Math.max(...ys)).toBeLessThan(Math.max(y, value(dimension!, "23")) + margin);
  });

  it("scales the dimension style by the scene's text height, so CAD programs redrawing a dimension draw its text at the height drawn", () => {
    const dxf = render(scene, { origin: "Center" });
    // 32 for a scene this small, where the dimension style was always scaled by 44
    expect(sceneTextHeight(scene.groups)).toBe(32);
    expect(/\$DIMSCALE\s*\n\s*40\s*\n\s*(\S+)/.exec(dxf)?.at(1)).toBe("32");
  });
});

/** The 3DFACEs' extents and the header's, each min and max rounded */
const extents = (dxf: string): { readonly faces: ReadonlyArray<Vec3>; readonly header: ReadonlyArray<Vec3> } => {
  const corners = entities(dxf)
    .filter((e) => e.at(0)?.[1] === "3DFACE")
    .flatMap((e) => ["0", "1", "2", "3"].map((k) => vec3(value(e, `1${k}`), value(e, `2${k}`), value(e, `3${k}`))));
  const header = (name: string): Vec3 => {
    const [x = "", y = "", z = ""] =
      new RegExp(`\\${name}\\s*\\n\\s*10\\s*\\n\\s*(\\S+)\\s*\\n\\s*20\\s*\\n\\s*(\\S+)\\s*\\n\\s*30\\s*\\n\\s*(\\S+)`).exec(dxf)?.slice(1) ?? [];
    return roundVec(vec3(Number(x), Number(y), Number(z)));
  };
  return {
    faces: [
      roundVec(vec3(Math.min(...corners.map((c) => c.x)), Math.min(...corners.map((c) => c.y)), Math.min(...corners.map((c) => c.z)))),
      roundVec(vec3(Math.max(...corners.map((c) => c.x)), Math.max(...corners.map((c) => c.y)), Math.max(...corners.map((c) => c.z)))),
    ],
    header: [header("$EXTMIN"), header("$EXTMAX")],
  };
};

describe("dxf origin", () => {
  // A scene off the origin, its bounds round its box
  const scene: Scene = {
    bounds: bounds3FromPosAndSize(vec3(1000, 2000, 300), vec3(400, 200, 100)),
    groups: [{ pos: vec3(1000, 2000, 300), meshes: [box(vec3(400, 200, 100), black)] }],
  };

  it.each(["front", "top", "right"] as const)("centers the scene's bounds seen from the %s, its extents where it's drawn", (view) => {
    const { faces: drawn, header } = extents(render(scene, { view, origin: "Center" }));
    // The box turned by the view, its sides along the axes
    const size = roundVec(vec3Sub(drawn.at(1) ?? vec3Zero, drawn.at(0) ?? vec3Zero));
    expect(drawn).toEqual([roundVec(vec3Scale(size, -0.5)), roundVec(vec3Scale(size, 0.5))]);
    expect(header).toEqual(drawn);
  });

  it.each(["front", "top", "right"] as const)("puts the bottom left front corner of the scene's bounds seen from the %s at the origin", (view) => {
    const { faces: drawn, header } = extents(render(scene, { view, origin: "BottomLeftFront" }));
    expect([drawn.at(0)?.x, drawn.at(0)?.y, drawn.at(1)?.z]).toEqual([0, 0, 0]);
    expect(header).toEqual(drawn);
  });
});

describe("dxf dimension texts", () => {
  /** Four dimensions on each side of a 200 cube, above, below, left and right of its face as the side's view sees it, each named by its text */
  const cube: Scene = {
    bounds: bounds3FromPosAndSize(vec3Zero, vec3(200, 200, 200)),
    groups: [{ pos: vec3Zero, meshes: [box(vec3(200, 200, 200), black)] }],
    dimensions: {
      material: black,
      dimensions: views.flatMap((view) => {
        const { right, up, normal } = dimensionViewBasis(view);
        const at = (r: number, u: number): Vec3 => vec3Add(vec3Scale(normal, 100), vec3Add(vec3Scale(right, r), vec3Scale(up, u)));
        return [
          { text: `${view} above`, measurementStart: at(-100, 100), measurementEnd: at(100, 100), linePosition: at(0, 180), views: [view] },
          { text: `${view} below`, measurementStart: at(-100, -100), measurementEnd: at(100, -100), linePosition: at(0, -180), views: [view] },
          { text: `${view} left`, measurementStart: at(-100, -100), measurementEnd: at(-100, 100), linePosition: at(-180, 0), views: [view] },
          { text: `${view} right`, measurementStart: at(100, -100), measurementEnd: at(100, 100), linePosition: at(180, 0), views: [view] },
        ];
      }),
    },
  };
  describe("each side", () => {
    it.each(views)("seen from the %s, read left to right over and under their lines, and up along the lines beside them", (view) => {
      const all = entities(render(cube, { view, origin: "Center" }));
      const named = (type: string, text: string): ReadonlyArray<readonly [string, string]> | undefined =>
        all.find((e) => e.at(0)?.[1] === type && e.some(([c, v]) => c === "1" && v === text));
      const dimensions = all.filter((e) => e.at(0)?.[1] === "DIMENSION");
      // The side facing the camera has its four dimensions drawn
      expect(dimensions).toHaveLength(4);
      for (const dimension of dimensions) {
        const text = dimension.find(([c]) => c === "1")?.[1] ?? "";
        const point = (x: string, y: string, z: string): Vec3 => vec3(value(dimension, x), value(dimension, y), value(dimension, z));
        const [ms, me, lp] = [point("13", "23", "33"), point("14", "24", "34"), point("10", "20", "30")];
        const along = vec3Normalize(vec3Sub(me, ms));
        const out = vec3Sub(vec3Sub(lp, ms), vec3Scale(along, vec3Dot(vec3Sub(lp, ms), along)));
        // In the drawing's plane, facing the camera
        expect([along.z, out.z, ms.z - lp.z].map((n) => Math.abs(n) < 1e-3)).toEqual([true, true, true]);
        // Left to right over or under the line, and bottom to top beside it on either side, as ISO 129's method 1
        const expected = Math.abs(out.y) >= Math.abs(out.x) ? vec3(1, 0, 0) : vec3(0, 1, 0);
        const mtext = named("MTEXT", text);
        expect({ text, drawn: mtext !== undefined }).toEqual({ text, drawn: true });
        const dir = vec3(value(mtext!, "11"), value(mtext!, "21"), value(mtext!, "31"));
        const normal = vec3(value(mtext!, "210"), value(mtext!, "220"), value(mtext!, "230"));
        expect({ text, dir: roundVec(dir), normal: roundVec(normal) }).toEqual({ text, dir: roundVec(expected), normal: vec3(0, 0, 1) });
      }
    });
  });
});

const meshEntities = (mesh: Mesh): ReadonlyArray<ReadonlyArray<readonly [string, string]>> =>
  entities(render({ bounds: bounds3Zero, groups: [group([mesh])] }, { origin: "SameAsScene" }));
const pointKey = (p: Vec3): string => [p.x, p.y, p.z].map((n) => n.toFixed(2)).join();

/** Each 3DFACE's corners, three if its last two are the same */
const faces = (mesh: Mesh): ReadonlyArray<ReadonlyArray<Vec3>> =>
  meshEntities(mesh)
    .filter((e) => e.at(0)?.[1] === "3DFACE")
    .map((e) => {
      const corners = ["0", "1", "2", "3"].map((k) => vec3(value(e, `1${k}`), value(e, `2${k}`), value(e, `3${k}`)));
      return vec3Length(vec3Sub(corners.at(2) ?? vec3Zero, corners.at(3) ?? vec3Zero)) < 1e-9 ? corners.slice(0, 3) : corners;
    });

const area = (mesh: Mesh): number =>
  faces(mesh).reduce(
    (sum, f) =>
      sum + f.slice(2).reduce((s, p, i) => s + vec3Length(vec3Cross(vec3Sub(f.at(i + 1) ?? p, f.at(0) ?? p), vec3Sub(p, f.at(0) ?? p))) / 2, 0),
    0
  );

/** Whether every edge is shared by two faces */
const closed = (mesh: Mesh): boolean => {
  const edges = faces(mesh).flatMap((f) => f.map((p, i) => [pointKey(p), pointKey(f.at((i + 1) % f.length) ?? p)].sort().join("|")));
  return edges.every((e) => edges.filter((other) => other === e).length === 2);
};

describe("dxf geometries", () => {
  const star = Array.from({ length: 10 }, (_, i) =>
    vec2((i % 2 ? 20 : 50) * Math.cos((i * Math.PI) / 5), (i % 2 ? 20 : 50) * Math.sin((i * Math.PI) / 5))
  );

  it("cuts a concave shape into triangles that cover it, whichever way its points go", () => {
    expect(area(shape(star, vec3Zero, black))).toBeCloseTo(10 * 500 * Math.sin(Math.PI / 5), 0);
    expect(area(shape([...star].reverse(), vec3Zero, black, 0, vec3(0.3, 0.8, 0.1)))).toBeCloseTo(10 * 500 * Math.sin(Math.PI / 5), 0);
  });

  it("closes a thick shape with walls, leaving out repeated points", () => {
    const l = shape(
      [vec2(0, 0), vec2(0, 100), vec2(50, 100), vec2(50, 50), vec2(50, 50), vec2(100, 50), vec2(100, 0), vec2(0, 0)],
      vec3Zero,
      black,
      10
    );
    expect(area(l)).toBeCloseTo(7500 * 2 + 400 * 10, 3);
    expect(closed(l)).toBe(true);
  });

  it("colors an entity by its material's rgb or hex color, e.g. a paint's color code", () => {
    const colors = ["rgb(244, 244, 236)", "#f4f4ec"].map((normal) => {
      const scene: Scene = {
        bounds: bounds3FromPosAndSize(vec3Zero, vec3(100, 100, 100)),
        groups: [{ pos: vec3Zero, meshes: [box(vec3(100, 100, 100), { normal })] }],
      };
      return value(entities(render(scene, { origin: "Center" })).find((e) => e[0]?.[1] === "3DFACE") ?? [], "420");
    });
    expect(colors).toEqual([0xf4f4ec, 0xf4f4ec]);
  });

  it("writes a layer's color index, and its true color unless its color mode is AciOnly", () => {
    const color = { a: 255, r: 0, g: 255, b: 255 };
    const scene: Scene = { bounds: bounds3FromPosAndSize(vec3Zero, vec3(100, 100, 100)), groups: [] };
    const layers = {
      both: { color, aciColor: 4 },
      explicit: { color, aciColor: 4, colorMode: "TrueColor" },
      index: { color, aciColor: 4, colorMode: "AciOnly" },
      indexDefault: { color, colorMode: "AciOnly" },
    } as const;
    const written = entities(render(scene, { layers: { type: "ByGroupLayer", baseLayer: { color }, layers } }))
      .filter((e) => e.at(0)?.[1] === "LAYER")
      .map((e) => [e.find(([c]) => c === "2")?.[1], e.filter(([c]) => c === "62" || c === "420").map(([c, v]) => `${c}=${v}`)]);
    expect(Object.fromEntries(written)).toEqual({
      "0": ["62=7", "420=65535"],
      both: ["62=4", "420=65535"],
      explicit: ["62=4", "420=65535"],
      index: ["62=4"],
      indexDefault: ["62=7"],
    });
  });

  it("closes spheres and tubes", () => {
    const bend = splineCurve(Array.from({ length: 7 }, (_, i) => vec3(85.8 * Math.cos((i * Math.PI) / 12), 85.8 * Math.sin((i * Math.PI) / 12), 0)));
    const s = splineCurve([vec3(0, 0, 0), vec3(50, 20, 0), vec3(100, 0, 30)]);
    for (const mesh of [sphere(30, black), tube(bend, 11.5, black), tube(circleCurve(50, 0, Math.PI * 2), 5, black), tube(s, 5, black)]) {
      expect(closed(mesh)).toBe(true);
    }
  });

  it("draws a cylinder's ends as slices showing only their part of the rim, not the seams to the center", () => {
    const ends = meshEntities(cylinder(vec3Zero, 100, 200, black)).filter((e) => e.at(0)?.[1] === "3DFACE" && value(e, "70") === 13);
    expect(ends.length).toBeGreaterThan(0);
    // From the center to the rim and along it, the only edge shown
    expect(ends.every((e) => ["0", "1", "2"].map((k) => Math.round(Math.hypot(value(e, `1${k}`), value(e, `3${k}`)))).join() === "0,100,100")).toBe(
      true
    );
    const openFaces = meshEntities(cylinder(vec3Zero, 100, 200, black, vec3Zero, true)).filter((e) => e.at(0)?.[1] === "3DFACE");
    expect(openFaces.length).toBeGreaterThan(0);
    expect(openFaces.some((e) => value(e, "70") === 13)).toBe(false);
  });

  it("leaves out a striped cylinder's end slices, its ends only their hatches within its sides' edges", () => {
    const all = meshEntities(cylinder(vec3Zero, 100, 200, striped, vec3Zero, false, [], 0, Math.PI / 2));
    expect(all.some((e) => e.at(0)?.[1] === "3DFACE" && value(e, "70") === 13)).toBe(false);
    // The curved side's and the two cut sides' faces, which outline the ends
    expect(all.filter((e) => e.at(0)?.[1] === "3DFACE")).toHaveLength(DEFAULT_CIRCLE_SIDE_COUNT + 2);
  });

  it("draws a polygon's points as triangles unless they're a quad", () => {
    expect(faces(polygon([vec3(0, 0, 0), vec3(50, 0, 0), vec3(0, 50, 0), vec3(50, 0, 0), vec3(50, 50, 0), vec3(0, 50, 0)], black))).toHaveLength(2);
    expect(faces(polygon([vec3(0, 0, 0), vec3(50, 0, 0), vec3(50, 50, 0), vec3(0, 50, 0)], black)).map((f) => f.length)).toEqual([4]);
  });

  it("draws lines and text", () => {
    expect(meshEntities(line(vec3(0, 0, 0), vec3(100, 0, 0), 1, black)).filter((e) => e.at(0)?.[1] === "LINE")).toHaveLength(1);
    const mtext = meshEntities(text(vec3(10, 20, 0), "Hello", 20, black)).find((e) => e.at(0)?.[1] === "MTEXT");
    expect([mtext?.find(([c]) => c === "1")?.[1], value(mtext ?? [], "10"), value(mtext ?? [], "20")]).toEqual(["Hello", 10, 20]);
  });
});

/** Each HATCH's plane, its boundary's points in the scene's coordinates with their bulges, and its stripes' direction, offset and base point there */
const hatches = (
  mesh: Mesh
): ReadonlyArray<{
  readonly normal: Vec3;
  readonly points: ReadonlyArray<{ readonly pos: Vec3; readonly bulge: number }>;
  readonly arcMids: ReadonlyArray<Vec3>;
  readonly stripe: Vec3;
  readonly offset: Vec3;
  readonly base: Vec3;
}> =>
  meshEntities(mesh)
    .filter((e) => e.at(0)?.[1] === "HATCH")
    .map((e) => {
      const normal = vec3(value(e, "210"), value(e, "220"), value(e, "230"));
      const { xAxis, yAxis } = dxfOCSXYAxis(normal);
      const world = (x: number, y: number): Vec3 => vec3Add(vec3Scale(normal, value(e, "30")), vec3Add(vec3Scale(xAxis, x), vec3Scale(yAxis, y)));
      const start = e.findIndex(([c]) => c === "93") + 1;
      const ocs = Array.from({ length: value(e, "93") }, (_, i) => e.slice(start + i * 3, start + i * 3 + 3).map(([, v]) => Number(v)));
      // Where each arc is furthest from its chord, to the right of the way it goes for a positive bulge
      const arcMids = ocs.flatMap(([x = 0, y = 0, bulge = 0], i) => {
        const [nx = 0, ny = 0] = ocs.at((i + 1) % ocs.length) ?? [];
        return bulge === 0 ? [] : [world((x + nx) / 2 + ((ny - y) * bulge) / 2, (y + ny) / 2 - ((nx - x) * bulge) / 2)];
      });
      const angle = (value(e, "53") * Math.PI) / 180;
      return {
        normal,
        points: ocs.map(([x = 0, y = 0, bulge = 0]) => ({ pos: world(x, y), bulge })),
        arcMids,
        stripe: vec3Add(vec3Scale(xAxis, Math.cos(angle)), vec3Scale(yAxis, Math.sin(angle))),
        offset: vec3Add(vec3Scale(xAxis, value(e, "45")), vec3Scale(yAxis, value(e, "46"))),
        base: world(value(e, "43"), value(e, "44")),
      };
    });

/** How many stripes from the hatch's base point `p` is, a whole number on one */
const stripePhase = (h: ReturnType<typeof hatches>[number], p: Vec3): number => vec3Dot(vec3Sub(p, h.base), h.offset) / vec3Dot(h.offset, h.offset);

describe("dxf stripes", () => {
  it("hatches each face of a striped box in its plane, and nothing of another material", () => {
    const [size, pos, rot] = [vec3(200, 100, 50), vec3(10, 20, 30), vec3(0.3, 0.5, 0.2)];
    const corners = [-1, 1].flatMap((x) =>
      [-1, 1].flatMap((y) => [-1, 1].map((z) => vec3TransRot(vec3((x * size.x) / 2, (y * size.y) / 2, (z * size.z) / 2), pos, rot)))
    );
    const all = hatches(box(size, striped, pos, rot));
    expect(all.map((h) => h.points.length)).toEqual([4, 4, 4, 4, 4, 4]);
    expect(all.every((h) => h.points.every((p) => p.bulge === 0 && corners.some((c) => vec3Length(vec3Sub(c, p.pos)) < 1e-2)))).toBe(true);
    expect(hatches(box(size, black, pos, rot))).toHaveLength(0);
  });

  it("hatches a quarter cylinder's pie slice ends, their arcs through its rim, its cut sides and its curved side's facets", () => {
    const all = hatches(cylinder(vec3Zero, 100, 200, striped, vec3Zero, false, [], 0, Math.PI / 2));
    const quarter = Math.tan(Math.PI / 8);
    expect(all.map((h) => h.points.map((p) => Math.round(p.bulge * 1000) / 1000))).toEqual([
      [0, Math.round(quarter * 1000) / 1000, 0],
      [0, -Math.round(quarter * 1000) / 1000, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      ...Array.from({ length: DEFAULT_CIRCLE_SIDE_COUNT }, () => [0, 0, 0, 0]),
    ]);
    const rim = 100 * Math.SQRT1_2;
    expect(all.flatMap((h) => h.arcMids).map(roundVec)).toEqual([
      vec3(Math.round(rim), 100, Math.round(rim)),
      vec3(Math.round(rim), -100, Math.round(rim)),
    ]);
  });

  it("hatches a whole cylinder's round ends with two half circles, and an open one's not at all", () => {
    const all = hatches(cylinder(vec3Zero, 100, 200, striped, vec3Zero, false, [], 0, Math.PI * 2));
    expect(all.slice(0, 2).map((h) => h.points.map((p) => p.bulge))).toEqual([
      [1, 1],
      [-1, -1],
    ]);
    expect(all.flatMap((h) => h.arcMids).every((m) => Math.abs(Math.hypot(m.x, m.z) - 100) < 1e-2)).toBe(true);
    const open = hatches(cylinder(vec3Zero, 100, 200, striped, vec3Zero, true, [], 0, Math.PI * 2));
    expect([open.length, open.some((h) => h.arcMids.length > 0)]).toEqual([DEFAULT_CIRCLE_SIDE_COUNT, false]);
  });

  it("turns a hatch facing exactly along z a millionth, as eDrawings' 3D view leaves those out, its boundary where the face is", () => {
    const size = vec3(200, 100, 50);
    const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => vec3((x * size.x) / 2, (y * size.y) / 2, (z * size.z) / 2))));
    const ends = hatches(box(size, striped, vec3Zero, vec3Zero)).filter((h) => Math.abs(h.normal.z) > 0.99);
    expect(ends.map((h) => [h.normal.x, h.normal.y, Math.sign(h.normal.z)])).toEqual([
      [0, 0.000001, 1],
      [0, 0.000001, -1],
    ]);
    expect(ends.every((h) => h.points.every((p) => corners.some((c) => vec3Length(vec3Sub(c, p.pos)) < 1e-2)))).toBe(true);
  });

  it("turns the stripes alike on every solid whichever way it's turned, a cylinder's end as a box's top", () => {
    const size = vec3(200, 100, 50);
    const plain = hatches(box(size, striped, vec3Zero, vec3Zero));
    const turned = hatches(box(size, striped, vec3Zero, vec3(0, Math.PI / 2, 0)));
    const quarter = hatches(cylinder(vec3Zero, 100, 200, striped, vec3(0, Math.PI / 3, 0), false, [], 0, Math.PI / 2));
    // The stripe of the face of each solid facing the same way in the scene, parallel to the plain box's
    const parallel = (others: typeof plain): ReadonlyArray<boolean> =>
      others.flatMap((h) => {
        const same = plain.find((p) => vec3Length(vec3Sub(p.normal, h.normal)) < 1e-3);
        return same ? [vec3Length(vec3Cross(same.stripe, h.stripe)) < 1e-3] : [];
      });
    expect(parallel(turned)).toEqual([true, true, true, true, true, true]);
    expect(parallel(quarter)).toEqual([true, true]);
  });

  it("hatches a cylinder's curved side's facets as it's unrolled, their stripes meeting at their edges", () => {
    const facets = hatches(cylinder(vec3Zero, 100, 200, striped, vec3Zero, false, [], 0, Math.PI * 2)).filter((h) => Math.abs(h.normal.y) < 0.5);
    expect(facets).toHaveLength(DEFAULT_CIRCLE_SIDE_COUNT);
    // The edge a facet shares with the next, its second and third corners, at the same stripe phase in both
    const mismatch = facets.slice(0, -1).flatMap((h, i) =>
      [h.points.at(1)?.pos ?? vec3Zero, h.points.at(2)?.pos ?? vec3Zero].map((p) => {
        const d = stripePhase(h, p) - stripePhase(facets.at(i + 1) ?? h, p);
        return Math.abs(d - Math.round(d));
      })
    );
    expect(Math.max(...mismatch)).toBeLessThan(1e-3);
    // The stripes slant, as they're turned on the unrolled side, not only along the rim or up
    expect(Math.abs(vec3Dot(facets.at(0)?.stripe ?? vec3Zero, vec3(0, 1, 0)))).toBeCloseTo(Math.SQRT1_2, 2);
  });

  it("hatches a striped plane leaving out its holes, a shape's sides and walls, and a polygon's quad or triangles", () => {
    const holed = meshEntities(
      plane(vec3Zero, vec2(200, 100), striped, vec3Zero, [roundHole(vec2(-50, 0), 20), squareHole(vec2(50, 0), vec2(30, 30))])
    );
    // Its outline and its two holes' paths, a round hole two half circles
    expect(
      holed
        .filter((e) => e.at(0)?.[1] === "HATCH")
        .map((e) => [
          value(e, "91"),
          e
            .filter(([c]) => c === "92")
            .map(([, v]) => v)
            .join(),
        ])
    ).toEqual([[3, "3,2,2"]]);
    const square = [vec2(0, 0), vec2(100, 0), vec2(100, 100), vec2(0, 100)];
    expect(hatches(shape(square, vec3Zero, striped, 10)).map((h) => roundVec(h.normal))).toEqual([
      vec3(0, 0, 1),
      vec3(0, 0, -1),
      vec3(0, -1, 0),
      vec3(1, 0, 0),
      vec3(0, 1, 0),
      vec3(-1, 0, 0),
    ]);
    expect(hatches(shape(square, vec3Zero, striped))).toHaveLength(1);
    const [a, b, c, d] = [vec3(0, 0, 0), vec3(100, 0, 0), vec3(100, 100, 0), vec3(0, 100, 0)];
    expect(hatches(polygon([a, b, c, d], striped)).map((h) => h.points.length)).toEqual([4]);
    expect(hatches(polygon([a, b, c, c, d, a], striped)).map((h) => h.points.length)).toEqual([3, 3]);
    expect(hatches(plane(vec3Zero, vec2(200, 100), black))).toHaveLength(0);
  });

  it("turns the stripes by their angle from right towards up as the front, right or top view sees each face, opposite faces alike", () => {
    for (const h of hatches(box(vec3(200, 100, 50), striped))) {
      const { right, up } = dimensionViewBasis(Math.abs(h.normal.z) > 0.999 ? "front" : Math.abs(h.normal.x) > 0.999 ? "right" : "top");
      const expected = vec3Add(vec3Scale(right, Math.cos(stripes.angle)), vec3Scale(up, Math.sin(stripes.angle)));
      expect({ normal: roundVec(h.normal), parallel: Math.abs(vec3Length(vec3Cross(h.stripe, expected))) < 1e-3 }).toEqual({
        normal: roundVec(h.normal),
        parallel: true,
      });
      expect([vec3Length(h.offset), Math.abs(vec3Dot(h.offset, h.stripe))].map((n) => Math.round(n * 100) / 100)).toEqual([stripes.spacing, 0]);
    }
  });
});

const roundVec = (v: Vec3): Vec3 => vec3(Math.round(v.x) + 0, Math.round(v.y) + 0, Math.round(v.z) + 0);

/** The right, up and normal of a view, as the dimensions drawn for it see it */
function dimensionViewBasis(view: View): { readonly right: Vec3; readonly up: Vec3; readonly normal: Vec3 } {
  switch (view) {
    case "front":
      return { right: vec3(1, 0, 0), up: vec3(0, 1, 0), normal: vec3(0, 0, 1) };
    case "back":
      return { right: vec3(-1, 0, 0), up: vec3(0, 1, 0), normal: vec3(0, 0, -1) };
    case "left":
      return { right: vec3(0, 0, 1), up: vec3(0, 1, 0), normal: vec3(-1, 0, 0) };
    case "right":
      return { right: vec3(0, 0, -1), up: vec3(0, 1, 0), normal: vec3(1, 0, 0) };
    case "top":
      return { right: vec3(1, 0, 0), up: vec3(0, 0, -1), normal: vec3(0, 1, 0) };
    case "bottom":
      return { right: vec3(1, 0, 0), up: vec3(0, 0, 1), normal: vec3(0, -1, 0) };
    default:
      return exhaustiveCheck(view);
  }
}
