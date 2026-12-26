import { CommonModule } from '@angular/common';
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
import { Observable } from 'rxjs';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ActiveRoleFacade } from '@features/shell/application/active-role.facade';
import {
  CartaVersion,
  ConvocatoriaContexto,
  MarcaSolicitud,
  OpcionSolicitud,
  OpcionesSolicitud,
  RegistroCartaError,
  ResultadoPleno,
  ResumenDictamenes,
  SubidaArchivoError,
  TipoSolicitud,
  exigeSolicitudes,
} from '@domain/entities/resolucion-contexto.entity';
import { IResolucionContextoPort } from '@domain/ports/IResolucionContextoPort';
import { mensajeDeErrorResolucion } from '@infrastructure/mappers/resolucion-contexto.mapper';
import { ConfirmationService } from '@shared/ui/confirmation/confirmation.service';
import { ConfirmationSummaryItem } from '@shared/ui/confirmation/confirmation.types';
import { apiErrorStatus } from '@shared/utils/api-error-message.util';
import {
  MENSAJE_MOTIVO_REEMPLAZO,
  SubirCartaFirmadaUseCase,
  validarArchivoCarta,
  validarSolicitudesCarta,
} from '../../../application/subir-carta-firmada.use-case';
import {
  EstadoOpciones,
  SolicitudesCartaComponent,
} from '../../components/solicitudes-carta/solicitudes-carta.component';

/** Texto fijo que muestra la etapa cuando el protocolo nunca pasó por el pleno. */
export const SIN_SESION_PLENO = 'Este protocolo aún no ha pasado por una sesión del pleno.';

const ETIQUETAS_RESULTADO: Readonly<Record<ResultadoPleno, string>> = {
  APROBADO_DEFINITIVO: 'Aprobado definitivo',
  APROBADO_CON_CONDICION: 'Aprobado con condición',
  NO_APROBADO: 'No aprobado',
};

/** Textos de la etapa (decisiones del 27/11/2026, ver specs/F11-vista-por-rol/tasks.md, EP7). */
export const TEXTO_RESOLVIENDO =
  'El comité está resolviendo su protocolo. El resultado se publicará cuando la Secretaría suba la carta firmada.';
export const TEXTO_PENDIENTE =
  'El resultado del pleno aún no está disponible: hay evaluaciones pendientes de dictamen.';
export const TEXTO_LEGACY =
  'Este protocolo ya tiene una resolución emitida con el flujo anterior y no admite una carta firmada nueva.';
export const TEXTO_LEGACY_INVESTIGADOR = 'Su protocolo ya fue resuelto. Consulte la resolución emitida.';
export const TEXTO_NO_SUBIDA = 'Por ahora no se puede subir la carta de esta convocatoria.';
export const AVISO_INMUTABLE =
  'Calculado automáticamente a partir de los dictámenes de los evaluadores. No se puede modificar.';
export const TEXTO_REUNION_FUTURA = 'La reunión de esta convocatoria aún no se ha realizado.';
/** F-1: el backend aún no admite reemplazar una carta «aprobado con condición». */
export const TEXTO_REEMPLAZO_NO_DISPONIBLE = 'El reemplazo de esta carta aún no está disponible.';
export const TEXTO_CONFIRMACION =
  'Al registrar se crea una nueva versión del protocolo para su subsanación. Por ahora esta carta no se podrá reemplazar.';
/** F00 T14d (spec-ui §11 D21 fila 9b): carta sin solicitudes y sin carta vigente. */
export const TEXTO_CONFIRMACION_PRIMERA_CARTA =
  'La carta quedará como versión oficial y el investigador verá el resultado del pleno desde este momento. Para corregirla después hará falta un reemplazo con motivo, que queda en el historial.';
/** F00 T14d (spec-ui §11 D21 fila 9c): carta sin solicitudes que reemplaza a la vigente. */
export const TEXTO_CONFIRMACION_REEMPLAZO =
  'Esta carta pasará a ser la versión oficial. La carta vigente quedará en el historial como reemplazada, con el motivo que escribió.';
export const TEXTO_ERROR_OPCIONES = 'No se pudieron cargar los documentos que se pueden solicitar.';
/** TSK-016-SG03c: aviso cuando falta o es inválida la duración del proyecto con APROBADO_DEFINITIVO. */
export const AVISO_DURACION_REQUERIDA = 'Ingrese la duración del proyecto en meses (entre 3 y 120).';

const ENTERO_RE = /^-?\d+$/;

function parsearEnteroEnRango(texto: string, min: number, max: number): number | null {
  const limpio = texto.trim();
  if (!ENTERO_RE.test(limpio)) return null;
  const n = Number(limpio);
  if (!Number.isSafeInteger(n) || n < min || n > max) return null;
  return n;
}

type EstadoCarga = 'cargando' | 'listo' | 'vacio' | 'error';

interface Aviso {
  tipo: 'ok' | 'error';
  texto: string;
}

/** Carta «aprobado con condición» a la espera de que la Secretaría confirme. */
/** Ante 409, red o 500 el estado del trámite pudo cambiar: conviene volver a leer el contexto. */
function convieneRecargar(error: unknown): boolean {
  const causa =
    error instanceof RegistroCartaError || error instanceof SubidaArchivoError ? error.causa : error;
  const status = apiErrorStatus(causa);
  return status !== null && (status === 0 || status === 409 || status >= 500);
}

/**
 * Etapa Resolución del espacio de trabajo (EP7). Lee el contexto del backend y muestra solo
 * lo que el backend permite: el botón de subir depende de `puedeSubirCarta`. El resultado del pleno
 * es de solo lectura: lo calcula el backend.
 * Trabaja con la convocatoria más reciente; las anteriores son historial de pleno (solo lectura).
 */
@Component({
  selector: 'app-resolution-stage',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, SolicitudesCartaComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="resolucion-etapa" data-stage="RESOLUCION">
      <header class="resolucion-etapa__header">
        <p class="resolucion-etapa__eyebrow">Apartado del expediente</p>
        <h2>Resolución</h2>
      </header>

      @switch (estado()) {
        @case ('cargando') {
          <p role="status">Cargando información…</p>
        }
        @case ('error') {
          <p role="alert">{{ mensajeError() }}</p>
        }
        @case ('vacio') {
          <p role="status" data-testid="sin-sesion-pleno">{{ sinSesion }}</p>
        }
        @case ('listo') {
          @if (actual(); as c) {
            <article class="resolucion-etapa__convocatoria" [attr.data-convocatoria]="c.numeroConvocatoria">
              <h3>Convocatoria {{ c.numeroConvocatoria }}</h3>
              <dl class="resolucion-etapa__datos">
                <dt>Fecha de reunión</dt>
                <dd>{{ (c.fechaReunion | date: 'dd/MM/yyyy' : 'America/Guayaquil') ?? 'Sin fecha' }}</dd>
                <dt>Versión evaluada</dt>
                <dd>{{ c.versionEvaluada }}</dd>
              </dl>

              <section class="resolucion-etapa__resultado">
                <h4>Resultado del pleno</h4>
                @if (puedeVerHistorial()) {
                  <p class="resolucion-etapa__texto" data-testid="aviso-inmutable"><em>{{ avisoInmutable }}</em></p>
                }
                <p data-testid="resultado">{{ textoResultado(c) }}</p>
                @if (c.anexoEsperado) {
                  <p data-testid="anexo-esperado">Anexo de la carta: <strong>{{ c.anexoEsperado }}</strong></p>
                }
                @if (resumenVisible(c); as r) {
                  <p data-testid="resumen-dictamenes">
                    Dictámenes: {{ r.aprobado }} aprobados · {{ r.conCondicion }} con condición ·
                    {{ r.noAprobado }} no aprobados · {{ r.pendientes }} pendientes.
                  </p>
                }
                @if (reunionFutura(c)) {
                  <p class="resolucion-etapa__texto" data-testid="reunion-pendiente">{{ textoReunionFutura }}</p>
                }
              </section>

              @if (puedeVerMotivo()) {
                @if (c.resultado && c.motivo) {
                  <p class="resolucion-etapa__texto"><strong>Motivo:</strong> {{ c.motivo }}</p>
                }
                @if (c.resultado && c.observaciones) {
                  <p class="resolucion-etapa__texto"><strong>Observaciones:</strong> {{ c.observaciones }}</p>
                }
              }

              @if (c.cartaVigente; as carta) {
                <div class="resolucion-etapa__carta" data-testid="carta-vigente">
                  <p>
                    <strong>Carta vigente:</strong> versión {{ carta.numeroVersion }} · {{ carta.anexoCodigo }} ·
                    subida el {{ carta.subidoEn | date: 'dd/MM/yyyy HH:mm' : 'America/Guayaquil' }}
                  </p>
                  <button type="button" class="resolucion-etapa__boton" (click)="descargarCarta(carta.claveArchivo)">
                    Descargar carta
                  </button>
                </div>
              } @else {
                <p class="resolucion-etapa__texto">Sin carta firmada vigente.</p>
              }

              @if (esSecretaria() && c.puedeSubirCarta) {
                @if (reemplazoNoDisponible(c)) {
                  <p class="resolucion-etapa__texto" data-testid="reemplazo-no-disponible">{{ textoReemplazoNoDisponible }}</p>
                } @else {
                  <form class="resolucion-etapa__form" (submit)="$event.preventDefault(); subirCarta(c)">
                    <h4>{{ c.cartaVigente ? 'Reemplazar carta firmada' : 'Subir carta firmada' }}</h4>
                    <p class="resolucion-etapa__texto">
                      Anexo a subir: <strong>{{ c.anexoEsperado }}</strong>. Solo PDF, hasta 10 MB.
                    </p>
                    <label>
                      Archivo PDF
                      <input type="file" accept="application/pdf,.pdf" (change)="seleccionarArchivo($event)" data-testid="input-archivo" />
                    </label>
                    @if (c.cartaVigente) {
                      <label>
                        Motivo del reemplazo (obligatorio)
                        <textarea [formControl]="motivoReemplazo" rows="3" maxlength="2000"></textarea>
                      </label>
                    }
                    @if (pideSolicitudes(c)) {
                      <app-solicitudes-carta
                        [estado]="estadoOpciones()"
                        [opciones]="opciones()"
                        [seleccion]="seleccion()"
                        [mensajeError]="mensajeOpciones()"
                        [deshabilitado]="ocupado()"
                        (seleccionChange)="seleccion.set($event)"
                        (reintentar)="cargarOpciones(c)"
                      />
                    }
                    @if (c.resultado === 'APROBADO_DEFINITIVO') {
                      <fieldset class="resolucion-etapa__periodicidad" data-testid="bloque-periodicidad">
                        <legend class="resolucion-etapa__periodicidad-legend">Datos de seguimiento</legend>
                        <h5 class="resolucion-etapa__periodicidad-titulo">Datos de seguimiento</h5>
                        <div class="resolucion-etapa__dato-ro">
                          <span class="resolucion-etapa__dato-label">Vigencia</span>
                          <span class="resolucion-etapa__dato-valor" data-testid="vigencia-fija">1 año calendario</span>
                        </div>
                        <div class="resolucion-etapa__campo">
                          <label class="resolucion-etapa__campo-label" for="duracion-meses">
                            Duración del proyecto (meses)
                          </label>
                          <input
                            id="duracion-meses"
                            type="number"
                            step="1"
                            min="3"
                            max="120"
                            class="resolucion-etapa__input"
                            data-testid="input-duracion-meses"
                            [value]="duracionTexto()"
                            (input)="onDuracionInput($event)"
                            (wheel)="bloquearRueda($event)"
                            [attr.aria-invalid]="!duracionValida()"
                          />
                          @if (!duracionValida()) {
                            <p class="resolucion-etapa__aviso-periodicidad" role="note" data-testid="aviso-periodicidad">
                              {{ avisoDuracionRequerida }}
                            </p>
                          }
                          @if (duracionTexto().trim() !== '' && !duracionValida()) {
                            <p class="resolucion-etapa__error" role="alert" data-testid="error-duracion">
                              Ingrese un número entero entre 3 y 120 meses.
                            </p>
                          }
                        </div>
                        <label class="resolucion-etapa__check">
                          <input
                            type="checkbox"
                            data-testid="check-frecuencia-manual"
                            [checked]="frecuenciaManual()"
                            (change)="onFrecuenciaManualChange($event)"
                          />
                          <span class="resolucion-etapa__check-texto">El comité fija una frecuencia manual de seguimiento</span>
                        </label>
                        @if (frecuenciaManual()) {
                          <div class="resolucion-etapa__campo resolucion-etapa__campo--condicional">
                            <label class="resolucion-etapa__campo-label" for="frecuencia-dias">
                              Frecuencia de seguimiento (días)
                            </label>
                            <input
                              id="frecuencia-dias"
                              type="number"
                              step="1"
                              min="1"
                              max="365"
                              class="resolucion-etapa__input"
                              data-testid="input-frecuencia-dias"
                              [value]="frecuenciaTexto()"
                              (input)="onFrecuenciaInput($event)"
                              (wheel)="bloquearRueda($event)"
                              [attr.aria-invalid]="!frecuenciaValida()"
                            />
                            @if (frecuenciaTexto().trim() !== '' && !frecuenciaValida()) {
                              <p class="resolucion-etapa__error" role="alert" data-testid="error-frecuencia">
                                Ingrese un número entero entre 1 y 365 días.
                              </p>
                            }
                          </div>
                        }
                      </fieldset>
                    }
                    <button
                      type="submit"
                      class="resolucion-etapa__boton"
                      [disabled]="ocupado() || !datosSeguimientoValidos(c)"
                      [attr.title]="!datosSeguimientoValidos(c) ? avisoDuracionRequerida : null"
                    >
                      {{ ocupado() ? 'Subiendo…' : 'Subir carta' }}
                    </button>
                  </form>
                }
              } @else if (esSecretaria() && !motivoSubidaVisible(c)) {
                <p class="resolucion-etapa__texto" data-testid="sin-subida">{{ textoNoSubida }}</p>
              }

              @if (aviso(); as a) {
                <p [attr.role]="a.tipo === 'error' ? 'alert' : 'status'" class="resolucion-etapa__aviso">{{ a.texto }}</p>
              }

            </article>

            @if (puedeVerHistorial()) {
              <section class="resolucion-etapa__historial" aria-labelledby="historial-titulo">
                <h3 id="historial-titulo">Historial de versiones</h3>
                @if (historial().length === 0) {
                  <p role="status">Sin versiones de carta registradas.</p>
                } @else {
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Versión</th>
                        <th scope="col">Anexo</th>
                        <th scope="col">Resultado</th>
                        <th scope="col">Subida</th>
                        <th scope="col">Estado</th>
                        <th scope="col">Motivo del reemplazo</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (v of historial(); track v.id) {
                        <tr>
                          <td>{{ v.numeroVersion }}</td>
                          <td>{{ v.anexoCodigo }}</td>
                          <td>{{ etiquetaResultado(v.resultado) }}</td>
                          <td>{{ v.subidoEn | date: 'dd/MM/yyyy HH:mm' : 'America/Guayaquil' }}</td>
                          <td>{{ v.vigente ? 'Vigente' : 'Reemplazada' }}</td>
                          <td>{{ v.motivoReemplazo ?? '—' }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                }
              </section>
            }

            @if (anteriores().length > 0) {
              <section class="resolucion-etapa__historial" aria-labelledby="anteriores-titulo">
                <h3 id="anteriores-titulo">Sesiones anteriores del pleno</h3>
                <ul>
                  @for (a of anteriores(); track a.convocatoriaProtocoloId) {
                    <li>
                      Convocatoria {{ a.numeroConvocatoria }}
                      @if (a.resultado) {
                        · {{ etiquetaResultado(a.resultado) }}
                      }
                    </li>
                  }
                </ul>
              </section>
            }
          }
        }
      }
    </section>
  `,
  styles: `
    :host { display: block; }
    .resolucion-etapa { padding: clamp(1rem, 3vw, 2rem); border: 1px solid var(--c-border); border-radius: var(--radius-card); background: var(--c-surface); color: var(--c-text); }
    .resolucion-etapa__header { margin-bottom: 1.5rem; }
    .resolucion-etapa__eyebrow { margin: 0 0 .25rem; color: var(--c-text-2); font-size: .8rem; text-transform: uppercase; letter-spacing: .04em; }
    h2, h3, h4 { margin: 0 0 .5rem; color: var(--c-text); }
    .resolucion-etapa__datos { display: grid; grid-template-columns: max-content 1fr; gap: .25rem 1rem; margin: 0 0 1rem; }
    .resolucion-etapa__datos dt { color: var(--c-text-2); }
    .resolucion-etapa__datos dd { margin: 0; }
    .resolucion-etapa__texto { color: var(--c-text-2); }
    .resolucion-etapa__carta { display: flex; flex-wrap: wrap; gap: .75rem; align-items: center; margin-bottom: 1rem; }
    .resolucion-etapa__resultado { margin: 0 0 1rem; padding: .75rem 1rem; border: 1px solid var(--c-border); border-radius: var(--radius-card); }
    .resolucion-etapa__resultado p { margin: 0 0 .5rem; }
    .resolucion-etapa__form { display: grid; gap: .75rem; margin: 1rem 0; padding: 1rem; border: 1px solid var(--c-border); border-radius: var(--radius-card); }
    .resolucion-etapa__form label { display: grid; gap: .25rem; }
    .resolucion-etapa__boton { justify-self: start; padding: .5rem 1rem; border: 1px solid var(--c-primary); border-radius: var(--radius-card); background: var(--c-primary); color: var(--c-surface); cursor: pointer; }
    .resolucion-etapa__boton:disabled { opacity: .6; cursor: default; }
    .resolucion-etapa__aviso { margin-top: .75rem; font-weight: 600; }
    .resolucion-etapa__historial { margin-top: 1.5rem; }
    .resolucion-etapa__periodicidad {
      display: grid;
      gap: 1rem;
      margin: .5rem 0 0;
      padding: 1rem;
      border: 1px solid var(--c-border);
      border-radius: var(--radius-card);
      background: var(--c-surface);
    }
    .resolucion-etapa__periodicidad-legend {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
      border: 0;
    }
    .resolucion-etapa__periodicidad-titulo {
      margin: 0;
      font-size: .95rem;
      font-weight: 700;
      color: var(--c-text);
    }
    .resolucion-etapa__dato-ro {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: .25rem .75rem;
      padding: .5rem .75rem;
      border-radius: var(--radius-card);
      background: var(--c-bg, #f8fafc);
    }
    .resolucion-etapa__dato-label {
      color: var(--c-text-2);
      font-size: .8rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: .04em;
    }
    .resolucion-etapa__dato-valor { color: var(--c-text); font-weight: 600; }
    .resolucion-etapa__campo { display: grid; gap: .25rem; }
    .resolucion-etapa__campo--condicional { margin-top: .5rem; }
    .resolucion-etapa__campo-label {
      display: block;
      color: var(--c-text);
      font-weight: 600;
      font-size: .9rem;
    }
    .resolucion-etapa__periodicidad .resolucion-etapa__input {
      width: 100%;
      max-width: 14rem;
      padding: .4rem .5rem;
      border: 1px solid var(--c-border);
      border-radius: var(--radius-card);
      background: var(--c-surface);
      color: var(--c-text);
    }
    .resolucion-etapa__periodicidad .resolucion-etapa__check {
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: .5rem;
    }
    .resolucion-etapa__periodicidad .resolucion-etapa__check input[type="checkbox"] {
      margin: 0;
      flex: 0 0 auto;
    }
    .resolucion-etapa__check-texto { color: var(--c-text); font-weight: 500; }
    .resolucion-etapa__aviso-periodicidad { margin: .25rem 0 0; color: var(--c-text-2); font-size: .85rem; }
    .resolucion-etapa__error { margin: .25rem 0 0; color: var(--tone-rojo-fg, #b91c1c); font-size: .85rem; font-weight: 600; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: .4rem .5rem; border-bottom: 1px solid var(--c-border); text-align: left; }
  `,
})
export class ResolutionStagePage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly port = inject(IResolucionContextoPort);
  private readonly activeRole = inject(ActiveRoleFacade);
  private readonly subirUseCase = inject(SubirCartaFirmadaUseCase);
  private readonly destroyRef = inject(DestroyRef);
  private readonly confirmation = inject(ConfirmationService);

  readonly sinSesion = SIN_SESION_PLENO;
  readonly estado = signal<EstadoCarga>('cargando');
  readonly mensajeError = signal('');
  readonly convocatorias = signal<ConvocatoriaContexto[]>([]);
  readonly historial = signal<CartaVersion[]>([]);
  readonly ocupado = signal(false);
  readonly aviso = signal<Aviso | null>(null);
  private protocolId = '';
  private archivo: File | null = null;

  /** Convocatoria más reciente: la que se trabaja. */
  readonly actual = computed(() => this.convocatorias()[0] ?? null);
  /** Las demás convocatorias del protocolo, solo lectura. */
  readonly anteriores = computed(() => this.convocatorias().slice(1));

  readonly esSecretaria = computed(() => this.activeRole.activeRole() === 'SECRETARIA');
  /** RESOLUCION_HISTORIAL: SECRETARIA y PRESIDENTE. El investigador nunca ve motivo ni historial. */
  readonly puedeVerHistorial = computed(() => {
    const rol = this.activeRole.activeRole();
    return rol === 'SECRETARIA' || rol === 'PRESIDENTE';
  });
  readonly puedeVerMotivo = this.puedeVerHistorial;

  readonly motivoReemplazo = new FormControl('', { nonNullable: true });

  readonly seleccion = signal<MarcaSolicitud[]>([]);
  readonly opciones = signal<OpcionesSolicitud | null>(null);
  readonly estadoOpciones = signal<EstadoOpciones>('cargando');
  readonly mensajeOpciones = signal('');
  /** Convocatoria-protocolo de la que son (o se están pidiendo) las opciones. */
  private opcionesDe = '';

  readonly textoReemplazoNoDisponible = TEXTO_REEMPLAZO_NO_DISPONIBLE;

  /** TSK-016-SG03c: duración del proyecto en meses (3–120) y frecuencia manual opcional (1–365). */
  readonly duracionTexto = signal('');
  readonly frecuenciaManual = signal(false);
  readonly frecuenciaTexto = signal('');
  readonly duracionMeses = computed(() => parsearEnteroEnRango(this.duracionTexto(), 3, 120));
  readonly duracionValida = computed(() => this.duracionMeses() !== null);
  readonly frecuenciaDias = computed(() => parsearEnteroEnRango(this.frecuenciaTexto(), 1, 365));
  readonly frecuenciaValida = computed(() => !this.frecuenciaManual() || this.frecuenciaDias() !== null);
  readonly avisoDuracionRequerida = AVISO_DURACION_REQUERIDA;

  ngOnInit(): void {
    const parent = this.route.parent;
    (parent?.paramMap ?? this.route.paramMap)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.protocolId = params.get('id') ?? '';
        this.limpiarFormulario();
        this.aviso.set(null);
        this.cargarContexto();
      });
  }

  readonly avisoInmutable = AVISO_INMUTABLE;
  readonly textoNoSubida = TEXTO_NO_SUBIDA;
  readonly textoReunionFutura = TEXTO_REUNION_FUTURA;

  etiquetaResultado(resultado: ResultadoPleno | null | undefined): string {
    return resultado ? ETIQUETAS_RESULTADO[resultado] : 'Sin resultado registrado';
  }

  /**
   * Texto del resultado según el estado y el rol. El investigador nunca ve el cálculo ni el resumen:
   * sin carta vigente ve solo que el comité está resolviendo.
   */
  textoResultado(c: ConvocatoriaContexto): string {
    if (!this.puedeVerHistorial()) {
      if (c.cartaVigente && c.resultado) return `Resultado: ${ETIQUETAS_RESULTADO[c.resultado]}.`;
      return c.estadoResultado === 'RESUELTO_LEGACY' ? TEXTO_LEGACY_INVESTIGADOR : TEXTO_RESOLVIENDO;
    }
    if (c.estadoResultado === 'RESUELTO_LEGACY') return TEXTO_LEGACY;
    if (c.estadoResultado === 'CONGELADO' && c.cartaVigente === null) {
      return c.resueltoEnConvocatoria
        ? `Resuelto en la convocatoria ${c.resueltoEnConvocatoria}.`
        : 'Resultado congelado.';
    }
    if (!c.resultado) return TEXTO_PENDIENTE;
    const etiqueta = ETIQUETAS_RESULTADO[c.resultado];
    return c.estadoResultado === 'CONGELADO'
      ? `Resultado congelado: ${etiqueta}.`
      : `Resultado calculado: ${etiqueta}.`;
  }

  /** Resumen por conteos (B8): solo con cálculo listo y para quien tiene RESOLUCION_HISTORIAL. */
  resumenVisible(c: ConvocatoriaContexto): ResumenDictamenes | null {
    return this.puedeVerHistorial() && c.estadoResultado === 'CALCULADO' ? (c.resumenDictamenes ?? null) : null;
  }

  /** La reunión aún no se ha realizado. Se compara el instante con la hora actual, válido para Ecuador. */
  reunionFutura(c: ConvocatoriaContexto): boolean {
    return c.fechaReunion !== null && Date.parse(c.fechaReunion) > Date.now();
  }

  /** Sin subida permitida, el mensaje genérico solo se muestra si el motivo no se ve ya en la etapa. */
  motivoSubidaVisible(c: ConvocatoriaContexto): boolean {
    return this.reunionFutura(c) || (c.resueltoEnConvocatoria !== null && c.cartaVigente === null);
  }

  reemplazoNoDisponible(c: ConvocatoriaContexto): boolean {
    return c.cartaVigente !== null && exigeSolicitudes(c.resultado);
  }

  /** La primera carta «aprobado con condición» que la Secretaría puede subir lleva solicitudes. */
  pideSolicitudes(c: ConvocatoriaContexto): boolean {
    return (
      this.esSecretaria() && c.puedeSubirCarta && c.cartaVigente === null && exigeSolicitudes(c.resultado)
    );
  }

  cargarOpciones(c: ConvocatoriaContexto): void {
    const clave = c.convocatoriaProtocoloId;
    this.opcionesDe = clave;
    this.estadoOpciones.set('cargando');
    this.port.obtenerOpcionesSolicitud(c.convocatoriaId, clave).subscribe({
      next: (opciones) => {
        if (clave !== this.opcionesDe) return; // respuesta de un protocolo que ya no se muestra
        this.opciones.set(opciones);
        this.estadoOpciones.set('listo');
      },
      error: (error: unknown) => {
        if (clave !== this.opcionesDe) return;
        this.mensajeOpciones.set(`${TEXTO_ERROR_OPCIONES} ${mensajeDeErrorResolucion(error)}`);
        this.estadoOpciones.set('error');
      },
    });
  }

  seleccionarArchivo(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    this.archivo = input.files?.[0] ?? null;
  }

  subirCarta(c: ConvocatoriaContexto): void {
    if (!this.archivo) {
      this.aviso.set({ tipo: 'error', texto: 'Seleccione un archivo PDF.' });
      return;
    }
    const errorArchivo = validarArchivoCarta(this.archivo);
    if (errorArchivo) {
      this.aviso.set({ tipo: 'error', texto: errorArchivo });
      return;
    }
    if (!c.anexoEsperado) {
      this.aviso.set({ tipo: 'error', texto: 'No hay anexo esperado para esta convocatoria.' });
      return;
    }
    const errorSolicitudes = validarSolicitudesCarta(c.resultado, this.seleccion().length);
    if (errorSolicitudes) {
      this.aviso.set({ tipo: 'error', texto: errorSolicitudes });
      return;
    }
    const reemplazo = c.cartaVigente !== null;
    if (reemplazo && this.motivoReemplazo.value.trim() === '') {
      this.aviso.set({ tipo: 'error', texto: MENSAJE_MOTIVO_REEMPLAZO });
      return;
    }
    this.aviso.set(null);
    this.confirmarRegistro(c, this.archivo, reemplazo);
  }

  /**
   * F00 T14d (spec-ui §11 D17 fila 9, D21 filas 9a, 9b y 9c): las dos ramas confirman antes de subir.
   * La carta con solicitudes no admite reemplazo (`reemplazoNoDisponible`), así que 9a es siempre la
   * primera carta.
   */
  private confirmarRegistro(c: ConvocatoriaContexto, archivo: File, reemplazo: boolean): void {
    const conSolicitudes = exigeSolicitudes(c.resultado);
    const resultado = c.resultado ? ETIQUETAS_RESULTADO[c.resultado] : null;
    let summary: ConfirmationSummaryItem[];
    let consequence: string;
    if (conSolicitudes) {
      consequence = TEXTO_CONFIRMACION;
      summary = [
        { label: 'Anexo', value: c.anexoEsperado },
        { label: 'Archivo', value: archivo.name },
        ...this.resumenSeleccion().map((g) => ({ label: g.titulo, value: g.nombres })),
      ];
    } else if (reemplazo) {
      consequence = TEXTO_CONFIRMACION_REEMPLAZO;
      summary = [
        { label: 'Resultado', value: resultado },
        { label: 'Anexo', value: c.anexoEsperado },
        { label: 'Archivo', value: archivo.name },
        { label: 'Motivo del reemplazo', value: this.motivoReemplazo.value.trim() },
      ];
    } else {
      consequence = TEXTO_CONFIRMACION_PRIMERA_CARTA;
      summary = [
        { label: 'Resultado', value: resultado },
        { label: 'Anexo', value: c.anexoEsperado },
        { label: 'Archivo', value: archivo.name },
      ];
    }
    const esReemplazo = reemplazo && !conSolicitudes;
    this.confirmation
      .confirm({
        kind: 'decision',
        heading: esReemplazo ? 'Reemplazar la carta firmada' : 'Registrar la carta firmada',
        consequence,
        summary,
        confirmLabel: esReemplazo ? 'Reemplazar carta' : 'Registrar carta',
        action: () => {
          this.ocupado.set(true);
          return this.registrar(c, archivo);
        },
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.ocupado.set(false);
          this.limpiarFormulario();
          this.aviso.set({ tipo: 'ok', texto: 'La carta se registró correctamente.' });
          this.cargarContexto();
        },
        error: (error: unknown) => {
          this.ocupado.set(false);
          this.aviso.set({ tipo: 'error', texto: mensajeDeErrorResolucion(error) });
          if (convieneRecargar(error)) this.refrescarContexto();
        },
      });
  }

  private registrar(c: ConvocatoriaContexto, archivo: File): Observable<void> {
    return this.subirUseCase.execute({
      convocatoriaId: c.convocatoriaId,
      convocatoriaProtocoloId: c.convocatoriaProtocoloId,
      archivo,
      hayCartaVigente: c.cartaVigente !== null,
      motivoReemplazo: this.motivoReemplazo.value,
      resultado: c.resultado,
      solicitudes: this.seleccion(),
      projectDurationMonths: c.resultado === 'APROBADO_DEFINITIVO' ? this.duracionMeses() : null,
      followUpPeriodDays:
        c.resultado === 'APROBADO_DEFINITIVO' && this.frecuenciaManual()
          ? this.frecuenciaDias()
          : null,
    });
  }

  private resumenSeleccion(): { titulo: string; nombres: string[] }[] {
    const nombres = (tipo: TipoSolicitud, opciones: OpcionSolicitud[]) =>
      opciones
        .filter((o) => this.seleccion().some((m) => m.tipo === tipo && m.id === o.id))
        .map((o) => o.nombre);
    return [
      { titulo: 'Corregir', nombres: nombres('CORREGIR', this.opciones()?.corregir ?? []) },
      { titulo: 'Agregar', nombres: nombres('AGREGAR', this.opciones()?.agregar ?? []) },
    ].filter((grupo) => grupo.nombres.length > 0);
  }

  datosSeguimientoValidos(c: ConvocatoriaContexto): boolean {
    return c.resultado !== 'APROBADO_DEFINITIVO' || (this.duracionValida() && this.frecuenciaValida());
  }

  onDuracionInput(event: Event): void {
    this.duracionTexto.set((event.target as HTMLInputElement).value);
  }

  onFrecuenciaManualChange(event: Event): void {
    const marcada = (event.target as HTMLInputElement).checked;
    this.frecuenciaManual.set(marcada);
    if (!marcada) this.frecuenciaTexto.set('');
  }

  onFrecuenciaInput(event: Event): void {
    this.frecuenciaTexto.set((event.target as HTMLInputElement).value);
  }

  bloquearRueda(event: WheelEvent): void {
    (event.target as HTMLElement | null)?.blur();
  }

  private limpiarFormulario(): void {
    this.archivo = null;
    this.motivoReemplazo.reset('');
    this.seleccion.set([]);
    this.opciones.set(null);
    this.opcionesDe = '';
    this.duracionTexto.set('');
    this.frecuenciaManual.set(false);
    this.frecuenciaTexto.set('');
  }

  descargarCarta(claveArchivo: string): void {
    this.port.urlDescargaCarta(claveArchivo).subscribe({
      next: (url) => window.open(url, '_blank', 'noopener'),
      error: (error: unknown) => this.aviso.set({ tipo: 'error', texto: mensajeDeErrorResolucion(error) }),
    });
  }

  private cargarContexto(): void {
    if (!/^\d+$/.test(this.protocolId)) {
      this.estado.set('error');
      this.mensajeError.set('ID de protocolo inválido');
      return;
    }
    this.estado.set('cargando');
    this.port.obtenerContexto(this.protocolId).subscribe({
      next: (lista) => this.aplicarContexto(lista),
      error: (error: unknown) => {
        this.estado.set('error');
        this.mensajeError.set(mensajeDeErrorResolucion(error));
      },
    });
  }

  /** Recarga sin pasar por «cargando»: el formulario sigue montado con archivo, selección y motivo. */
  private refrescarContexto(): void {
    const protocolo = this.protocolId;
    const anterior = this.actual()?.convocatoriaProtocoloId;
    this.port.obtenerContexto(protocolo).subscribe({
      next: (lista) => {
        if (protocolo !== this.protocolId) return;
        if (lista[0]?.convocatoriaProtocoloId !== anterior) this.limpiarFormulario();
        this.aplicarContexto(lista);
      },
      // Si la recarga falla se conserva lo que se muestra, con el aviso del fallo original.
      error: () => undefined,
    });
  }

  private aplicarContexto(lista: ConvocatoriaContexto[]): void {
    this.convocatorias.set(lista);
    this.estado.set(lista.length === 0 ? 'vacio' : 'listo');
    this.cargarHistorial();
    const c = this.actual();
    if (c && this.pideSolicitudes(c) && c.convocatoriaProtocoloId !== this.opcionesDe) {
      this.cargarOpciones(c);
    }
  }

  private cargarHistorial(): void {
    const c = this.actual();
    if (!c || !this.puedeVerHistorial()) {
      this.historial.set([]);
      return;
    }
    this.port.listarCartas(c.convocatoriaId, c.convocatoriaProtocoloId).subscribe({
      next: (versiones) => this.historial.set(versiones),
      error: (error: unknown) => this.aviso.set({ tipo: 'error', texto: mensajeDeErrorResolucion(error) }),
    });
  }
}
