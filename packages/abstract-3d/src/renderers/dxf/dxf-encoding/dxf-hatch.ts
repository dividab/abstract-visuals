import { stripes, vec3, vec3Add, vec3Dot, vec3Normalize, vec3Scale } from "../../../abstract-3d.js";
import type { PatternFace } from "../../shared/pattern-faces.js";
import { DXF_MODEL_SPACE_HANDLE, dxfHandleNext, dxfOCSXYAxis, dxfRound, type Handle } from "./dxf-common.js";

/**
 * A face's stripes as a HATCH in the face's plane: its outline a closed polyline boundary path with the face's bulges, its stripes a user-defined
 * pattern of one line family, from the face's origin, else the plane's so the stripes of faces in the same plane line up
 */
export function dxfEncHatch(face: PatternFace, style: string, handleRef: Handle, blockRefHandle?: string): string {
  // eDrawings' 3D view leaves out a HATCH facing exactly along z, whose plane's axes are the drawing's own, e.g. every front and back of a scene with
  // y up, so its normal is turned a millionth about x, a thousandth of a millimetre a metre, its points projected on the plane as any face's are
  const normal =
    Math.abs(face.normal.x) < 1e-9 && Math.abs(face.normal.y) < 1e-9 ? vec3Normalize(vec3(0, 1e-6, Math.sign(face.normal.z))) : face.normal;
  const { xAxis, yAxis } = dxfOCSXYAxis(normal);
  // The stripes' angle is in the face's own axes, the HATCH's from its plane's x axis, which DXF's arbitrary axis algorithm gives
  const stripe = vec3Add(vec3Scale(face.u, Math.cos(stripes.angle)), vec3Scale(face.v, Math.sin(stripes.angle)));
  const angle = Math.atan2(vec3Dot(stripe, yAxis), vec3Dot(stripe, xAxis));
  const degrees = dxfRound(((((angle * 180) / Math.PI) % 360) + 360) % 360);
  // Its outline, an external polyline path, and its holes' polyline paths, which the stripes skip by the normal style's odd parity
  const paths = [face.points, ...(face.holes ?? [])]
    .map(
      (loop, i) =>
        `92\n${i === 0 ? 3 : 2}\n72\n1\n73\n1\n93\n${loop.length}\n${loop
          .map((p) => `10\n${dxfRound(vec3Dot(p.pos, xAxis))}\n20\n${dxfRound(vec3Dot(p.pos, yAxis))}\n42\n${p.bulge}\n`)
          .join("")}97\n0\n`
    )
    .join("");
  const elevation = face.points[0] === undefined ? 0 : dxfRound(vec3Dot(face.points[0].pos, normal));
  // The stripes through the face's origin, or the plane's
  const base = face.origin ? [dxfRound(vec3Dot(face.origin, xAxis)), dxfRound(vec3Dot(face.origin, yAxis))] : [0, 0];
  // Its normal to nine places, as precise as its plane's axes need, and never in exponent notation, e.g. 6e-17 for a turned face's 0, which some
  // readers don't take
  const [nx, ny, nz] = [normal.x, normal.y, normal.z].map((n) => {
    const fixed = n.toFixed(9).replace(/\.?0+$/, "");
    return fixed === "-0" ? "0" : fixed;
  });
  return `  0
HATCH
5
${dxfHandleNext(handleRef)}
330
${blockRefHandle ?? DXF_MODEL_SPACE_HANDLE}
100
AcDbEntity
${style}
100
AcDbHatch
10
0
20
0
30
${elevation}
210
${nx}
220
${ny}
230
${nz}
2
_USER
70
0
71
0
91
${1 + (face.holes?.length ?? 0)}
${paths}75
0
76
0
52
${degrees}
41
${stripes.spacing}
77
0
78
1
53
${degrees}
43
${base[0]}
44
${base[1]}
45
${dxfRound(-stripes.spacing * Math.sin(angle))}
46
${dxfRound(stripes.spacing * Math.cos(angle))}
79
0
98
1
10
0
20
0
`;
}
