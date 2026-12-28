import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { CartItem } from '../types';
import { formatARS } from '../data/mockData';

interface CartDrawerProps {
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemove: (itemId: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  items,
  onClose,
  onUpdateQty,
  onRemove,
  onCheckout,
}: CartDrawerProps) {
  const grouped = items.reduce<Record<string, { businessName: string; items: CartItem[] }>>(
    (acc, item) => {
      if (!acc[item.businessId]) {
        acc[item.businessId] = { businessName: item.businessName, items: [] };
      }
      acc[item.businessId].items.push(item);
      return acc;
    },
    {},
  );

  const groups = Object.entries(grouped);
  const grandTotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Carrito de compras"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-white dark:bg-[#141320] flex flex-col border-l border-[#E6E4F0] dark:border-[#262338] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#ECEAF4] dark:border-[#232033] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#141320] dark:text-white">
              Tu carrito
            </h2>
            <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
              {groups.length > 0
                ? `Se generará ${groups.length === 1 ? '1 pedido' : `${groups.length} pedidos (uno por comercio)`}`
                : 'Podés sumar productos de varios comercios'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5A5670] dark:text-[#B4AFCB] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
            aria-label="Cerrar carrito"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto tous-scroll p-5 space-y-5">
          {groups.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-[#F2F1F8] dark:bg-[#1E1C2E] mx-auto flex items-center justify-center text-[#7D7894]">
                <ShoppingBag className="w-6 h-6" aria-hidden="true" />
              </div>
              <p className="font-display font-bold text-sm text-[#141320] dark:text-white">
                El carrito está vacío
              </p>
              <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                Buscá un comercio y agregá productos para armar tus pedidos.
              </p>
            </div>
          ) : (
            groups.map(([bizId, group]) => {
              const subtotal = group.items.reduce(
                (sum, i) => sum + i.unitPrice * i.quantity,
                0,
              );
              return (
                <section
                  key={bizId}
                  className="rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#ECEAF4] dark:border-[#252236]">
                    <h3 className="font-display font-bold text-sm text-[#141320] dark:text-white">
                      {group.businessName}
                    </h3>
                    <span className="text-xs font-semibold text-[#5B3DF5] dark:text-[#C4B5FD] tabular-nums">
                      {formatARS(subtotal)}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {group.items.map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#141320] dark:text-[#F4F3FA] leading-snug">
                            {item.productName}
                          </p>
                          <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] tabular-nums">
                            {item.size ? `Opción ${item.size} · ` : ''}
                            {formatARS(item.unitPrice)} c/u
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, -1)}
                            className="min-h-[34px] min-w-[34px] rounded-lg bg-white dark:bg-[#232036] border border-[#E2DFEE] dark:border-[#322E4A] flex items-center justify-center cursor-pointer"
                            aria-label="Restar cantidad"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.id, 1)}
                            className="min-h-[34px] min-w-[34px] rounded-lg bg-white dark:bg-[#232036] border border-[#E2DFEE] dark:border-[#322E4A] flex items-center justify-center cursor-pointer"
                            aria-label="Sumar cantidad"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemove(item.id)}
                            className="min-h-[34px] min-w-[34px] rounded-lg text-[#8E89A8] hover:text-[#D91A5B] flex items-center justify-center cursor-pointer"
                            aria-label="Quitar producto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </div>

        {groups.length > 0 && (
          <div className="p-5 border-t border-[#ECEAF4] dark:border-[#232033] space-y-3 bg-white dark:bg-[#141320]">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[#5A5670] dark:text-[#B4AFCB]">Total estimado</span>
              <span className="font-display text-lg font-bold text-[#141320] dark:text-white tabular-nums">
                {formatARS(grandTotal)}
              </span>
            </div>
            <p className="text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
              La app no procesa ni retiene dinero: luego pagás directo al alias o QR de cada comercio.
            </p>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full min-h-[48px] rounded-2xl tous-btn-pink text-sm font-bold cursor-pointer"
            >
              Confirmar {groups.length === 1 ? 'pedido' : `${groups.length} pedidos`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
