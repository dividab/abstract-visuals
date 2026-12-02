import {
  Box3,
  type BufferGeometry,
  Group,
  type Intersection,
  Matrix4,
  type Mesh,
  type MeshBasicMaterial,
  type Object3D,
  type Texture,
  Vector3,
  Vector4,
} from "three";
import type { Bounds3 } from "../../../abstract-3d.js";
import type { PaintState, StructureState, TargetState } from "../appearance/appearance.js";
import { getHighlight, getItemColor, getMaterialClass, getTargetStates, hotspotColor, SELECTED, selectColor } from "../appearance/appearance.js";
import type { CompiledScene, Target } from "../compile/compile.js";
import { getItemMatrix, transform } from "../compile/compile.js";
import { createSolidGeometry, getSolidShape, keepGeometries } from "../geometry/geometry.js";
import type { HotspotBox, Hotspots } from "../hotspots/hotspots.js";
import { createHotspots, disposeHotspots, getHotspotItem, paintHotspots } from "../hotspots/hotspots.js";
import type { Selection, SelectionBox } from "../selection/selection.js";
import { createSelection, disposeSelection, setSelection } from "../selection/selection.js";
import type { GlyphAtlas } from "../text/text.js";
import type { TextureCache } from "./materials.js";
import {
  createClassMaterial,
  createDepthMaterial,
  createImageMaterial,
  getImageUrl,
  loadSymbolStateTexture,
  loadTexture,
  symbolStatePadding,
} from "./materials.js";
import type { Part } from "./parts.js";
import {
  addSlotBounds,
  createImagePart,
  createLinePart,
  createSolidPart,
  createTextPart,
  cullLines,
  disposePart,
  flushPart,
  getHitSlot,
  getSlotBox,
  paintSlot,
  placeSlot,
} from "./parts.js";

/** Compiled items → parts, with a slot per item, and painting, animating, culling, picking and disposing them */

export type BuildOptions = {
  readonly structure: StructureState;
  readonly activeRelations?: ReadonlyArray<string>;
  /** Geometries by shape key, shared between builds */
  readonly geometries: Map<string, BufferGeometry>;
  readonly atlas: GlyphAtlas;
  /** Without it images aren't shown */
  readonly textures?: TextureCache;
  readonly useAlphaTest?: boolean;
  readonly onTextureLoaded?: () => void;
  /** Lit by the studio, whose reflections metals show; true by default */
  readonly studio?: boolean;
};

export type BuiltScene = {
  readonly compiled: CompiledScene;
  readonly targetStates: ReadonlyArray<TargetState>;
  readonly root: Group;
  /** Holds the dimensions, shown or hidden by its `visible` */
  readonly dimensions: Group;
  readonly parts: ReadonlyArray<Part>;
  /** Each compiled item's part and slot, -1 for items not built */
  readonly partOfItem: Int32Array;
  readonly slotOfItem: Int32Array;
  readonly itemsOfPart: ReadonlyArray<ReadonlyArray<number>>;
  readonly itemsOfTarget: ReadonlyArray<ReadonlyArray<number>>;
  readonly animatedItems: ReadonlyArray<number>;
  /** Each target's painted highlight, -1 before the first paint */
  readonly highlights: Int8Array;
  /** The edges of the selected groups' boxes, but the accepted ones' */
  readonly selection: Selection;
  /** The edges of the accepted groups' boxes, in green */
  readonly accepted: Selection;
  /** The active relations' insertion symbols */
  readonly hotspots: Hotspots;
  /** Each group target's boxes, once it's been selected or accepted */
  readonly boxes: Array<ReadonlyArray<SelectionBox> | undefined>;
  readonly partOfObject: ReadonlyMap<Object3D, number>;
  /** The target of each accepted group's box, picked as the group, so a drag snaps and drops anywhere on it */
  readonly targetOfVolume: Map<Object3D, number>;
  readonly state: { disposed: boolean };
};

export function buildScene(compiled: CompiledScene, options: BuildOptions): BuiltScene {
  const targetStates = getTargetStates(compiled.targets, compiled.items, options.structure);
  const active = new Set(options.activeRelations);
  const groups = new Map<string, Array<number>>();
  const itemsOfTarget = compiled.targets.map((): Array<number> => []);
  const animatedItems: Array<number> = [];
  compiled.items.forEach((item, i) => {
    const target = compiled.targets[item.target]!;
    if (target.kind === "relation" && !active.has(target.relation.id)) {
      return;
    }
    // Items of the same part key are drawn by one part
    const g = item.mesh.geometry;
    const container = item.style === "dimension" ? "dimension" : "scene";
    const key =
      item.role === "solid"
        ? `${container} solid ${JSON.stringify(getMaterialClass(item, targetStates[item.target]!))}`
        : item.role === "line"
          ? `${container} line ${g.type === "Line" || g.type === "CulledLine" ? g.thickness : 0}`
          : item.role === "text"
            ? `${container} text`
            : `image ${i}`;
    const group = groups.get(key);
    if (group) {
      group.push(i);
    } else {
      groups.set(key, [i]);
    }
    itemsOfTarget[item.target]!.push(i);
    if (item.animation !== undefined) {
      animatedItems.push(i);
    }
  });

  const [root, dimensions, selection, accepted] = [new Group(), new Group(), createSelection(selectColor), createSelection(hotspotColor)];
  root.add(dimensions, selection.object, accepted.object);
  const usedShapes = new Set<string>();
  const itemsOfPart = [...groups.values()];
  const partOfItem = new Int32Array(compiled.items.length).fill(-1);
  const slotOfItem = new Int32Array(compiled.items.length).fill(-1);
  const state = { disposed: false };
  const parts = itemsOfPart.map((indices, p) => {
    indices.forEach((i, slot) => {
      partOfItem[i] = p;
      slotOfItem[i] = slot;
    });
    const part = createPart(compiled, indices, targetStates, options, usedShapes, state);
    (compiled.items[indices[0]!]!.style === "dimension" ? dimensions : root).add(part.object);
    return part;
  });
  keepGeometries(options.geometries, usedShapes);
  const hotspotBoxes: Array<HotspotBox> = [];
  compiled.items.forEach((item, i) => {
    if (partOfItem[i]! >= 0) {
      const part = parts[partOfItem[i]!]!;
      placeSlot(part, slotOfItem[i]!, getItemMatrix(compiled, item, 0, world));
      const box = item.style === "relation" ? getSlotBox(part, slotOfItem[i]!) : undefined;
      if (box) {
        hotspotBoxes.push({ ...box, target: item.target, item: i });
      }
    }
  });
  const hotspots = createHotspots(hotspotBoxes, hotspotSymbolSize * compiled.textHeight);
  root.add(hotspots.object);

  const built: BuiltScene = {
    compiled,
    targetStates,
    root,
    dimensions,
    parts,
    partOfItem,
    slotOfItem,
    itemsOfPart,
    itemsOfTarget,
    animatedItems,
    highlights: new Int8Array(compiled.targets.length).fill(-1),
    selection,
    accepted,
    hotspots,
    boxes: [],
    partOfObject: new Map(parts.map((part, p) => [part.object, p])),
    targetOfVolume: new Map(),
    state,
  };
  // Its state is the build's, so boxed once
  const acceptedBoxes = compiled.targets.flatMap((target, t) =>
    target.kind === "group" && targetStates[t]!.accepted ? getGroupBoxes(built, t, target).map((box) => ({ box, t })) : []
  );
  setSelection(
    accepted,
    acceptedBoxes.map(({ box }) => box)
  );
  acceptedBoxes.forEach(({ t }, i) => built.targetOfVolume.set(accepted.volumes.children[i]!, t));
  paintScene(built, { ...options.structure, dimensionsClickable: false });
  parts.forEach((part) => flushPart(part, true));
  return built;
}

/** Repaints the targets whose highlight changed, boxes the selected groups and colors the hotspots */
export function paintScene(built: BuiltScene, state: PaintState): void {
  const { compiled, parts, highlights } = built;
  const touched = new Set<Part>();
  let selectionChanged = false;
  let hotspotsChanged = false;
  for (let t = 0; t < compiled.targets.length; t++) {
    const target = compiled.targets[t]!;
    const highlight = getHighlight(target, t, state);
    if (highlight !== highlights[t]) {
      selectionChanged ||= target.kind === "group" && highlight >= SELECTED !== highlights[t]! >= SELECTED;
      hotspotsChanged ||= target.kind === "relation";
      highlights[t] = highlight;
      built.itemsOfTarget[t]!.forEach((i) => {
        const part = parts[built.partOfItem[i]!]!;
        paintSlot(part, built.slotOfItem[i]!, getItemColor(compiled.items[i]!, built.targetStates[t]!, highlight, color));
        touched.add(part);
      });
    }
  }
  touched.forEach((part) => flushPart(part, false));
  if (hotspotsChanged) {
    paintHotspots(built.hotspots, highlights);
  }
  if (selectionChanged) {
    // An accepted group's green box instead, as both would draw on the same edges
    setSelection(
      built.selection,
      compiled.targets.flatMap((target, t) =>
        target.kind === "group" && highlights[t]! >= SELECTED && !built.targetStates[t]!.accepted ? getGroupBoxes(built, t, target) : []
      )
    );
  }
}

/** The world box round the group's boxes, e.g. to snap a dragged group's middle to an accepted one's */
export function getGroupBox(built: BuiltScene, t: number): Box3 {
  const target = built.compiled.targets[t];
  const box = new Box3();
  if (target?.kind === "group") {
    getGroupBoxes(built, t, target).forEach(({ bounds, matrix }) => box.union(scratchBox.copy(bounds).applyMatrix4(matrix)));
  }
  return box;
}

/** The group's boxes, but empty ones, made once: one round it, or with its selection `solids` one round each of its solids */
function getGroupBoxes(built: BuiltScene, t: number, target: Extract<Target, { readonly kind: "group" }>): ReadonlyArray<SelectionBox> {
  const boxes =
    built.boxes[t] ??
    (target.selection === "solids"
      ? built.itemsOfTarget[t]!.flatMap((i) => getSlotBox(built.parts[built.partOfItem[i]!]!, built.slotOfItem[i]!) ?? [])
      : [getTargetBox(built, t, target)]
    ).filter((box) => !box.bounds.isEmpty());
  built.boxes[t] = boxes;
  return boxes;
}

/** The top-level group's own bounds in the scene's axes, else its solids', not its symbols, texts or lines, in its own axes */
function getTargetBox(
  built: BuiltScene,
  t: number,
  { root, bounds: own }: { readonly root: number; readonly bounds?: Bounds3 | undefined }
): SelectionBox {
  // Its own bounds in the scene's axes, which its position is in
  if (own) {
    const bounds = new Box3(new Vector3(own.min.x, own.min.y, own.min.z), new Vector3(own.max.x, own.max.y, own.max.z));
    return { bounds, matrix: built.compiled.matrix };
  }
  const matrix = built.compiled.roots[root]!;
  const inverse = new Matrix4().copy(matrix).invert();
  const bounds = new Box3();
  for (const i of built.itemsOfTarget[t]!) {
    addSlotBounds(built.parts[built.partOfItem[i]!]!, built.slotOfItem[i]!, inverse, bounds);
  }
  return { bounds, matrix };
}

/** Moves the animated items to `seconds` into their animations */
export function animateScene(built: BuiltScene, seconds: number): void {
  const touched = new Set<Part>();
  built.animatedItems.forEach((i) => {
    const part = built.parts[built.partOfItem[i]!]!;
    placeSlot(part, built.slotOfItem[i]!, getItemMatrix(built.compiled, built.compiled.items[i]!, seconds, world));
    touched.add(part);
  });
  touched.forEach((part) => flushPart(part, true));
}

/** Moves the target's items by the offset from where they're built, e.g. a top-level group's while dragged, its animated items as at `seconds` */
export function moveTarget(built: BuiltScene, target: number, offset: Vector3, seconds: number): void {
  const touched = new Set<Part>();
  const translation = new Matrix4().makeTranslation(offset);
  built.itemsOfTarget[target]?.forEach((i) => {
    const part = built.parts[built.partOfItem[i]!]!;
    placeSlot(part, built.slotOfItem[i]!, getItemMatrix(built.compiled, built.compiled.items[i]!, seconds, world).premultiply(translation));
    touched.add(part);
  });
  touched.forEach((part) => flushPart(part, true));
}

/** The world box around the targets' solids where they're placed */
export function getSolidsBox(built: BuiltScene, targets: ReadonlyArray<number>): Box3 {
  const bounds = new Box3();
  targets.forEach((t) =>
    built.itemsOfTarget[t]?.forEach((i) => addSlotBounds(built.parts[built.partOfItem[i]!]!, built.slotOfItem[i]!, identity, bounds))
  );
  return bounds;
}

export function cullScene(built: BuiltScene, cameraPosition: Vector3): void {
  built.parts.forEach((part) => cullLines(part, cameraPosition));
}

/** The shown objects that can be picked, the accepted groups' boxes too, but lines and the hotspots' symbols, which are picked first */
export function getPickables(built: BuiltScene): Array<Object3D> {
  const pickables: Array<Object3D> = [...built.targetOfVolume.keys()];
  built.parts.forEach((part) => {
    if (part.kind !== "line" && part.object.visible && part.object.parent?.visible !== false) {
      pickables.push(part.object);
    }
  });
  return pickables;
}

/** The index of the compiled item hit, also of a hotspot's symbol, and an accepted group's first for its box */
export function getPickedItem(built: BuiltScene, hit: Intersection): number | undefined {
  const p = built.partOfObject.get(hit.object);
  const volume = built.targetOfVolume.get(hit.object);
  if (volume !== undefined) {
    return built.itemsOfTarget[volume]![0];
  }
  if (p === undefined) {
    return getHotspotItem(built.hotspots, hit.object);
  }
  const slot = getHitSlot(built.parts[p]!, hit);
  return slot === undefined ? undefined : built.itemsOfPart[p]![slot];
}

export function disposeScene(built: BuiltScene): void {
  built.state.disposed = true;
  built.parts.forEach(disposePart);
  disposeSelection(built.selection);
  disposeSelection(built.accepted);
  disposeHotspots(built.hotspots);
  built.root.removeFromParent();
}

function createPart(
  compiled: CompiledScene,
  indices: ReadonlyArray<number>,
  targetStates: ReadonlyArray<TargetState>,
  options: BuildOptions,
  usedShapes: Set<string>,
  state: { readonly disposed: boolean }
): Part {
  const items = indices.map((i) => compiled.items[i]!);
  const first = items[0]!;
  switch (first.role) {
    case "text":
      return createTextPart(
        items.flatMap(({ mesh: { geometry: g } }) =>
          g.type === "Text" ? [{ text: g.text, fontSize: g.fontSize ?? compiled.textHeight, local: transform(g.pos, g.rot) }] : []
        ),
        options.atlas
      );
    case "line":
      return createLinePart(
        items.flatMap(({ mesh: { geometry: g } }) => (g.type === "Line" || g.type === "CulledLine" ? [g] : [])),
        first.mesh.geometry.type === "Line" || first.mesh.geometry.type === "CulledLine" ? first.mesh.geometry.thickness : 1
      );
    default: {
      const entries = items.map((item) => {
        const shape = getSolidShape(item.mesh.geometry)!;
        const geometry = options.geometries.get(shape.key) ?? createSolidGeometry(item.mesh.geometry);
        options.geometries.set(shape.key, geometry);
        usedShapes.add(shape.key);
        return { geometry, local: shape.local };
      });
      if (first.role === "solid") {
        const c = getMaterialClass(first, targetStates[first.target]!);
        const material = createClassMaterial(c, options.studio !== false);
        const part = createSolidPart(entries, material, c.nearestOnly ? createDepthMaterial(material.side) : undefined);
        // See-through solids that don't write depth before the images, which don't either, so an image behind one isn't drawn over it
        const renderOrder = c.last ? 1 : c.transparent && !c.depthWrite ? -0.5 : 0;
        Object.assign(part.object, { castShadow: c.castShadow, receiveShadow: c.lit, renderOrder });
        if (part.depth) {
          part.depth.renderOrder = renderOrder;
        }
        return part;
      }
      // Images are hidden until their texture loads; a symbol in a state is drawn larger, framed and badged
      const g = first.mesh.geometry;
      const { symbolState, disabled } = targetStates[first.target]!;
      const pad = g.type === "Image" && symbolState ? 2 * symbolStatePadding * Math.min(g.size.x, g.size.y) : 0;
      const local =
        g.type === "Image" && pad ? entries[0]!.local.clone().scale(new Vector3(1 + pad / g.size.x, 1 + pad / g.size.y, 1)) : entries[0]!.local;
      const part = createImagePart(
        entries[0]!.geometry,
        local,
        createImageMaterial(first.mesh.material.backfaceCulling, options.useAlphaTest ?? true)
      );
      // A disabled group's symbols over the relations' slabs and outlines, as they tell what each component is, and under the insertion symbols
      if (disabled) {
        part.object.material.depthTest = false;
        part.object.renderOrder = 2;
      }
      if (g.type === "Image" && options.textures) {
        const url = getImageUrl(g.image);
        const entry = symbolState ? loadSymbolStateTexture(options.textures, url, symbolState, g.size, g.flip) : loadTexture(options.textures, url);
        if (entry.texture) {
          showImage(part.object, entry.texture, state, undefined);
        } else {
          entry.loading.then((texture) => showImage(part.object, texture, state, options.onTextureLoaded)).catch(() => undefined);
        }
      }
      return part;
    }
  }
}

function showImage(
  mesh: Mesh<BufferGeometry, MeshBasicMaterial>,
  texture: Texture | undefined,
  state: { readonly disposed: boolean },
  onLoaded: (() => void) | undefined
): void {
  if (texture && !state.disposed) {
    mesh.material.map = texture;
    mesh.material.needsUpdate = true;
    mesh.visible = true;
    onLoaded?.();
  }
}

/** Of the scene's text height, so it grows with the unit as its texts do */
const hotspotSymbolSize = 3.4;
const world = new Matrix4();
const identity = new Matrix4();
const color = new Vector4();
const scratchBox = new Box3();
