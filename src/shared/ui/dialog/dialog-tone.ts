/**
 * Variantes del Dialog por tipo de acción irreversible (spec-ui F00 §11 D19).
 * - `envio`: algo sale hacia otra persona o instancia (un envío, una entrega, un correo).
 * - `decision`: se registra una decisión o un hecho oficial que no se cambia.
 * - `peligro`: se quita un acceso o se sobrescribe algo sin copia.
 */
export type DialogTone = 'envio' | 'decision' | 'peligro';

export interface DialogToneStyle {
  /** Ligadura de Material Icons; el ícono es decorativo. */
  readonly icon: string;
  /** Texto del botón principal mientras la acción está en curso (D20). */
  readonly busyLabel: string;
}

export const DIALOG_TONES: Readonly<Record<DialogTone, DialogToneStyle>> = {
  envio: { icon: 'send', busyLabel: 'Enviando…' },
  decision: { icon: 'gavel', busyLabel: 'Registrando…' },
  peligro: { icon: 'warning', busyLabel: 'Procesando…' },
};

/** Texto «enviando» cuando no hay variante ni texto propio. */
export const DIALOG_DEFAULT_BUSY_LABEL = 'Procesando…';
