import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ContentChild, ContentChildren, EventEmitter, HostBinding, Input, Output, QueryList, TemplateRef, ViewChild, inject } from '@angular/core';

import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';

import { FsFileHintDirective, FsFileImagePickerEditDirective, FsFileLabelDirective, FsFilePreviewActionDirective } from '../../directives';
import { FsFilePickerSelectDirective } from '../../directives/fs-file-picker-select.directive';
import { FsFilePreviewActionDirective as FsFilePreviewActionDirective_1 } from '../../directives/fs-file-preview-action.directive';
import { FsFile } from '../../models/fs-file';
import { FsFileActionsComponent } from '../fs-file-actions/fs-file-actions.component';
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
  @Input() public showUploadAction = true;
  @Input() public showReuploadAction = true;
  @Input() public showActionOn: 'hover' | 'always' = 'always';

  /**
   * Whether to show the border around the empty (unselected) placeholder.
   * - `true` (default): the placeholder shows a circular border.
   * - `false`: the placeholder shows no border.
   *
   * A selected image never shows a border regardless of this value.
   */
  @Input() public border = true;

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

  private _previousFile: FsFile;
  private _dialog = inject(MatDialog);
  private _cdRef = inject(ChangeDetectorRef);

  public get file(): FsFile {
    return this._file;
  }

  @ViewChild(FsFilePickerComponent)
  private _filePicker: FsFilePickerComponent;

  @HostBinding('class.fs-file-image-picker-has-edit')
  public get hasEdit(): boolean {
    return !!this.editDirective;
  }

  /** The edit control and its cutout are sized from the diameter */
  @HostBinding('style.--fs-file-image-picker-diameter')
  public get diameterStyle(): string {
    return `${this.previewDiameter}px`;
  }

  @HostBinding('class.fs-file-image-picker-border')
  public get _border(): boolean {
    return this.border;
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

}
