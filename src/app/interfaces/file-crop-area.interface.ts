/**
 * The part of an image a crop keeps, in pixels of the original once it is
 * turned `rotate` degrees clockwise. Stored beside the original, it opens the
 * crop dialog again where it was left. It may reach past the image's edges: `x`
 * and `y` are then below 0, or the size is larger than the image's.
 */
export interface FsFileCropArea {
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: 0 | 90 | 180 | 270;
  /** The color behind the image, as #rrggbb or #rrggbbaa. Null or missing leaves it transparent. */
  background?: string;
}
