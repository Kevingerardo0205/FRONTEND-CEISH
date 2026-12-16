import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NextMeeting } from '@domain/entities/meeting.entity';
import {
  EmptyStateComponent,
  ErrorStateComponent,
  LoadingStateComponent,
} from '@shared/ui/states/states.component';
import { fechaHoraEcuador } from '@shared/utils/fecha-ecuador.util';
import { EstadoBloque } from '../../../application/mis-pendientes.facade';

const TIPO_SESION: Record<NextMeeting['tipoSesion'], string> = {
  ORDINARIA: 'Ordinaria',
  EXTRAORDINARIA: 'Extraordinaria',
};

/**
 * Tarjeta "Próxima reunión" (spec-ui §3.1 zona 3, C1; §5.5). Desde F01 spec-ui v0.6 muestra los
 * informes de seguimiento si `informesATratar` > 0 (TSK-016-SG08e). El enlace ya viene validado
 * (`safeHttpUrl` en el mapper, solo http/https) y se abre en otra pestaña con `noopener`.
 */
@Component({
  selector: 'app-proxima-reunion-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, LoadingStateComponent, ErrorStateComponent, EmptyStateComponent],
  templateUrl: './proxima-reunion-card.component.html',
  styleUrl: './proxima-reunion-card.component.scss',
})
export class ProximaReunionCardComponent {
  readonly estado = input.required<EstadoBloque>();
  readonly reunion = input<NextMeeting | null>(null);
  readonly reintentar = output<void>();

  readonly tipo = computed(() => {
    const r = this.reunion();
    return r ? TIPO_SESION[r.tipoSesion] : '';
  });
  readonly fecha = computed(
    () => fechaHoraEcuador(this.reunion()?.fechaReunion) ?? 'Fecha no disponible',
  );
  /** «N protocolos · M informes de seguimiento»; con M = 0, solo los protocolos como antes. */
  readonly protocolos = computed(() => {
    const n = this.reunion()?.protocolosATratar ?? 0;
    const m = this.reunion()?.informesATratar ?? 0;
    if (m === 0) return n === 1 ? '1 protocolo a tratar' : `${n} protocolos a tratar`;
    const prot = n === 1 ? '1 protocolo' : `${n} protocolos`;
    const inf = m === 1 ? '1 informe de seguimiento' : `${m} informes de seguimiento`;
    return `${prot} · ${inf}`;
  });
}
