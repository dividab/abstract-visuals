import type { ImageMesh, Material, Vec3 } from "../../../abstract-3d.js";
import { imageOutlines } from "../../shared/image-outline.js";
import type { MutableStep } from "../step-encoding.js";
import { CARTESIAN_POINT, GEOMETRIC_CURVE_SET, POLYLINE, stepProduct } from "../step-encoding.js";

/** An AbstractImage's drawing as wires, one product of all its lines, e.g. a symbol; STEP has no bitmaps, so a Url image is left out */
export function stepImage(i: ImageMesh, mat: Material, parentPos: Vec3, parentRot: Vec3, m: MutableStep): void {
  const polylines = imageOutlines(i, parentPos, parentRot)
    .outlines.filter((o) => o.points.length > 1)
    .map((o) =>
      POLYLINE(
        (o.closed ? [...o.points, o.points[0]!] : o.points).map((p) => CARTESIAN_POINT(p, m)),
        m
      )
    );
  if (polylines.length > 0) {
    stepProduct("curves", [GEOMETRIC_CURVE_SET(polylines, m)], "Image", mat, m);
  }
}
