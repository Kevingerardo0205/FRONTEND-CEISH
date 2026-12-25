export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    PROFILE: '/auth/me',
    VERIFY_OTP: '/auth/confirm-email',
    RESEND_OTP: '/auth/resend-confirmation',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    SETUP_ACCOUNT: '/auth/setup-account',
    REFRESH: '/auth/refresh',
  },
  PROTOCOLS: {
    BASE: '/protocols',
    BY_ID: (id: string) => `/protocols/${id}`,
    ACCEPT_TIMELINE: (id: string) => `/protocols/${id}/accept-timeline`,
    CHECKLIST: (id: string) => `/reception/protocol/${id}`,
    REQUIREMENTS: '/protocols/requirements',
    RISK_LEVELS: '/protocols/risk-levels',
    UPLOAD_DOCUMENT: (id: string) => `/reception/protocol/${id}/document`,
    RECEPTION: {
      CREATE: '/protocols',
      LIST: '/reception/protocols',
      BULK_UPLOAD: (id: string) => `/reception/protocol/${id}/documents/bulk`,
      FINALIZE: (id: string) => `/reception/protocol/${id}/finalize`,
      CERTIFICATE: (id: string) => `/reception/protocol/${id}/certificate`,
      VALIDATE_DOC: (id: string) => `/reception/document/${id}/validate`,
      DOCUMENTS_HISTORY: (id: string) => `/reception/protocol/${id}/documents`,
      REQUIREMENT_STATUS: (protocolId: string, reqId: string) =>
        `/reception/protocol/${protocolId}/requirement/${reqId}`,
      VERIFY: (protocolId: string) => `/reception/protocol/${protocolId}/verify`,
      VALIDATION_DETAIL: (id: string) => `/reception/protocol/${id}/validation-detail`,
    },
  },
  DOCUMENTS: {
    BASE: '/documents',
    UPLOAD: '/documents/upload',
    BY_ID: (id: string) => `/documents/${id}`,
    TEMPLATES: '/documents/templates',
    TEMPLATE_DOWNLOAD: (code: string) => `/documents/templates/${code}/download`,
    TEMPLATE_FILE: (code: string) => `/documents/templates/${code}/file`,
  },
  EVALUATIONS: {
    BASE: '/evaluations',
    DASHBOARD: '/evaluations/evaluators/dashboard',
    UPLOAD: '/evaluations/upload',
    MY_ASSIGNMENTS: '/evaluations/my-assignments',
    // TSK-016-SG08c/SG08d (F12): informes de seguimiento asignados al evaluador (Anexo 19).
    FOLLOW_UP_ASSIGNMENTS: {
      MY: '/evaluations/my-follow-up-assignments',
      UPLOAD_URL: (id: number) => `/evaluations/follow-up-assignments/${id}/upload-url`,
      SUBMIT: (id: number) => `/evaluations/follow-up-assignments/${id}/submit`,
    },
    SUBMIT: '/evaluations/submit',
    PROFILES: '/evaluations/profiles',
    PROFILE_BY_ID: (id: number) => `/evaluations/profiles/${id}`,
    CONSOLIDATE: (id: string) => `/evaluations/consolidate/${id}`,
    PEER_ASSIGNMENTS: {
      PENDING_ASSIGNMENT: '/evaluations/protocols/pending-peer-assignment',
      ASSIGN_PEERS: (id: string) => `/evaluations/protocols/${id}/assign-peer-evaluators`,
      REASSIGN: '/evaluations/reassign',
      HISTORY: (protocolId: string) => `/evaluations/protocol/${protocolId}/reassignment-history`,
      ACTIVE_ASSIGNMENTS: (protocolId: number) =>
        `/evaluations/protocol/${protocolId}/active-assignments`,
      MY_PENDING: '/evaluations/peer-assignments/my-pending',
      SUBMIT_RISK: (id: string) => `/evaluations/peer-assignments/${id}/submit-risk`,
      ACTIVE_EVALUATORS: '/evaluations/evaluators/active',
    },
  },
  USERS: {
    BASE: '/auth/users',
    BY_ID: (id: string) => `/auth/users/${id}`,
    ROLES: '/auth/roles',
  },
  RESOLUTIONS: {
    BASE: '/resolutions',
    CONTEXTO: (protocolId: string) => `/resolutions/protocol/${protocolId}/contexto`, // EP7 (TSK-015-N25)
    CARTAS: (convocatoriaId: string, convocatoriaProtocoloId: string) =>
      `/resolutions/convocatorias/${convocatoriaId}/protocolos/${convocatoriaProtocoloId}/cartas`, // EP7 (TSK-015-N09)
  },
  MEETINGS: {
    BASE: '/evaluations/meetings',
    BY_ID: (id: string) => `/evaluations/meetings/${id}`,
    PENDING_PROTOCOLS: '/evaluations/meetings/pending-protocols',
    PENDING_FOLLOW_UP_REPORTS: '/evaluations/meetings/pending-follow-up-reports', // TSK-016-SG08b
    PENDING_RENEWAL_REQUESTS: '/evaluations/meetings/pending-renewal-requests', // TSK-016-SG14b
    PLACES: '/evaluations/meetings/places',
    CALCULATE_EVAL_DATE: '/evaluations/meetings/calculate-eval-date',
    PDF: (id: string) => `/evaluations/meetings/${id}/pdf`,
    NEXT: '/evaluations/meetings/next', // spec-003 RF-ALR.f.7 (F01 T01-4)
  },
  SECRETARIA: {
    PENDIENTES: '/secretaria/pendientes', // spec-003 v1.5.2, RF-ALR.f.5 (?filtro=todos|vencidos|hoy|semana)
  },
  SISTEMA: {
    PARAMETROS: '/sistema/parametros',
    PARAMETRO_POR_CLAVE: (clave: string) => `/sistema/parametros/${encodeURIComponent(clave)}`,
  },
  FOLLOW_UP: {
    SCHEDULE: (protocolId: string) => `/follow-up/protocols/${protocolId}/schedule`,
    UPLOAD_URL: (protocolId: string, hitoId: string) =>
      `/follow-up/protocols/${protocolId}/deliverables/${hitoId}/upload-url`,
    SUBMIT: (protocolId: string, hitoId: string) =>
      `/follow-up/protocols/${protocolId}/deliverables/${hitoId}/submit`,
    PRORROGA: (protocolId: string, hitoId: string) =>
      `/follow-up/protocols/${protocolId}/deliverables/${hitoId}/prorroga`,
    // TSK-016-SG14 y SG14c (spec-003 RF-16.1 v1.7.58): GET estado y POST solicitud (F07-T01)
    RENEWAL_REQUEST: (protocolId: string) => `/follow-up/protocols/${protocolId}/renewal-request`,
    // TSK-016-SG09 (spec-003 RF-15.3)
    PRONUNCIAMIENTO: (convocatoriaId: string, convocatoriaProtocoloId: string) =>
      `/follow-up/meetings/${convocatoriaId}/informes/${convocatoriaProtocoloId}/pronunciamiento`,
  },
  AI_ASSISTANT: '/ai-assistant/chat',
  AI_ASSISTANT_ALLOWED_ROLES: '/ai-assistant/allowed-roles',
  AI_ASSISTANT_ADMIN: {
    CONFIG: '/admin/ai-assistant/config',
    UPLOAD_PET: '/admin/ai-assistant/upload-pet',
    ROLES: '/admin/ai-assistant/roles',
    // TAREA 7: Rutas de almacenamiento en Cloudflare R2/S3 centralizadas
    STORAGE: {
      UPLOAD_URL: '/storage/upload-url', // POST — obtiene URL prefirmada para subir (PUT)
      DOWNLOAD_URL: '/storage/download-url', // POST — obtiene URL prefirmada para descargar (GET)
    },
    HEALTH: '/',
  },
};
