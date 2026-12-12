import { Component, EventEmitter, ChangeDetectionStrategy, inject } from '@angular/core';

import { FsFile } from '../../../models/fs-file';
import { MAT_DIALOG_DATA, MatDialogTitle, MatDialogContent, MatDialogActions, MatDialogClose } from '@angular/material/dialog';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { FsLabelModule } from '@firestitch/label';
import { MatButton } from '@angular/material/button';

import { FsFileImagePickerReverseLinkComponent } from '../fs-file-image-picker-reverse-link/fs-file-image-picker-reverse-link.component';


@Component({
    templateUrl: 'fs-file-image-picker-dialog.component.html',
    styleUrls: ['./fs-file-image-picker-dialog.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [
        MatDialogTitle,
        CdkScrollable,
        MatDialogContent,
        FsLabelModule,
        MatDialogActions,
        MatButton,
        MatDialogClose,
        FsFileImagePickerReverseLinkComponent,
    ],
})
export class FsFileImagePickerDialogComponent {
  data = inject(MAT_DIALOG_DATA);


  public file: FsFile;
  public reverseUrl = '';
  public height;
  public width;
  public selectUrl: EventEmitter<any>;

  constructor() {
    const data = this.data;


    if (data.file) {
      this.reverseUrl = 'https://images.google.com/searchbyimage?image_url=' + encodeURIComponent(data.file.url);
    }
    this.selectUrl = this.data.selectUrl;
  }

  imageLoad(event: any) {
    this.height = event.target.naturalHeight;
    this.width = event.target.naturalWidth;
  }

  upload() {

  }
}
