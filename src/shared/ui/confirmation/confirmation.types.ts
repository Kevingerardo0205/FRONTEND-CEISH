import { Observable } from 'rxjs';
import { DialogTone } from '../dialog/dialog-tone';

/** Tipo de acción irreversible (spec-ui F00 §11 D19); es la variante del Dialog. */
export type ConfirmationKind = DialogTone;

/** Un par del resumen del objeto (§11 D21). Un valor con varios elementos va como lista. */
export interface ConfirmationSummaryItem {
  readonly label: string;
  readonly value: string | readonly string[] | null | undefined;
}

/** Lo que pide una pantalla para confirmar una acción irreversible (§11 D18). */
export interface ConfirmationRequest<T> {
  readonly kind: ConfirmationKind;
  /** Título con la acción en verbo: «Enviar el dictamen final». */
  readonly heading: string;
  /** Qué pasa y por qué no se deshace, en lenguaje del comité. */
  readonly consequence: string;
  readonly summary?: readonly ConfirmationSummaryItem[];
  /** Verbo concreto: nunca «Confirmar», «Aceptar» ni «Sí». */
  readonly confirmLabel: string;
  readonly cancelLabel?: string;
  /** Texto del botón principal en curso; por defecto, el de la variante (D20). */
  readonly busyLabel?: string;
  /** La acción; normalmente el `execute()` del caso de uso. Se llama solo al confirmar. */
  readonly action: () => Observable<T>;
}

/** Lo que dibuja el anfitrión: la solicitud sin la acción, y si está en curso. */
export interface ConfirmationView {
  readonly kind: ConfirmationKind;
  readonly heading: string;
  readonly consequence: string;
  readonly summary: readonly ConfirmationSummaryItem[];
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  readonly busyLabel: string | null;
  readonly busy: boolean;
}
