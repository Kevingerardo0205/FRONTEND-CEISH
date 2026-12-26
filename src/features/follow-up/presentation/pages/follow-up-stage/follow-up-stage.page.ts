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
import { DatePipe } from '@angular/common';

import { ActiveRoleFacade } from '@features/shell/application/active-role.facade';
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

import { AgendaProtocolo, HitoSeguimiento } from '../../../domain/entities/agenda-protocolo.entity';
import { esSubible, labelEstadoHito } from '../../../domain/value-objects/estado-hito.vo';
import { labelTipoHito } from '@domain/value-objects/tipo-hito.vo';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';
import { validarArchivoInforme } from '@shared/utils/archivo-informe.util';
import { ObtenerAgendaUseCase } from '../../../application/obtener-agenda.use-case';
import { SubirInformeHitoUseCase } from '../../../application/subir-informe-hito.use-case';
import { OtorgarProrrogaUseCase } from '../../../application/otorgar-prorroga.use-case';
import { OtorgarProrrogaDialogComponent } from '../../components/otorgar-prorroga.dialog';

type EstadoCarga = 'cargando' | 'listo' | 'vacio' | 'error';

interface EstadoSubida {
  readonly cargando: boolean;
  readonly progreso: number;
  readonly error: string | null;
}

@Component({
  selector: 'app-follow-up-stage',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [OtorgarProrrogaUseCase],
  imports: [
    DatePipe,
    StatusChipComponent,
    LoadingStateComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    OtorgarProrrogaDialogComponent,
  ],
  template: `
    @if (estadoCarga() === 'cargando') {
      <app-loading-state message="Cargando la agenda de seguimiento…" />
    } @else if (estadoCarga() === 'vacio') {
      <app-empty-state
        message="La agenda de seguimiento aún no está disponible para este protocolo." />
    } @else if (estadoCarga() === 'error') {
      <app-error-state
        message="No pudimos cargar la agenda de seguimiento."
        (retry)="recargarAgenda()" />
    } @else if (estadoCarga() === 'listo' && agenda()) {
      <section class="follow-up-stage" aria-label="Agenda de seguimiento">
        <header class="follow-up-stage__header">
          <h2 class="follow-up-stage__titulo">Seguimiento</h2>
          <p class="follow-up-stage__subtitulo">
            {{ agenda()!.codigoCeish ? agenda()!.codigoCeish + ' — ' : '' }}{{ agenda()!.titulo }}
          </p>
          <p class="follow-up-stage__meta">
            @if (agenda()!.duracionProyectoMeses !== null) {
              Duración: {{ agenda()!.duracionProyectoMeses }} meses ·
            }
            Período de seguimiento: {{ agenda()!.periodoSeguimientoDias }} días ·
            Aprobado el {{ agenda()!.fechaAprobacion | date: 'dd/MM/yyyy' }} ·
            Vence el {{ agenda()!.fechaVencimientoAprobacion | date: 'dd/MM/yyyy' }}
          </p>
        </header>

        <ul class="follow-up-stage__lista" aria-label="Hitos del protocolo">
          @for (hito of agenda()!.hitos; track hito.id) {
            <li>
              <article class="hito-card" [attr.aria-labelledby]="'hito-titulo-' + hito.id">
                <div class="hito-card__header">
                  <h3 [attr.id]="'hito-titulo-' + hito.id" class="hito-card__nombre">
                    {{ labelTipoHito(hito.tipoHito) }}
                  </h3>
                  <app-status-chip
                    [tone]="chipTone(hito)"
                    [label]="labelEstadoHito(hito.estado)" />
                </div>

                <p class="hito-card__fecha">
                  Fecha de vencimiento:
                  <strong>{{ hito.fechaVencimiento | date: 'dd/MM/yyyy' }}</strong>
                </p>

                @if (textoDiasRestantes(hito); as texto) {
                  <p class="hito-card__dias">{{ texto }}</p>
                }

                @if (hito.estado === 'OBSERVADO' && hito.informe?.pronunciamiento === 'OBSERVADO') {
                  <div class="hito-card__observacion" role="note">
                    <span>
                      Observado el {{ hito.informe!.fechaPronunciamiento | date: 'dd/MM/yyyy' }}
                    </span>
                    @if (hito.informe!.observacionesPleno; as observaciones) {
                      <p class="hito-card__observaciones">
                        Observaciones del pleno: {{ observaciones }}
                      </p>
                    }
                  </div>
                }

                @if (hito.informe && hito.estado !== 'OBSERVADO') {
                  <p class="hito-card__entrega">
                    Entregado el {{ hito.informe.fechaEntrega | date: 'dd/MM/yyyy' }}
                  </p>
                }

                @if (esInvestigador() && esSubible(hito.estado)) {
                  <div class="hito-card__accion">
                    <input
                      #fileInput
                      type="file"
                      accept=".pdf"
                      class="sr-only"
                      [attr.aria-label]="'Seleccionar archivo para ' + labelTipoHito(hito.tipoHito)"
                      (change)="onFileSelected($event, hito, fileInput)" />

                    @if (estadosSubida().get(hito.id); as subida) {
                      <div class="hito-card__progreso">
                        <progress
                          role="progressbar"
                          [value]="subida.progreso"
                          max="100"
                          [attr.aria-valuenow]="subida.progreso"
                          aria-valuemin="0"
                          aria-valuemax="100"
                          [attr.aria-label]="'Subiendo informe: ' + subida.progreso + '%'">
                        </progress>
                        <button class="btn btn--primary" disabled>Subiendo…</button>
                      </div>
                    } @else {
                      <button
                        class="btn btn--primary"
                        type="button"
                        (click)="fileInput.click()">
                        {{ hito.estado === 'OBSERVADO' ? 'Subir corrección' : 'Subir' }}
                      </button>
                    }

                    @if (errorSubida(hito.id); as errorMsg) {
                      <p class="hito-card__error" role="alert">{{ errorMsg }}</p>
                    }
                  </div>
                }

                @if (esSecretaria() && hito.estado === 'VENCIDO') {
                  <div class="hito-card__accion">
                    <button
                      class="btn btn--secondary"
                      type="button"
                      [disabled]="hito.cantidadProrrogas >= 3"
                      [attr.title]="hito.cantidadProrrogas >= 3 ? 'Este hito ya alcanzó el máximo de 3 prórrogas.' : null"
                      (click)="abrirDialogoProrroga(hito)">
                      Otorgar prórroga
                    </button>
                    @if (hito.cantidadProrrogas >= 3) {
                      <span class="hito-card__limite">Máximo de 3 prórrogas alcanzado.</span>
                    }
                  </div>
                }

                @if (hito.prorrogas.length > 0) {
                  <table class="hito-card__prorrogas" aria-label="Prórrogas otorgadas">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Período</th>
                        <th>Días</th>
                        <th>Motivo</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (p of hito.prorrogas; track p.numeroProrroga) {
                        <tr>
                          <td>{{ p.numeroProrroga }}</td>
                          <td>{{ p.fechaInicio | date: 'dd/MM/yyyy' }}–{{ p.fechaFin | date: 'dd/MM/yyyy' }}</td>
                          <td>{{ p.diasOtorgados }}</td>
                          <td>{{ p.motivo || '—' }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                }
              </article>
            </li>
          }
        </ul>
      </section>

      <app-otorgar-prorroga-dialog
        [protocolId]="protocolId"
        [hito]="hitoParaProrroga()"
        (otorgada)="alOtorgarProrroga()"
        (cerrado)="cerrarDialogoProrroga()" />
    }
  `,
  styles: [`
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    .follow-up-stage { padding: var(--spacing-lg, 1.5rem); }
    .follow-up-stage__header { margin-bottom: var(--spacing-lg, 1.5rem); }
    .follow-up-stage__titulo { font-size: 1.25rem; font-weight: 600; margin: 0 0 0.25rem; }
    .follow-up-stage__subtitulo { color: var(--c-text-2, #666); margin: 0 0 0.25rem; }
    .follow-up-stage__meta { color: var(--c-text-2, #666); font-size: 0.875rem; margin: 0; }
    .follow-up-stage__lista { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--spacing-md, 1rem); }
    .hito-card { background: var(--c-surface, #fff); border: 1px solid var(--c-border, #e5e7eb); border-radius: var(--radius-md, 0.5rem); padding: var(--spacing-md, 1rem); }
    .hito-card__header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.5rem; }
    .hito-card__nombre { margin: 0; font-size: 1rem; font-weight: 600; }
    .hito-card__fecha { margin: 0 0 0.25rem; font-size: 0.875rem; }
    .hito-card__dias { margin: 0 0 0.5rem; font-size: 0.875rem; color: var(--c-text-2, #666); }
    .hito-card__entrega { margin: 0.25rem 0 0; font-size: 0.875rem; color: var(--c-text-2, #666); }
    .hito-card__observaciones { margin: 0.25rem 0 0; white-space: pre-line; }
    .hito-card__observacion { margin: 0.5rem 0; padding: 0.5rem 0.75rem; background: var(--c-warning-bg, #fffbeb); border: 1px solid var(--c-warning-border, #fcd34d); border-radius: var(--radius-sm, 0.25rem); font-size: 0.875rem; color: var(--c-warning-text, #92400e); }
    .hito-card__accion { margin-top: 0.75rem; display: flex; flex-direction: column; gap: 0.5rem; }
    .hito-card__progreso { display: flex; flex-direction: column; gap: 0.25rem; }
    .hito-card__progreso progress { width: 100%; }
    .hito-card__error { margin: 0; padding: 0.5rem 0.75rem; background: var(--c-error-bg, #fef2f2); border: 1px solid var(--c-error-border, #fca5a5); border-radius: var(--radius-sm, 0.25rem); font-size: 0.875rem; color: var(--c-error-text, #991b1b); }
    .hito-card__limite { font-size: 0.8125rem; color: var(--c-text-2, #666); }
    .hito-card__prorrogas { width: 100%; border-collapse: collapse; margin-top: 0.75rem; font-size: 0.8125rem; }
    .hito-card__prorrogas th, .hito-card__prorrogas td { text-align: left; padding: 0.375rem 0.5rem; border-bottom: 1px solid var(--c-border, #e5e7eb); }
    .hito-card__prorrogas th { font-weight: 600; color: var(--c-text-2, #666); }
  `],
})
export class FollowUpStagePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly obtenerAgendaUseCase = inject(ObtenerAgendaUseCase);
  private readonly subirInformeUseCase = inject(SubirInformeHitoUseCase);
  private readonly confirmation = inject(ConfirmationService);
  private readonly activeRoleFacade = inject(ActiveRoleFacade);
  private readonly destroyRef = inject(DestroyRef);

  protected protocolId = '';

  readonly estadoCarga = signal<EstadoCarga>('cargando');
  readonly agenda = signal<AgendaProtocolo | null>(null);
  readonly estadosSubida = signal<Map<string, EstadoSubida>>(new Map());
  readonly hitoParaProrroga = signal<HitoSeguimiento | null>(null);

  readonly esInvestigador = computed(() => this.activeRoleFacade.activeRole() === 'INVESTIGADOR');
  readonly esSecretaria = computed(() => this.activeRoleFacade.activeRole() === 'SECRETARIA');

  readonly labelTipoHito = labelTipoHito;
  readonly labelEstadoHito = labelEstadoHito;
  readonly esSubible = esSubible;

  ngOnInit(): void {
    const parent = this.route.parent;
    (parent?.paramMap ?? this.route.paramMap)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.protocolId = params.get('id') ?? '';
        this.cargarAgenda();
      });
  }

  recargarAgenda(): void {
    this.cargarAgenda();
  }

  chipTone(hito: HitoSeguimiento): StatusTone {
    if (hito.estado === 'VENCIDO') return 'rojo';
    if (hito.estado === 'PRESENTADO') return 'azul';
    if (hito.estado === 'APROBADO') return 'verde';
    if (hito.estado === 'OBSERVADO') return 'ambar';
    if (hito.estado === 'CIERRE_DEFINITIVO') return 'gris';
    if (hito.estado === 'PENDIENTE') {
      const dias = hito.diasRestantes;
      if (dias === null || dias > 1) return 'verde';
      if (dias <= 0) return 'rojo';
      return 'ambar';
    }
    return 'gris';
  }

  textoDiasRestantes(hito: HitoSeguimiento): string | null {
    if (hito.estado !== 'PENDIENTE' || hito.diasRestantes === null) return null;
    const dias = hito.diasRestantes;
    if (dias > 1) return `Vence en ${dias} días`;
    if (dias === 1) return 'Vence mañana';
    if (dias === 0) return 'Vence hoy';
    return `Atrasado ${Math.abs(dias)} día${Math.abs(dias) !== 1 ? 's' : ''}`;
  }

  errorSubida(hitoId: string): string | null {
    return this.estadosSubida().get(hitoId)?.error ?? null;
  }

  onFileSelected(event: Event, hito: HitoSeguimiento, input: HTMLInputElement): void {
    const archivo = (event.target as HTMLInputElement).files?.[0];
    if (!archivo) return;
    input.value = '';
    this.subirHito(hito, archivo);
  }

  abrirDialogoProrroga(hito: HitoSeguimiento): void {
    this.hitoParaProrroga.set(hito);
  }

  cerrarDialogoProrroga(): void {
    this.hitoParaProrroga.set(null);
  }

  alOtorgarProrroga(): void {
    this.hitoParaProrroga.set(null);
    this.cargarAgenda();
  }

  private cargarAgenda(): void {
    this.estadoCarga.set('cargando');
    this.obtenerAgendaUseCase
      .execute(this.protocolId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ag) => {
          this.agenda.set(ag);
          this.estadoCarga.set(ag.hitos.length === 0 ? 'vacio' : 'listo');
        },
        error: () => this.estadoCarga.set('error'),
      });
  }

  private subirHito(hito: HitoSeguimiento, archivo: File): void {
    const setEstado = (estado: EstadoSubida) => {
      const m = new Map(this.estadosSubida());
      m.set(hito.id, estado);
      this.estadosSubida.set(m);
    };
    const clearEstado = () => {
      const m = new Map(this.estadosSubida());
      m.delete(hito.id);
      this.estadosSubida.set(m);
    };

    // F00 T14d (spec-ui §11 D17 fila 3): un archivo que no se puede entregar no llega a la
    // confirmación; el caso de uso lo vuelve a validar.
    const errorArchivo = validarArchivoInforme(archivo);
    if (errorArchivo !== null) {
      setEstado({ cargando: false, progreso: 0, error: errorArchivo });
      return;
    }

    this.confirmation
      .confirm({
        kind: 'envio',
        heading: 'Entregar el informe de seguimiento',
        consequence:
          'El informe pasa a revisión del comité. No podrá reemplazarlo, salvo que el pleno lo observe.',
        summary: [
          { label: 'Hito', value: labelTipoHito(hito.tipoHito) },
          { label: 'Archivo', value: archivo.name },
        ],
        confirmLabel: 'Entregar informe',
        action: () => {
          setEstado({ cargando: true, progreso: 0, error: null });
          return this.subirInformeUseCase.execute({
            protocolId: this.protocolId,
            hitoId: hito.id,
            estado: hito.estado,
            archivo,
          });
        },
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ev) => {
          if (ev.tipo === 'progreso') {
            setEstado({ cargando: true, progreso: ev.porcentaje, error: null });
          } else {
            clearEstado();
            this.cargarAgenda();
          }
        },
        error: (err: unknown) => {
          const mensaje = extractApiErrorMessage(err, GENERIC_API_ERROR_MESSAGE);
          setEstado({ cargando: false, progreso: 0, error: mensaje });
        },
      });
  }
}
