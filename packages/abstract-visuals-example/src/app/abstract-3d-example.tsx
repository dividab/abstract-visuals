import { white, cyan } from "abstract-image";
import FileSaver from "file-saver";
import React from "react";
import type { Group, Scene } from "../../../abstract-3d/src/abstract-3d.js";
import { dimensionIsOfTypeAligned, vec3Zero } from "../../../abstract-3d/src/abstract-3d.js";
import * as Dxf from "../../../abstract-3d/src/renderers/dxf/index.js";
import * as Ifc from "../../../abstract-3d/src/renderers/ifc/index.js";
import type * as React3Js from "../../../abstract-3d/src/renderers/react/index.js";
import { Viewer } from "../../../abstract-3d/src/renderers/react/index.js";
import * as Step from "../../../abstract-3d/src/renderers/step/index.js";
import * as Stl from "../../../abstract-3d/src/renderers/stl/index.js";
import * as Svg from "../../../abstract-3d/src/renderers/svg/index.js";
import { dxf2dExportImage, DXF_DATA_URL } from "../../../abstract-image/src/exporters/dxf2d-export-image.js";
import { createSVG } from "../../../abstract-image/src/exporters/svg-export-image.js";
import { ai } from "./double-view-ai.js";
import { demoLayers } from "./generated/demo-layers.js";
import { demoRotated } from "./generated/demo-rotated.js";
import { demo } from "./generated/demo.js";
import { componentGeometries } from "./generated/double-view-component-geometries.js";
import { systemair } from "./generated/systemair.js";
import { vortice } from "./generated/vortice.js";
import { assignMaterialTypes } from "./material-types.js";
import { roundBoxes } from "./round-boxes.js";
import { templateScene } from "./template-scene.js";
import { getThemedScene, ThemeContext } from "./theme.js";

// Each dimension gets the id of the group nearest along x, so clicking it selects that group
function withDimensionIds(scene: Scene): Scene {
  const dims = scene.dimensions;
  return dims
    ? {
        ...scene,
        dimensions: {
          ...dims,
          dimensions: dims.dimensions.map((d) => (dimensionIsOfTypeAligned(d) ? { ...d, id: nearestGroupId(scene.groups, d.linePosition.x) } : d)),
        },
      }
    : scene;
}

const nearestGroupId = (groups: ReadonlyArray<Group>, x: number): string | undefined =>
  groups.toSorted((a, b) => Math.abs(a.pos.x - x) - Math.abs(b.pos.x - x))[0]?.data?.["id"];

const demoWithDimensionIds = withDimensionIds(demo as Scene);

function getTooltips(id: string): ReadonlyArray<React3Js.ReactPopover> {
  return [{ id, pos: vec3Zero, content: <span>{id}</span> }];
}

export function Abstract3DExample(): React.ReactNode {
  const [selected, setSelected] = React.useState<string | undefined>(undefined);
  const [hovered] = React.useState<string | undefined>(undefined);
  const theme = React.useContext(ThemeContext);
  const themed = React.useMemo(
    () => ({
      systemair: getThemedScene(roundBoxes(assignMaterialTypes(systemair)), theme),
      vortice: getThemedScene(roundBoxes(assignMaterialTypes(vortice)), theme),
      demo: getThemedScene(roundBoxes(assignMaterialTypes(demoWithDimensionIds)), theme),
    }),
    [theme]
  );
  const group = systemair.groups.find((g) => g.data?.["id"] === hovered);
  const popover: React3Js.ReactPopover | undefined = group
    ? { id: "popover", pos: { ...group.pos, y: group.pos.y - 300 }, content: "Hej" }
    : undefined;
  // oxlint-disable-next-line no-console
  console.log(hovered, group, popover);

  const imageDataByUrlSvg: Record<string, `data:image/${string},${string}`> = {};
  const imageDataByUrlDxf: Record<string, `${typeof DXF_DATA_URL}${string}`> = {};
  const imageDataByUrlDxf2: Record<string, `${typeof DXF_DATA_URL}${string}`> = {};

  const svgs = Array<string>();

  for (const geo of Object.values(componentGeometries)) {
    for (const s of geo.scenes as unknown as ReadonlyArray<Svg.SvgScene>) {
      svgs.push(`data:image/svg+xml,${encodeURIComponent(Svg.render(s.scene, s.options).image)}`);
    }
    imageDataByUrlSvg[geo.image.url] =
      `data:image/svg+xml,${encodeURIComponent(Svg.renderScenes(geo.scenes as unknown as ReadonlyArray<Svg.SvgScene>).image)}`;
  }

  for (const geo of Object.values(componentGeometries)) {
    imageDataByUrlDxf[geo.image.url] = `${DXF_DATA_URL}${Dxf.renderScenes(geo.scenes as unknown as ReadonlyArray<Dxf.DxfScene>)}`;
    //imageDataByUrlDxf2[geo.image.url] = `${DXF_DATA_URL}${Dxf.renderOld((geo.scenes[0] as any)!.scene)}`;
    imageDataByUrlDxf2[geo.image.url] = `${DXF_DATA_URL}${Dxf.renderScenes(geo.scenes.slice(0, 1) as unknown as ReadonlyArray<Dxf.DxfScene>)}`;
  }

  const templateImage = Svg.render(templateScene as unknown as Scene, { stroke_thickness: 3, only_stroke: true }).image;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", background: "var(--surface)" }}>
      <style>
        {`
       .wrapper > svg {
        width: 100%;
        height: 100%;
      }
    `}
      </style>
      <div style={{ display: "flex", height: "20px", background: "var(--toolbar)" }}>
        <button
          onClick={() =>
            FileSaver.saveAs(
              new Blob([dxf2dExportImage(ai, { imageDataByUrl: imageDataByUrlDxf, useColor: true })], {
                type: "text/plain",
              }),
              `a3d.dxf`
            )
          }
        >
          DXF double
        </button>
        <button
          onClick={() =>
            FileSaver.saveAs(
              new Blob([dxf2dExportImage(ai, { imageDataByUrl: imageDataByUrlDxf2, useColor: true })], {
                type: "text/plain",
              }),
              `a3d.dxf`
            )
          }
        >
          DXF single
        </button>
        <button
          onClick={() =>
            FileSaver.saveAs(
              new Blob([Dxf.renderScenes([Object.values(componentGeometries)[0]!.scenes[0] as unknown as Dxf.DxfScene])], {
                type: "text/plain",
              }),
              `a3d.dxf`
            )
          }
        >
          DXF single raw
        </button>
        <button
          onClick={() =>
            FileSaver.saveAs(
              new Blob([Dxf.renderScenes([{ scene: demo as Scene, pos: vec3Zero }], { view: "front" })], {
                type: "text/plain",
              }),
              `a3d.dxf`
            )
          }
        >
          DXF new dims
        </button>
        <button
          onClick={() =>
            FileSaver.saveAs(
              new Blob([Dxf.renderScenes([{ scene: demoRotated as Scene, pos: vec3Zero }], { view: "front" })], {
                type: "text/plain",
              }),
              `a3d.dxf`
            )
          }
        >
          DXF new dims rotated
        </button>
        <button
          onClick={() => {
            const dxf = Dxf.render(demoLayers as Scene, {
              layers: { type: "ByGroupLayer", baseLayer: { color: white }, layers: { symbols: { color: cyan } } },
            });
            FileSaver.saveAs(new Blob([dxf], { type: "text/plain" }), "dxf_bylayer.dxf");
          }}
        >
          DXF BYLAYER
        </button>
        <button
          onClick={() => {
            const dxf = Dxf.render(demoLayers as Scene, {
              layers: {
                type: "ByGroupLayer",
                baseLayer: { color: white, aciColor: 7, colorMode: "AciOnly" },
                layers: { symbols: { color: cyan, aciColor: 4, colorMode: "AciOnly" } },
              },
            });
            FileSaver.saveAs(new Blob([dxf], { type: "text/plain" }), "dxf_bylayer_aci.dxf");
          }}
        >
          DXF BYLAYER ACI
        </button>
        <button
          onClick={() =>
            FileSaver.saveAs(new Blob([Dxf.renderOld(systemair, { view: "back", origin: "Center" })], { type: "text/plain" }), `a3d.dxf`)
          }
        >
          DXF
        </button>
        <button onClick={() => FileSaver.saveAs(new Blob([Stl.render(systemair)], { type: "text/plain" }), `a3d.stl`)}>STL</button>
        <button onClick={() => FileSaver.saveAs(new Blob([Step.render(demoLayers as Scene)], { type: "text/plain" }), `a3d.stp`)}>STEP</button>
        <button
          onClick={() =>
            FileSaver.saveAs(
              new Blob(
                [
                  Ifc.render(
                    { ...systemair, groups: [{ pos: vec3Zero, groups: systemair.groups, name: "AHU" }] },
                    { entity: (g) => (g.name === "AHU" ? { entity: "IfcUnitaryEquipment", predefinedType: "AIRHANDLER" } : undefined) }
                  ),
                ],
                { type: "text/plain" }
              ),
              `a3d.ifc`
            )
          }
        >
          IFC
        </button>
        <button
          onClick={() =>
            FileSaver.saveAs(new Blob([Svg.render(systemair, { view: "top", stroke_thickness: 2 }).image], { type: "text/plain" }), `a3d.svg`)
          }
        >
          SVG
        </button>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}>
          <img
            width="1000px"
            style={{ height: "max-content" }}
            src={`data:image/svg+xml,${encodeURIComponent(
              Svg.render(systemair, { view: "front", stroke_thickness: 1, rotation: 0, only_stroke: false }).image
            )}`}
            alt="Systemair front view rendered as SVG"
          />
          <div
            className="wrapper"
            style={{ width: "200px", height: "200px", minWidth: "200px" }}
            dangerouslySetInnerHTML={{ __html: templateImage }}
          />
          <div dangerouslySetInnerHTML={{ __html: createSVG(ai, { imageDataByUrl: imageDataByUrlSvg }) }} />
          {svgs.map((svg) => (
            <img key={svg} src={svg} width="200px" style={{ height: "max-content" }} alt="Component geometry preview rendered as SVG" />
          ))}
        </div>
        <div style={{ height: "600px", width: "100%", display: "flex" }}>
          <div style={{ height: "100%", width: "50%", display: "flex", flexDirection: "column" }}>
            <Viewer
              selectedIds={selected ? { [selected]: true } : undefined}
              onClickGroup={(id) => setSelected(id)}
              createGroupId={(g) => g.data?.["id"] ?? ""}
              scene={themed.systemair}
              controls={{ enableDamping: false }}
              camera={camera}
              //onHoverGroup={(id) => setHovered(id)}
              popovers={undefined}
              getTooltips={getTooltips}
            />
          </div>
          <div style={{ height: "100%", width: "50%", display: "flex", flexDirection: "column" }}>
            <Viewer
              selectedIds={selected ? { [selected]: true } : undefined}
              onClickGroup={(id) => setSelected(id)}
              createGroupId={(g) => g.data?.["id"] ?? ""}
              scene={themed.vortice}
              controls={{ enableDamping: false }}
              camera={camera}
            />
          </div>
          <div style={{ height: "100%", width: "50%", display: "flex", flexDirection: "column" }}>
            <Viewer
              selectedIds={selected ? { [selected]: true } : undefined}
              onClickGroup={(id) => setSelected(id)}
              createGroupId={(g) => g.data?.["id"] ?? ""}
              scene={themed.demo}
              controls={{ enableDamping: false }}
              camera={camera}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const camera: React3Js.Camera = { type: "Perspective", near: 100, far: 19000, fov: 60 };
