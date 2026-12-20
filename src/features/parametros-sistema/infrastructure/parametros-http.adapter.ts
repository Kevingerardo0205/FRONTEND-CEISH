import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiClientService } from '@infrastructure/api/api-client.service';
import { ENDPOINTS } from '@infrastructure/api/endpoints.constant';
import { ActualizarParametroResultado, ParametroSistema } from '../domain/parametro.model';
import { ParametrosPort } from '../domain/parametros.port';
import { ParametrosMapper } from './parametros.mapper';

@Injectable()
export class ParametrosHttpAdapter extends ParametrosPort {
  private readonly apiClient = inject(ApiClientService);

  listar(): Observable<ParametroSistema[]> {
    return this.apiClient
      .get<unknown>(ENDPOINTS.SISTEMA.PARAMETROS)
      .pipe(map((body) => ParametrosMapper.toLista(body)));
  }

  actualizar(clave: string, valor: number): Observable<ActualizarParametroResultado> {
    return this.apiClient
      .put<unknown>(ENDPOINTS.SISTEMA.PARAMETRO_POR_CLAVE(clave), { valor })
      .pipe(map((body) => ParametrosMapper.toActualizarResultado(body)));
  }
}
