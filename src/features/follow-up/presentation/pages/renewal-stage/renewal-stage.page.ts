import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subscription, finalize, tap } from 'rxjs';

import { ActiveRoleFacade } from '@features/shell/application/active-role.facade';
import { NotificationService } from '@infrastructure/services/notification.service';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';
import { StatusChipComponent, StatusTone } from '@shared/ui/status-chip/status-chip.component';
import {
  EmptyStateComponent,
  ErrorStateComponent,
  LoadingStateComponent,
} from '@shared/ui/states/states.component';
import {
  apiErrorStatus,
  extractApiErrorMessage,
  GENERIC_API_ERROR_MESSAGE,
} from '@shared/utils/api-error-message.util';
import { validarArchivoInforme } from '@shared/utils/archivo-informe.util';
import { fechaCalendario, fechaHoraEcuador } from '@shared/utils/fecha-ecuador.util';
import {
  EstadoSolicitudRenovacion,
  SolicitudRenovacion,
  esSolicitudViva,
} from '@domain/entities/renewal-request.entity';

import { ObtenerSolicitudRenovacionUseCase } from '../../../application/obtener-solicitud-renovacion.use-case';
import { SolicitarRenovacionUseCase } from '../../../application/solicitar-renovacion.use-case';

type EstadoCarga = 'cargando' | 'listo' | 'no-encontrado' | 'error';

const ESTADO_UI: Readonly<Record<EstadoSolicitudRenovacion, { label: string; tone: StatusTone }>> = {
  SOLICITADA: { label: 'Solicitada', tone: 'azul' },
  EN_PLENO: { label: 'En el pleno', tone: 'azul' },
  APLAZADA: { label: 'Aplazada', tone: 'ambar' },
  APROBADA: { label: 'Aprobada', tone: 'verde' },
  RECHAZADA: { label: 'Rechazada', tone: 'rojo' },
};

/**
 * Etapa Renovación del espacio del protocolo (F07-T01, spec-ui §3 y §4; spec-003 RF-16.1 v1.7.58).
 * Muestra la solicitud viva o la última y, al investigador sin solicitud viva, el formulario del
 * Anexo 25. Ventana, duración e informes al día los decide el backend con sus 409 (D2).
 */
@Component({
  selector: 'app-renewal-stage',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatusChipComponent, LoadingStateComponent, EmptyStateComponent, ErrorStateComponent],
  template: `
    @if (estadoCarga() === 'cargando') {
      <app-loading-state message="Cargando la solicitud de renovación…" />
    } @else if (estadoCarga() === 'error') {
      <app-error-state
        message="No pudimos cargar la solicitud de renovación."
        (retry)="cargar()" />
    } @else {
      <section class="renewal-stage" aria-label="Renovación">
        <header class="renewal-stage__header">
          <h2 class="renewal-stage__titulo">Renovación</h2>
        </header>

        @if (estadoCarga() === 'no-encontrado') {
          <app-empty-state
            message="No hay información de renovación disponible para este protocolo." />
        } @else {
          @if (solicitud(); as s) {
            <article class="renewal-card" aria-labelledby="renewal-card-titulo" data-testid="renewal-status">
              <div class="renewal-card__header">
                <h3 id="renewal-card-titulo" class="renewal-card__nombre">Solicitud de renovación</h3>
                <app-status-chip [tone]="estadoUi(s.estado).tone" [label]="estadoUi(s.estado).label" />
              </div>
              <p class="renewal-card__fecha">
                Fecha de solicitud: <strong>{{ fechaHora(s.fechaSolicitud) }}</strong>
              </p>
              <p class="renewal-card__fecha">
                Vencimiento del aval: <strong>{{ fecha(s.fechaVencimientoEfectiva) }}</strong>
              </p>
              @if (s.estado === 'EN_PLENO' && (s.numeroConvocatoria || s.fechaReunion)) {
                <p class="renewal-card__fecha" data-testid="renewal-meeting">
                  Convocatoria: <strong>{{ s.numeroConvocatoria ?? '—' }}</strong>
                  @if (s.fechaReunion) {
                    · Reunión: <strong>{{ fechaHora(s.fechaReunion) }}</strong>
                  }
                </p>
              }
              @if ((s.estado === 'APLAZADA' || s.estado === 'RECHAZADA') && s.pronunciamientoMotivo) {
                <div class="renewal-card__observacion" role="note" data-testid="renewal-motivo">
                  Motivo del pleno: {{ s.pronunciamientoMotivo }}
                </div>
              }
              @if (s.prorrogas.length > 0) {
                <table class="renewal-card__prorrogas" aria-label="Prórrogas otorgadas">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Período</th>
                      <th>Días</th>
                      <th>Motivo</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (p of s.prorrogas; track p.numeroProrroga) {
                      <tr>
                        <td>{{ p.numeroProrroga }}</td>
                        <td>{{ fecha(p.fechaInicio) }}–{{ fecha(p.fechaFin) }}</td>
                        <td>{{ p.diasOtorgados }}</td>
                        <td>{{ p.motivo || '—' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              }
            </article>
          } @else {
            <p class="renewal-stage__vacio" role="status">
              Este protocolo no tiene solicitudes de renovación.
            </p>
          }

          @if (puedeSolicitar()) {
            <form class="renewal-card renewal-form" data-testid="renewal-form" (submit)="$event.preventDefault(); enviar()">
              <h3 class="renewal-card__nombre">Solicitar renovación</h3>
              <p class="renewal-form__ayuda">
                El aval se renueva una vez al año. Puede solicitarlo dentro de los 60 días previos a su
                vencimiento, con los informes de seguimiento al día (PET 4.7). Adjunte el Anexo 25
                firmado, en PDF de hasta 10 MB.
              </p>
              <label class="renewal-form__campo">
                <span>Anexo 25 (PDF)</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  data-testid="renewal-file"
                  [disabled]="enviando()"
                  (change)="onFileSelected($event)" />
              </label>
              @if (errorArchivo(); as e) {
                <p class="renewal-card__error" role="alert" data-testid="renewal-file-error">{{ e }}</p>
              }
              @if (enviando()) {
                <progress
                  [value]="progreso()"
                  max="100"
                  [attr.aria-valuenow]="progreso()"
                  aria-valuemin="0"
                  aria-valuemax="100"
                  [attr.aria-label]="'Enviando el Anexo 25: ' + progreso() + '%'"></progress>
              }
              <button
                class="btn btn--primary"
                type="submit"
                data-testid="renewal-submit"
                [disabled]="!archivo() || enviando()">
                {{ enviando() ? 'Enviando…' : 'Solicitar renovación' }}
              </button>
            </form>
          }

          @if (errorEnvio(); as e) {
            <p class="renewal-card__error" role="alert" data-testid="renewal-submit-error">{{ e }}</p>
          }
        }
      </section>
    }
  `,
  styles: [`
    .renewal-stage { padding: var(--spacing-lg, 1.5rem); display: flex; flex-direction: column; gap: var(--spacing-md, 1rem); }
    .renewal-stage__header { margin-bottom: 0.5rem; }
    .renewal-stage__titulo { font-size: 1.25rem; font-weight: 600; margin: 0; }
    .renewal-stage__vacio { margin: 0; color: var(--c-text-2, #666); }
    .renewal-card { background: var(--c-surface, #fff); border: 1px solid var(--c-border, #e5e7eb); border-radius: var(--radius-md, 0.5rem); padding: var(--spacing-md, 1rem); }
    .renewal-card__header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.5rem; }
    .renewal-card__nombre { margin: 0 0 0.5rem; font-size: 1rem; font-weight: 600; }
    .renewal-card__header .renewal-card__nombre { margin: 0; }
    .renewal-card__fecha { margin: 0 0 0.25rem; font-size: 0.875rem; }
    .renewal-card__observacion { margin: 0.5rem 0; padding: 0.5rem 0.75rem; background: var(--c-warning-bg, #fffbeb); border: 1px solid var(--c-warning-border, #fcd34d); border-radius: var(--radius-sm, 0.25rem); font-size: 0.875rem; color: var(--c-warning-text, #92400e); white-space: pre-line; }
    .renewal-card__error { margin: 0; padding: 0.5rem 0.75rem; background: var(--c-error-bg, #fef2f2); border: 1px solid var(--c-error-border, #fca5a5); border-radius: var(--radius-sm, 0.25rem); font-size: 0.875rem; color: var(--c-error-text, #991b1b); }
    .renewal-card__prorrogas { width: 100%; border-collapse: collapse; margin-top: 0.75rem; font-size: 0.8125rem; }
    .renewal-card__prorrogas th, .renewal-card__prorrogas td { text-align: left; padding: 0.375rem 0.5rem; border-bottom: 1px solid var(--c-border, #e5e7eb); }
    .renewal-card__prorrogas th { font-weight: 600; color: var(--c-text-2, #666); }
    .renewal-form { display: flex; flex-direction: column; gap: 0.75rem; }
    .renewal-form__ayuda { margin: 0; font-size: 0.875rem; color: var(--c-text-2, #666); }
    .renewal-form__campo { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.875rem; font-weight: 600; }
    .renewal-form progress { width: 100%; }
    .renewal-form .btn { align-self: flex-start; }
  `],
})
export class RenewalStagePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly obtenerUseCase = inject(ObtenerSolicitudRenovacionUseCase);
  private readonly solicitarUseCase = inject(SolicitarRenovacionUseCase);
  private readonly activeRoleFacade = inject(ActiveRoleFacade);
  private readonly notifications = inject(NotificationService);
  private readonly confirmation = inject(ConfirmationService);
  private readonly destroyRef = inject(DestroyRef);

  protected protocolId = '';
  private cargaSub: Subscription | null = null;

  readonly estadoCarga = signal<EstadoCarga>('cargando');
  readonly solicitud = signal<SolicitudRenovacion | null>(null);
  readonly archivo = signal<File | null>(null);
  readonly errorArchivo = signal<string | null>(null);
  readonly enviando = signal(false);
  readonly progreso = signal(0);
  readonly errorEnvio = signal<string | null>(null);

  readonly esInvestigador = computed(() => this.activeRoleFacade.activeRole() === 'INVESTIGADOR');

  /** D8: solo el INVESTIGADOR, con el GET respondido y sin solicitud viva. */
  readonly puedeSolicitar = computed(() => {
    if (!this.esInvestigador() || this.estadoCarga() !== 'listo') return false;
    const s = this.solicitud();
    return s === null || !esSolicitudViva(s.estado);
  });

  ngOnInit(): void {
    const parent = this.route.parent;
    (parent?.paramMap ?? this.route.paramMap)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.protocolId = params.get('id') ?? '';
        this.errorEnvio.set(null);
        this.cargar();
      });
  }

  cargar(): void {
    this.estadoCarga.set('cargando');
    this.cargaSub?.unsubscribe();
    this.cargaSub = this.recargar()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
  }

  estadoUi(estado: EstadoSolicitudRenovacion): { label: string; tone: StatusTone } {
    return ESTADO_UI[estado];
  }

  fecha(texto: string): string {
    return fechaCalendario(texto) ?? texto;
  }

  fechaHora(iso: string): string {
    return fechaHoraEcuador(iso) ?? iso;
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    this.errorEnvio.set(null);
    if (!archivo) {
      this.archivo.set(null);
      this.errorArchivo.set(null);
      return;
    }
    const error = validarArchivoInforme(archivo);
    this.errorArchivo.set(error);
    this.archivo.set(error === null ? archivo : null);
  }

  enviar(): void {
    const archivo = this.archivo();
    if (!archivo || this.enviando()) return;
    this.errorEnvio.set(null);

    // F00 T14d (spec-ui §11 D17 fila 4). La pantalla no tiene el código del protocolo: el resumen
    // lleva solo el archivo (D21: no se pide al backend).
    this.confirmation
      .confirm({
        kind: 'envio',
        heading: 'Solicitar la renovación',
        consequence:
          'La Secretaría recibirá la solicitud de renovación (Anexo 25). Después del envío no podrá retirarla ni cambiar el archivo.',
        summary: [{ label: 'Archivo', value: archivo.name }],
        confirmLabel: 'Enviar solicitud',
        action: () => {
          this.enviando.set(true);
          this.progreso.set(0);
          return this.solicitarUseCase.execute(this.protocolId, archivo);
        },
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (evento) => {
          if (evento.tipo === 'progreso') {
            this.progreso.set(evento.porcentaje);
            return;
          }
          this.enviando.set(false);
          this.archivo.set(null);
          this.notifications.notify('Solicitud de renovación registrada.', 'success');
          this.cargar();
        },
        error: (err: unknown) => {
          this.enviando.set(false);
          const mensaje = extractApiErrorMessage(err, GENERIC_API_ERROR_MESSAGE);
          if (apiErrorStatus(err) === 409) {
            // D11: primero el GET (otra sesión pudo registrar o agendar la solicitud), después el error.
            this.cargaSub?.unsubscribe();
            this.cargaSub = this.recargar()
              .pipe(
                finalize(() => this.errorEnvio.set(mensaje)),
                takeUntilDestroyed(this.destroyRef),
              )
              .subscribe({ error: () => undefined });
            return;
          }
          this.errorEnvio.set(mensaje);
        },
      });
  }

  /** GET del estado; deja `estadoCarga` en listo, no-encontrado o error. */
  private recargar(): Observable<SolicitudRenovacion | null> {
    return this.obtenerUseCase.execute(this.protocolId).pipe(
      tap({
        next: (solicitud) => {
          this.solicitud.set(solicitud);
          this.estadoCarga.set('listo');
        },
        error: (err: unknown) => {
          this.solicitud.set(null);
          this.estadoCarga.set(apiErrorStatus(err) === 404 ? 'no-encontrado' : 'error');
        },
      }),
    );
  }
}
