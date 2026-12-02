import type { Vec3 } from "../../../abstract-3d.js";
import { DXF_MODEL_SPACE_HANDLE, dxfHandleNext, dxfRound, type Handle } from "./dxf-common.js";

/**
 * `invisibleEdges` hides edges that CAD programs would draw, e.g. the seams between a round end's slices: 1 the edge from the first corner to the
 * second, 2 the second's to the third, 4 the third's to the fourth, 8 the fourth's to the first, added up
 */
export const dxfEnc3DFace = (
  vec1: Vec3,
  vec2: Vec3,
  vec3: Vec3,
  vec4: Vec3,
  style: string,
  handleRef: Handle,
  blockRefHandle?: string,
  invisibleEdges?: number
): string => `  0
3DFACE
5
${dxfHandleNext(handleRef)}
330
${blockRefHandle ?? DXF_MODEL_SPACE_HANDLE}
100
AcDbEntity
${style}
100
AcDbFace
10
${dxfRound(vec1.x)}
20
${dxfRound(vec1.y)}
30
${dxfRound(vec1.z)}
11
${dxfRound(vec2.x)}
21
${dxfRound(vec2.y)}
31
${dxfRound(vec2.z)}
12
${dxfRound(vec3.x)}
22
${dxfRound(vec3.y)}
32
${dxfRound(vec3.z)}
13
${dxfRound(vec4.x)}
23
${dxfRound(vec4.y)}
33
${dxfRound(vec4.z)}
${invisibleEdges === undefined ? "" : `70\n${invisibleEdges}\n`}`;
