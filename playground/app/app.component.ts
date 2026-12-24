import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { MatIconRegistry } from '@angular/material/icon';

import { environment } from '../environments/environment';
import { FsExampleModule } from '@firestitch/example';
import { SingleFileSelectComponent } from './components/single-file-select/single-file-select.component';
import { MultipleFileSelectComponent } from './components/multiple-file-select/multiple-file-select.component';
import { FilePickerFormComponent } from './components/file-picker-form/file-picker-form.component';
import { FilePickerMinDimensionsComponent } from './components/file-picker-min-dimensions/file-picker-min-dimensions.component';
import { ImageFileManipulationComponent } from './components/image-file-manipulation/image-file-manipulation.component';
import { FilePickerExistingFileComponent } from './components/file-picker-existing-file/file-picker-existing-file.component';
import { FileImagePickerComponent } from './components/file-image-picker/file-image-picker.component';
import { FileImagePickerCropComponent } from './components/file-image-picker-crop/file-image-picker-crop.component';
import { FilePreviewComponent } from './components/file-preview/file-preview.component';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [
        FsExampleModule,
        SingleFileSelectComponent,
        MultipleFileSelectComponent,
        FilePickerFormComponent,
        FilePickerMinDimensionsComponent,
        ImageFileManipulationComponent,
        FilePickerExistingFileComponent,
        FileImagePickerComponent,
        FileImagePickerCropComponent,
        FilePreviewComponent,
    ],
})
export class AppComponent {
  private _iconRegistry = inject(MatIconRegistry);


  public config = environment;

  constructor() {
    this._iconRegistry.setDefaultFontSetClass('material-symbols-outlined');
  }
}
