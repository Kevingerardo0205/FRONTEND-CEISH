export type AlcanceParametro = 'FUTURO' | 'INMEDIATO';

export interface ParametroSistema {
  clave: string;
  valor: number;
  descripcion: string;
  tipoDato: string;
  unidad: string;
  minimo: number;
  maximo: number;
  alcance: AlcanceParametro;
  actualizadoPor: string | null;
  fechaActualizacion: string | null;
  valido: boolean;
}

export interface ActualizarParametroResultado {
  cambio: boolean;
}
