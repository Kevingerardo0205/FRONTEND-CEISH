import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import {
  MINIMO_SOLICITUDES_CONDICION,
  MarcaSolicitud,
  OpcionSolicitud,
  OpcionesSolicitud,
  TipoSolicitud,
} from '@domain/entities/resolucion-contexto.entity';

export type EstadoOpciones = 'cargando' | 'listo' | 'error';

interface Grupo {
  tipo: TipoSolicitud;
  titulo: string;
  opciones: OpcionSolicitud[];
}

/**
 * Solicitudes de documentos de la carta «aprobado con condición» (F-1, backend RF-14.3): casillas
 * en dos grupos, sin texto libre. No guarda estado: la pantalla es dueña de la selección.
 */
@Component({
  selector: 'app-solicitudes-carta',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="solicitudes" data-testid="solicitudes">
      <p class="solicitudes__ayuda">
        Documentos que se solicitan al investigador (al menos {{ minimo }}).
      </p>

      @switch (estado()) {
        @case ('cargando') {
          <p role="status">Cargando documentos…</p>
        }
        @case ('error') {
          <p role="alert">{{ mensajeError() }}</p>
          <button type="button" class="solicitudes__boton" data-testid="reintentar-opciones" (click)="reintentar.emit()">
            Reintentar
          </button>
        }
        @case ('listo') {
          @for (grupo of grupos(); track grupo.tipo) {
            <fieldset class="solicitudes__grupo" [attr.data-grupo]="grupo.tipo" [disabled]="deshabilitado()">
              <legend>{{ grupo.titulo }}</legend>
              @for (opcion of grupo.opciones; track opcion.id) {
                <label class="solicitudes__opcion">
                  <input
                    type="checkbox"
                    [value]="opcion.id"
                    [checked]="marcada(grupo.tipo, opcion.id)"
                    (change)="alternar(grupo.tipo, opcion.id, $event)"
                  />
                  <span>{{ opcion.nombre }}</span>
                </label>
              } @empty {
                <p class="solicitudes__ayuda">No hay documentos en este grupo.</p>
              }
            </fieldset>
          }
        }
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .solicitudes { display: grid; gap: .75rem; }
    .solicitudes__ayuda { margin: 0; color: var(--c-text-2); }
    .solicitudes__grupo { display: grid; gap: .5rem; margin: 0; padding: .75rem 1rem; border: 1px solid var(--c-border); border-radius: var(--radius-card); }
    .solicitudes__grupo legend { padding: 0 .25rem; font-weight: 600; }
    .solicitudes__opcion { display: flex; gap: .5rem; align-items: flex-start; }
    .solicitudes__boton { justify-self: start; padding: .5rem 1rem; border: 1px solid var(--c-border); border-radius: var(--radius-card); background: var(--c-surface); color: var(--c-text); cursor: pointer; }
  `,
})
export class SolicitudesCartaComponent {
  readonly estado = input.required<EstadoOpciones>();
  readonly opciones = input<OpcionesSolicitud | null>(null);
  readonly seleccion = input<readonly MarcaSolicitud[]>([]);
  readonly mensajeError = input('');
  readonly deshabilitado = input(false);

  readonly seleccionChange = output<MarcaSolicitud[]>();
  readonly reintentar = output<void>();

  readonly minimo = MINIMO_SOLICITUDES_CONDICION;

  readonly grupos = computed<Grupo[]>(() => [
    { tipo: 'CORREGIR', titulo: 'Corregir', opciones: this.opciones()?.corregir ?? [] },
    { tipo: 'AGREGAR', titulo: 'Agregar', opciones: this.opciones()?.agregar ?? [] },
  ]);

  marcada(tipo: TipoSolicitud, id: number): boolean {
    return this.seleccion().some((m) => m.tipo === tipo && m.id === id);
  }

  alternar(tipo: TipoSolicitud, id: number, evento: Event): void {
    const marcar = (evento.target as HTMLInputElement).checked;
    const resto = this.seleccion().filter((m) => m.tipo !== tipo || m.id !== id);
    this.seleccionChange.emit(marcar ? [...resto, { tipo, id }] : resto);
  }
}
