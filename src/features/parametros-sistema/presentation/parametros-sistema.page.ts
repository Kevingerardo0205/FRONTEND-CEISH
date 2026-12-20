import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { PageHeaderComponent } from '@shared/ui/page-header/page-header.component';
import { ErrorStateComponent, LoadingStateComponent } from '@shared/ui/states/states.component';
import { StatusChipComponent } from '@shared/ui/status-chip/status-chip.component';
import { fechaHoraEcuador } from '@shared/utils/fecha-ecuador.util';
import {
  ActualizarParametroResultado,
  ParametroSistema,
} from '../domain/parametro.model';
import { ParametrosPort } from '../domain/parametros.port';
import { PARAMETROS_SISTEMA_PROVIDERS } from '../parametros-sistema.providers';
import { EditarParametroDialogComponent } from './editar-parametro.dialog';
import {
  ayudaParametro,
  GRUPOS_PARAMETROS,
  nombreParametro,
  textoAlcance,
  tonoAlcance,
} from './parametros-catalogo';

type EstadoCarga = 'cargando' | 'error' | 'listo';

export interface GrupoParametrosVista {
  readonly id: string;
  readonly titulo: string;
  readonly items: readonly ParametroSistema[];
}

@Component({
  selector: 'app-parametros-sistema',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    PageHeaderComponent,
    LoadingStateComponent,
    ErrorStateComponent,
    StatusChipComponent,
    EditarParametroDialogComponent,
  ],
  providers: [PARAMETROS_SISTEMA_PROVIDERS],
  template: `
    <div class="param-page">
      <app-page-header
        heading="Parámetros del sistema"
        subtitle="Plazos y umbrales que usa el sistema para calcular fechas límite y alertas."
      />

      @switch (estado()) {
        @case ('cargando') {
          <app-loading-state message="Cargando los parámetros…" />
        }
        @case ('error') {
          <app-error-state
            message="No pudimos cargar los parámetros."
            retryLabel="Reintentar"
            (retry)="cargar()"
          />
        }
        @default {
          <div class="param-grupos">
            @for (grupo of grupos(); track grupo.id) {
              <section class="param-grupo" [attr.data-grupo]="grupo.id">
                <h2 class="param-grupo__titulo">{{ grupo.titulo }}</h2>
                <div class="param-grid">
                  @for (p of grupo.items; track p.clave) {
                    <article class="param-card" [attr.data-clave]="p.clave">
                      <div class="param-card__top">
                        <h3 class="param-card__nombre">{{ nombreDe(p) }}</h3>
                        <p class="param-card__valor">
                          <span class="param-card__numero">{{ p.valor }}</span>{{ ' ' }}<span
                            class="param-card__unidad"
                            >{{ p.unidad }}</span
                          >
                        </p>
                        <p class="param-card__rango">entre {{ p.minimo }} y {{ p.maximo }}</p>
                        @if (ayudaDe(p.clave); as ayuda) {
                          <p class="param-card__ayuda">{{ ayuda }}</p>
                        }
                      </div>

                      <div class="param-card__chips">
                        <app-status-chip
                          [tone]="tonoDe(p)"
                          [label]="alcanceDe(p)"
                          [partir]="true"
                        />
                        @if (!p.valido) {
                          <app-status-chip
                            tone="rojo"
                            label="Valor no válido; el sistema usa el respaldo"
                            [partir]="true"
                          />
                        }
                      </div>

                      <div class="param-card__footer">
                        <p class="param-card__edicion">
                          @if (p.actualizadoPor !== null) {
                            Última edición: {{ fechaDe(p.fechaActualizacion) }} · {{ p.actualizadoPor }}
                          } @else {
                            Sin cambios desde la instalación
                          }
                        </p>
                        <button
                          type="button"
                          class="param-card__editar"
                          (click)="abrirEditar(p)"
                        >
                          Editar
                        </button>
                      </div>
                    </article>
                  }
                </div>
              </section>
            }
          </div>
        }
      }

      <app-editar-parametro-dialog
        [parametro]="parametroEnEdicion()"
        (guardado)="alGuardar($event)"
        (cerrado)="cerrarEditar()"
      />
    </div>
  `,
  styleUrl: './parametros-sistema.page.scss',
})
export class ParametrosSistemaPage implements OnInit {
  private readonly port = inject(ParametrosPort);

  readonly estado = signal<EstadoCarga>('cargando');
  readonly parametros = signal<readonly ParametroSistema[]>([]);
  readonly parametroEnEdicion = signal<ParametroSistema | null>(null);

  readonly grupos = computed<readonly GrupoParametrosVista[]>(() => {
    const lista = this.parametros();
    const porClave = new Map<string, ParametroSistema>();
    for (const p of lista) porClave.set(p.clave, p);

    const usadas = new Set<string>();
    const resultado: GrupoParametrosVista[] = GRUPOS_PARAMETROS.map((g) => {
      const items: ParametroSistema[] = [];
      for (const clave of g.claves) {
        const encontrado = porClave.get(clave);
        if (encontrado) {
          items.push(encontrado);
          usadas.add(clave);
        }
      }
      return { id: g.id, titulo: g.titulo, items };
    });

    const desconocidos = lista.filter((p) => !usadas.has(p.clave));
    if (desconocidos.length > 0) {
      resultado.push({ id: 'otros', titulo: 'Otros parámetros', items: desconocidos });
    }
    return resultado;
  });

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.estado.set('cargando');
    this.port.listar().subscribe({
      next: (lista) => {
        this.parametros.set(lista);
        this.estado.set('listo');
      },
      error: () => {
        this.estado.set('error');
      },
    });
  }

  nombreDe(p: ParametroSistema): string {
    return nombreParametro(p);
  }

  ayudaDe(clave: string): string | null {
    return ayudaParametro(clave);
  }

  alcanceDe(p: ParametroSistema): string {
    return textoAlcance(p.alcance);
  }

  tonoDe(p: ParametroSistema) {
    return tonoAlcance(p.alcance);
  }

  fechaDe(iso: string | null): string {
    return fechaHoraEcuador(iso) ?? '—';
  }

  abrirEditar(p: ParametroSistema): void {
    this.parametroEnEdicion.set(p);
  }

  cerrarEditar(): void {
    this.parametroEnEdicion.set(null);
  }

  alGuardar(resultado: ActualizarParametroResultado): void {
    this.parametroEnEdicion.set(null);
    if (resultado.cambio) {
      this.cargar();
    }
  }
}
