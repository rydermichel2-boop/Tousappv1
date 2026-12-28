import type {
  AdminAuditEntry,
  AdminGlobalSettings,
  BusinessPlanId,
  ModerationReport,
  PlanBillingRecord,
  RevenueSeriesPoint,
  VerificationRequest,
} from '../types.ts';

export const ADMIN_OPERATOR_EMAIL = 'rydermichel@gmail.com';
export const ADMIN_OPERATOR_NAME = 'Administración tousapp';

export const INITIAL_BUSINESS_PLANS: Record<string, BusinessPlanId> = {
  'biz-fuego-grano': 'pro',
  'biz-navaja-norte': 'pro',
  'biz-trama-sur': 'inicial',
  'biz-obrador-masa': 'pro',
  'biz-barro-claro': 'inicial',
  'biz-color-oficio': 'inicial',
  'biz-plomeria-24': 'negocio',
};

export const INITIAL_VERIFICATION_REQUESTS: VerificationRequest[] = [
  {
    id: 'VER-304',
    businessId: 'biz-barro-claro',
    businessName: 'Barro Claro Cerámica',
    ownerName: 'Lucía Ferreyra',
    cuitOrDni: '27-38124901-6',
    city: 'Córdoba',
    submittedAt: '26 dic · 14:20',
    status: 'Pendiente',
    docsChecked: { identity: true, taxProof: true, aliasOwnership: false },
    reviewerNote: 'Falta confirmar captura de titularidad de alias en Brubank.',
  },
  {
    id: 'VER-298',
    businessId: 'biz-fuego-grano',
    businessName: 'Fuego & Grano',
    ownerName: 'Mateo Álvarez',
    cuitOrDni: '20-34918273-4',
    city: 'CABA',
    submittedAt: '18 dic · 11:05',
    status: 'Aprobada',
    docsChecked: { identity: true, taxProof: true, aliasOwnership: true },
    reviewerNote: 'Identidad, constancia ARCA y titularidad de alias verificadas.',
  },
];

export const INITIAL_MODERATION_REPORTS: ModerationReport[] = [
  {
    id: 'REP-912',
    businessId: 'biz-trama-sur',
    businessName: 'Trama Sur Indumentaria',
    reporterName: 'Andrea López',
    reason: 'Cambio reciente de alias de cobro',
    detail: 'Antes figuraba otro titular en Mercado Pago; solicito revisión de seguridad.',
    createdAt: '27 dic · 09:40',
    severity: 'Alta',
    status: 'En revisión',
  },
  {
    id: 'REP-905',
    businessId: 'biz-color-oficio',
    businessName: 'Color & Oficio Pintura',
    reporterName: 'Martín Pérez',
    reason: 'Demora en respuesta',
    detail: 'Tardó más de 24 horas en confirmar visita de relevamiento.',
    createdAt: '22 dic · 17:15',
    severity: 'Baja',
    status: 'Resuelta',
    resolutionNote: 'El comercio actualizó su mensaje automático con horarios reales.',
  },
];

export const INITIAL_BILLING_RECORDS: PlanBillingRecord[] = [
  {
    id: 'FAC-1482',
    businessId: 'biz-fuego-grano',
    businessName: 'Fuego & Grano',
    kind: 'Destacado',
    description: 'Destacado comercio · 15 días',
    amount: 10500,
    featuredDays: 15,
    paymentRef: 'MP-88412039',
    submittedAt: '27 dic · 16:30',
    status: 'Pendiente',
  },
  {
    id: 'FAC-1479',
    businessId: 'biz-plomeria-24',
    businessName: 'Plomería Segura 24h',
    kind: 'Plan mensual',
    description: 'Renovación mensual plan Negocio',
    amount: 25000,
    planId: 'negocio',
    paymentRef: 'TRANSF-492011',
    submittedAt: '24 dic · 12:10',
    status: 'Aprobado',
  },
  {
    id: 'FAC-1475',
    businessId: 'biz-navaja-norte',
    businessName: 'Navaja Norte',
    kind: 'Plan mensual',
    description: 'Renovación mensual plan Pro',
    amount: 10000,
    planId: 'pro',
    paymentRef: 'UALA-3011982',
    submittedAt: '20 dic · 10:05',
    status: 'Aprobado',
  },
];

export const INITIAL_AUDIT_LOG: AdminAuditEntry[] = [
  {
    id: 'AUD-512',
    timestamp: '26 dic · 18:45',
    operatorEmail: ADMIN_OPERATOR_EMAIL,
    action: 'Alerta alias activa',
    entity: 'Trama Sur Indumentaria',
    detail: 'Se marcó alerta preventiva por cambio de alias bancario (48 h).',
  },
  {
    id: 'AUD-510',
    timestamp: '24 dic · 12:18',
    operatorEmail: ADMIN_OPERATOR_EMAIL,
    action: 'Pago aprobado',
    entity: 'Plomería Segura 24h',
    detail: 'FAC-1479: Renovación mensual plan Negocio ($25.000).',
  },
  {
    id: 'AUD-504',
    timestamp: '18 dic · 11:20',
    operatorEmail: ADMIN_OPERATOR_EMAIL,
    action: 'Verificación otorgada',
    entity: 'Fuego & Grano',
    detail: 'Documentación revisada y validada (VER-298).',
  },
];

export const INITIAL_ADMIN_SETTINGS: AdminGlobalSettings = {
  allowFeaturedCampaigns: true,
  allowServerAutoReplies: true,
  defaultServiceWarrantyDays: 30,
  aliasAlertHours: 48,
};

export const REVENUE_SERIES: RevenueSeriesPoint[] = [
  { month: 'Jul', plansArs: 120000, featuredArs: 36000, activeBusinesses: 18 },
  { month: 'Ago', plansArs: 145000, featuredArs: 42000, activeBusinesses: 22 },
  { month: 'Sep', plansArs: 170000, featuredArs: 51000, activeBusinesses: 27 },
  { month: 'Oct', plansArs: 195000, featuredArs: 58000, activeBusinesses: 31 },
  { month: 'Nov', plansArs: 230000, featuredArs: 69000, activeBusinesses: 36 },
  { month: 'Dic', plansArs: 55000, featuredArs: 24500, activeBusinesses: 7 },
];

function escapeCsv(value: string | number | undefined): string {
  const str = String(value ?? '');
  if (/[",\n;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, content: string): void {
  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAdminBillingCsv(records: PlanBillingRecord[]): void {
  const header = ['ID', 'Comercio', 'Tipo', 'Descripción', 'Monto ARS', 'Referencia', 'Fecha', 'Estado'];
  const rows = records.map((r) => [
    escapeCsv(r.id),
    escapeCsv(r.businessName),
    escapeCsv(r.kind),
    escapeCsv(r.description),
    escapeCsv(r.amount),
    escapeCsv(r.paymentRef),
    escapeCsv(r.submittedAt),
    escapeCsv(r.status),
  ]);
  downloadCsv('tousapp-facturacion-admin.csv', [header.join(','), ...rows.map((r) => r.join(','))].join('\n'));
}

export function exportAuditLogCsv(entries: AdminAuditEntry[]): void {
  const header = ['ID', 'Fecha', 'Operador', 'Acción', 'Entidad', 'Detalle'];
  const rows = entries.map((e) => [
    escapeCsv(e.id),
    escapeCsv(e.timestamp),
    escapeCsv(e.operatorEmail),
    escapeCsv(e.action),
    escapeCsv(e.entity),
    escapeCsv(e.detail),
  ]);
  downloadCsv('tousapp-auditoria-admin.csv', [header.join(','), ...rows.map((r) => r.join(','))].join('\n'));
}
