import { Color, Vector4 } from "three";
import { assert, describe, expect, it } from "vitest";
import type { Material, Mesh } from "../../../abstract-3d.js";
import { box, cylinder, image, line, plane, sphere, text, vec2, vec3, vec3Zero } from "../../../abstract-3d.js";
import { shade } from "../../../utils.js";
import type { Item, Style, Target } from "../compile/compile.js";
import type { MaterialClass, PaintState } from "./appearance.js";
import { getHighlight, getItemColor, getMaterialClass, getTargetStates, HOVERED, SELECTED } from "./appearance.js";

const red = "rgb(255, 0, 0)";
const select = "rgb(14,82,184)";
const item = (mesh: Mesh, style: Style = "group", role: Item["role"] = "solid"): Item => ({
  mesh,
  role,
  style,
  matrix: undefined!,
  target: 0,
  data: undefined,
  animation: undefined,
});
const solid = (material: Material, style: Style = "group"): Item => item(box(vec3(1, 1, 1), material), style);
const symbol = item(image(vec3(1, 1, 0), { normal: "rgb(255, 255, 255)" }, { type: "Url", url: "symbol.png" }), "group", "image");
const group: Target = { kind: "group", id: "fan", root: 0, rootData: undefined };
const relation: Target = { kind: "relation", relation: { id: "r", pos: vec3Zero } };
const idle: PaintState = { relationsActive: false, dimensionsClickable: true };
const round = (v: number): number => Math.round(v * 1e4) / 1e4;
const rgba = (color: string, alpha = 1): ReadonlyArray<number> => [...new Color(color).toArray(), alpha].map(round);
const classify = (i: Item, target: Target, state: Partial<PaintState> = {}): MaterialClass => {
  const [targetState] = getTargetStates([target], [i], { ...idle, ...state });
  assert(targetState);
  return getMaterialClass(i, targetState);
};
const paint = (i: Item, target: Target, partial: Partial<PaintState> = {}): ReadonlyArray<number> => {
  const state = { ...idle, ...partial };
  const [targetState] = getTargetStates([target], [i], state);
  assert(targetState);
  return getItemColor(i, targetState, getHighlight(target, 0, state), new Vector4())
    .toArray()
    .map(round);
};

describe("getMaterialClass", () => {
  it("lights solids, with the material's metalness, roughness and side", () => {
    expect(classify(solid({ normal: red, metalness: 0.3, roughness: 0.7 }), group)).toEqual({
      lit: true,
      metalness: 0.3,
      roughness: 0.7,
      side: "double",
      transparent: false,
      castShadow: true,
    });
    expect(classify(solid({ normal: red, backfaceCulling: true }), group)).toMatchObject({ side: "front", metalness: 0, roughness: 1 });
  });

  it("casts shadows from opaque solids unless their material turns it off, e.g. for symbols", () => {
    expect(classify(solid({ normal: red, castShadow: false }), group).castShadow).toBe(false);
    expect(classify(solid({ normal: red, opacity: 0.5 }), group).castShadow).toBe(false);
    expect(classify(solid({ normal: red }), group, { relationsActive: true }).castShadow).toBe(false);
    expect(classify(solid({ normal: red }, "relation"), relation, { relationsActive: true }).castShadow).toBe(false);
  });

  it("gives solids of a type its finish, in one class whatever their color, their own metalness and roughness over it, unless an error replaces it", () => {
    const painted = classify(solid({ normal: red, type: "painted" }), group);
    expect(painted).toMatchObject({ lit: true, type: "painted", metalness: undefined, roughness: undefined });
    expect(classify(solid({ normal: "rgb(0,0,255)", type: "painted" }), group)).toEqual(painted);
    expect(classify(solid({ normal: red, type: "painted", metalness: 0.9 }), group)).toMatchObject({
      type: "painted",
      metalness: 0.9,
      roughness: undefined,
    });
    expect(classify(solid({ normal: red, type: "painted" }), group, { activeComponents: { fan: "Error" } }).type).toBeUndefined();
    expect(classify(solid({ normal: red, type: "painted" }), group, { activeComponents: { fan: "Accept" } }).type).toBe("painted");
  });

  it("ignores a type that isn't a material type, e.g. a number from a database", () => {
    const fromDatabase = { normal: red, metalness: 0.3, roughness: 0.7, type: 2 } as unknown as Material;
    expect(classify(solid(fromDatabase), group)).toMatchObject({ metalness: 0.3, roughness: 0.7 });
    expect(classify(solid(fromDatabase), group).type).toBeUndefined();
  });

  it("makes glass see-through unless its material has an opacity", () => {
    expect(classify(solid({ normal: red, type: "glass" }), group).transparent).toBe(true);
    expect(paint(solid({ normal: red, type: "glass" }), group)).toEqual(rgba(red, 0.25));
    expect(classify(solid({ normal: red, type: "glass", opacity: 1 }), group).transparent).toBe(false);
  });

  it("makes translucent materials and disabled groups transparent", () => {
    expect(classify(solid({ normal: red, opacity: 0.5 }), group)).toMatchObject({ transparent: true, nearestOnly: true });
    expect(classify(solid({ normal: red, opacity: 0 }), group).nearestOnly).toBeUndefined();
    expect(classify(solid({ normal: red }), group, { relationsActive: true }).transparent).toBe(true);
    expect(classify(solid({ normal: red }), group, { relationsActive: true }).nearestOnly).toBeUndefined();
    expect(classify(solid({ normal: red }), group, { relationsActive: true, activeComponents: { fan: "Accept" } }).transparent).toBe(false);
  });

  it("draws disabled groups unlit, in one class whatever their finish", () => {
    const disabled = classify(solid({ normal: red, type: "painted" }), group, { relationsActive: true });
    expect(disabled).toMatchObject({ lit: false, side: "double", transparent: true });
    expect(classify(solid({ normal: red, type: "galvanized", metalness: 0.9 }), group, { relationsActive: true })).toEqual(disabled);
  });

  it("gives a stripes material's box or cylinder its type's class, see-through, but not while disabled, which fades it, nor a sphere, drawn plain", () => {
    const orange = { normal: "rgb(255, 150, 0)", opacity: 0.2, type: "stripes" } as const;
    const striped = item(box(vec3(1, 1, 1), orange));
    expect(classify(striped, group)).toMatchObject({ type: "stripes", lit: true, transparent: true, nearestOnly: true });
    expect(classify(item(cylinder(vec3Zero, 1, 1, orange, vec3Zero, false, [], 0, Math.PI / 2)), group).type).toBe("stripes");
    // Another geometry plain
    expect(classify(item(sphere(1, orange)), group)).toMatchObject({ lit: true, transparent: true });
    expect(classify(item(sphere(1, orange)), group).type).toBeUndefined();
    expect(classify(striped, group, { relationsActive: true }).type).toBeUndefined();
    expect(classify(item(plane(vec3Zero, vec2(1, 1), orange)), group).type).toBe("stripes");
  });

  it("uses the material state's metalness and roughness", () => {
    expect(classify(solid({ normal: red }), group, { activeComponents: { fan: "Error" } })).toMatchObject({ metalness: 0.5, roughness: 0.5 });
  });

  it("fills groups without symbols in an error or warning, and frames the symbols of groups with them instead, keeping their solids' finish", () => {
    const fan = solid({ normal: red, type: "painted" });
    expect(getTargetStates([group], [fan], { ...idle, activeComponents: { fan: "Error" } })).toEqual([{ materialState: "Error", disabled: false }]);
    expect(getTargetStates([group], [fan, symbol], { ...idle, activeComponents: { fan: "Error" } })).toEqual([
      { symbolState: "Error", disabled: false },
    ]);
    expect(getTargetStates([group], [fan, symbol], { ...idle, activeComponents: { fan: "Warning" } })).toEqual([
      { symbolState: "Warning", disabled: false },
    ]);
    const [framed] = getTargetStates([group], [fan, symbol], { ...idle, activeComponents: { fan: "Error" } });
    assert(framed);
    expect(getMaterialClass(fan, framed).type).toBe("painted");
    expect(getItemColor(fan, framed, 0, new Vector4()).toArray().map(round)).toEqual(rgba(red));
  });

  it("marks groups that are accepted, symbols or not, to be boxed instead of filled", () => {
    expect(getTargetStates([group], [symbol], { ...idle, activeComponents: { fan: "Accept" } })).toEqual([{ accepted: true, disabled: false }]);
    expect(getTargetStates([group], [solid({ normal: red })], { ...idle, activeComponents: { fan: "Accept" } })).toEqual([
      { accepted: true, disabled: false },
    ]);
  });

  it("disables the groups whose type isn't visible, those without a type too, and keeps their material state", () => {
    const fan = solid({ normal: red });
    const cable: Target = { ...group, id: "cable", type: "Cable" };
    const fanGroup: Target = { ...group, type: "Fan" };
    const states = getTargetStates([cable, fanGroup, group], [fan], { ...idle, visibleTypes: ["Cable"], activeComponents: { fan: "Error" } });
    expect(states.map((s) => s.disabled)).toEqual([false, true, true]);
    expect(states[1]).toEqual({ materialState: "Error", disabled: true });
    expect(getTargetStates([fanGroup], [fan], idle)).toEqual([{ disabled: false }]);
  });

  it("draws relations unlit on both sides, see-through but hiding their outlines, drawn after them, which show only around them", () => {
    expect(classify(solid({ normal: red }, "relation"), relation)).toMatchObject({ lit: false, side: "double", transparent: true, depthWrite: true });
    expect(classify(solid({ normal: red }, "outline"), relation)).toMatchObject({ lit: false, side: "back", transparent: true, last: true });
  });

  it("outlines relations in black, also while hovered", () => {
    expect(paint(solid({ normal: red }, "outline"), relation)).toEqual(rgba("rgb(0, 0, 0)"));
    expect(paint(solid({ normal: red }, "outline"), relation, { hoveredTarget: 0 })).toEqual(rgba("rgb(0, 0, 0)"));
  });
});

describe("getHighlight", () => {
  it("combines hover by the pointer or by id with selection", () => {
    expect(getHighlight(group, 0, idle)).toBe(0);
    expect(getHighlight(group, 0, { ...idle, hoveredTarget: 1 })).toBe(0);
    expect(getHighlight(group, 0, { ...idle, hoveredTarget: 0, selectedIds: { fan: true } })).toBe(HOVERED + SELECTED);
    expect(getHighlight(group, 0, { ...idle, hoveredIds: new Set(["fan"]) })).toBe(HOVERED);
  });
});

describe("getItemColor", () => {
  it("is the material's color and opacity", () => {
    expect(paint(solid({ normal: red, opacity: 0.5 }), group)).toEqual(rgba(red, 0.5));
  });

  it("darkens hovered groups, by the pointer or by id", () => {
    expect(paint(solid({ normal: red }), group, { hoveredTarget: 0 })).toEqual(rgba(shade(-0.4, red)!));
    expect(paint(solid({ normal: red }), group, { hoveredIds: new Set(["fan"]) })).toEqual(rgba(shade(-0.4, red)!));
    expect(paint(solid({ normal: red }), group, { selectedIds: { fan: true }, hoveredTarget: 0 })).toEqual(rgba(shade(-0.4, red)!));
  });

  it("ignores hover by id for groups without an id", () => {
    expect(paint(solid({ normal: red }), { ...group, id: "" }, { hoveredIds: new Set([""]) })).toEqual(rgba(red));
  });

  it("colors groups by their error or warning, keeps accepted ones' colors, as they're boxed instead, and fades disabled ones", () => {
    expect(paint(solid({ normal: red }), group, { activeComponents: { fan: "Error" } })).toEqual(rgba("#ab0e0e"));
    expect(paint(solid({ normal: red }), group, { activeComponents: { fan: "Accept" } })).toEqual(rgba(red));
    const accepting = { relationsActive: true, activeComponents: { fan: "Accept" } } as const;
    expect(paint(symbol, group, accepting)).not.toEqual(rgba("rgb(255, 255, 255)"));
    expect(paint(symbol, group, { ...accepting, selectedIds: { fan: true } })).toEqual(paint(symbol, group, accepting));
    expect(paint(symbol, group, { ...accepting, hoveredTarget: 0 })).not.toEqual(paint(symbol, group, accepting));
    expect(paint(solid({ normal: red, opacity: 0.8 }), group, { relationsActive: true })).toEqual(rgba(red, 0.1));
  });

  it("keeps disabled groups' symbols, as they tell what each is", () => {
    expect(paint(symbol, group, { relationsActive: true })).toEqual(rgba("rgb(255, 255, 255)"));
    expect(paint(symbol, group, { relationsActive: true, activeComponents: { fan: "Error" } })).toEqual(rgba("rgb(255, 255, 255)"));
  });

  it("keeps the colors of selected groups, as they're boxed instead", () => {
    expect(paint(solid({ normal: red }), group, { selectedIds: { fan: true } })).toEqual(rgba(red));
    expect(paint(item(text(vec3Zero, "A", 1, { normal: red }), "group", "text"), group, { selectedIds: { fan: true } })).toEqual(rgba(red));
    expect(paint(solid({ normal: red }), group, { selectedIds: { fan: true }, activeComponents: { fan: "Error" } })).toEqual(rgba("#ab0e0e"));
  });

  it("keeps lines in their material's color", () => {
    expect(paint(item(line(vec3Zero, vec3(1, 0, 0), 1, { normal: red }), "group", "line"), group, { selectedIds: { fan: true } })).toEqual(rgba(red));
  });

  it("highlights clickable dimensions when hovered or selected", () => {
    const dimension: Target = { kind: "dimension", id: "fan" };
    const d = solid({ normal: red }, "dimension");
    expect(paint(d, dimension, { hoveredTarget: 0 })).toEqual(rgba(select));
    expect(paint(d, dimension, { selectedIds: { fan: true } })).toEqual(rgba(select));
    expect(paint(d, dimension, { selectedIds: { fan: true }, dimensionsClickable: false })).toEqual(rgba(red));
    expect(paint(d, dimension, { selectedIds: { fan: true }, relationsActive: true })).toEqual(rgba(red));
  });

  it("draws relations in the theme green, see-through, darker and solid while hovered", () => {
    expect(paint(solid({ normal: red }, "relation"), relation)).toEqual(rgba("#188a72", 0.7));
    expect(paint(solid({ normal: red }, "relation"), relation, { hoveredTarget: 0 })).toEqual(rgba(shade(-0.4, "#188a72")!));
  });
});
