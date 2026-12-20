import { AlcanceParametro, ParametroSistema } from '../domain/parametro.model';
import { StatusTone } from '@shared/ui/status-chip/status-chip.component';

export interface GrupoParametrosDefinicion {
  readonly id: string;
  readonly titulo: string;
  readonly claves: readonly string[];
}

export const GRUPOS_PARAMETROS: readonly GrupoParametrosDefinicion[] = [
  {
    id: 'subsanacion-condiciones',
    titulo: 'Subsanación y condiciones',
    claves: ['plazo_subsanacion_documental_dias', 'plazo_condicion_dias'],
  },
  {
    id: 'revision-evaluaciones',
    titulo: 'Revisión y entrega de evaluaciones',
    claves: [
      'plazo_revision_oficio_dias',
      'entrega_evaluacion_dias_habiles_tras_reunion',
      'evaluador_urgente_umbral_dias',
    ],
  },
  {
    id: 'alertas-convocatoria',
    titulo: 'Alertas por falta de convocatoria',
    claves: ['dias_max_sin_convocatoria', 'dias_alerta_normativo_sin_convocatoria'],
  },
  {
    id: 'seguimiento',
    titulo: 'Seguimiento',
    claves: [
      'plazo_observaciones_seguimiento_dias',
      'aviso_hito_seguimiento_offset_1_dias',
      'aviso_hito_seguimiento_offset_2_dias',
    ],
  },
];

export const NOMBRES_PARAMETRO: Readonly<Record<string, string>> = {
  plazo_subsanacion_documental_dias: 'Plazo para subsanar documentación incompleta',
  plazo_condicion_dias: 'Plazo para cumplir las condiciones de una aprobación condicionada',
  plazo_revision_oficio_dias: 'Días mínimos de revisión antes de la reunión del pleno',
  entrega_evaluacion_dias_habiles_tras_reunion:
    'Plazo para entregar la evaluación tras la reunión',
  evaluador_urgente_umbral_dias: 'Días restantes para marcar una evaluación como urgente',
  dias_max_sin_convocatoria: 'Días máximos sin convocatoria antes de alertar',
  dias_alerta_normativo_sin_convocatoria: 'Días restantes del plazo normativo para alertar',
  plazo_observaciones_seguimiento_dias: 'Plazo para corregir un informe de seguimiento observado',
  aviso_hito_seguimiento_offset_1_dias:
    'Primer aviso al investigador antes de la fecha límite de un informe',
  aviso_hito_seguimiento_offset_2_dias:
    'Segundo aviso al investigador antes de la fecha límite de un informe',
};

export const AYUDAS_PARAMETRO: Readonly<Record<string, string>> = {
  aviso_hito_seguimiento_offset_2_dias: 'El primer aviso debe ser mayor que el segundo',
};

export function nombreParametro(parametro: ParametroSistema): string {
  return NOMBRES_PARAMETRO[parametro.clave] ?? parametro.descripcion;
}

export function ayudaParametro(clave: string): string | null {
  return AYUDAS_PARAMETRO[clave] ?? null;
}

export function textoAlcance(alcance: AlcanceParametro): string {
  return alcance === 'INMEDIATO'
    ? 'Se aplica de inmediato'
    : 'Afecta solo lo que se calcule después';
}

export function tonoAlcance(alcance: AlcanceParametro): StatusTone {
  return alcance === 'INMEDIATO' ? 'ambar' : 'azul';
}
