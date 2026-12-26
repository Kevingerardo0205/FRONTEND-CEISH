import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';

import { labelTipoHito } from '@domain/value-objects/tipo-hito.vo';
import { StatusChipComponent, StatusTone } from '@shared/ui/status-chip/status-chip.component';
import {
  EmptyStateComponent,
  ErrorStateComponent,
  LoadingStateComponent,
} from '@shared/ui/states/states.component';
import {
  extractApiErrorMessage,
  GENERIC_API_ERROR_MESSAGE,
} from '@shared/utils/api-error-message.util';
import { ResultadoDescarga, abrirEnPestana } from '@shared/utils/descarga-en-pestana.util';
import { fechaHoraEcuador } from '@shared/utils/fecha-ecuador.util';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';

import { AsignacionInformeSeguimiento } from '../../../domain/asignacion-informe.entity';
import {
  RECOMENDACIONES_REVISION,
  RecomendacionRevision,
  labelRecomendacion,
  observacionesObligatorias,
} from '../../../domain/revision-informe.vo';
import { ObtenerAsignacionesInformeUseCase } from '../../../application/obtener-asignaciones-informe.use-case';
import { EntregarRevisionInformeUseCase } from '../../../application/entregar-revision-informe.use-case';
import { DescargarArchivoInformeUseCase } from '../../../application/descargar-archivo-informe.use-case';

type EstadoCarga = 'cargando' | 'listo' | 'vacio' | 'error';

interface Formulario {
  readonly recomendacion: RecomendacionRevision | null;
  readonly observaciones: string;
  readonly archivo: File | null;
  readonly entregando: boolean;
  readonly progreso: number;
  readonly error: string | null;
}

const FORMULARIO_VACIO: Formulario = {
  recomendacion: null,
  observaciones: '',
  archivo: null,
  entregando: false,
  progreso: 0,
  error: null,
};

const MENSAJES_DESCARGA: Record<Exclude<ResultadoDescarga, 'abierta'>, string> = {
  bloqueada: 'El navegador bloqueó la ventana. Permita las ventanas emergentes e intente de nuevo.',
  'no-disponible': 'El archivo no está disponible.',
  error: 'No se pudo abrir el archivo.',
};

/** F12: bandeja de informes de seguimiento asignados al evaluador (spec-ui §3). */
@Component({
  selector: 'app-follow-up-reports',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    DatePipe,
    RouterLink,
    StatusChipComponent,
    LoadingStateComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  template: `
    <section class="informes" aria-labelledby="informes-titulo">
      <header class="informes__header">
        <h1 id="informes-titulo" class="informes__titulo">Informes de seguimiento</h1>
        <p class="informes__descripcion">
          Informes de seguimiento asignados para su revisión (Anexo 19).
        </p>
        <a class="informes__volver" routerLink="/dashboard/evaluations/list">Volver a la bandeja</a>
      </header>

      @if (estadoCarga() === 'cargando') {
        <app-loading-state message="Cargando los informes asignados…" />
      } @else if (estadoCarga() === 'vacio') {
        <app-empty-state message="No tiene informes de seguimiento asignados." />
      } @else if (estadoCarga() === 'error') {
        <app-error-state
          message="No pudimos cargar los informes asignados."
          (retry)="cargar()" />
      } @else {
        <ul class="informes__lista" aria-label="Informes asignados">
          @for (a of asignaciones(); track a.id) {
            <li>
              <article
                class="informe-card"
                [attr.data-asignacion]="a.id"
                [attr.aria-labelledby]="'informe-titulo-' + a.id">
                <div class="informe-card__header">
                  <h2 [attr.id]="'informe-titulo-' + a.id" class="informe-card__nombre">
                    {{ labelTipoHito(a.tipoHito) }} n.º {{ a.numeroSecuencia }}
                  </h2>
                  <app-status-chip [tone]="tono(a)" [label]="etiquetaEstado(a)" />
                </div>
                <p class="informe-card__protocolo">
                  @if (a.codigoCeish) {
                    <strong>{{ a.codigoCeish }}</strong> —
                  }
                  {{ a.titulo ?? 'Sin título' }}
                </p>
                <p class="informe-card__meta">Convocatoria {{ a.numeroConvocatoria }}</p>

                @if (!a.entregado) {
                  <p class="informe-card__meta">
                    Fecha límite: <strong>{{ a.fechaLimite | date: 'dd/MM/yyyy' }}</strong>
                    @if (textoPlazo(a); as plazo) {
                      · {{ plazo }}
                    }
                  </p>
                }

                <div class="informe-card__acciones">
                  <button
                    type="button"
                    class="btn btn--secondary"
                    data-accion="descargar-investigador"
                    (click)="descargar(a, a.rutaInformeInvestigador)">
                    Descargar informe del investigador
                  </button>
                  @if (a.entregado && a.rutaInformePdf) {
                    <button
                      type="button"
                      class="btn btn--secondary"
                      data-accion="descargar-anexo19"
                      (click)="descargar(a, a.rutaInformePdf)">
                      Descargar mi Anexo 19
                    </button>
                  }
                </div>
                @if (erroresDescarga().get(a.id); as errorDescarga) {
                  <p class="informe-card__error" role="alert">{{ errorDescarga }}</p>
                }

                @if (a.entregado) {
                  <div class="informe-card__entregada" data-seccion="solo-lectura">
                    <p>
                      Revisión entregada el
                      {{ fechaHoraEcuador(a.fechaEntregaRevision) }}
                    </p>
                    @if (a.recomendacion) {
                      <p>Recomendación: <strong>{{ labelRecomendacion(a.recomendacion) }}</strong></p>
                    }
                  </div>
                } @else {
                  <form
                    class="informe-card__form"
                    data-seccion="formulario"
                    (submit)="$event.preventDefault(); entregar(a)">
                    <fieldset class="informe-card__fieldset" [disabled]="form(a.id).entregando">
                      <legend>Recomendación</legend>
                      @for (r of recomendaciones; track r) {
                        <label class="informe-card__radio">
                          <input
                            type="radio"
                            [attr.name]="'recomendacion-' + a.id"
                            [value]="r"
                            [checked]="form(a.id).recomendacion === r"
                            (change)="actualizar(a.id, { recomendacion: r })" />
                          {{ labelRecomendacion(r) }}
                        </label>
                      }
                    </fieldset>

                    <label class="informe-card__label" [attr.for]="'observaciones-' + a.id">
                      Observaciones
                      @if (observacionesRequeridas(a.id)) {
                        <span>(obligatorias)</span>
                      }
                    </label>
                    <textarea
                      [attr.id]="'observaciones-' + a.id"
                      rows="3"
                      [disabled]="form(a.id).entregando"
                      [value]="form(a.id).observaciones"
                      (input)="actualizar(a.id, { observaciones: $any($event.target).value })">
                    </textarea>

                    <label class="informe-card__label" [attr.for]="'archivo-' + a.id">
                      Anexo 19 firmado (PDF, máximo 10 MB)
                    </label>
                    <input
                      [attr.id]="'archivo-' + a.id"
                      type="file"
                      accept=".pdf,application/pdf"
                      [disabled]="form(a.id).entregando"
                      (change)="seleccionarArchivo(a.id, $event)" />

                    @if (form(a.id).entregando) {
                      <progress
                        role="progressbar"
                        max="100"
                        [value]="form(a.id).progreso"
                        [attr.aria-valuenow]="form(a.id).progreso"
                        aria-valuemin="0"
                        aria-valuemax="100"
                        [attr.aria-label]="'Entregando revisión: ' + form(a.id).progreso + '%'">
                      </progress>
                      <button class="btn btn--primary" type="button" disabled>Entregando…</button>
                    } @else {
                      <button class="btn btn--primary" type="submit">Entregar revisión</button>
                    }

                    @if (form(a.id).error; as errorForm) {
                      <p class="informe-card__error" role="alert">{{ errorForm }}</p>
                    }
                  </form>
                }
              </article>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: [
    `
      .informes {
        padding: var(--spacing-lg, 1.5rem);
        max-width: 1100px;
        margin: 0 auto;
      }
      .informes__header {
        margin-bottom: var(--spacing-lg, 1.5rem);
      }
      .informes__titulo {
        font-size: 1.5rem;
        font-weight: 700;
        margin: 0 0 0.25rem;
      }
      .informes__descripcion {
        color: var(--c-text-2, #666);
        margin: 0 0 0.5rem;
      }
      .informes__lista {
        list-style: none;
        padding: 0;
        margin: 0;
        display: flex;
        flex-direction: column;
        gap: var(--spacing-md, 1rem);
      }
      .informe-card {
        background: var(--c-surface, #fff);
        border: 1px solid var(--c-border, #e5e7eb);
        border-radius: var(--radius-md, 0.5rem);
        padding: var(--spacing-md, 1rem);
      }
      .informe-card__header {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        margin-bottom: 0.5rem;
      }
      .informe-card__nombre {
        margin: 0;
        font-size: 1rem;
        font-weight: 600;
      }
      .informe-card__protocolo,
      .informe-card__meta {
        margin: 0 0 0.25rem;
        font-size: 0.875rem;
      }
      .informe-card__meta {
        color: var(--c-text-2, #666);
      }
      .informe-card__acciones {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin: 0.75rem 0;
      }
      .informe-card__entregada {
        font-size: 0.875rem;
      }
      .informe-card__entregada p {
        margin: 0 0 0.25rem;
      }
      .informe-card__form {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .informe-card__fieldset {
        border: 0;
        padding: 0;
        margin: 0;
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
      }
      .informe-card__fieldset legend {
        font-weight: 600;
        font-size: 0.875rem;
        margin-bottom: 0.25rem;
      }
      .informe-card__label {
        font-weight: 600;
        font-size: 0.875rem;
      }
      .informe-card__form progress {
        width: 100%;
      }
      .informe-card__error {
        margin: 0;
        padding: 0.5rem 0.75rem;
        background: var(--c-error-bg, #fef2f2);
        border: 1px solid var(--c-error-border, #fca5a5);
        border-radius: var(--radius-sm, 0.25rem);
        font-size: 0.875rem;
        color: var(--c-error-text, #991b1b);
      }
    `,
  ],
})
export class FollowUpReportsPage implements OnInit {
  private readonly obtenerAsignaciones = inject(ObtenerAsignacionesInformeUseCase);
  private readonly entregarRevision = inject(EntregarRevisionInformeUseCase);
  private readonly descargarArchivo = inject(DescargarArchivoInformeUseCase);
  private readonly destroyRef = inject(DestroyRef);
  private readonly confirmation = inject(ConfirmationService);

  readonly estadoCarga = signal<EstadoCarga>('cargando');
  readonly asignaciones = signal<AsignacionInformeSeguimiento[]>([]);
  readonly formularios = signal<ReadonlyMap<number, Formulario>>(new Map());
  readonly erroresDescarga = signal<ReadonlyMap<number, string>>(new Map());

  readonly recomendaciones = RECOMENDACIONES_REVISION;
  readonly labelTipoHito = labelTipoHito;
  readonly labelRecomendacion = labelRecomendacion;
  /** Hora de Ecuador, sin depender de la zona del navegador (F12 spec-ui D7, v0.2). */
  readonly fechaHoraEcuador = fechaHoraEcuador;

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.estadoCarga.set('cargando');
    this.obtenerAsignaciones
      .execute()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (filas) => {
          this.asignaciones.set(filas);
          this.formularios.set(new Map());
          this.estadoCarga.set(filas.length === 0 ? 'vacio' : 'listo');
        },
        error: () => this.estadoCarga.set('error'),
      });
  }

  form(id: number): Formulario {
    return this.formularios().get(id) ?? FORMULARIO_VACIO;
  }

  observacionesRequeridas(id: number): boolean {
    const r = this.form(id).recomendacion;
    return r !== null && observacionesObligatorias(r);
  }

  actualizar(id: number, cambios: Partial<Formulario>): void {
    const m = new Map(this.formularios());
    m.set(id, { ...this.form(id), ...cambios });
    this.formularios.set(m);
  }

  seleccionarArchivo(id: number, event: Event): void {
    const archivo = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.actualizar(id, { archivo, error: null });
  }

  tono(a: AsignacionInformeSeguimiento): StatusTone {
    if (a.entregado) return 'verde';
    if (a.isExpired) return 'rojo';
    if (a.isUrgent) return 'ambar';
    return 'azul';
  }

  etiquetaEstado(a: AsignacionInformeSeguimiento): string {
    if (a.entregado) return 'Entregada';
    if (a.isExpired) return 'Vencida';
    if (a.isUrgent) return 'Urgente';
    return 'Pendiente';
  }

  textoPlazo(a: AsignacionInformeSeguimiento): string | null {
    const dias = a.daysRemaining;
    if (dias === null) return null;
    if (dias > 1) return `Quedan ${dias} días`;
    if (dias === 1) return 'Queda 1 día';
    if (dias === 0) return 'Vence hoy';
    const atraso = Math.abs(dias);
    return `Vencida hace ${atraso} día${atraso !== 1 ? 's' : ''}`;
  }

  descargar(a: AsignacionInformeSeguimiento, clave: string): void {
    this.fijarErrorDescarga(a.id, null);
    abrirEnPestana(() => this.descargarArchivo.execute(clave))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((resultado) => {
        if (resultado !== 'abierta') this.fijarErrorDescarga(a.id, MENSAJES_DESCARGA[resultado]);
      });
  }

  entregar(a: AsignacionInformeSeguimiento): void {
    const f = this.form(a.id);
    if (f.entregando) return;
    const input = {
      asignacionId: a.id,
      recomendacion: f.recomendacion,
      observaciones: f.observaciones,
      archivo: f.archivo,
    };
    // F00 T14d (spec-ui §11 D17 fila 14): una revisión incompleta no llega a la confirmación.
    const error = this.entregarRevision.validar(input);
    if (error !== null) {
      this.actualizar(a.id, { error });
      return;
    }
    this.actualizar(a.id, { error: null });
    this.confirmation
      .confirm({
        kind: 'envio',
        heading: 'Entregar la revisión del informe',
        consequence:
          'La Secretaría recibirá su revisión (Anexo 19). Después de entregarla no podrá reemplazarla.',
        summary: [
          { label: 'Código', value: a.codigoCeish },
          { label: 'Informe', value: `${labelTipoHito(a.tipoHito)} n.º ${a.numeroSecuencia}` },
          { label: 'Archivo', value: f.archivo?.name },
        ],
        confirmLabel: 'Entregar revisión',
        action: () => {
          this.actualizar(a.id, { entregando: true, progreso: 0, error: null });
          return this.entregarRevision.execute(input);
        },
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ev) => {
          if (ev.tipo === 'progreso') {
            this.actualizar(a.id, { progreso: ev.porcentaje });
          } else {
            this.cargar();
          }
        },
        error: (err: unknown) => {
          this.actualizar(a.id, {
            entregando: false,
            progreso: 0,
            error: extractApiErrorMessage(err, GENERIC_API_ERROR_MESSAGE),
          });
        },
      });
  }

  private fijarErrorDescarga(id: number, mensaje: string | null): void {
    const m = new Map(this.erroresDescarga());
    if (mensaje === null) m.delete(id);
    else m.set(id, mensaje);
    this.erroresDescarga.set(m);
  }
}
