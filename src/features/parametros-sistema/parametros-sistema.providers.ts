import { Provider } from '@angular/core';
import { ParametrosPort } from './domain/parametros.port';
import { ParametrosHttpAdapter } from './infrastructure/parametros-http.adapter';

/**
 * Raíz de composición de Parámetros del Sistema (plan §3).
 * Se registra en los `providers` de la ruta `/configuracion/parametros`.
 */
export const PARAMETROS_SISTEMA_PROVIDERS: Provider[] = [
  { provide: ParametrosPort, useClass: ParametrosHttpAdapter },
];