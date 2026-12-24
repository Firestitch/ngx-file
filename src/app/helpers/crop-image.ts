import { Observable } from 'rxjs';

import { FsFileCropArea } from '../interfaces';
import { FsFile } from '../models/fs-file';


/** A phone's browser refuses a canvas much larger than this */
const maxCanvasSide = 4096;

/**
 * Cuts the area out of the image, shrunk to fit maxWidth and maxHeight. The
 * file keeps the original's type where the browser can write it, else is a PNG.
 */
export function cropImage(
  image: HTMLImageElement,
  original: FsFile,
  area: FsFileCropArea,
  options: { maxWidth?: number; maxHeight?: number; quality?: number } = {},
): Observable<FsFile> {
  return new Observable<FsFile>((observer) => {
    const scale = Math.min(
      1,
      (options.maxWidth || maxCanvasSide) / area.width,
      (options.maxHeight || maxCanvasSide) / area.height,
    );
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(area.width * scale));
    canvas.height = Math.max(1, Math.round(area.height * scale));

    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.scale(canvas.width / area.width, canvas.height / area.height);
    context.translate(-area.x, -area.y);
    turn(context, image, area.rotate);
    // The browser has already turned a phone's photo upright from its EXIF
    context.drawImage(image, 0, 0);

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
      // An image read from a .jpg url is typed image/jpg, which no browser writes
    }, original.type.replace(/jpg$/, 'jpeg'), options.quality || 1);
  });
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
