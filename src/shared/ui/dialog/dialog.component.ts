import { A11yModule } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  output,
} from '@angular/core';
import { DIALOG_DEFAULT_BUSY_LABEL, DIALOG_TONES, DialogTone } from './dialog-tone';

let nextId = 0;

/**
 * Ventana flotante de confirmación (spec-ui F00 §5 y §6.2).
 * Úsala solo para acciones irreversibles (enviar un correo oficial, firmar); para lo
 * reversible se usa UndoToast. El foco queda atrapado dentro, Esc la cierra y al cerrarse
 * el foco vuelve al elemento que la abrió.
 *
 * Las confirmaciones de un paso se abren con `ConfirmationService` (§11 D18), que usa este
 * componente; escribirlo en una plantilla queda para las confirmaciones de dos pasos (D22).
 */
@Component({
  selector: 'app-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [A11yModule],
  templateUrl: './dialog.component.html',
  styleUrl: './dialog.component.scss',
})
export class DialogComponent {
  readonly heading = input.required<string>();
  readonly confirmLabel = input('Confirmar');
  readonly cancelLabel = input('Cancelar');
  readonly confirmDisabled = input(false);
  /** Variante por tipo de acción (§11 D19). Sin variante se ve como antes de T14d. */
  readonly tone = input<DialogTone | null>(null);
  /** La acción está en curso (§11 D20): botones deshabilitados y Esc o Cancelar no cierran. */
  readonly busy = input(false);
  /** Texto del botón principal en curso; por defecto, el de la variante. */
  readonly busyLabel = input<string | null>(null);
  readonly open = model(false);

  /** El diálogo no se cierra solo al confirmar: la pantalla decide cuándo cerrarlo. */
  readonly confirmed = output<void>();
  readonly closed = output<void>();

  readonly headingId = `dialog-heading-${nextId++}`;

  readonly icon = computed(() => {
    const tone = this.tone();
    return tone ? DIALOG_TONES[tone].icon : null;
  });

  readonly primaryLabel = computed(() => {
    if (!this.busy()) return this.confirmLabel();
    const tone = this.tone();
    return this.busyLabel() ?? (tone ? DIALOG_TONES[tone].busyLabel : DIALOG_DEFAULT_BUSY_LABEL);
  });

  close(): void {
    if (!this.open() || this.busy()) return;
    this.open.set(false);
    this.closed.emit();
  }

  confirm(): void {
    if (this.busy() || this.confirmDisabled()) return;
    this.confirmed.emit();
  }
}
