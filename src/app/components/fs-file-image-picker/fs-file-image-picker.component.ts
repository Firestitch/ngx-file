import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ContentChild, ContentChildren, DestroyRef, ElementRef, EventEmitter, HostBinding, Input, Output, QueryList, TemplateRef, ViewChild, inject, signal } from '@angular/core';

import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';

import { Observable, defer, of } from 'rxjs';
import { filter, tap } from 'rxjs/operators';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { FsFileHintDirective, FsFileImagePickerEditDirective, FsFileLabelDirective, FsFilePreviewActionDirective } from '../../directives';
import { FsFilePickerSelectDirective } from '../../directives/fs-file-picker-select.directive';
import { FsFilePreviewActionDirective as FsFilePreviewActionDirective_1 } from '../../directives/fs-file-preview-action.directive';
import { hasLightEdge } from '../../helpers';
import { FsFileCropArea } from '../../interfaces';
import { FsFile } from '../../models/fs-file';
import { FsFileActionsComponent } from '../fs-file-actions/fs-file-actions.component';
import { FsFileCropDialogComponent, FsFileCropDialogData } from '../fs-file-crop-dialog/fs-file-crop-dialog.component';
import { FsFilePickerComponent } from '../fs-file-picker/fs-file-picker.component';

import { FsFileImagePickerDialogComponent } from './fs-file-image-picker-dialog/fs-file-image-picker-dialog.component';


@Component({
  selector: 'fs-file-image-picker',
  templateUrl: './fs-file-image-picker.component.html',
  styleUrls: ['./fs-file-image-picker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    FsFilePickerComponent,
    FsFilePickerSelectDirective,
    MatIcon,
    FsFileActionsComponent,
    FsFilePreviewActionDirective_1,
  ],
})
export class FsFileImagePickerComponent {

  @ContentChild(FsFileLabelDirective, { read: TemplateRef })
  public labelTemplate: TemplateRef<any>;

  @ContentChild(FsFileHintDirective, { read: TemplateRef })
  public hintTemplate: TemplateRef<any>;

  /** The app's edit control, set in a cutout at the bottom-right edge in place of the camera */
  @ContentChild(FsFileImagePickerEditDirective)
  public editDirective: FsFileImagePickerEditDirective;

  @ContentChildren(FsFilePreviewActionDirective)
  public set actionDirectives(actionDirectives: QueryList<FsFilePreviewActionDirective>) {
    this.actions.reset([...actionDirectives.toArray(), ...this.actions.toArray()]);
  }

  @Input() public imageQuality: number;
  @Input() public borderRadius = '100%';
  @Input() public imageWidth;
  @Input() public imageHeight;
  @Input() public previewDiameter = 80;
  @Input() public previewFit = 'cover';
  @Input() public label = '';
  @Input() public minWidth = 0;
  @Input() public minHeight = 0;
  @Input() public disabled = false; 
  @Input() public actions = new QueryList<FsFilePreviewActionDirective>();
  /** Whether there is a camera button while there is no image */
  @Input() public showUploadAction = true;

  /** Whether there is a camera or pencil button once there is an image */
  @Input() public showReuploadAction = true;
  @Input() public showActionOn: 'hover' | 'always' = 'always';

  /** @deprecated Does nothing: the empty placeholder is a grey tile, never an outline */
  @Input() public border = true;

  /**
   * Opens a dialog to crop an image before it is selected, and edit its crop
   * again after. The frame has the shape of imageWidth by imageHeight, square
   * without them. The selected file is the crop: its `original` is the image
   * as it was picked, and its `cropArea` the part of it kept. An SVG becomes a
   * PNG. Turn it off where the image may have any shape, or stays an SVG.
   */
  @Input() public crop = true;

  /** The original of the image at `url`: what its crop is edited from. Without it the image is only replaced */
  @Input() public originalUrl: string;

  /** The part of the original the image at `url` keeps, where the crop dialog opens */
  @Input() public cropArea: FsFileCropArea;

  @Input('url') public set url(url) {
    this._previousFile = this._file;
    this._file = url ? new FsFile(url) : null;
  }

  @Output() public select = new EventEmitter<any>();
  @Output() public error = new EventEmitter<any>();
  @Output() public selectUrl = new EventEmitter<any>();

  public _file: FsFile;
  public preview: string;
  public processing = false;

  /**
   * Whether the image has a light grey outline: its edge is nearly white, or
   * the browser does not let it be read. The outline barely shows on a darker one.
   */
  public readonly outlined = signal(false);

  private _previousFile: FsFile;
  private _dialog = inject(MatDialog);
  private _cdRef = inject(ChangeDetectorRef);
  private _destroyRef = inject(DestroyRef);
  private _el = inject<ElementRef<HTMLElement>>(ElementRef);
  private _cropDialogRef: MatDialogRef<FsFileCropDialogComponent, FsFile>;

  constructor() {
    this._listenImage();
  }

  public get file(): FsFile {
    return this._file;
  }

  @ViewChild(FsFilePickerComponent)
  private _filePicker: FsFilePickerComponent;

  @HostBinding('class.fs-file-image-picker-has-edit')
  public get hasEdit(): boolean {
    return !!this.editDirective ||
      (!this.disabled && (this._file ? this.showReuploadAction : this.showUploadAction));
  }

  @HostBinding('class.fs-file-image-picker-edit-on-hover')
  public get editOnHover(): boolean {
    return this.showActionOn === 'hover';
  }

  /**
   * Whether there is a crop to edit, which takes the original: an image just
   * picked, or one with an originalUrl. An app's edit menu shows its own Crop
   * entry by this.
   */
  public get canCrop(): boolean {
    return this.crop && !this.disabled && !!(this._file?.original || (this._file?.url && this.originalUrl));
  }

  /** The edit control and its cutout are sized from the diameter */
  @HostBinding('style.--fs-file-image-picker-diameter')
  public get diameterStyle(): string {
    return `${this.previewDiameter}px`;
  }

  public beforeProcessing(fsFiles: FsFile[]) {
    this.processing = true;
  }

  public selectFile(file): void {
    this._previousFile = this._file;
    this._file = file;
    this.processing = false;
    
    setTimeout(() => {
      this.select.emit(file);
    });    
  }

  /** Opens the file chooser: what an edit menu's "Upload image" entry calls */
  public browse(): void {
    this._filePicker?.browse();
  }

  /** What a picked image goes through before it is selected */
  public cropSelected = (fsFile: FsFile): Observable<FsFile> => this._openCropDialog(fsFile);

  /** Crops the image there again, where it was left: what an edit menu's "Crop" entry calls */
  public editCrop(): void {
    if (!this.canCrop) {
      return;
    }

    this._getCropDialog()
      .pipe(
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe((fsFile) => {
        this.selectFile(fsFile);
        this._cdRef.markForCheck();
      });
  }

  public cancel(): void {
    this._file = this._previousFile;
    this._previousFile = null;
    this._cdRef.markForCheck();
  }

  public clicked(event: KeyboardEvent): void {
    if (this.disabled) {
      return;
    }

    if (event.shiftKey) {
      event.preventDefault();

      this._dialog.open(FsFileImagePickerDialogComponent, {
        data: {
          file: this._file,
          selectUrl: this.selectUrl,
        },
        width: '500px',
        autoFocus: false,
      });
    }
  }

  /** The preview's image is drawn by a component inside: its load event, which does not bubble, is captured */
  private _listenImage(): void {
    const update = ({ type, target }: Event): void => {
      if (target instanceof HTMLImageElement) {
        // A 1x1 pixel stands in for an image that is missing, which has its own tile
        const hasImage = type === 'load' && target.naturalWidth > 1 && target.naturalHeight > 1;
        this.outlined.set(hasImage && hasLightEdge(target) !== false);
      }
    };

    ['load', 'error'].forEach((type) => {
      this._el.nativeElement.addEventListener(type, update, true);
    });
  }

  private _getCropDialog(): Observable<FsFile> {
    return this._file.original ?
      this._openCropDialog(this._file.original, this._file.cropArea) :
      this._openCropDialog(new FsFile(this.originalUrl), this.cropArea);
  }

  /** Emits the cropped file, or completes without one when it is canceled */
  private _openCropDialog(file: FsFile, area?: FsFileCropArea): Observable<FsFile> {
    return defer(() => {
      const aspectRatio = (Number(this.imageWidth) / Number(this.imageHeight)) || 1;
      const data: FsFileCropDialogData = {
        file,
        area,
        aspectRatio,
        blob$: this._getBlob(file),
        round: aspectRatio === 1,
        minWidth: Number(this.minWidth),
        minHeight: Number(this.minHeight),
        maxWidth: Number(this.imageWidth) || null,
        maxHeight: Number(this.imageHeight) || null,
        quality: Number(this.imageQuality) || 1,
        // An app's own edit menu has its upload entry
        browse: this.editDirective ? null : () => this.browse(),
      };

      // "Change image" picked another one: its dialog takes the place of this one
      this._cropDialogRef?.close();
      const dialogRef = this._dialog.open<FsFileCropDialogComponent, FsFileCropDialogData, FsFile>(
        FsFileCropDialogComponent, {
          data,
          width: '500px',
          maxWidth: '95vw',
          autoFocus: false,
        },
      );
      this._cropDialogRef = dialogRef;

      return dialogRef.afterClosed()
        .pipe(
          tap(() => {
            // A closed dialog cannot be closed again
            if (this._cropDialogRef === dialogRef) {
              this._cropDialogRef = null;
            }
          }),
        );
    })
      .pipe(
        filter((fsFile) => !!fsFile),
      );
  }

  private _getBlob(file: FsFile): Observable<Blob> {
    if (!file.url) {
      return of(file.file);
    }

    // Not from the browser's cache: the copy an <img> left there has no CORS
    // headers, and a crop needs to read the pixels
    return defer(async () => {
      const response = await fetch(file.url, { cache: 'no-store' });

      if (!response.ok) {
        throw new Error(`Failed to load ${file.url}`);
      }

      return response.blob();
    });
  }

}
