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
import { DialogComponent } from '@shared/ui/dialog/dialog.component';
import { ConfirmationBodyComponent } from '@shared/ui/confirmation/confirmation-body.component';
import { ConfirmationSummaryItem } from '@shared/ui/confirmation/confirmation.types';
import {
  ActualizarParametroResultado,
  ParametroSistema,
} from '../domain/parametro.model';
import { ParametrosPort } from '../domain/parametros.port';
import { ayudaParametro, nombreParametro, textoAlcance } from './parametros-catalogo';

type PasoDialogo = 'editar' | 'confirmar';

const ENTERO_RE = /^-?\d+$/;

function extraerMensajeServidor(err: unknown): string {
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
  return 'No pudimos guardar el parámetro. Intente de nuevo.';
}

@Component({
  selector: 'app-editar-parametro-dialog',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogComponent, ConfirmationBodyComponent],
  template: `
    <app-dialog
      [open]="abierto()"
      [heading]="titulo()"
      [confirmLabel]="etiquetaConfirmar()"
      cancelLabel="Cancelar"
      [confirmDisabled]="confirmarDeshabilitado()"
      [busy]="guardando()"
      busyLabel="Guardando…"
      (confirmed)="alConfirmar()"
      (closed)="alCerrar()"
    >
      @if (parametro(); as p) {
        @if (paso() === 'editar') {
          <div class="dlg-cuerpo">
            <p class="dlg-actual">
              Valor actual: <strong>{{ p.valor }} {{ p.unidad }}</strong>
            </p>
            <div class="dlg-campo">
              <label for="param-valor-input">Nuevo valor ({{ p.unidad }})</label>
              <input
                id="param-valor-input"
                type="number"
                step="1"
                [min]="p.minimo"
                [max]="p.maximo"
                [value]="valorTexto()"
                (input)="alEscribirValor($event)"
                (wheel)="bloquearRueda($event)"
                [attr.aria-invalid]="!valorValido()"
              />
              <span class="dlg-ayuda">entre {{ p.minimo }} y {{ p.maximo }}</span>
              @if (ayuda(); as textoAyuda) {
                <span class="dlg-ayuda">{{ textoAyuda }}</span>
              }
              @if (!valorValido()) {
                <span class="dlg-error" role="alert">
                  Ingrese un número entero entre {{ p.minimo }} y {{ p.maximo }}.
                </span>
              }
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
  styleUrl: './editar-parametro.dialog.scss',
})
export class EditarParametroDialogComponent {
  private readonly port = inject(ParametrosPort);

  readonly parametro = input<ParametroSistema | null>(null);
  readonly guardado = output<ActualizarParametroResultado>();
  readonly cerrado = output<void>();

  readonly paso = signal<PasoDialogo>('editar');
  readonly valorTexto = signal('');
  readonly guardando = signal(false);
  readonly errorServidor = signal<string | null>(null);

  readonly abierto = computed(() => this.parametro() !== null);
  readonly nombre = computed(() => {
    const p = this.parametro();
    return p ? nombreParametro(p) : '';
  });
  readonly titulo = computed(() => `Editar ${this.nombre()}`);
  readonly alcance = computed(() => {
    const p = this.parametro();
    return p ? textoAlcance(p.alcance) : '';
  });
  readonly ayuda = computed(() => {
    const p = this.parametro();
    return p ? ayudaParametro(p.clave) : null;
  });

  readonly valorEntero = computed<number | null>(() => {
    const texto = this.valorTexto().trim();
    if (!ENTERO_RE.test(texto)) return null;
    const n = Number(texto);
    return Number.isSafeInteger(n) ? n : null;
  });

  readonly valorValido = computed(() => {
    const p = this.parametro();
    const n = this.valorEntero();
    if (!p || n === null) return false;
    return n >= p.minimo && n <= p.maximo;
  });

  readonly etiquetaConfirmar = computed(() => (this.paso() === 'editar' ? 'Aceptar' : 'Confirmar'));

  /** Solo el formulario inválido; el envío en curso lo muestra `busy` (spec-ui F00 §11 D20, D22). */
  readonly confirmarDeshabilitado = computed(
    () => this.paso() === 'editar' && !this.valorValido(),
  );

  /** Paso «confirmar» con el cuerpo estándar (D21, D22): la pregunta A→B y el alcance como par. */
  readonly textoConfirmacion = computed(() => {
    const p = this.parametro();
    return p ? `¿Cambiar ${this.nombre()} de ${p.valor} a ${this.valorEntero()}?` : '';
  });

  readonly resumen = computed<ConfirmationSummaryItem[]>(() => [
    { label: 'Alcance', value: this.alcance() },
  ]);

  constructor() {
    effect(() => {
      const p = this.parametro();
      this.paso.set('editar');
      this.valorTexto.set(p ? String(p.valor) : '');
      this.errorServidor.set(null);
      this.guardando.set(false);
    });
  }

  alEscribirValor(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    this.valorTexto.set(inputEl.value);
  }

  bloquearRueda(event: WheelEvent): void {
    event.preventDefault();
  }

  alConfirmar(): void {
    const p = this.parametro();
    if (!p || this.guardando()) return;

    if (this.paso() === 'editar') {
      if (!this.valorValido()) return;
      this.errorServidor.set(null);
      this.paso.set('confirmar');
      return;
    }

    const nuevoValor = this.valorEntero();
    if (nuevoValor === null) return;

    this.guardando.set(true);
    this.errorServidor.set(null);

    this.port.actualizar(p.clave, nuevoValor).subscribe({
      next: (resultado) => {
        this.guardando.set(false);
        this.guardado.emit(resultado);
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
