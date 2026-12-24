/**
 * The part of an image a crop keeps, in pixels of the original once it is
 * turned `rotate` degrees clockwise. Stored beside the original, it opens the
 * crop dialog again where it was left.
 */
export interface FsFileCropArea {
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: 0 | 90 | 180 | 270;
}
