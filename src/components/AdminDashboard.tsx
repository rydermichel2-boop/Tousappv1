import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Moon,
  PauseCircle,
  PlayCircle,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import {
  AdminAuditEntry,
  AdminGlobalSettings,
  AdminSectionId,
  BillingStatus,
  Business,
  BusinessPlanId,
  ModerationReport,
  PlanBillingRecord,
  ReportStatus,
  SecurityNotice,
  VerificationRequest,
  VerificationStatus,
} from '../types';
import { FEATURED_PRICING, PLANS, formatARS, normalizeText } from '../data/mockData';
import {
  ADMIN_OPERATOR_EMAIL,
  ADMIN_OPERATOR_NAME,
  REVENUE_SERIES,
  exportAdminBillingCsv,
  exportAuditLogCsv,
} from '../data/adminMockData';
import { AdminRevenueChart } from './AdminCharts';
import { SafeImage } from './QrCodeSvg';

interface AdminDashboardProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onExitAdmin: () => void;
  onLockSession?: () => void;
  businesses: Business[];
  suspendedBusinessIds: string[];
  businessPlans: Record<string, BusinessPlanId>;
  verificationRequests: VerificationRequest[];
  moderationReports: ModerationReport[];
  billingRecords: PlanBillingRecord[];
  securityNotices: SecurityNotice[];
  auditLog: AdminAuditEntry[];
  globalSettings: AdminGlobalSettings;
  onToggleVerifyBusiness: (businessId: string) => void;
  onToggleSuspendBusiness: (businessId: string) => void;
  onChangeBusinessPlan: (businessId: string, planId: BusinessPlanId) => void;
  onToggleBusinessFeatured: (businessId: string, days: number) => void;
  onClearAliasAlert: (businessId: string) => void;
  onOpenBusinessInApp: (businessId: string) => void;
  onUpdateVerificationStatus: (
    requestId: string,
    status: VerificationStatus,
    note?: string,
  ) => void;
  onToggleVerificationDoc: (
    requestId: string,
    docKey: 'identity' | 'taxProof' | 'aliasOwnership',
  ) => void;
  onUpdateReportStatus: (
    reportId: string,
    status: ReportStatus,
    note?: string,
  ) => void;
  onUpdateBillingStatus: (recordId: string, status: BillingStatus) => void;
  onUpdateGlobalSettings: (patch: Partial<AdminGlobalSettings>) => void;
}

const SIDEBAR_ITEMS: {
  id: AdminSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'resumen', label: 'Resumen', icon: LayoutDashboard },
  { id: 'comercios', label: 'Comercios', icon: Store },
  { id: 'verificaciones', label: 'Verificaciones', icon: ShieldCheck },
  { id: 'planes', label: 'Planes y destacados', icon: CreditCard },
  { id: 'moderacion', label: 'Moderación y alertas', icon: ShieldAlert },
  { id: 'configuracion', label: 'Configuración global', icon: Settings },
];

const PLAN_LABELS: Record<BusinessPlanId, string> = {
  inicial: 'Inicial',
  pro: 'Pro',
  negocio: 'Negocio',
};

const PLAN_MONTHLY_ARS: Record<BusinessPlanId, number> = {
  inicial: 0,
  pro: 10000,
  negocio: 25000,
};

export function AdminDashboard({
  darkMode,
  onToggleDarkMode,
  onExitAdmin,
  onLockSession,
  businesses,
  suspendedBusinessIds,
  businessPlans,
  verificationRequests,
  moderationReports,
  billingRecords,
  securityNotices,
  auditLog,
  globalSettings,
  onToggleVerifyBusiness,
  onToggleSuspendBusiness,
  onChangeBusinessPlan,
  onToggleBusinessFeatured,
  onClearAliasAlert,
  onOpenBusinessInApp,
  onUpdateVerificationStatus,
  onToggleVerificationDoc,
  onUpdateReportStatus,
  onUpdateBillingStatus,
  onUpdateGlobalSettings,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSectionId>('resumen');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Businesses filters & inspector
  const [bizQuery, setBizQuery] = useState('');
  const [bizFilter, setBizFilter] = useState<
    'todos' | 'verificados' | 'sin-verificar' | 'destacados' | 'suspendidos'
  >('todos');
  const [inspectBusinessId, setInspectBusinessId] = useState<string | null>(null);
  const [featuredDaysPick, setFeaturedDaysPick] = useState(7);

  // Verifications filter & notes
  const [verTab, setVerTab] = useState<'pendientes' | 'historial'>('pendientes');
  const [verNotes, setVerNotes] = useState<Record<string, string>>({});

  // Billing filter
  const [billFilter, setBillFilter] = useState<'todos' | BillingStatus>('todos');

  // Moderation tabs & notes
  const [modTab, setModTab] = useState<'reportes' | 'alias'>('reportes');
  const [reportFilter, setReportFilter] = useState<'abiertos' | 'resueltos'>('abiertos');
  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});

  // Computed metrics
  const metrics = useMemo(() => {
    const activeBusinesses = businesses.filter((b) => !suspendedBusinessIds.includes(b.id));
    const verifiedCount = businesses.filter((b) => b.verified).length;
    const featuredCount = businesses.filter((b) => b.featured).length;
    const pendingVerifications = verificationRequests.filter((v) => v.status === 'Pendiente');
    const openReports = moderationReports.filter(
      (r) => r.status === 'Abierta' || r.status === 'En revisión',
    );
    const aliasAlerts = businesses.filter((b) => b.aliasChangedRecently);
    const pendingBills = billingRecords.filter((r) => r.status === 'Pendiente');

    const recurringPlansArs = activeBusinesses.reduce(
      (sum, b) => sum + PLAN_MONTHLY_ARS[businessPlans[b.id] || 'inicial'],
      0,
    );
    const approvedFeaturedArs = billingRecords
      .filter((r) => r.kind === 'Destacado' && r.status === 'Aprobado')
      .reduce((sum, r) => sum + r.amount, 0);

    const planCounts = activeBusinesses.reduce(
      (acc, b) => {
        const pid = businessPlans[b.id] || 'inicial';
        acc[pid] = (acc[pid] || 0) + 1;
        return acc;
      },
      { inicial: 0, pro: 0, negocio: 0 } as Record<BusinessPlanId, number>,
    );

    const totalDeclaredDelivered = businesses.reduce((sum, b) => sum + b.deliveredCount, 0);

    return {
      totalBusinesses: businesses.length,
      activeCount: activeBusinesses.length,
      suspendedCount: suspendedBusinessIds.length,
      verifiedCount,
      featuredCount,
      pendingVerifications,
      openReports,
      aliasAlerts,
      pendingBills,
      recurringPlansArs,
      approvedFeaturedArs,
      totalPlatformRevenue: recurringPlansArs + approvedFeaturedArs,
      planCounts,
      totalDeclaredDelivered,
    };
  }, [
    businesses,
    suspendedBusinessIds,
    businessPlans,
    verificationRequests,
    moderationReports,
    billingRecords,
  ]);

  const filteredBusinesses = useMemo(() => {
    const q = normalizeText(bizQuery);
    return businesses.filter((b) => {
      const suspended = suspendedBusinessIds.includes(b.id);
      if (bizFilter === 'verificados' && !b.verified) return false;
      if (bizFilter === 'sin-verificar' && b.verified) return false;
      if (bizFilter === 'destacados' && !b.featured) return false;
      if (bizFilter === 'suspendidos' && !suspended) return false;
      if (!q) return true;
      return normalizeText(`${b.name} ${b.rubro} ${b.city} ${b.neighborhood} ${b.slug}`).includes(q);
    });
  }, [businesses, bizQuery, bizFilter, suspendedBusinessIds]);

  const inspectBusiness = inspectBusinessId
    ? businesses.find((b) => b.id === inspectBusinessId) ?? null
    : null;

  const filteredVerifications = verificationRequests.filter((v) =>
    verTab === 'pendientes'
      ? v.status === 'Pendiente' || v.status === 'Corrección pedida'
      : v.status === 'Aprobada' || v.status === 'Rechazada',
  );

  const filteredBilling = billingRecords.filter((r) =>
    billFilter === 'todos' ? true : r.status === billFilter,
  );

  const filteredReports = moderationReports.filter((r) =>
    reportFilter === 'abiertos'
      ? r.status === 'Abierta' || r.status === 'En revisión'
      : r.status === 'Resuelta' || r.status === 'Descartada',
  );

  const dynamicRevenueSeries = useMemo(() => {
    return REVENUE_SERIES.map((pt, idx) =>
      idx === REVENUE_SERIES.length - 1
        ? {
            ...pt,
            plansArs: metrics.recurringPlansArs,
            featuredArs: Math.max(pt.featuredArs, metrics.approvedFeaturedArs),
            activeBusinesses: metrics.activeCount,
          }
        : pt,
    );
  }, [metrics.recurringPlansArs, metrics.approvedFeaturedArs, metrics.activeCount]);

  const currentSectionMeta = SIDEBAR_ITEMS.find((i) => i.id === section) ?? SIDEBAR_ITEMS[0];

  const getBadgeCount = (id: AdminSectionId): number => {
    if (id === 'verificaciones') return metrics.pendingVerifications.length;
    if (id === 'planes') return metrics.pendingBills.length;
    if (id === 'moderacion') return metrics.openReports.length + metrics.aliasAlerts.length;
    return 0;
  };

  const navigateTo = (id: AdminSectionId) => {
    setSection(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        <div className="px-2">
          <div className="font-display text-lg font-extrabold tracking-tight lowercase text-slate-900 dark:text-white whitespace-nowrap">
            tousapp
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Consola de administración
          </p>
        </div>

        <nav aria-label="Secciones del panel administrador" className="space-y-1">
          {SIDEBAR_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = section === id;
            const count = getBadgeCount(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigateTo(id)}
                className={`w-full min-h-[42px] px-3 rounded-lg flex items-center justify-between gap-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#5B3DF5]/10 dark:bg-[#5B3DF5]/20 text-[#5B3DF5] dark:text-[#C4B5FD]'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </span>
                {count > 0 && (
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-300">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5 px-2">
          <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-display font-bold flex items-center justify-center shrink-0">
            RM
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {ADMIN_OPERATOR_NAME}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {ADMIN_OPERATOR_EMAIL}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={onExitAdmin}
            className="w-full min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Volver a la app
          </button>

          {onLockSession && (
            <button
              type="button"
              onClick={onLockSession}
              className="w-full min-h-[38px] px-3 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50/70 dark:hover:bg-red-950/30 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Cerrar sesión admin
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-white dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] animate-fade-in"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-white dark:bg-[#0F172A] border-r border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar following SaaS breadcrumb contract */}
        <header className="sticky top-0 z-30 h-14 px-4 lg:px-8 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
              aria-label="Abrir menú"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 dark:text-slate-400 whitespace-nowrap hidden sm:inline">
                Consola
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 hidden sm:inline" aria-hidden="true" />
              <h1 className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {currentSectionMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer transition-colors"
              aria-label={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={darkMode ? 'Modo claro' : 'Modo oscuro'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onExitAdmin}
              className="min-h-[38px] px-3.5 rounded-lg bg-[#5B3DF5] hover:bg-[#4B2ED9] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              Abrir app
            </button>
          </div>
        </header>

        {/* Scrollable main content */}
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* ==================== 1. RESUMEN ==================== */}
          {section === 'resumen' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Estado general de la plataforma
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    Resumen operativo en vivo · {metrics.activeCount} comercios activos y sin custodia de dinero de ventas.
                  </p>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {metrics.totalDeclaredDelivered.toLocaleString('es-AR')} entregas acumuladas
                </p>
              </div>

              {/* 4-column flat KPI strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ingresos mensuales estimados
                  </p>
                  <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {formatARS(metrics.totalPlatformRevenue)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    Planes {formatARS(metrics.recurringPlansArs)} · Destacados {formatARS(metrics.approvedFeaturedArs)}
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-1">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Comercios en catálogo
                  </p>
                  <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {metrics.totalBusinesses}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {metrics.verifiedCount} verificados · {metrics.featuredCount} destacados
                    {metrics.suspendedCount > 0 ? ` · ${metrics.suspendedCount} suspendidos` : ''}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTo('verificaciones')}
                  className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-[#5B3DF5] dark:hover:border-[#7C5DFA] text-left space-y-1 cursor-pointer transition-colors"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Verificaciones pendientes
                  </p>
                  <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {metrics.pendingVerifications.length}
                  </p>
                  <p className="text-xs text-[#5B3DF5] dark:text-[#C4B5FD] font-medium">
                    Revisar documentación →
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('moderacion')}
                  className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 hover:border-[#DC2626] dark:hover:border-[#F87171] text-left space-y-1 cursor-pointer transition-colors"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Reportes y alertas de alias
                  </p>
                  <p className="font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                    {metrics.openReports.length + metrics.aliasAlerts.length}
                  </p>
                  <p className="text-xs text-amber-700 dark:text-amber-400 font-medium tabular-nums">
                    {metrics.openReports.length} reportes · {metrics.aliasAlerts.length} cambios 48 h
                  </p>
                </button>
              </div>

              {/* Revenue chart + Plan distribution */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
                <section className="xl:col-span-2 p-6 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800">
                  <AdminRevenueChart data={dynamicRevenueSeries} />
                </section>

                <section className="p-6 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                        Distribución de planes
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Solo comercios activos en el directorio.
                      </p>
                    </div>

                    <div className="space-y-3.5">
                      {(['negocio', 'pro', 'inicial'] as BusinessPlanId[]).map((pid) => {
                        const count = metrics.planCounts[pid] || 0;
                        const pct =
                          metrics.activeCount > 0
                            ? Math.round((count / metrics.activeCount) * 100)
                            : 0;
                        const barColor =
                          pid === 'negocio'
                            ? 'bg-[#5B3DF5]'
                            : pid === 'pro'
                              ? 'bg-[#D91A5B]'
                              : 'bg-slate-400 dark:bg-slate-600';

                        return (
                          <div key={pid} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-slate-700 dark:text-slate-200">
                                {PLAN_LABELS[pid]} · {formatARS(PLAN_MONTHLY_ARS[pid])}/mes
                              </span>
                              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                {count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${barColor}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-200 dark:border-slate-800 leading-relaxed">
                    Las ventas y señas entre clientes y comercios van directo al alias/QR del local. Esta consola solo gestiona suscripciones, destacados y seguridad.
                  </p>
                </section>
              </div>

              {/* Priority operational queue */}
              <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Requiere atención hoy
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {metrics.pendingVerifications.length +
                      metrics.pendingBills.length +
                      metrics.openReports.length +
                      metrics.aliasAlerts.length}{' '}
                    pendientes
                  </span>
                </div>

                {metrics.pendingVerifications.length === 0 &&
                metrics.pendingBills.length === 0 &&
                metrics.openReports.length === 0 &&
                metrics.aliasAlerts.length === 0 ? (
                  <div className="p-8 text-center space-y-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Todo al día
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      No hay verificaciones, cobros ni denuncias pendientes por resolver.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800">
                    {metrics.aliasAlerts.map((b) => (
                      <div
                        key={`alias-${b.id}`}
                        className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            Alerta 48 h por cambio de alias · {b.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                            Alias actual: {b.paymentMethods[0]?.alias} · Titular: {b.paymentMethods[0]?.holder}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setModTab('alias');
                            navigateTo('moderacion');
                          }}
                          className="min-h-[36px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 self-start sm:self-center cursor-pointer whitespace-nowrap"
                        >
                          Revisar alerta
                        </button>
                      </div>
                    ))}

                    {metrics.pendingVerifications.map((v) => (
                      <div
                        key={v.id}
                        className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            Verificación pendiente · {v.businessName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {v.id} · {v.ownerName} · {v.city} · {v.submittedAt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setVerTab('pendientes');
                            navigateTo('verificaciones');
                          }}
                          className="min-h-[36px] px-3.5 rounded-lg bg-[#5B3DF5] hover:bg-[#4B2ED9] text-white text-xs font-semibold shrink-0 self-start sm:self-center cursor-pointer whitespace-nowrap"
                        >
                          Revisar docs
                        </button>
                      </div>
                    ))}

                    {metrics.pendingBills.map((r) => (
                      <div
                        key={r.id}
                        className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            Pago por confirmar · {r.businessName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {r.description} · Ref. {r.paymentRef} · {formatARS(r.amount)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setBillFilter('Pendiente');
                            navigateTo('planes');
                          }}
                          className="min-h-[36px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 self-start sm:self-center cursor-pointer whitespace-nowrap"
                        >
                          Validar pago
                        </button>
                      </div>
                    ))}

                    {metrics.openReports.map((rep) => (
                      <div
                        key={rep.id}
                        className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            Denuncia ({rep.severity}) · {rep.businessName}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {rep.reason} · Reportó {rep.reporterName} · {rep.createdAt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setModTab('reportes');
                            setReportFilter('abiertos');
                            navigateTo('moderacion');
                          }}
                          className="min-h-[36px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 self-start sm:self-center cursor-pointer whitespace-nowrap"
                        >
                          Abrir caso
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ==================== 2. COMERCIOS ==================== */}
          {section === 'comercios' && (
            <div className="space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={bizQuery}
                    onChange={(e) => setBizQuery(e.target.value)}
                    placeholder="Buscar comercio, rubro, barrio o slug..."
                    className="w-full min-h-[42px] pl-9 pr-3 rounded-lg bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-sm outline-none focus:border-[#5B3DF5]"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto">
                  {(
                    [
                      { id: 'todos', label: 'Todos' },
                      { id: 'verificados', label: 'Verificados' },
                      { id: 'sin-verificar', label: 'Sin verificar' },
                      { id: 'destacados', label: 'Destacados' },
                      { id: 'suspendidos', label: 'Suspendidos' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBizFilter(f.id)}
                      className={`min-h-[34px] px-3 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        bizFilter === f.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
                {filteredBusinesses.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      No hay comercios que coincidan con el filtro
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setBizQuery('');
                        setBizFilter('todos');
                      }}
                      className="min-h-[38px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Limpiar filtros
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse min-w-[820px]">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                          <th className="py-3 px-4 font-medium">Comercio</th>
                          <th className="py-3 px-3 font-medium">Rubro y zona</th>
                          <th className="py-3 px-3 font-medium">Plan</th>
                          <th className="py-3 px-3 font-medium">Estado</th>
                          <th className="py-3 px-3 font-medium text-right">Entregas</th>
                          <th className="py-3 px-3 font-medium text-right">Resp.</th>
                          <th className="py-3 px-4 font-medium text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {filteredBusinesses.map((b) => {
                          const isSuspended = suspendedBusinessIds.includes(b.id);
                          const planId = businessPlans[b.id] || 'inicial';
                          return (
                            <tr
                              key={b.id}
                              className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <SafeImage
                                    src={b.coverImage}
                                    alt={b.name}
                                    fallbackTitle={b.name}
                                    className="w-9 h-9 rounded-lg object-cover shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-slate-900 dark:text-white truncate">
                                      {b.name}
                                    </p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                                      tousapp.com.ar/{b.slug}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                                {b.rubro} · {b.neighborhood}, {b.city}
                              </td>
                              <td className="py-3 px-3">
                                <select
                                  aria-label={`Plan de ${b.name}`}
                                  value={planId}
                                  onChange={(e) =>
                                    onChangeBusinessPlan(b.id, e.target.value as BusinessPlanId)
                                  }
                                  className="min-h-[34px] px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-medium outline-none focus:border-[#5B3DF5]"
                                >
                                  <option value="inicial">Inicial (Gratis)</option>
                                  <option value="pro">Pro ($ 10.000)</option>
                                  <option value="negocio">Negocio ($ 25.000)</option>
                                </select>
                              </td>
                              <td className="py-3 px-3 text-xs">
                                {isSuspended ? (
                                  <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400 font-medium">
                                    <PauseCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                    Suspendido
                                  </span>
                                ) : (
                                  <span className="text-slate-700 dark:text-slate-300">
                                    {b.verified ? 'Verificado' : 'Sin verificar'}
                                    {b.featured ? ` · Destacado${b.featuredDays ? ` ${b.featuredDays}d` : ''}` : ''}
                                    {b.aliasChangedRecently ? ' · Alerta alias' : ''}
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                                {b.deliveredCount}
                              </td>
                              <td className="py-3 px-3 text-right font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                                {b.responseTimeLabel}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setInspectBusinessId(b.id)}
                                    className="min-h-[34px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                                  >
                                    Inspeccionar
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* ==================== 3. VERIFICACIONES ==================== */}
          {section === 'verificaciones' && (
            <div className="space-y-5">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 w-fit">
                <button
                  type="button"
                  onClick={() => setVerTab('pendientes')}
                  className={`min-h-[36px] px-4 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    verTab === 'pendientes'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Pendientes ({verificationRequests.filter((v) => v.status === 'Pendiente' || v.status === 'Corrección pedida').length})
                </button>
                <button
                  type="button"
                  onClick={() => setVerTab('historial')}
                  className={`min-h-[36px] px-4 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                    verTab === 'historial'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Historial ({verificationRequests.filter((v) => v.status === 'Aprobada' || v.status === 'Rechazada').length})
                </button>
              </div>

              {filteredVerifications.length === 0 ? (
                <div className="p-10 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-center space-y-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    No hay solicitudes en esta bandeja
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Cuando un comercio envíe documentación desde Ajustes en la app, aparecerá aquí.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredVerifications.map((req) => {
                    const noteValue = verNotes[req.id] ?? req.reviewerNote ?? '';
                    const allChecked =
                      req.docsChecked.identity &&
                      req.docsChecked.taxProof &&
                      req.docsChecked.aliasOwnership;

                    return (
                      <section
                        key={req.id}
                        className="p-6 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1">
                            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                              {req.businessName}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {req.id} · Titular: {req.ownerName} · CUIT/DNI {req.cuitOrDni} · {req.city} · {req.submittedAt}
                            </p>
                          </div>
                          <span
                            className={`text-xs font-semibold inline-flex items-center gap-1.5 ${
                              req.status === 'Aprobada'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : req.status === 'Rechazada'
                                  ? 'text-red-700 dark:text-red-400'
                                  : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {req.status === 'Aprobada' ? (
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            ) : req.status === 'Rechazada' ? (
                              <XCircle className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Clock className="w-4 h-4" aria-hidden="true" />
                            )}
                            {req.status}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                          {(
                            [
                              { key: 'identity', label: 'Identidad del titular (DNI)' },
                              { key: 'taxProof', label: 'Constancia fiscal (CUIT / Monotributo)' },
                              { key: 'aliasOwnership', label: 'Titularidad de alias / CBU coincidente' },
                            ] as const
                          ).map((doc) => (
                            <label
                              key={doc.key}
                              className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={req.docsChecked[doc.key]}
                                onChange={() => onToggleVerificationDoc(req.id, doc.key)}
                                className="accent-[#5B3DF5] w-4 h-4"
                              />
                              <span className="text-slate-700 dark:text-slate-200">{doc.label}</span>
                            </label>
                          ))}
                        </div>

                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                            Nota interna del revisor
                          </span>
                          <input
                            type="text"
                            value={noteValue}
                            onChange={(e) =>
                              setVerNotes((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            placeholder="Anotá observaciones sobre la documentación o el motivo del dictamen"
                            className="w-full min-h-[40px] px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm outline-none focus:border-[#5B3DF5]"
                          />
                        </label>

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateVerificationStatus(req.id, 'Rechazada', noteValue)
                            }
                            className="min-h-[38px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                          >
                            Rechazar
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateVerificationStatus(req.id, 'Corrección pedida', noteValue)
                            }
                            className="min-h-[38px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            Pedir corrección
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateVerificationStatus(req.id, 'Aprobada', noteValue)
                            }
                            className="min-h-[38px] px-4 rounded-lg bg-[#5B3DF5] hover:bg-[#4B2ED9] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                            {allChecked ? 'Aprobar verificación' : 'Aprobar de todos modos'}
                          </button>
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== 4. PLANES Y DESTACADOS ==================== */}
          {section === 'planes' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 w-fit">
                  {(['todos', 'Pendiente', 'Aprobado', 'Rechazado'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setBillFilter(st)}
                      className={`min-h-[34px] px-3 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                        billFilter === st
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {st === 'todos' ? 'Todos' : st}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => exportAdminBillingCsv(billingRecords)}
                  className="min-h-[38px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0F172A] text-xs font-semibold inline-flex items-center gap-2 self-start cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Exportar CSV
                </button>
              </div>

              <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left border-collapse min-w-[780px]">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                        <th className="py-3 px-4 font-medium">Comercio</th>
                        <th className="py-3 px-3 font-medium">Concepto</th>
                        <th className="py-3 px-3 font-medium">Ref. pago</th>
                        <th className="py-3 px-3 font-medium text-right">Monto ARS</th>
                        <th className="py-3 px-3 font-medium">Estado</th>
                        <th className="py-3 px-4 font-medium text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredBilling.map((rec) => (
                        <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {rec.businessName}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                              {rec.id} · {rec.submittedAt}
                            </p>
                          </td>
                          <td className="py-3 px-3">
                            <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                              {rec.kind}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {rec.description}
                            </p>
                          </td>
                          <td className="py-3 px-3 font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                            {rec.paymentRef}
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900 dark:text-white">
                            {formatARS(rec.amount)}
                          </td>
                          <td className="py-3 px-3 text-xs font-medium">
                            <span
                              className={
                                rec.status === 'Aprobado'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : rec.status === 'Rechazado'
                                    ? 'text-red-700 dark:text-red-400'
                                    : 'text-amber-700 dark:text-amber-400'
                              }
                            >
                              {rec.status}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            {rec.status === 'Pendiente' ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onUpdateBillingStatus(rec.id, 'Rechazado')}
                                  className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-red-700 dark:text-red-400 cursor-pointer"
                                >
                                  Rechazar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onUpdateBillingStatus(rec.id, 'Aprobado')}
                                  className="min-h-[34px] px-3 rounded-lg bg-[#5B3DF5] hover:bg-[#4B2ED9] text-white text-xs font-semibold cursor-pointer"
                                >
                                  Aprobar
                                </button>
                              </div>
                            ) : (
                              <span className="block text-right text-xs text-slate-400">Cerrado</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Official rate card reference */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Tarifas vigentes de planes
                  </h3>
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                    {PLANS.map((p) => (
                      <div key={p.id} className="py-2.5 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">{p.name}</p>
                          <p className="text-slate-500 dark:text-slate-400">{p.features.join(' · ')}</p>
                        </div>
                        <span className="font-mono tabular-nums font-semibold shrink-0 text-slate-900 dark:text-white">
                          {p.priceLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Tarifas de destacados por día (Publicidad)
                  </h3>
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="py-2 font-medium">Paquete</th>
                        <th className="py-2 font-medium text-right">Sin plan / día</th>
                        <th className="py-2 font-medium text-right">Pro o Negocio / día</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800 tabular-nums font-mono">
                      {FEATURED_PRICING.map((t) => (
                        <tr key={t.days}>
                          <td className="py-2.5 font-sans font-medium text-slate-800 dark:text-slate-200">
                            {t.days} {t.days === 1 ? 'día' : 'días'}
                          </td>
                          <td className="py-2.5 text-right">{formatARS(t.noPlanPerDay)}</td>
                          <td className="py-2.5 text-right font-semibold text-[#5B3DF5] dark:text-[#C4B5FD]">
                            {formatARS(t.proOrNegocioPerDay)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </div>
            </div>
          )}

          {/* ==================== 5. MODERACIÓN Y ALERTAS ==================== */}
          {section === 'moderacion' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
                  <button
                    type="button"
                    onClick={() => setModTab('reportes')}
                    className={`min-h-[36px] px-4 rounded-md text-xs font-medium cursor-pointer ${
                      modTab === 'reportes'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Denuncias ({metrics.openReports.length} abiertas)
                  </button>
                  <button
                    type="button"
                    onClick={() => setModTab('alias')}
                    className={`min-h-[36px] px-4 rounded-md text-xs font-medium cursor-pointer ${
                      modTab === 'alias'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Cambios de alias 48 h ({metrics.aliasAlerts.length})
                  </button>
                </div>

                {modTab === 'reportes' && (
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
                    <button
                      type="button"
                      onClick={() => setReportFilter('abiertos')}
                      className={`min-h-[34px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                        reportFilter === 'abiertos'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Abiertos
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportFilter('resueltos')}
                      className={`min-h-[34px] px-3 rounded-md text-xs font-medium cursor-pointer ${
                        reportFilter === 'resueltos'
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Resueltos
                    </button>
                  </div>
                )}
              </div>

              {modTab === 'reportes' && (
                <div className="space-y-4">
                  {filteredReports.length === 0 ? (
                    <div className="p-10 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500 dark:text-slate-400">
                      No hay denuncias en este estado.
                    </div>
                  ) : (
                    filteredReports.map((rep) => {
                      const note = reportNotes[rep.id] ?? rep.resolutionNote ?? '';
                      const isSuspended = suspendedBusinessIds.includes(rep.businessId);
                      return (
                        <section
                          key={rep.id}
                          className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                            <div className="space-y-0.5">
                              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                                {rep.businessName} · {rep.reason}
                              </h3>
                              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                                {rep.id} · Prioridad {rep.severity} · Reportó {rep.reporterName} · {rep.createdAt}
                              </p>
                            </div>
                            <span
                              className={`text-xs font-semibold ${
                                rep.status === 'Abierta'
                                  ? 'text-red-700 dark:text-red-400'
                                  : rep.status === 'En revisión'
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {rep.status}
                            </span>
                          </div>

                          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            {rep.detail}
                          </p>

                          {(rep.status === 'Abierta' || rep.status === 'En revisión') && (
                            <div className="space-y-3 pt-1">
                              <input
                                type="text"
                                value={note}
                                onChange={(e) =>
                                  setReportNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))
                                }
                                placeholder="Nota de resolución interna"
                                className="w-full min-h-[38px] px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs outline-none focus:border-[#5B3DF5]"
                              />
                              <div className="flex flex-wrap items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => onToggleSuspendBusiness(rep.businessId)}
                                  className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-red-700 dark:text-red-400 cursor-pointer"
                                >
                                  {isSuspended ? 'Reactivar comercio' : 'Suspender comercio'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onUpdateReportStatus(rep.id, 'Descartada', note)}
                                  className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                                >
                                  Descartar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onUpdateReportStatus(rep.id, 'En revisión', note)}
                                  className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                                >
                                  Marcar en revisión
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onUpdateReportStatus(rep.id, 'Resuelta', note)}
                                  className="min-h-[36px] px-3.5 rounded-lg bg-[#5B3DF5] hover:bg-[#4B2ED9] text-white text-xs font-semibold cursor-pointer"
                                >
                                  Resolver
                                </button>
                              </div>
                            </div>
                          )}
                          {rep.resolutionNote &&
                            (rep.status === 'Resuelta' || rep.status === 'Descartada') && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
                                Resolución: {rep.resolutionNote}
                              </p>
                            )}
                        </section>
                      );
                    })
                  )}
                </div>
              )}

              {modTab === 'alias' && (
                <div className="space-y-4">
                  <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                      <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                        Comercios con alerta activa de cambio de alias ({globalSettings.aliasAlertHours} h)
                      </h3>
                    </div>
                    {metrics.aliasAlerts.length === 0 ? (
                      <div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                        Sin alertas activas de cambio de alias en este momento.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200 dark:divide-slate-800">
                        {metrics.aliasAlerts.map((b) => (
                          <div
                            key={b.id}
                            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1 min-w-0">
                              <p className="font-semibold text-sm text-slate-900 dark:text-white inline-flex items-center gap-2">
                                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                                {b.name}
                              </p>
                              <p className="font-mono text-xs text-slate-600 dark:text-slate-300">
                                Alias: {b.paymentMethods[0]?.alias} · {b.paymentMethods[0]?.entity}
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                Titular: {b.paymentMethods[0]?.holder} · Última actualización: {b.paymentMethods[0]?.updatedAt}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onClearAliasAlert(b.id)}
                              className="min-h-[38px] px-4 rounded-lg bg-[#5B3DF5] hover:bg-[#4B2ED9] text-white text-xs font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                            >
                              Confirmar titularidad y quitar alerta
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="p-5 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-3">
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      Historial reciente de avisos de seguridad
                    </h3>
                    <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                      {securityNotices.map((n) => (
                        <div key={n.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <div>
                            <p className="font-medium text-slate-900 dark:text-white">{n.title}</p>
                            <p className="text-slate-500 dark:text-slate-400">{n.detail}</p>
                          </div>
                          <span className="text-slate-400 tabular-nums shrink-0">{n.timestamp}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}
            </div>
          )}

          {/* ==================== 6. CONFIGURACIÓN GLOBAL ==================== */}
          {section === 'configuracion' && (
            <div className="space-y-6">
              <section className="p-6 rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 space-y-5">
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Reglas globales de la plataforma
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Cada cambio queda asentado en el registro de auditoría del operador.
                  </p>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        Permitir nuevas campañas de destacados
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Habilita solicitudes de publicidad para productos, servicios y comercios completos.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateGlobalSettings({
                          allowFeaturedCampaigns: !globalSettings.allowFeaturedCampaigns,
                        })
                      }
                      className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold cursor-pointer shrink-0 ${
                        globalSettings.allowFeaturedCampaigns
                          ? 'bg-[#5B3DF5] text-white'
                          : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {globalSettings.allowFeaturedCampaigns ? 'Activo' : 'Pausado'}
                    </button>
                  </div>

                  <div className="py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        Permitir respuestas automáticas en servidor (no E2EE)
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Siempre exige aviso explícito en la cabecera del chat indicando que no es cifrado de extremo a extremo.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateGlobalSettings({
                          allowServerAutoReplies: !globalSettings.allowServerAutoReplies,
                        })
                      }
                      className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold cursor-pointer shrink-0 ${
                        globalSettings.allowServerAutoReplies
                          ? 'bg-[#5B3DF5] text-white'
                          : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {globalSettings.allowServerAutoReplies ? 'Activo' : 'Deshabilitado'}
                    </button>
                  </div>

                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        Duración de alerta por cambio de alias (horas)
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Ventana de aviso visible al comprador antes de transferir una seña.
                      </p>
                    </div>
                    <select
                      aria-label="Horas de alerta de alias"
                      value={globalSettings.aliasAlertHours}
                      onChange={(e) =>
                        onUpdateGlobalSettings({ aliasAlertHours: Number(e.target.value) })
                      }
                      className="min-h-[38px] px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums outline-none"
                    >
                      <option value={24}>24 horas</option>
                      <option value={48}>48 horas</option>
                      <option value={72}>72 horas</option>
                    </select>
                  </div>

                  <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        Garantía digital sugerida para servicios (días)
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Plazo precargado en comprobantes de oficios y arreglos.
                      </p>
                    </div>
                    <select
                      aria-label="Días de garantía sugerida"
                      value={globalSettings.defaultServiceWarrantyDays}
                      onChange={(e) =>
                        onUpdateGlobalSettings({
                          defaultServiceWarrantyDays: Number(e.target.value),
                        })
                      }
                      className="min-h-[38px] px-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono tabular-nums outline-none"
                    >
                      <option value={15}>15 días</option>
                      <option value={30}>30 días</option>
                      <option value={60}>60 días</option>
                      <option value={90}>90 días</option>
                    </select>
                  </div>
                </div>
              </section>

              <section className="rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Registro de auditoría
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Últimas acciones realizadas desde esta consola.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => exportAuditLogCsv(auditLog)}
                    className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Exportar CSV
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse min-w-[680px]">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-900/50">
                        <th className="py-2.5 px-4 font-medium">Fecha</th>
                        <th className="py-2.5 px-3 font-medium">Operador</th>
                        <th className="py-2.5 px-3 font-medium">Acción</th>
                        <th className="py-2.5 px-3 font-medium">Entidad</th>
                        <th className="py-2.5 px-4 font-medium">Detalle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {auditLog.map((entry) => (
                        <tr key={entry.id}>
                          <td className="py-2.5 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                            {entry.timestamp}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                            {entry.operatorEmail}
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                            {entry.action}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {entry.entity}
                          </td>
                          <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">
                            {entry.detail}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Business inspection drawer */}
      {inspectBusiness && (() => {
        const isSuspended = suspendedBusinessIds.includes(inspectBusiness.id);
        const planId = businessPlans[inspectBusiness.id] || 'inicial';
        const primaryMethod = inspectBusiness.paymentMethods[0];
        return (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setInspectBusinessId(null)}
          >
            <div
              className="w-full max-w-md h-full bg-white dark:bg-[#0F172A] border-l border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={`Inspección de ${inspectBusiness.name}`}
            >
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display font-bold text-base text-slate-900 dark:text-white truncate">
                    {inspectBusiness.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">
                    tousapp.com.ar/{inspectBusiness.slug}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectBusinessId(null)}
                  className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                  aria-label="Cerrar panel"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm">
                <div className="flex items-center gap-3">
                  <SafeImage
                    src={inspectBusiness.coverImage}
                    alt={inspectBusiness.name}
                    fallbackTitle={inspectBusiness.name}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                  <div className="space-y-0.5 text-xs">
                    <p className="font-semibold text-slate-900 dark:text-white text-sm">
                      {inspectBusiness.rubro} · {inspectBusiness.neighborhood}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                      Plan {PLAN_LABELS[planId]} · Calificación {inspectBusiness.rating} ({inspectBusiness.reviewCount})
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                      {inspectBusiness.deliveredCount} entregados · Resp. {inspectBusiness.responseTimeLabel}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center py-3 border-y border-slate-200 dark:border-slate-800 text-xs tabular-nums">
                  <div>
                    <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {inspectBusiness.products.length}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">Productos</p>
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {inspectBusiness.services.length}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">Servicios</p>
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {inspectBusiness.branches.length}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">Sucursales</p>
                  </div>
                </div>

                {primaryMethod && (
                  <div className="space-y-1.5 text-xs">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      Cobro principal declarado
                    </h3>
                    <p className="text-slate-600 dark:text-slate-300">
                      {primaryMethod.entity} · Titular: {primaryMethod.holder}
                    </p>
                    <p className="font-mono text-slate-900 dark:text-white">
                      Alias: {primaryMethod.alias} · CVU/CBU terminación {primaryMethod.cvuOrCbu.slice(-4)}
                    </p>
                    {inspectBusiness.aliasChangedRecently && (
                      <p className="text-amber-700 dark:text-amber-400 font-medium">
                        Alerta de cambio reciente de alias activa (48 h).
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-1.5 text-xs">
                  <h3 className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#5B3DF5]" aria-hidden="true" />
                    Privacidad de respuestas automáticas
                  </h3>
                  <p className="text-slate-600 dark:text-slate-300">
                    {inspectBusiness.autoReplyMode === 'server'
                      ? 'En el servidor (24/7) · Se avisa al usuario que no es E2EE.'
                      : inspectBusiness.autoReplyMode === 'device'
                        ? 'En el dispositivo del comercio · Mantiene cifrado E2EE.'
                        : 'Desactivadas.'}
                  </p>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <h3 className="font-semibold text-xs text-slate-900 dark:text-white">
                    Acciones de administración
                  </h3>

                  <div className="grid grid-cols-1 gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleVerifyBusiness(inspectBusiness.id)}
                      className="min-h-[40px] px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Check className="w-4 h-4 text-[#5B3DF5]" aria-hidden="true" />
                      {inspectBusiness.verified ? 'Quitar verificación' : 'Marcar como verificado'}
                    </button>

                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Días de destacado"
                        value={featuredDaysPick}
                        onChange={(e) => setFeaturedDaysPick(Number(e.target.value))}
                        className="min-h-[40px] px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                      >
                        <option value={1}>1 día</option>
                        <option value={7}>7 días</option>
                        <option value={15}>15 días</option>
                        <option value={30}>30 días</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => onToggleBusinessFeatured(inspectBusiness.id, featuredDaysPick)}
                        className="flex-1 min-h-[40px] px-4 rounded-lg bg-[#D91A5B] hover:bg-[#BA144C] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4" aria-hidden="true" />
                        {inspectBusiness.featured ? 'Quitar destacado' : 'Activar destacado'}
                      </button>
                    </div>

                    {inspectBusiness.aliasChangedRecently && (
                      <button
                        type="button"
                        onClick={() => onClearAliasAlert(inspectBusiness.id)}
                        className="min-h-[40px] px-4 rounded-lg border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-semibold cursor-pointer"
                      >
                        Confirmar cambio de alias y quitar alerta
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleSuspendBusiness(inspectBusiness.id)}
                      className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                        isSuspended
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'border border-red-300 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
                      }`}
                    >
                      {isSuspended ? (
                        <>
                          <PlayCircle className="w-4 h-4" aria-hidden="true" />
                          Reactivar comercio
                        </>
                      ) : (
                        <>
                          <PauseCircle className="w-4 h-4" aria-hidden="true" />
                          Suspender del catálogo
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setInspectBusinessId(null);
                        onOpenBusinessInApp(inspectBusiness.id);
                      }}
                      className="min-h-[40px] px-4 rounded-lg bg-[#5B3DF5] hover:bg-[#4B2ED9] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      Ver ficha dentro de la app
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
