import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';

import { MatIcon } from '@angular/material/icon';

import {
  FsFile, FsFileCropArea, FsFileImagePickerComponent, FsFileImagePickerEditDirective,
} from '@firestitch/file';
import { FsMenuModule } from '@firestitch/menu';
import { FsMessage } from '@firestitch/message';


@Component({
  selector: 'file-image-picker-crop',
  templateUrl: './file-image-picker-crop.component.html',
  styleUrls: ['./file-image-picker-crop.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [
    FsFileImagePickerComponent,
    FsFileImagePickerEditDirective,
    FsMenuModule,
    JsonPipe,
    MatIcon,
  ],
})
export class FileImagePickerCropComponent {

  /** What a server would keep of an image saved before: its crop, its original and where it was cropped */
  public readonly savedUrl = `${window.location.origin}/assets/cropped.jpg`;
  public readonly originalUrl = `${window.location.origin}/assets/Ferrari-SF90_Stradale-2020-1600-01.jpg`;
  public readonly cropArea: FsFileCropArea = { x: 780, y: 470, width: 720, height: 720, rotate: 0 };

  public readonly initialsUrl = `${window.location.origin}/assets/initials.svg`;
  public readonly file = signal<FsFile>(null);
  public readonly fileUrl = signal<string>(null);
  public readonly details = signal<Record<string, unknown>>(null);

  private _message = inject(FsMessage);

  public select(file: FsFile): void {
    this.file.set(file);
    this.fileUrl.set(URL.createObjectURL(file.file));
    this._setDetails(file);
  }

  public error(error: { message: string }): void {
    this._message.error(error.message);
  }

  private async _setDetails(file: FsFile): Promise<void> {
    const { width, height } = await file.imageInfo;

    this.details.set({
      name: file.name,
      size: `${Math.round(file.size / 1024)} KB`,
      dimensions: `${width} x ${height}`,
      original: file.original?.name,
      cropArea: file.cropArea,
    });
  }
}
