import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { IRevisionInformePort } from '../domain/revision-informe.port';

/**
 * F12 D4/D5: URL firmada de descarga para la clave del informe del investigador
 * (`rutaInformeInvestigador`) o del Anexo 19 propio (`rutaInformePdf`).
 */
@Injectable()
export class DescargarArchivoInformeUseCase {
  private readonly port = inject(IRevisionInformePort);

  execute(clave: string): Observable<{ downloadUrl: string }> {
    return this.port.urlDescarga(clave);
  }
}
