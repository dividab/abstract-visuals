import type { ImageMesh, Vec3 } from "../../../abstract-3d.js";
import { imageOutlines } from "../../shared/image-outline.js";
import type { Handle } from "../dxf-encoding/dxf-common.js";
import { dxfEncLine } from "../dxf-encoding/dxf-line.js";
import { dxfEncLwPolyline } from "../dxf-encoding/dxf-lwpolyline.js";

export function dxfImage(i: ImageMesh, style: string, parentPos: Vec3, parentRot: Vec3, handleRef: Handle): string {
  const { pos, outlines } = imageOutlines(i, parentPos, parentRot);
  return outlines
    .map((o) =>
      o.kind === "line"
        ? dxfEncLine(o.points[0]!, o.points[1]!, style, handleRef)
        : (dxfEncLwPolyline(pos, o.points, style, o.closed, handleRef) ?? "")
    )
    .join("");
}
