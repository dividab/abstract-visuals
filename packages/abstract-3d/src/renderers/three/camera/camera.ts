import type { OrthographicCamera, PerspectiveCamera, Quaternion } from "three";
import { Vector3 } from "three";
import { exhaustiveCheck } from "ts-exhaustive-check";
import type { Vec3, View } from "../../../abstract-3d.js";
import { vec3 } from "../../../abstract-3d.js";

/** Fitting the camera to the scene, inside buffer zones of the canvas that UI covers; the fit math of the r3f renderer's react-camera.tsx */

export type CameraOptions =
  | { readonly type: "Perspective"; readonly near?: number; readonly far?: number; readonly fov?: number }
  | { readonly type: "Orthographic"; readonly near?: number; readonly far?: number };

/** Margins of the canvas, in CSS pixels, that the scene is fitted inside of */
export type BufferZones = { readonly left?: number; readonly right?: number; readonly top?: number; readonly bottom?: number };

export type FitInput = {
  /** A view, or the camera's orientation, e.g. one the gizmo turns it to */
  readonly view: View | Quaternion;
  /** The scene's size */
  readonly size: Vec3;
  /** In CSS pixels */
  readonly canvas: { readonly width: number; readonly height: number };
  readonly bufferZones: BufferZones;
  readonly fitPadding: FitPadding;
};

/**
 * Room around the scene, as fractions of its half width or height on screen, on every side or per side, e.g. more below it for dimensions there; the
 * scene shifted off the usable area's center by the difference between opposite sides
 */
export type FitPadding = number | { readonly left?: number; readonly right?: number; readonly top?: number; readonly bottom?: number };

/**
 * Where to place the camera: its distance from the target, the direction from the target to it, and the world units per CSS pixel at the scene's
 * front
 */
export type Placement = { readonly distance: number; readonly direction: Vec3; readonly worldPerPixel: number };

/** Sets the camera's projection to fit the scene into the usable area of the canvas, and returns where to place it */
export function fitCamera(
  camera: PerspectiveCamera | OrthographicCamera,
  { view, size: sceneSize, canvas, bufferZones, fitPadding }: FitInput
): Placement | undefined {
  if (canvas.width === 0 || canvas.height === 0) {
    return undefined;
  }
  const [direction, size, sceneAspect] = getViewTransform(view, sceneSize);
  const { left = 0, right = 0, top = 0, bottom = 0 } = bufferZones;
  const usableW = Math.max(1, canvas.width - left - right);
  const usableH = Math.max(1, canvas.height - top - bottom);
  const usableAspect = usableW / usableH;
  const pad =
    typeof fitPadding === "number"
      ? { left: fitPadding, right: fitPadding, top: fitPadding, bottom: fitPadding }
      : { left: 0, right: 0, top: 0, bottom: 0, ...fitPadding };
  // The padded scene's width and height as multiples of the scene's, and its center's offset from the scene's in world units
  const [scaleX, scaleY] = [1 + (pad.left + pad.right) / 2, 1 + (pad.top + pad.bottom) / 2];
  const [offsetX, offsetY] = [((pad.right - pad.left) * size.x) / 4, ((pad.top - pad.bottom) * size.y) / 4];
  camera.zoom = 1;

  if ("isOrthographicCamera" in camera) {
    // Constrained by the padded scene's width when it's wider than the usable area, else by its height
    const [halfW, halfH] =
      (sceneAspect * scaleX) / scaleY > usableAspect
        ? [(size.x / 2) * scaleX, (size.x / 2 / usableAspect) * scaleX]
        : [((usableAspect * size.y) / 2) * scaleY, (size.y / 2) * scaleY];
    // Around the padded scene's center, extended by the buffer zones, at the world units per CSS pixel of the usable area
    const [wpp, hpp] = [(halfW * 2) / usableW, (halfH * 2) / usableH];
    Object.assign(camera, {
      left: offsetX - halfW - left * wpp,
      right: offsetX + halfW + right * wpp,
      top: offsetY + halfH + top * hpp,
      bottom: offsetY - halfH - bottom * hpp,
    });
    camera.updateProjectionMatrix();
    const fovTan = Math.tan((45 * Math.PI) / 360);
    return { distance: size.z * 0.5 + Math.max(size.x, size.y) * 2 * fovTan, direction, worldPerPixel: wpp };
  }

  // The field of view describes the usable area; the view offset extends the rendered frustum from it to the full canvas, and moves the padded
  // scene's center to the usable area's, at the world units per CSS pixel at the target
  const tan = Math.tan((camera.fov * Math.PI) / 360);
  const distance = Math.max(scaleY * (size.y / 2 / tan + size.z * 0.5), scaleX * (size.x / 2 / (tan * usableAspect) + size.z * 0.5));
  const wpp = (2 * distance * tan) / usableH;
  camera.aspect = usableAspect;
  camera.setViewOffset(usableW, usableH, -left + offsetX / wpp, -top - offsetY / wpp, canvas.width, canvas.height);
  camera.updateProjectionMatrix();
  // At the scene's front, which the fit fills the usable area with, nearer than the target
  return { distance, direction, worldPerPixel: (2 * (distance - size.z * 0.5) * tan) / usableH };
}

/** The direction to look from, the scene's size as seen on screen and its aspect */
function getViewTransform(view: View | Quaternion, size: Vec3): readonly [Vec3, Vec3, number] {
  if (typeof view !== "string") {
    // The extent of the scene's box along the camera's right, up and backward axes, which for a view's orientation is the size below
    const orientation = view;
    const extent = (x: number, y: number, z: number): number => {
      const axis = new Vector3(x, y, z).applyQuaternion(orientation);
      return Math.abs(axis.x) * size.x + Math.abs(axis.y) * size.y + Math.abs(axis.z) * size.z;
    };
    const back = new Vector3(0, 0, 1).applyQuaternion(orientation);
    const [width, height] = [extent(1, 0, 0), extent(0, 1, 0)];
    return [vec3(back.x, back.y, back.z), vec3(width, height, extent(0, 0, 1)), width / height];
  }
  switch (view) {
    case "front":
    case "back":
      return [vec3(0, 0, view === "front" ? 1 : -1), size, size.x / size.y];
    case "top":
    case "bottom":
      return [vec3(0, view === "top" ? 1 : -1, 0), vec3(size.x, size.z, size.y), size.x / size.z];
    case "right":
    case "left":
      return [vec3(view === "right" ? 1 : -1, 0, 0), vec3(size.z, size.y, size.x), size.z / size.y];
    default:
      return exhaustiveCheck(view);
  }
}
