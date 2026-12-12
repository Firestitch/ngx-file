import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { MatAnchor } from '@angular/material/button';


/**
 * Its own component because from Angular Material 20 MatAnchor is the same class as MatButton: a
 * template that uses both gets the class twice and Angular throws NG0300 on every button in it.
 */
@Component({
  selector: 'fs-file-image-picker-reverse-link',
  templateUrl: './fs-file-image-picker-reverse-link.component.html',
  styleUrls: ['./fs-file-image-picker-reverse-link.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [MatAnchor],
})
export class FsFileImagePickerReverseLinkComponent {

  @Input()
  public url: string;

}
