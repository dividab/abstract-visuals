import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Group, Scene } from "../../abstract-3d.js";
import type { ControlsHelper, MountedOverlay, Popover, Viewer as ThreeViewer, ViewerOptions } from "../three/index.js";
import { createViewer, disposeViewer, updateViewer } from "../three/index.js";

/**
 * The three.js viewer as a React component: it creates and disposes the viewer, passes each group of props when they change, and portals popovers,
 * tooltips and the fallback. The viewer's overlays carry ids, and their content is looked up in this render's props, so new content doesn't loop back
 * through the viewer
 */

export type ReactPopover = Popover<React.ReactNode>;

export type ViewerProps = Omit<ViewerOptions<React.ReactNode>, "hoveredIds" | "onOverlays" | "onLoad" | "gizmo"> & {
  readonly scene: Scene | undefined;
  readonly hoveredIdsExternal?: ReadonlyArray<string>;
  /** A viewcube or axes gizmo */
  readonly controlsHelper?: ControlsHelper;
  /** Shown while loading, and while there's no scene */
  readonly sceneFallback?: React.ReactNode;
  readonly className?: string;
  readonly style?: React.CSSProperties;
  /** The three.js viewer once created, and undefined when it's disposed, e.g. to `fitView` it or move its camera */
  readonly onViewer?: (viewer: ThreeViewer<string> | undefined) => void;
};

export function Viewer(props: ViewerProps): React.JSX.Element {
  const { scene, createGroupId, useAlphaTest, selectedIds, hoveredIdsExternal, onClickGroup, view, controls } = props;
  const { lights, environmentIntensity, studio, groundShadow, shadows, quality, showDimensions, dimensionFontSize, popovers, getTooltips } = props;
  const { onHoverGroup, onContextMenuGroup, onClickRelation, onHoverRelation, onPointerMissed, sceneFallback, className, style } = props;
  const { canDragGroup, onDragGroup, onDropGroup, onDropExternal } = props;
  // Equal by value, so inline objects don't refit the camera, recreate the gizmo or rebuild the scene
  const camera = useStableValue(props.camera);
  const bufferZones = useStableValue(props.bufferZones);
  const fitPadding = useStableValue(props.fitPadding);
  const gizmo = useStableValue(props.controlsHelper);
  const activeComponents = useStableValue(props.activeComponents);
  const activeRelations = useStableValue(props.activeRelations);
  const visibleTypes = useStableValue(props.visibleTypes);
  const container = useRef<HTMLDivElement>(null);
  const viewer = useRef<ThreeViewer<string> | undefined>(undefined);
  const [overlays, setOverlays] = useState<ReadonlyArray<MountedOverlay<string>>>([]);
  const [loaded, setLoaded] = useState(false);
  // The latest onViewer, so an inline one isn't called again each render
  const onViewer = useRef(props.onViewer);
  useLayoutEffect(() => {
    onViewer.current = props.onViewer;
  });

  useLayoutEffect(() => {
    viewer.current = createViewer(container.current!, { onOverlays: setOverlays, onLoad: () => setLoaded(true) });
    onViewer.current?.(viewer.current);
    return () => {
      onViewer.current?.(undefined);
      disposeViewer(viewer.current!);
    };
  }, []);

  // The latest createGroupId through a stable function, so an inline one doesn't rebuild the scene each render, as 3.x didn't; a new scene does
  const latestGroupId = useRef(createGroupId);
  useLayoutEffect(() => {
    latestGroupId.current = createGroupId;
  });
  const [stableGroupId] = useState(
    () =>
      (g: Group): string =>
        latestGroupId.current?.(g) ?? ""
  );
  useEffect(() => updateViewer(viewer.current!, { scene, createGroupId: stableGroupId }), [scene, stableGroupId]);
  useEffect(
    () => updateViewer(viewer.current!, { activeComponents, activeRelations, visibleTypes, useAlphaTest }),
    [activeComponents, activeRelations, visibleTypes, useAlphaTest]
  );
  useEffect(
    () => updateViewer(viewer.current!, { selectedIds, hoveredIds: hoveredIdsExternal, onClickGroup }),
    [selectedIds, hoveredIdsExternal, onClickGroup]
  );
  // Apart, so other fit props don't undo a view set by fitView
  useEffect(() => updateViewer(viewer.current!, { view }), [view]);
  useEffect(() => updateViewer(viewer.current!, { bufferZones, fitPadding, camera }), [bufferZones, fitPadding, camera]);
  useEffect(() => updateViewer(viewer.current!, { controls }), [controls]);
  useEffect(() => updateViewer(viewer.current!, { gizmo }), [gizmo]);
  useEffect(() => updateViewer(viewer.current!, { lights, environmentIntensity, studio }), [lights, environmentIntensity, studio]);
  useEffect(() => updateViewer(viewer.current!, { quality }), [quality]);
  useEffect(() => updateViewer(viewer.current!, { showDimensions }), [showDimensions]);
  useEffect(() => updateViewer(viewer.current!, { dimensionFontSize }), [dimensionFontSize]);
  useEffect(() => updateViewer(viewer.current!, { groundShadow, shadows }), [groundShadow, shadows]);
  useEffect(
    () =>
      updateViewer(viewer.current!, {
        popovers: popovers?.map((p) => ({ ...p, content: p.id })),
        getTooltips: getTooltips && ((id) => getTooltips(id).map((t) => ({ ...t, content: id }))),
      }),
    [popovers, getTooltips]
  );
  useEffect(
    () => updateViewer(viewer.current!, { onHoverGroup, onContextMenuGroup, onClickRelation, onHoverRelation, onPointerMissed }),
    [onHoverGroup, onContextMenuGroup, onClickRelation, onHoverRelation, onPointerMissed]
  );
  useEffect(
    () => updateViewer(viewer.current!, { canDragGroup, onDragGroup, onDropGroup, onDropExternal }),
    [canDragGroup, onDragGroup, onDropGroup, onDropExternal]
  );

  return (
    <div ref={container} className={className} style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", ...style }}>
      {overlays.map((o) =>
        createPortal(
          o.key.startsWith("popover:")
            ? popovers?.find((p) => p.id === o.content)?.content
            : getTooltips?.(o.content).find((t) => `tooltip:${t.id}` === o.key)?.content,
          o.element,
          o.key
        )
      )}
      {(!scene || !loaded) && sceneFallback !== undefined && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
          {sceneFallback}
        </div>
      )}
    </div>
  );
}

/** The previous value while the new one is equal by value */
function useStableValue<T>(value: T): T {
  const [stable, setStable] = useState(value);
  const changed = JSON.stringify(value) !== JSON.stringify(stable);
  if (changed) {
    setStable(value);
  }
  return changed ? value : stable;
}
