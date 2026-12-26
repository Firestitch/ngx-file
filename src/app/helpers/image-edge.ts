/** The side of the small copy the edge is read from */
const side = 64;
/** The edge is what lies past this share of the circle's radius */
const inner = .85;
const minLightness = .95;
/** How much of the edge is light before the circle's outline is lost on a white page */
const minShare = .5;

/**
 * Whether the edge of the circle an image fills is so light that a white page
 * swallows it. What is transparent counts as white. Null when the browser
 * does not let the image be read, as with one from another site without CORS.
 */
export function hasLightEdge(image: HTMLImageElement): boolean | null {
  const canvas = document.createElement('canvas');
  canvas.width = side;
  canvas.height = side;

  const context = canvas.getContext('2d');
  const scale = side / Math.min(image.naturalWidth, image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, side, side);

  try {
    context.drawImage(image, (side - width) / 2, (side - height) / 2, width, height);

    return getLightShare(context.getImageData(0, 0, side, side).data) >= minShare;
  } catch {
    return null;
  }
}

/** Whether a color, its parts from 0 to 255, is too light to see on a white page */
export function isNearlyWhite(red: number, green: number, blue: number): boolean {
  return (Math.max(red, green, blue) + Math.min(red, green, blue)) / 2 / 255 >= minLightness;
}

/** The share of the circle's edge that is light, from 0 to 1 */
function getLightShare(data: Uint8ClampedArray): number {
  const center = (side - 1) / 2;
  let edge = 0;
  let light = 0;

  for (let pixel = 0; pixel < side * side; pixel++) {
    const radius = Math.hypot((pixel % side) - center, Math.floor(pixel / side) - center) / (side / 2);

    if (radius >= inner && radius <= 1) {
      const [red, green, blue] = data.subarray(pixel * 4);

      edge++;
      light += isNearlyWhite(red, green, blue) ? 1 : 0;
    }
  }

  return light / edge;
}
