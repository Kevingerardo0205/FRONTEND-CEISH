import { ApplicationConfig, LOCALE_ID } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptorsFromDi, HTTP_INTERCEPTORS } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';

// Registrar datos de localización para español
registerLocaleData(localeEs);

import { routes } from './app.routes';
import { JwtInterceptor } from '@infrastructure/interceptors/jwt.interceptor';
import { ErrorInterceptor } from '@infrastructure/interceptors/error.interceptor';
import { IAuthRepositoryPort } from '@domain/ports/IAuthRepositoryPort';
import { AuthApiAdapter } from '@infrastructure/adapters/auth-api.adapter';
import { IUserAdminRepositoryPort } from '@domain/ports/user-admin-repository.port';
import { UserAdminApiAdapter } from '@infrastructure/adapters/user-admin-api.adapter';
import { IEvaluationRepositoryPort } from '@domain/ports/IEvaluationRepositoryPort';
import { EvaluationApiAdapter } from '@infrastructure/adapters/evaluation-api.adapter';
import { IEvaluatorRepositoryPort } from '@domain/ports/IEvaluatorRepositoryPort';
import { EvaluatorApiAdapter } from '@infrastructure/adapters/evaluator-api.adapter';
import { IProtocolRepositoryPort } from '@domain/ports/IProtocolRepositoryPort';
import { ProtocolApiAdapter } from '@infrastructure/adapters/protocol-api.adapter';
import { IDocumentRepositoryPort } from '@domain/ports/IDocumentRepositoryPort';
import { DocumentApiAdapter } from '@infrastructure/adapters/document-api.adapter';
import { IResolutionRepositoryPort } from '@domain/ports/IResolutionRepositoryPort';
import { ResolutionApiAdapter } from '@infrastructure/adapters/resolution-api.adapter';
import { IResolucionContextoPort } from '@domain/ports/IResolucionContextoPort';
import { ResolucionContextoAdapter } from '@infrastructure/adapters/resolucion-contexto.adapter';
import { IRenewalRequestPort } from '@domain/ports/IRenewalRequestPort';
import { RenewalRequestApiAdapter } from '@infrastructure/adapters/renewal-request-api.adapter';
import { ISecurityRepositoryPort } from '@domain/ports/ISecurityRepositoryPort';
import { SecurityApiAdapter } from '@infrastructure/adapters/security-api.adapter';
import { IAiAssistantRepositoryPort } from '@domain/ports/IAiAssistantRepositoryPort';
import { AiAssistantApiAdapter } from '@infrastructure/adapters/ai-assistant-api.adapter';
import { IAiAssistantAdminRepositoryPort } from '@domain/ports/IAiAssistantAdminRepositoryPort';
import { AiAssistantAdminApiAdapter } from '@infrastructure/adapters/ai-assistant-admin-api.adapter';
import { IAmendmentRepositoryPort } from '../features/amendments/domain/ports/amendment-repository.port';
import { AmendmentApiAdapter } from '../features/amendments/infrastructure/amendment-api.adapter';
import { IAuditRepositoryPort } from '../features/audit/domain/ports/audit-repository.port';
import { AuditRepositoryAdapter } from '../features/audit/infrastructure/adapters/audit-repository.adapter';
import { IReportRepositoryPort } from '../features/reports/domain/ports/report-repository.port';
import { ReportRepositoryAdapter } from '../features/reports/infrastructure/adapters/report-repository.adapter';
import { IMeetingRepositoryPort } from '@domain/ports/IMeetingRepositoryPort';
import { MeetingApiAdapter } from '@infrastructure/adapters/meeting-api.adapter';
import { SessionRolesPort } from '@features/shell/domain/session-roles.port';
import {
  AuthSessionRolesAdapter,
  AuthSessionUserAdapter,
} from '@features/shell/infrastructure/auth-session.adapter';
import { SessionUserPort } from '@features/shell/domain/session-user.port';
import { MenuConfigPort } from '@domain/ports/menu-config.port';
import { StaticMenuConfigAdapter } from '@features/shell/infrastructure/menu.config';
import { PendingCountPort } from '@features/shell/domain/pending-count.port';
import { PendingCountHttpAdapter } from '@features/shell/infrastructure/pending-count-http.adapter';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideAnimations(),
    provideHttpClient(withInterceptorsFromDi()),
    { provide: LOCALE_ID, useValue: 'es' },
    { provide: HTTP_INTERCEPTORS, useClass: JwtInterceptor, multi: true },
    { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true },
    { provide: IAuthRepositoryPort, useClass: AuthApiAdapter },
    { provide: IUserAdminRepositoryPort, useClass: UserAdminApiAdapter },
    { provide: IEvaluationRepositoryPort, useClass: EvaluationApiAdapter },
    { provide: IEvaluatorRepositoryPort, useClass: EvaluatorApiAdapter },
    { provide: IProtocolRepositoryPort, useClass: ProtocolApiAdapter },
    { provide: IDocumentRepositoryPort, useClass: DocumentApiAdapter },
    { provide: IResolutionRepositoryPort, useClass: ResolutionApiAdapter },
    { provide: IResolucionContextoPort, useClass: ResolucionContextoAdapter },
    // F07-T01 (spec-ui D6): lo usan el espacio del protocolo y la etapa Renovación.
    { provide: IRenewalRequestPort, useClass: RenewalRequestApiAdapter },
    { provide: ISecurityRepositoryPort, useClass: SecurityApiAdapter },
    { provide: IAiAssistantRepositoryPort, useClass: AiAssistantApiAdapter },
    { provide: IAiAssistantAdminRepositoryPort, useClass: AiAssistantAdminApiAdapter },
    { provide: IAmendmentRepositoryPort, useClass: AmendmentApiAdapter },
    { provide: IAuditRepositoryPort, useClass: AuditRepositoryAdapter },
    { provide: IReportRepositoryPort, useClass: ReportRepositoryAdapter },
    { provide: IMeetingRepositoryPort, useClass: MeetingApiAdapter },
    { provide: SessionRolesPort, useClass: AuthSessionRolesAdapter },
    { provide: SessionUserPort, useClass: AuthSessionUserAdapter },
    // Registro único: GetMenuForRoleUseCase es providedIn 'root' y solo ve el inyector raíz.
    { provide: MenuConfigPort, useClass: StaticMenuConfigAdapter },
    // F01 T01-3: contador del menú. En root porque lo usa el AppShell (fuera de /pendientes) y
    // GetPendingCountUseCase es providedIn 'root' (plan F01 §3).
    { provide: PendingCountPort, useClass: PendingCountHttpAdapter },
  ],
};
