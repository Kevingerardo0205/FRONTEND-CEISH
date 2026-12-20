import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ConfigSeccionesComponent } from '../../components/config-secciones/config-secciones.component';
import { ParametrosSistemaPage } from '@features/parametros-sistema/presentation/parametros-sistema.page';

@Component({
  selector: 'app-parametros-sistema-dashboard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ConfigSeccionesComponent, ParametrosSistemaPage],
  template: `
    <div class="param-dashboard">
      <app-config-secciones activa="parametros" />
      <app-parametros-sistema />
    </div>
  `,
  styleUrl: './parametros-sistema-dashboard.page.scss',
})
export class ParametrosSistemaDashboardPage {}
