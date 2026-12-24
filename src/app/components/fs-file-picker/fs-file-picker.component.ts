import { NgClass, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ContentChild, ContentChildren, EventEmitter, Input, OnDestroy, OnInit, Output, QueryList, TemplateRef, ViewChild, forwardRef, inject } from '@angular/core';
import {
  AbstractControl, AsyncValidator, ControlValueAccessor,
  NG_VALIDATORS, NG_VALUE_ACCESSOR, ValidationErrors,
} from '@angular/forms';

import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';

import { FsApiFile } from '@firestitch/api';
import { FsLabelModule } from '@firestitch/label';

import { Subject } from 'rxjs';

import { FsFilePickerSelectDirective, FsFilePreviewActionDirective } from '../../directives';
import { FsFileLabelDirective } from '../../directives/fs-file-label.directive';
import { FsFilePreviewActionDirective as FsFilePreviewActionDirective_1 } from '../../directives/fs-file-preview-action.directive';
import { FS_FILE_MODULE_CONFIG } from '../../injectors/file-config.injector';
import { FsFileProcessConfig } from '../../interfaces';
import { FsFile } from '../../models/fs-file';
import { FsFileDragBaseComponent } from '../fs-file-drag-base/fs-file-drag-base';
import { FsFilePreviewComponent } from '../fs-file-preview/fs-file-preview.component';
import { FsFileComponent } from '../fs-file/fs-file.component';


@Component({
  selector: 'fs-file-picker',
  templateUrl: './fs-file-picker.component.html',
  styleUrls: ['./fs-file-picker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FsFilePickerComponent),
      multi: true,
    },
    {
      provide: NG_VALIDATORS,
      useExisting: FsFilePickerComponent,
      multi: true,
    },
  ],
  standalone: true,
  imports: [
    FsLabelModule,
    NgTemplateOutlet,
    FsFileComponent,
    NgClass,
    MatProgressSpinner,
    FsFilePreviewComponent,
    FsFilePreviewActionDirective_1,
    MatIcon,
    MatButton,
  ],
})
export class FsFilePickerComponent
  extends FsFileDragBaseComponent
  implements OnInit, ControlValueAccessor, AsyncValidator, OnDestroy {

  @ViewChild(FsFileComponent)
  private _fsFile: FsFileComponent;

  @ViewChild('fileInput')
  public fileInput: any;

  @ContentChildren(FsFileLabelDirective)
  public labels: QueryList<TemplateRef<any>>;

  @ContentChild(FsFilePickerSelectDirective, { read: TemplateRef })
  public filePickerSelectTemplate: TemplateRef<any>;

  @ContentChildren(FsFilePreviewActionDirective)
  public set actionDirectives(actionDirectives: QueryList<FsFilePreviewActionDirective>) {
    this.actions.reset([...actionDirectives.toArray(), ...this.actions.toArray()]);
  }

  @Input() public minWidth = 0;
  @Input() public minHeight = 0;
  @Input() public imageWidth;
  @Input() public imageHeight;
  @Input() public imageQuality;
  @Input() public imageTransform: FsFileProcessConfig['transform'];
  @Input() public label;
  @Input() public showFilename = true;
  @Input() public allowDownload = false;
  @Input() public allowReupload = true;
  @Input() public multiple = false;
  @Input() public allowRemove = false;
  @Input() public showReuploadAction = true;
  @Input() public actions = new QueryList<FsFilePreviewActionDirective>();
  @Input() public showActionOn: 'hover' | 'always' = 'always';

  @Input('url') public set url(url) {
    this.file = url ? new FsFile(url) : null;
  }

  @Input('file') public set file(file: FsFile | FsApiFile | string) {
    if (file instanceof FsApiFile) {
      this._file = new FsFile(file);
    } else if (file instanceof FsFile) {
      this._file = file;
    } else if (file) {
      this._file = new FsFile(file);
    } else {
      this._file = null;
    }
  }

  public get file(): FsFile {
    return this._file;
  }

  @Input()
  public accept: string | string[];


  @Input()
  public set disabled(value) {
    this._disabled = value;
  }

  public get disabled() {
    return this._disabled;
  }

  @Input()
  public previewHeight = 150;

  @Input()
  public previewWidth = 150;

  @Input()
  public uploadIcon = 'upload';

  @Output() public select = new EventEmitter<any>();
  @Output() public remove = new EventEmitter<FsFile>();
  @Output() public download = new EventEmitter<FsFile>();
  @Output() public error = new EventEmitter<any>();

  public instruction = 'Drag & Drop your file or use the button below';
  public processing = false;

  private _destroy$ = new Subject();
  private _disabled: boolean;
  private _file: FsFile;
  private _moduleConfig = inject(FS_FILE_MODULE_CONFIG, { optional: true });
  private _cdRef = inject(ChangeDetectorRef);

  public onChange: any = () => {
    //
  };

  public onTouch: any = () => {
    //
  };

  public registerOnChange(fn): void {
    this.onChange = fn;
  }

  public registerOnTouched(fn): void {
    this.onTouch = fn;
  }

  public ngOnInit() {
    if (this._moduleConfig) {
      if (this.allowDownload === undefined) {
        this.allowDownload = this._moduleConfig.allowDownload;
      }

      if (this.allowRemove === undefined) {
        this.allowRemove = this._moduleConfig.allowRemove;
      }
    }
  }

  // minWidth/minHeight are enforced at selection time by fs-file, which refuses the file
  // outright, so a rejected image never reaches the model for a form validator to see.
  public validate(control: AbstractControl): Promise<ValidationErrors | null> | null {
    return null;
  }

  public clear(): void {
    this.file = null;
    this._cdRef.markForCheck();
  }

  public writeValue(file): void {
    this.file = file;
  }

  public beforeProcessing() {
    this.processing = true;
  }

  public declined() {
    this.processing = false;
    this.file = null;
    this.onChange(null);
    this._cdRef.markForCheck();
  }

  /** The imageTransform was canceled: the file there before stays */
  public canceled() {
    this.processing = false;
    this._cdRef.markForCheck();
  }

  // Mirrors declined(): a file refused by validation (minWidth/minHeight) never reaches
  // selectFile(), which is otherwise the only path that clears the processing spinner.
  public errored(error: any) {
    this.processing = false;
    this.file = null;
    this.onChange(null);
    this._cdRef.markForCheck();
    this.error.emit(error);
  }

  /** Opens the file chooser, as a click on the picker does */
  public browse(): void {
    if (!this.disabled) {
      this._fsFile?.fileInput.nativeElement.click();
    }
  }

  public selectFile(fsFile: FsFile) {
    if (!this.multiple) {
      this.file = fsFile;
      this.onChange(fsFile);
    }

    this.processing = false;
    this.select.emit(fsFile);
  }

  public removeFile(e: { event: MouseEvent }) {
    e.event.stopPropagation();
    e.event.preventDefault();

    // Captured before clear() nulls it, so consumers that persist the removal
    // server-side still know which file the X was clicked on.
    const file = this.file;

    this.onChange(null);
    this.clear();
    this.remove.emit(file);
  }

  public actionClick(event: { event: MouseEvent }) {
    event.event.stopPropagation();
  }

  public downloadClicked(event: { event: MouseEvent; file: FsFile }) {
    event.event.stopPropagation();

    if (this.download.observers.length) {
      event.event.preventDefault();
      this.download.emit(event.file);
    } else if (event.file?.url) {
      window.open(event.file.url, '_blank');
    }
  }

  public ngOnDestroy(): void {
    this._destroy$.next(null);
    this._destroy$.complete();
  }

}
