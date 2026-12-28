import { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileCheck2,
  MessageCircle,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Star,
  X,
  XCircle,
} from 'lucide-react';
import { ActivityItem, OrderStatus } from '../types';
import { exportDeliveredToCsv, formatARS } from '../data/mockData';

interface ActivityViewProps {
  items: ActivityItem[];
  onOpenPayment: (businessId: string, activityId: string) => void;
  onUpdateStatus: (activityId: string, status: OrderStatus) => void;
  onToggleHide: (activityId: string) => void;
  onRateActivity: (activityId: string, businessId: string, rating: number) => void;
  onToggleReminder: (activityId: string) => void;
  onOpenWarrantyChat: (businessId: string, itemSummary: string) => void;
}

const STATUS_STYLE: Record<OrderStatus, { text: string; icon: typeof Clock }> = {
  Pendiente: {
    text: 'text-[#B45309] dark:text-[#FCD34D]',
    icon: Clock,
  },
  Aceptado: {
    text: 'text-[#5B3DF5] dark:text-[#C4B5FD]',
    icon: CheckCircle2,
  },
  Entregado: {
    text: 'text-[#047857] dark:text-[#6EE7B7]',
    icon: CheckCircle2,
  },
  Rechazado: {
    text: 'text-[#B91C1C] dark:text-[#FCA5A5]',
    icon: XCircle,
  },
  Cancelado: {
    text: 'text-[#6B6782] dark:text-[#9D98B5]',
    icon: XCircle,
  },
};

export function ActivityView({
  items,
  onOpenPayment,
  onUpdateStatus,
  onToggleHide,
  onRateActivity,
  onToggleReminder,
  onOpenWarrantyChat,
}: ActivityViewProps) {
  const [tab, setTab] = useState<'compra' | 'venta'>('compra');
  const [showHidden, setShowHidden] = useState(false);
  const [warrantyItem, setWarrantyItem] = useState<ActivityItem | null>(null);

  const visibleItems = useMemo(() => {
    return items
      .filter((i) => i.direction === tab && (showHidden || !i.hiddenFromView))
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [items, tab, showHidden]);

  const deliveredForExport = useMemo(() => {
    return items.filter((i) => i.direction === tab && i.status === 'Entregado');
  }, [items, tab]);

  const dailySummary = useMemo(() => {
    const sales = items.filter((i) => i.direction === 'venta');
    const pendingPay = sales.filter((i) => i.status === 'Pendiente').length;
    const activeTurnos = sales.filter((i) => i.kind === 'turno' && i.status !== 'Cancelado').length;
    const deliveredRevenue = sales
      .filter((i) => i.status === 'Entregado')
      .reduce((sum, i) => sum + i.totalAmount, 0);
    return { pendingPay, activeTurnos, deliveredRevenue, totalSales: sales.length };
  }, [items]);

  const hiddenCount = items.filter((i) => i.direction === tab && i.hiddenFromView).length;

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#141320] dark:text-[#F4F3FA]">
            Actividad
          </h2>
          <p className="text-sm text-[#6B6782] dark:text-[#9D98B5] mt-0.5">
            Turnos, compras, comprobantes con garantía y cierre diario de pedidos.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={() => setShowHidden((v) => !v)}
              className="min-h-[40px] px-3 rounded-xl text-xs font-medium bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] text-[#45415E] dark:text-[#CFCBE0] inline-flex items-center gap-1.5 cursor-pointer"
            >
              {showHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showHidden ? 'Ocultar archivados' : `Ver ocultos (${hiddenCount})`}
            </button>
          )}
          <button
            type="button"
            disabled={deliveredForExport.length === 0}
            onClick={() => exportDeliveredToCsv(deliveredForExport)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#EDE9FE] dark:bg-[#261E4A] text-[#5B3DF5] dark:text-[#C4B5FD] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Exportar entregados (Excel)
          </button>
        </div>
      </div>

      {/* Mode toggle */}
      <div className="inline-flex p-1 rounded-xl bg-[#ECEAF5] dark:bg-[#1A1826]">
        <button
          type="button"
          onClick={() => setTab('compra')}
          className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
            tab === 'compra'
              ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
              : 'text-[#5A5670] dark:text-[#A6A1BF]'
          }`}
        >
          Mis turnos y compras
        </button>
        <button
          type="button"
          onClick={() => setTab('venta')}
          className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
            tab === 'venta'
              ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
              : 'text-[#5A5670] dark:text-[#A6A1BF]'
          }`}
        >
          Pedidos de clientes
        </button>
      </div>

      {/* Automatic daily close summary for merchants */}
      {tab === 'venta' && (
        <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] space-y-3">
          <div>
            <h3 className="font-display font-bold text-sm text-[#141320] dark:text-white">
              Cierre diario del comercio
            </h3>
            <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
              Resumen rápido para controlar pagos, entregas y turnos del día sin planillas.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-[#FAF9FD] dark:bg-[#191726]">
              <span className="block text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
                Pendientes de pago
              </span>
              <span className="font-display text-lg font-bold text-[#B45309] dark:text-[#FCD34D] tabular-nums">
                {dailySummary.pendingPay}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9FD] dark:bg-[#191726]">
              <span className="block text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
                Turnos próximos
              </span>
              <span className="font-display text-lg font-bold text-[#5B3DF5] dark:text-[#C4B5FD] tabular-nums">
                {dailySummary.activeTurnos}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9FD] dark:bg-[#191726]">
              <span className="block text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
                Entregado
              </span>
              <span className="font-display text-lg font-bold text-[#047857] dark:text-[#6EE7B7] tabular-nums">
                {formatARS(dailySummary.deliveredRevenue)}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF9FD] dark:bg-[#191726]">
              <span className="block text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
                Consultas auto.
              </span>
              <span className="font-display text-lg font-bold text-[#141320] dark:text-white tabular-nums">
                {dailySummary.totalSales + 6}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Cards list */}
      <div className="space-y-3">
        {visibleItems.map((item) => {
          const st = STATUS_STYLE[item.status];
          const Icon = st.icon;
          return (
            <article
              key={item.id}
              className={`p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] space-y-3 ${
                item.hiddenFromView ? 'opacity-65' : ''
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6B6782] dark:text-[#9D98B5]">
                    <span className="font-mono tabular-nums">{item.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.kind === 'turno' ? 'Turno' : 'Pedido'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.dateLabel}</span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#141320] dark:text-white">
                    {item.direction === 'compra' ? item.businessName : item.counterpartyName}
                  </h3>
                  <p className="text-sm text-[#423E59] dark:text-[#CFCBE0]">{item.summary}</p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0">
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold ${st.text}`}>
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    {item.status}
                  </span>
                  <span className="font-display font-bold text-base text-[#141320] dark:text-white tabular-nums">
                    {formatARS(item.totalAmount)}
                  </span>
                </div>
              </div>

              {/* Payment & receipt line */}
              <div className="text-xs text-[#6B6782] dark:text-[#9D98B5] flex flex-wrap items-center gap-x-2">
                {item.depositAmount && (
                  <span className="tabular-nums">Seña: {formatARS(item.depositAmount)}</span>
                )}
                {item.depositAmount && <span aria-hidden="true">·</span>}
                <span>
                  {item.paymentNotified
                    ? `Pago avisado${item.paymentMethodLabel ? ` (${item.paymentMethodLabel})` : ''}`
                    : 'Pago pendiente de aviso'}
                </span>
                {item.receiptFileName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#047857] dark:text-[#6EE7B7]">
                      <FileCheck2 className="w-3.5 h-3.5" />
                      Comprobante: {item.receiptFileName}
                    </span>
                  </>
                )}
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-[#F0EEF7] dark:border-[#211E32] flex flex-wrap items-center gap-2">
                {item.direction === 'compra' && item.status === 'Pendiente' && (
                  <button
                    type="button"
                    onClick={() => onOpenPayment(item.businessId, item.id)}
                    className="min-h-[38px] px-3.5 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                    {item.paymentNotified ? 'Ver alias / QR' : 'Pagar y avisar'}
                  </button>
                )}

                {item.kind === 'turno' &&
                  (item.status === 'Pendiente' || item.status === 'Aceptado') && (
                    <button
                      type="button"
                      onClick={() => onToggleReminder(item.id)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                        item.reminderEnabled
                          ? 'bg-[#EDE9FE] dark:bg-[#261E4A] text-[#5B3DF5] dark:text-[#C4B5FD]'
                          : 'bg-[#F4F3FA] dark:bg-[#1E1C2E] text-[#5A5670] dark:text-[#CFCBE0]'
                      }`}
                    >
                      <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                      {item.reminderEnabled ? 'Recordatorio 24 h / 2 h activo' : 'Activar recordatorio'}
                    </button>
                  )}

                {item.direction === 'compra' &&
                  (item.status === 'Pendiente' || item.status === 'Aceptado') && (
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(item.id, 'Cancelado')}
                      className="min-h-[38px] px-3 rounded-xl bg-[#F4F3FA] dark:bg-[#1E1C2E] text-xs font-medium text-[#5A5670] dark:text-[#CFCBE0] hover:text-[#D91A5B] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      {item.canCancelByRegret ? 'Botón de arrepentimiento' : 'Cancelar'}
                    </button>
                  )}

                {item.direction === 'venta' && item.status === 'Pendiente' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(item.id, 'Aceptado')}
                      className="min-h-[38px] px-3.5 rounded-xl tous-btn-pink text-xs font-semibold cursor-pointer"
                    >
                      Confirmar pago y aceptar
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(item.id, 'Rechazado')}
                      className="min-h-[38px] px-3 rounded-xl bg-[#F4F3FA] dark:bg-[#1E1C2E] text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] cursor-pointer"
                    >
                      Rechazar
                    </button>
                  </>
                )}

                {item.direction === 'venta' && item.status === 'Aceptado' && (
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(item.id, 'Entregado')}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#5B3DF5] hover:bg-[#4B30D8] text-white text-xs font-semibold cursor-pointer"
                  >
                    Marcar como entregado
                  </button>
                )}

                {item.status === 'Entregado' && (
                  <>
                    {item.direction === 'compra' && !item.rated && (
                      <div className="inline-flex items-center gap-1 mr-2">
                        <span className="text-xs text-[#6B6782] dark:text-[#9D98B5] mr-1">
                          Calificar:
                        </span>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => onRateActivity(item.id, item.businessId, n)}
                            className="min-h-[32px] min-w-[28px] flex items-center justify-center cursor-pointer"
                            aria-label={`Calificar con ${n} estrellas`}
                          >
                            <Star className="w-4 h-4 text-[#C8C4DA] hover:fill-[#F59E0B] hover:text-[#F59E0B]" />
                          </button>
                        ))}
                      </div>
                    )}
                    {item.rated && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#5A5670] dark:text-[#BEB9D4] mr-2 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                        Calificaste {item.rated}/5
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setWarrantyItem(item)}
                      className="min-h-[38px] px-3 rounded-xl bg-[#F2EFFD] dark:bg-[#241E42] text-xs font-semibold text-[#5B3DF5] dark:text-[#C4B5FD] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Comprobante{item.warrantyDays ? ` y garantía (${item.warrantyDays}d)` : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleHide(item.id)}
                      className="min-h-[38px] px-3 rounded-xl bg-[#F4F3FA] dark:bg-[#1E1C2E] text-xs font-medium text-[#5A5670] dark:text-[#CFCBE0] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {item.hiddenFromView ? (
                        <>
                          <Eye className="w-3.5 h-3.5" /> Restaurar
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5" /> Ocultar de mi vista
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}

        {visibleItems.length === 0 && (
          <div className="rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] p-10 text-center text-sm text-[#6B6782] dark:text-[#9D98B5]">
            No tenés movimientos visibles en esta vista.
          </div>
        )}
      </div>

      {/* Digital warranty & post-sale receipt modal */}
      {warrantyItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Comprobante y garantía digital"
          onClick={() => setWarrantyItem(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#141320] rounded-3xl p-6 space-y-4 border border-[#E6E4F0] dark:border-[#2A263D] animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-[#ECFDF5] dark:bg-[#0F2C22] text-[#047857] dark:text-[#6EE7B7] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-[#141320] dark:text-white">
                    Comprobante digital
                  </h3>
                  <p className="text-xs font-mono text-[#6B6782] dark:text-[#9D98B5]">
                    {warrantyItem.id} · {warrantyItem.dateLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWarrantyItem(null)}
                className="min-h-[36px] min-w-[36px] rounded-xl flex items-center justify-center text-[#5A5670] dark:text-[#B4AFCB] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
                aria-label="Cerrar comprobante"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6B6782] dark:text-[#9D98B5]">Comercio</span>
                <span className="font-semibold text-[#141320] dark:text-white">
                  {warrantyItem.businessName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B6782] dark:text-[#9D98B5]">Total</span>
                <span className="font-bold text-[#141320] dark:text-white tabular-nums">
                  {formatARS(warrantyItem.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B6782] dark:text-[#9D98B5]">Garantía digital</span>
                <span className="font-semibold text-[#047857] dark:text-[#6EE7B7] tabular-nums">
                  {warrantyItem.warrantyDays ? `${warrantyItem.warrantyDays} días de cobertura` : 'Entrega verificada'}
                </span>
              </div>
              <p className="pt-2 border-t border-[#ECEAF4] dark:border-[#262338] text-[#423E59] dark:text-[#CFCBE0]">
                {warrantyItem.summary}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                onOpenWarrantyChat(warrantyItem.businessId, warrantyItem.summary);
                setWarrantyItem(null);
              }}
              className="w-full min-h-[44px] rounded-2xl tous-btn-pink text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              Abrir reclamo o pedir nuevo turno en el chat
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
