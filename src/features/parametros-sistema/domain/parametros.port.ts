import { Observable } from 'rxjs';
import { ActualizarParametroResultado, ParametroSistema } from './parametro.model';

export abstract class ParametrosPort {
  abstract listar(): Observable<ParametroSistema[]>;
  abstract actualizar(clave: string, valor: number): Observable<ActualizarParametroResultado>;
}
