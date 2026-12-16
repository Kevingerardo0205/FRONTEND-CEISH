import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { IRevisionInformePort } from '../domain/revision-informe.port';
import { ASIGNACION_PENDIENTE } from '../testing/asignacion-informe.fixtures';
import { DescargarArchivoInformeUseCase } from './descargar-archivo-informe.use-case';
import { ObtenerAsignacionesInformeUseCase } from './obtener-asignaciones-informe.use-case';

describe('Casos de uso de lectura de F12', () => {
  let port: jasmine.SpyObj<IRevisionInformePort>;

  beforeEach(() => {
    port = jasmine.createSpyObj<IRevisionInformePort>('IRevisionInformePort', [
      'listarAsignaciones',
      'urlDescarga',
    ]);
    TestBed.configureTestingModule({
      providers: [
        ObtenerAsignacionesInformeUseCase,
        DescargarArchivoInformeUseCase,
        { provide: IRevisionInformePort, useValue: port },
      ],
    });
  });

  it('ObtenerAsignacionesInformeUseCase devuelve las filas del port', () => {
    port.listarAsignaciones.and.returnValue(of([ASIGNACION_PENDIENTE]));
    let filas: unknown[] = [];
    TestBed.inject(ObtenerAsignacionesInformeUseCase)
      .execute()
      .subscribe((r) => (filas = r));
    expect(filas).toEqual([ASIGNACION_PENDIENTE]);
  });

  it('DescargarArchivoInformeUseCase pide la URL de la clave dada', () => {
    port.urlDescarga.and.returnValue(of({ downloadUrl: 'https://s3.example.com/get' }));
    let res: unknown = null;
    TestBed.inject(DescargarArchivoInformeUseCase)
      .execute('protocols/42/follow-up/7/x.pdf')
      .subscribe((r) => (res = r));
    expect(port.urlDescarga).toHaveBeenCalledOnceWith('protocols/42/follow-up/7/x.pdf');
    expect(res).toEqual({ downloadUrl: 'https://s3.example.com/get' });
  });
});
