import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ValidateDocumentaryUseCase } from './validate-documentary.use-case';

/**
 * F02 E19: cierra la recepción con una sola llamada, `POST …/finalize`. `verify` también la cierra
 * (spec-003 RF-14.18): encadenar las dos devuelve 409, y `verify` no envía ningún correo.
 */
@Injectable({ providedIn: 'root' })
export class FinalizeDocumentaryValidationUseCase {
  private validateDocumentary = inject(ValidateDocumentaryUseCase);

  execute(protocolId: string): Observable<{ message?: string; ceishCode?: string; code?: string }> {
    return this.validateDocumentary.execute(protocolId);
  }
}
