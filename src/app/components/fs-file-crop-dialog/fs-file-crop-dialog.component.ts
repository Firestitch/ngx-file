import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, OnInit,
  computed, inject, signal, viewChild,
} from '@angular/core';


import { MatButton, MatIconButton } from '@angular/material/button';
import {
  MAT_DIALOG_DATA, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogRef, MatDialogTitle,
} from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSlider, MatSliderThumb } from '@angular/material/slider';
import { MatTooltip } from '@angular/material/tooltip';

import { Observable } from 'rxjs';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import {
  CropView, Size, areaToView, clampView, cropImage, getCoverSize, getMaxZoom, getTurnedSize, viewToArea,
} from '../../helpers';
import { FsFileCropArea } from '../../interfaces';
import { FsFile } from '../../models/fs-file';


export interface FsFileCropDialogData {
  /** The image it crops: what the cropped file keeps as its original */
  file: FsFile;
  /** The image's bytes, read while the dialog shows a spinner */
  blob$: Observable<Blob>;
  /** Where it was cropped before, null for a new image */
  area?: FsFileCropArea;
  aspectRatio: number;
  /** Shades the frame's corners, for an image shown in a circle */
  round: boolean;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  /** Picks another image in place of this one. Without it there is no button. */
  browse?: () => void;
}

const keyPan = 10;
const keyZoom = 1.1;
const frameMargin = 24;

/**
 * Crops an image to the frame: drag to move it, zoom with the slider, the
 * wheel or a pinch, and turn it a quarter at a time. The image always fills
 * the frame. Closes with the cropped FsFile, or nothing when canceled.
 */
@Component({
  templateUrl: './fs-file-crop-dialog.component.html',
  styleUrls: ['./fs-file-crop-dialog.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  host: {
    'data-fs': 'file-crop-dialog',
    '[attr.data-fs-state]': 'state()',
  },
  imports: [
    MatButton,
    MatDialogActions,
    MatDialogClose,
    MatDialogContent,
    MatDialogTitle,
    MatIcon,
    MatIconButton,
    MatProgressSpinner,
    MatSlider,
    MatSliderThumb,
    MatTooltip,
  ],
})
export class FsFileCropDialogComponent implements OnInit {

  public readonly data = inject<FsFileCropDialogData>(MAT_DIALOG_DATA);
  public readonly state = signal<'loading' | 'ready' | 'error'>('loading');
  public readonly saving = signal(false);
  public readonly src = signal<string>(null);
  public readonly view = signal<CropView>({ x: .5, y: .5, zoom: 1, rotate: 0 });

  /** The image's own size, before it is turned */
  public readonly size = signal<Size>({ width: 1, height: 1 });
  public readonly turned = computed(() => getTurnedSize(this.size(), this.view().rotate));
  public readonly cover = computed(() => getCoverSize(this.turned(), this.data.aspectRatio));
  public readonly maxZoom = computed(() => getMaxZoom(this.cover(), this.data.minWidth, this.data.minHeight));

  /** The frame on the screen, the largest of its shape the stage has room for */
  public readonly frame = computed<Size>(() => {
    const stage = this._stageSize();

    return getCoverSize({
      width: Math.max(1, stage.width - (frameMargin * 2)),
      height: Math.max(1, stage.height - (frameMargin * 2)),
    }, this.data.aspectRatio);
  });

  /** Screen pixels to one of the image's */
  public readonly scale = computed(() => this.frame().width * this.view().zoom / this.cover().width);

  public readonly transform = computed(() => {
    const { x, y, rotate } = this.view();
    const left = (.5 - x) * this.turned().width * this.scale();
    const top = (.5 - y) * this.turned().height * this.scale();

    return `translate(-50%, -50%) translate(${left}px, ${top}px) rotate(${rotate}deg)`;
  });

  public readonly isReset = computed(() => {
    const { x, y, zoom, rotate } = this.view();

    return x === .5 && y === .5 && zoom === 1 && rotate === 0;
  });

  private readonly _stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly _image = viewChild<ElementRef<HTMLImageElement>>('image');
  private readonly _stageSize = signal<Size>({ width: 1, height: 1 });
  private _pointers = new Map<number, { x: number; y: number }>();
  private _dialogRef = inject<MatDialogRef<FsFileCropDialogComponent, FsFile>>(MatDialogRef);
  private _destroyRef = inject(DestroyRef);

  public ngOnInit(): void {
    this._listenStageSize();
    this._load();
  }

  public loaded(): void {
    const image = this._image().nativeElement;
    this.size.set({ width: image.naturalWidth, height: image.naturalHeight });

    if (this.data.area) {
      const turned = getTurnedSize(this.size(), this.data.area.rotate);
      this._setView(areaToView(this.data.area, turned, getCoverSize(turned, this.data.aspectRatio)));
    }

    this.state.set('ready');
  }

  public failed(): void {
    this.state.set('error');
  }

  public pointerDown(event: PointerEvent): void {
    if (this.state() !== 'ready' || event.button !== 0) {
      return;
    }

    this._stage().nativeElement.setPointerCapture(event.pointerId);
    this._pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  /** One pointer drags the image. Two pinch it, about the point between them. */
  public pointerMove(event: PointerEvent): void {
    if (!this._pointers.has(event.pointerId)) {
      return;
    }

    const before = this._getPinch();
    this._pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const after = this._getPinch();

    this._pan(after.x - before.x, after.y - before.y);

    if (before.distance && after.distance) {
      this._zoomAt(this.view().zoom * after.distance / before.distance, after.x, after.y);
    }
  }

  public pointerUp(event: PointerEvent): void {
    this._pointers.delete(event.pointerId);
  }

  public wheel(event: WheelEvent): void {
    event.preventDefault();

    if (this.state() === 'ready') {
      // A mouse's wheel may count lines, a trackpad counts pixels
      const delta = event.deltaMode ? event.deltaY * 30 : event.deltaY;
      this._zoomAt(this.view().zoom * Math.exp(-delta * .002), event.clientX, event.clientY);
    }
  }

  public keydown(event: KeyboardEvent): void {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => this._pan(keyPan, 0),
      ArrowRight: () => this._pan(-keyPan, 0),
      ArrowUp: () => this._pan(0, keyPan),
      ArrowDown: () => this._pan(0, -keyPan),
      '+': () => this.zoom(this.view().zoom * keyZoom),
      '=': () => this.zoom(this.view().zoom * keyZoom),
      '-': () => this.zoom(this.view().zoom / keyZoom),
    };

    if (this.state() === 'ready' && actions[event.key]) {
      event.preventDefault();
      actions[event.key]();
    }
  }

  public zoom(zoom: number): void {
    this._setView({ ...this.view(), zoom });
  }

  /** A quarter turn, what is at the centre of the frame staying there */
  public rotate(clockwise: boolean): void {
    const { x, y, zoom, rotate } = this.view();

    this._setView({
      x: clockwise ? 1 - y : y,
      y: clockwise ? x : 1 - x,
      zoom,
      rotate: (rotate + (clockwise ? 90 : 270)) % 360 as CropView['rotate'],
    });
  }

  public reset(): void {
    this._setView({ x: .5, y: .5, zoom: 1, rotate: 0 });
  }

  public save(): void {
    this.saving.set(true);

    cropImage(
      this._image().nativeElement,
      this.data.file,
      viewToArea(this.view(), this.turned(), this.cover()),
      {
        maxWidth: this.data.maxWidth,
        maxHeight: this.data.maxHeight,
        quality: this.data.quality,
      },
    )
      .pipe(
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe({
        next: (fsFile) => this._dialogRef.close(fsFile),
        error: () => {
          this.saving.set(false);
          this.failed();
        },
      });
  }

  private _setView(view: CropView): void {
    const turned = getTurnedSize(this.size(), view.rotate);
    const cover = getCoverSize(turned, this.data.aspectRatio);
    const maxZoom = getMaxZoom(cover, this.data.minWidth, this.data.minHeight);

    this.view.set(clampView(view, turned, cover, maxZoom));
  }

  private _pan(left: number, top: number): void {
    const view = this.view();

    this._setView({
      ...view,
      x: view.x - (left / this.scale() / this.turned().width),
      y: view.y - (top / this.scale() / this.turned().height),
    });
  }

  /** Zooms with the point of the image under the pointer staying under it */
  private _zoomAt(zoom: number, clientX: number, clientY: number): void {
    const rect = this._stage().nativeElement.getBoundingClientRect();
    const left = clientX - rect.left - (rect.width / 2);
    const top = clientY - rect.top - (rect.height / 2);
    const before = this.scale();

    this.zoom(zoom);

    const ratio = this.scale() / before;
    this._pan(left * (1 - ratio), top * (1 - ratio));
  }

  private _getPinch(): { x: number; y: number; distance: number } {
    const [first, second = first] = [...this._pointers.values()];

    return {
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
      distance: Math.hypot(first.x - second.x, first.y - second.y),
    };
  }

  private _load(): void {
    this.data.blob$
      .pipe(
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe({
        next: (blob) => {
          const src = URL.createObjectURL(blob);
          this._destroyRef.onDestroy(() => URL.revokeObjectURL(src));
          this.src.set(src);
        },
        error: () => this.failed(),
      });
  }

  private _listenStageSize(): void {
    const observer = new ResizeObserver(([entry]) => {
      this._stageSize.set({ width: entry.contentRect.width, height: entry.contentRect.height });
    });

    observer.observe(this._stage().nativeElement);
    this._destroyRef.onDestroy(() => observer.disconnect());
  }

}
