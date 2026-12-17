import { Directive } from '@angular/core';


/**
 * Marks the one control an fs-file-image-picker sets in a cutout at its
 * bottom-right edge, in place of its own camera button: an edit button that
 * opens the app's fs-menu (Upload image, which calls the picker's browse(),
 * and the app's own entries), or any small round button.
 */
@Directive({
  selector: '[fsFileImagePickerEdit]',
  standalone: true,
})
export class FsFileImagePickerEditDirective {}
