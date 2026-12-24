import type { Observable } from 'rxjs';

import type { FsFile } from '../models/fs-file';


export interface FsFileProcessConfig {
  orientate?: boolean;
  quality?: number;
  format?: 'jpg' | 'png';
  maxWidth?: number;
  maxHeight?: number;
  minWidth?: number;
  minHeight?: number;

  /**
   * Makes the image that is used, in place of the automatic turn and shrink.
   * Completing without one cancels the selection.
   */
  transform?: (fsFile: FsFile) => Observable<FsFile>;
}
