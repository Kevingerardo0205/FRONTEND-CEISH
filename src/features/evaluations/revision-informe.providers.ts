import { Provider } from '@angular/core';
import { DescargarArchivoInformeUseCase } from './application/descargar-archivo-informe.use-case';
import { EntregarRevisionInformeUseCase } from './application/entregar-revision-informe.use-case';
import { ObtenerAsignacionesInformeUseCase } from './application/obtener-asignaciones-informe.use-case';
import { IRevisionInformePort } from './domain/revision-informe.port';
import { RevisionInformeHttpAdapter } from './infrastructure/revision-informe-http.adapter';

/** Raíz de composición de F12: port → adapter HTTP y casos de uso de la bandeja de informes. */
export const REVISION_INFORME_PROVIDERS: Provider[] = [
  { provide: IRevisionInformePort, useClass: RevisionInformeHttpAdapter },
  ObtenerAsignacionesInformeUseCase,
  EntregarRevisionInformeUseCase,
  DescargarArchivoInformeUseCase,
];
