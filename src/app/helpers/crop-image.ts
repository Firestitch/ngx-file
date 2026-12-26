import { Observable } from 'rxjs';

import { FsFileCropArea } from '../interfaces';
import { FsFile } from '../models/fs-file';

import { getTurnedSize, isPastImage } from './crop-geometry';


/** A phone's browser refuses a canvas much larger than this */
const maxCanvasSide = 4096;

/**
 * Cuts the area out of the image, on its background, shrunk to fit maxWidth and
 * maxHeight. The file keeps the original's type where the browser can write it
 * and it can hold what is transparent, else is a PNG: what an SVG becomes.
 */
export function cropImage(
  image: HTMLImageElement,
  original: FsFile,
  area: FsFileCropArea,
  options: { maxWidth?: number; maxHeight?: number; quality?: number } = {},
): Observable<FsFile> {
  return new Observable<FsFile>((observer) => {
    // An SVG is as sharp drawn larger, so a small part of one still fills the size asked for
    const maxScale = original.typeSvg && (options.maxWidth || options.maxHeight) ? Infinity : 1;
    const scale = Math.min(
      maxScale,
      (options.maxWidth || maxCanvasSide) / area.width,
      (options.maxHeight || maxCanvasSide) / area.height,
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(area.width * scale));
    canvas.height = Math.max(1, Math.round(area.height * scale));

    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';

    if (area.background) {
      context.fillStyle = area.background;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }

    context.scale(canvas.width / area.width, canvas.height / area.height);
    context.translate(-area.x, -area.y);
    turn(context, image, area.rotate);
    // The browser has already turned a phone's photo upright from its EXIF
    context.drawImage(image, 0, 0);

    // An image read from a .jpg url is typed image/jpg, which no browser writes
    const type = original.type.replace(/jpg$/, 'jpeg');
    const turned = getTurnedSize({ width: image.naturalWidth, height: image.naturalHeight }, area.rotate);
    const isOpaque = /^#[\da-f]{6}$/i.test(area.background || '');
    // A JPEG would turn what is transparent black
    const needsPng = type === 'image/jpeg' && !isOpaque && isPastImage(area, turned);

    canvas.toBlob((blob) => {
      if (!blob) {
        observer.error(new Error('The image could not be cropped'));

        return;
      }

      const extension = blob.type.split('/').pop().replace('jpeg', 'jpg');
      const name = `${(original.name || 'image').replace(/\.[^.]*$/, '')}.${extension}`;
      const fsFile = new FsFile(new File([blob], name, { type: blob.type }));
      fsFile.original = original;
      fsFile.cropArea = area;

      observer.next(fsFile);
      observer.complete();
    }, needsPng ? 'image/png' : type, options.quality || 1);
  });
}

/** Whether anything shows through the image, looked for in a small copy of it */
export function isTransparent(image: HTMLImageElement): boolean {
  const scale = Math.min(1, 256 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));

  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);

  for (let alpha = 3; alpha < data.length; alpha += 4) {
    if (data[alpha] < 250) {
      return true;
    }
  }

  return false;
}

/** Turns the context clockwise, the turned image's top left corner staying at 0,0 */
function turn(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  rotate: FsFileCropArea['rotate'],
): void {
  switch (rotate) {
    case 90: context.translate(image.naturalHeight, 0); break;
    case 180: context.translate(image.naturalWidth, image.naturalHeight); break;
    case 270: context.translate(0, image.naturalWidth); break;
    default: break;
  }

  context.rotate(rotate * Math.PI / 180);
}
