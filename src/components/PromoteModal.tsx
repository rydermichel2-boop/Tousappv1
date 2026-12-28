import { useState } from 'react';
import { Sparkles, Store, Wrench, Package, X } from 'lucide-react';
import { FeaturedTarget } from '../types';
import { FEATURED_PRICING, formatARS } from '../data/mockData';

interface PromoteModalProps {
  target: FeaturedTarget;
  businessName: string;
  onClose: () => void;
  onConfirm: (target: FeaturedTarget, days: number, hasPlan: boolean) => void;
  onRemove?: (target: FeaturedTarget) => void;
  isCurrentlyFeatured?: boolean;
}

export function PromoteModal({
  target,
  businessName,
  onClose,
  onConfirm,
  onRemove,
  isCurrentlyFeatured = false,
}: PromoteModalProps) {
  const [scope, setScope] = useState<FeaturedTarget['scope']>(target.scope);
  const [days, setDays] = useState(7);
  const [hasPlan, setHasPlan] = useState(true);

  const tier = FEATURED_PRICING.find((t) => t.days === days) ?? FEATURED_PRICING[1];
  const basePerDay = hasPlan ? tier.proOrNegocioPerDay : tier.noPlanPerDay;
  // Promoting the full business or all services applies to the whole showcase
  const multiplier = scope === 'comercio' || scope === 'todos-servicios' ? 2 : 1;
  const total = basePerDay * tier.days * multiplier;

  const canPickSingle = target.scope === 'producto' || target.scope === 'servicio';

  const effectiveTarget: FeaturedTarget = {
    ...target,
    scope,
    label:
      scope === 'comercio'
        ? businessName
        : scope === 'todos-servicios'
          ? `Todos los servicios de ${businessName}`
          : target.label,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Destacar publicación"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] bg-white dark:bg-[#141320] rounded-t-3xl sm:rounded-3xl border border-transparent dark:border-[#2A263D] overflow-hidden flex flex-col animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#ECEAF4] dark:border-[#232033] flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-[#141320] dark:text-white inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D91A5B] shrink-0" aria-hidden="true" />
              Destacar como publicidad
            </h2>
            <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] truncate">
              {effectiveTarget.label}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5A5670] dark:text-[#B4AFCB] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
            aria-label="Cerrar destacar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto tous-scroll p-5 space-y-5">
          {/* Scope selector: individual item vs full business vs all services */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#45415E] dark:text-[#CFCBE0]">
              ¿Qué querés destacar?
            </p>
            <div className="grid grid-cols-1 gap-2">
              {canPickSingle && (
                <button
                  type="button"
                  onClick={() => setScope(target.scope)}
                  className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                    scope === target.scope
                      ? 'bg-[#F2EFFD] dark:bg-[#231D40] border-[#5B3DF5]'
                      : 'bg-[#FAF9FD] dark:bg-[#191726] border-[#ECEAF4] dark:border-[#262338]'
                  }`}
                >
                  {target.scope === 'producto' ? (
                    <Package className="w-4 h-4 text-[#5B3DF5] dark:text-[#C4B5FD] shrink-0 mt-0.5" />
                  ) : (
                    <Wrench className="w-4 h-4 text-[#5B3DF5] dark:text-[#C4B5FD] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#141320] dark:text-white">
                      {target.scope === 'producto'
                        ? 'Solo este producto'
                        : 'Solo este servicio'}
                    </p>
                    <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] truncate">
                      {target.label} · tarifa base 1×
                    </p>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => setScope('todos-servicios')}
                className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                  scope === 'todos-servicios'
                    ? 'bg-[#F2EFFD] dark:bg-[#231D40] border-[#5B3DF5]'
                    : 'bg-[#FAF9FD] dark:bg-[#191726] border-[#ECEAF4] dark:border-[#262338]'
                }`}
              >
                <Wrench className="w-4 h-4 text-[#5B3DF5] dark:text-[#C4B5FD] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#141320] dark:text-white">
                    Todos los servicios ofrecidos
                  </p>
                  <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                    Posiciona los servicios de {businessName} marcados como publicidad
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setScope('comercio')}
                className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                  scope === 'comercio'
                    ? 'bg-[#F2EFFD] dark:bg-[#231D40] border-[#5B3DF5]'
                    : 'bg-[#FAF9FD] dark:bg-[#191726] border-[#ECEAF4] dark:border-[#262338]'
                }`}
              >
                <Store className="w-4 h-4 text-[#5B3DF5] dark:text-[#C4B5FD] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#141320] dark:text-white">
                    Todo el comercio
                  </p>
                  <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                    La ficha completa de {businessName} aparece primera en búsquedas
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Plan pricing toggle */}
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#45415E] dark:text-[#CFCBE0]">
              Tarifa según tu plan
            </span>
            <div className="inline-flex p-1 rounded-xl bg-[#ECEAF5] dark:bg-[#1A1826]">
              <button
                type="button"
                onClick={() => setHasPlan(false)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                  !hasPlan
                    ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
                    : 'text-[#5A5670] dark:text-[#A6A1BF]'
                }`}
              >
                Sin plan
              </button>
              <button
                type="button"
                onClick={() => setHasPlan(true)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                  hasPlan
                    ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
                    : 'text-[#5A5670] dark:text-[#A6A1BF]'
                }`}
              >
                Pro / Negocio
              </button>
            </div>
          </div>

          {/* Days selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#45415E] dark:text-[#CFCBE0]">
              Duración
            </p>
            <div className="grid grid-cols-4 gap-2">
              {FEATURED_PRICING.map((opt) => {
                const perDay = hasPlan ? opt.proOrNegocioPerDay : opt.noPlanPerDay;
                const active = days === opt.days;
                return (
                  <button
                    key={opt.days}
                    type="button"
                    onClick={() => setDays(opt.days)}
                    className={`py-2.5 px-2 rounded-xl border text-center cursor-pointer transition-colors tabular-nums ${
                      active
                        ? 'bg-[#5B3DF5] text-white border-[#5B3DF5]'
                        : 'bg-[#FAF9FD] dark:bg-[#191726] border-[#ECEAF4] dark:border-[#262338] text-[#141320] dark:text-[#F4F3FA]'
                    }`}
                  >
                    <span className="block text-xs font-bold">
                      {opt.days} {opt.days === 1 ? 'día' : 'días'}
                    </span>
                    <span
                      className={`block text-[10px] mt-0.5 ${
                        active ? 'text-white/85' : 'text-[#6B6782] dark:text-[#9D98B5]'
                      }`}
                    >
                      {formatARS(perDay)}/d
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Summary */}
          <div className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                Total estimado ({days} {days === 1 ? 'día' : 'días'})
              </span>
              <span className="font-display text-lg font-bold text-[#141320] dark:text-white tabular-nums">
                {formatARS(total)}
              </span>
            </div>
            <p className="text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
              Valor de referencia configurable desde el servidor. El destacado se muestra como <strong>Publicidad</strong> y se activa cuando un administrador verifica el pago.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            {isCurrentlyFeatured && onRemove && (
              <button
                type="button"
                onClick={() => onRemove(effectiveTarget)}
                className="min-h-[46px] px-4 rounded-2xl bg-[#F4F3FA] dark:bg-[#1E1C2E] text-xs font-semibold text-[#5A5670] dark:text-[#CFCBE0] cursor-pointer"
              >
                Quitar destacado
              </button>
            )}
            <button
              type="button"
              onClick={() => onConfirm(effectiveTarget, days, hasPlan)}
              className="flex-1 min-h-[46px] rounded-2xl tous-btn-pink text-sm font-bold cursor-pointer"
            >
              Confirmar destacado
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
