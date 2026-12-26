import { FsFileCropArea } from '../interfaces';


export interface Size {
  width: number;
  height: number;
}

/**
 * How the crop dialog looks at an image: `x` and `y` are the point of the
 * turned image at the centre of the frame, from 0 to 1, and a `zoom` of 1 is
 * the whole of it that fills the frame. Below 1 the frame reaches past its edges.
 */
export interface CropView {
  x: number;
  y: number;
  zoom: number;
  rotate: FsFileCropArea['rotate'];
}

export const MaxCropZoom = 5;

/** The image's size once turned */
export function getTurnedSize(image: Size, rotate: number): Size {
  return rotate % 180 ?
    { width: image.height, height: image.width } :
    { width: image.width, height: image.height };
}

/** The largest area of the frame's shape inside the turned image */
export function getCoverSize(turned: Size, aspectRatio: number): Size {
  const width = Math.min(turned.width, turned.height * aspectRatio);

  return { width, height: width / aspectRatio };
}

/** The zoom where the whole turned image just fits inside the frame */
export function getContainZoom(turned: Size, cover: Size): number {
  return Math.min(cover.width / turned.width, cover.height / turned.height);
}

/** How far out the zoom goes: the whole image, with as much room again around it */
export function getMinZoom(turned: Size, cover: Size): number {
  return getContainZoom(turned, cover) / 2;
}

/** How far in the zoom goes before the crop is smaller than the image may be */
export function getMaxZoom(cover: Size, minWidth = 0, minHeight = 0): number {
  return Math.max(1, Math.min(
    MaxCropZoom,
    minWidth ? cover.width / minWidth : Infinity,
    minHeight ? cover.height / minHeight : Infinity,
  ));
}

/**
 * The same view, zoomed only as far as it goes. Each way, an image larger than
 * the frame keeps filling it, and a smaller one stays inside it.
 */
export function clampView(view: CropView, turned: Size, cover: Size, maxZoom: number): CropView {
  const zoom = clamp(view.zoom, getMinZoom(turned, cover), maxZoom);
  const halfWidth = cover.width / zoom / turned.width / 2;
  const halfHeight = cover.height / zoom / turned.height / 2;

  return {
    ...view,
    zoom,
    x: clampBetween(view.x, halfWidth, 1 - halfWidth),
    y: clampBetween(view.y, halfHeight, 1 - halfHeight),
  };
}

export function viewToArea(view: CropView, turned: Size, cover: Size): FsFileCropArea {
  const width = Math.max(1, Math.round(cover.width / view.zoom));
  const height = Math.max(1, Math.round(cover.height / view.zoom));

  return {
    x: clampBetween(Math.round((view.x * turned.width) - (width / 2)), 0, turned.width - width),
    y: clampBetween(Math.round((view.y * turned.height) - (height / 2)), 0, turned.height - height),
    width,
    height,
    rotate: view.rotate,
  };
}

/** Whether the area reaches past the turned image's edges */
export function isPastImage(area: FsFileCropArea, turned: Size): boolean {
  return area.x < 0 || area.y < 0 ||
    area.x + area.width > turned.width || area.y + area.height > turned.height;
}

export function areaToView(area: FsFileCropArea, turned: Size, cover: Size): CropView {
  return {
    x: (area.x + (area.width / 2)) / turned.width,
    y: (area.y + (area.height / 2)) / turned.height,
    zoom: cover.width / area.width,
    rotate: area.rotate,
  };
}

/** Clamps between two ends given in either order */
function clampBetween(value: number, one: number, other: number): number {
  return clamp(value, Math.min(one, other), Math.max(one, other));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
