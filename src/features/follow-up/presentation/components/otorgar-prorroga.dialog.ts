import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { ConfirmationBodyComponent } from '@shared/ui/confirmation/confirmation-body.component';
import { ConfirmationSummaryItem } from '@shared/ui/confirmation/confirmation.types';
import { labelTipoHito } from '@domain/value-objects/tipo-hito.vo';
import { HitoSeguimiento } from '../../domain/entities/agenda-protocolo.entity';
import { OtorgarProrrogaRequest } from '../../domain/ports/IAgendaFollowUpPort';
import { OtorgarProrrogaUseCase } from '../../application/otorgar-prorroga.use-case';

type PasoDialogo = 'editar' | 'confirmar';

const ENTERO_RE = /^-?\d+$/;

function extraerMensajeServidor(err: unknown): string {
  if (err instanceof HttpErrorResponse && err.status === 403) {
    return 'No tiene permiso para otorgar prórrogas.';
  }
  if (typeof err === 'object' && err !== null && 'status' in err && (err as { status?: unknown }).status === 403) {
    return 'No tiene permiso para otorgar prórrogas.';
  }
  if (typeof err === 'object' && err !== null && 'error' in err) {
    const cuerpo = (err as { error?: unknown }).error;
    if (typeof cuerpo === 'string' && cuerpo.trim() !== '') {
      return cuerpo;
    }
    if (typeof cuerpo === 'object' && cuerpo !== null && 'message' in cuerpo) {
      const msg = (cuerpo as { message?: unknown }).message;
      if (typeof msg === 'string' && msg.trim() !== '') {
        return msg;
      }
      if (Array.isArray(msg) && msg.length > 0) {
        const textos = msg.filter((x): x is string => typeof x === 'string' && x.trim() !== '');
        if (textos.length > 0) return textos.join('. ');
      }
    }
  }
  return 'No pudimos otorgar la prórroga. Intente de nuevo.';
}

@Component({
  selector: 'app-otorgar-prorroga-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, ConfirmationBodyComponent],
  template: `
    <app-dialog
      [open]="abierto()"
      heading="Otorgar prórroga"
      [confirmLabel]="etiquetaConfirmar()"
      cancelLabel="Cancelar"
      [confirmDisabled]="confirmarDeshabilitado()"
      [busy]="guardando()"
      busyLabel="Guardando…"
      (confirmed)="alConfirmar()"
      (closed)="alCerrar()"
    >
      @if (hito(); as h) {
        @if (paso() === 'editar') {
          <div class="dlg-cuerpo">
            <p class="dlg-actual">
              Hito: <strong>{{ labelTipoHito(h.tipoHito) }}</strong>
            </p>
            <div class="dlg-campo">
              <label for="prorroga-dias-input">Días de prórroga (opcional)</label>
              <input
                id="prorroga-dias-input"
                type="number"
                step="1"
                min="1"
                [value]="diasTexto()"
                (input)="alEscribirDias($event)"
                (wheel)="bloquearRueda($event)"
                [attr.aria-invalid]="!diasValido()"
              />
              <span class="dlg-ayuda">Si se omite, se usará el valor por defecto del sistema.</span>
              @if (!diasValido()) {
                <span class="dlg-error" role="alert">
                  Ingrese un número entero positivo de días.
                </span>
              }
            </div>
            <div class="dlg-campo">
              <label for="prorroga-motivo-input">Motivo (opcional)</label>
              <textarea
                id="prorroga-motivo-input"
                rows="3"
                [value]="motivoTexto()"
                (input)="alEscribirMotivo($event)"
              ></textarea>
            </div>
          </div>
        } @else {
          <div class="dlg-cuerpo">
            <app-confirmation-body [consequence]="textoConfirmacion()" [summary]="resumen()" />
            @if (errorServidor(); as err) {
              <p class="dlg-error" role="alert">{{ err }}</p>
            }
          </div>
        }
      }
    </app-dialog>
  `,
  styles: [`
    .dlg-cuerpo { display: flex; flex-direction: column; gap: 0.75rem; }
    .dlg-actual { margin: 0; font-size: 0.9375rem; }
    .dlg-campo { display: flex; flex-direction: column; gap: 0.25rem; }
    .dlg-campo label { font-size: 0.875rem; font-weight: 500; }
    .dlg-campo input, .dlg-campo textarea { padding: 0.5rem; border: 1px solid var(--c-border, #d1d5db); border-radius: var(--radius-sm, 0.25rem); font: inherit; }
    .dlg-ayuda { font-size: 0.8125rem; color: var(--c-text-2, #666); }
    .dlg-error { margin: 0; font-size: 0.875rem; color: var(--c-error-text, #991b1b); }
  `],
})
export class OtorgarProrrogaDialogComponent {
  private readonly otorgarProrrogaUseCase = inject(OtorgarProrrogaUseCase);

  readonly protocolId = input.required<string>();
  readonly hito = input<HitoSeguimiento | null>(null);
  readonly otorgada = output<void>();
  readonly cerrado = output<void>();

  readonly paso = signal<PasoDialogo>('editar');
  readonly diasTexto = signal('');
  readonly motivoTexto = signal('');
  readonly guardando = signal(false);
  readonly errorServidor = signal<string | null>(null);

  readonly abierto = computed(() => this.hito() !== null);
  readonly labelTipoHito = labelTipoHito;

  readonly diasEntero = computed<number | null>(() => {
    const texto = this.diasTexto().trim();
    if (texto === '') return null;
    if (!ENTERO_RE.test(texto)) return null;
    const n = Number(texto);
    return Number.isSafeInteger(n) && n >= 1 ? n : null;
  });

  readonly diasValido = computed(() => {
    const texto = this.diasTexto().trim();
    if (texto === '') return true;
    return this.diasEntero() !== null;
  });

  readonly etiquetaConfirmar = computed(() => (this.paso() === 'editar' ? 'Aceptar' : 'Confirmar'));

  /** Solo el formulario inválido; el envío en curso lo muestra `busy` (spec-ui F00 §11 D20, D22). */
  readonly confirmarDeshabilitado = computed(
    () => this.paso() === 'editar' && !this.diasValido(),
  );

  /** Paso «confirmar» con el cuerpo estándar (D21, D22): la pregunta y el motivo como par. */
  readonly textoConfirmacion = computed(() => {
    const h = this.hito();
    if (!h) return '';
    const hito = labelTipoHito(h.tipoHito);
    const dias = this.diasEntero();
    return dias !== null
      ? `¿Otorgar una prórroga de ${dias} día${dias === 1 ? '' : 's'} para ${hito}?`
      : `¿Otorgar una prórroga para ${hito}?`;
  });

  readonly resumen = computed<ConfirmationSummaryItem[]>(() => [
    { label: 'Motivo', value: this.motivoTexto() },
  ]);

  constructor() {
    effect(() => {
      this.hito();
      this.paso.set('editar');
      this.diasTexto.set('');
      this.motivoTexto.set('');
      this.errorServidor.set(null);
      this.guardando.set(false);
    });
  }

  alEscribirDias(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.diasTexto.set(inputEl.value);
  }

  alEscribirMotivo(event: Event): void {
    const inputEl = event.target as HTMLTextAreaElement;
    this.motivoTexto.set(inputEl.value);
  }

  bloquearRueda(event: WheelEvent): void {
    event.preventDefault();
  }

  alConfirmar(): void {
    const h = this.hito();
    if (!h || this.guardando()) return;

    if (this.paso() === 'editar') {
      if (!this.diasValido()) return;
      this.errorServidor.set(null);
      this.paso.set('confirmar');
      return;
    }

    const body: OtorgarProrrogaRequest = {};
    const dias = this.diasEntero();
    const motivo = this.motivoTexto().trim();
    const payload: OtorgarProrrogaRequest = {
      ...(dias !== null ? { dias } : {}),
      ...(motivo !== '' ? { motivo } : {}),
    };
    void body;

    this.guardando.set(true);
    this.errorServidor.set(null);

    this.otorgarProrrogaUseCase.execute(this.protocolId(), h.id, payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.otorgada.emit();
      },
      error: (err: unknown) => {
        this.guardando.set(false);
        this.errorServidor.set(extraerMensajeServidor(err));
      },
    });
  }

  alCerrar(): void {
    if (this.guardando()) return;
    this.cerrado.emit();
  }
}
