import { useState } from 'react';
import {
  Check,
  Copy,
  FileCheck2,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { Business } from '../types';
import { formatARS } from '../data/mockData';
import { QrCodeSvg } from './QrCodeSvg';

interface PaymentModalProps {
  business: Business;
  amountLabel?: string;
  onClose: () => void;
  onNotifyPaid: (methodAlias: string, receiptFileName?: string) => void;
}

export function PaymentModal({
  business,
  amountLabel,
  onClose,
  onNotifyPaid,
}: PaymentModalProps) {
  const [selectedMethodId, setSelectedMethodId] = useState(business.paymentMethods[0]?.id);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [receiptFile, setReceiptFile] = useState<string | null>(null);

  const method =
    business.paymentMethods.find((m) => m.id === selectedMethodId) ??
    business.paymentMethods[0];

  const copyText = (value: string, label: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(label);
    setTimeout(() => setCopiedField(null), 1600);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptFile(file.name);
  };

  if (!method) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Cobro de ${business.name}`}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[92vh] bg-white dark:bg-[#141320] rounded-t-3xl sm:rounded-3xl border border-transparent dark:border-[#2A263D] overflow-hidden flex flex-col animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#ECEAF4] dark:border-[#232033] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#141320] dark:text-white">
              Datos de cobro · {business.name}
            </h2>
            <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
              Pagás desde tu banco o billetera y avisás al comercio
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5A5670] dark:text-[#B4AFCB] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
            aria-label="Cerrar datos de cobro"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto tous-scroll p-5 space-y-4">
          <div className="p-3.5 rounded-2xl bg-[#F2EFFD] dark:bg-[#201A3B] text-xs text-[#3C2F80] dark:text-[#D5CEFB] flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong>tousapp no procesa ni retiene dinero.</strong> Verificá siempre que el titular coincida antes de transferir.
            </span>
          </div>

          {business.aliasChangedRecently && (
            <div className="p-3.5 rounded-2xl bg-[#FFF7ED] dark:bg-[#2D1D12] border border-[#FED7AA] dark:border-[#5C3A1E] text-xs text-[#9A3412] dark:text-[#FDBA74] flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>Alerta de seguridad:</strong> este comercio modificó su alias o QR hace menos de 48 horas. Confirmá el titular ({method.holder}) por chat antes de enviar dinero.
              </span>
            </div>
          )}

          {business.paymentMethods.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {business.paymentMethods.map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setSelectedMethodId(pm.id)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                    pm.id === method.id
                      ? 'bg-[#5B3DF5] text-white'
                      : 'bg-[#F2F1F8] dark:bg-[#1E1C2E] text-[#45415E] dark:text-[#CFCBE0]'
                  }`}
                >
                  {pm.entity}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col items-center py-2">
            <QrCodeSvg seed={`${method.alias}-${method.cvuOrCbu}`} size={156} />
            <span className="text-xs text-[#6B6782] dark:text-[#9D98B5] mt-2">
              {method.qrLabel}
            </span>
          </div>

          <div className="rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] divide-y divide-[#ECEAF4] dark:divide-[#262338] text-sm">
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Entidad</span>
              <span className="font-semibold text-[#141320] dark:text-white">{method.entity}</span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Titular</span>
              <span className="font-semibold text-[#141320] dark:text-white">{method.holder}</span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <div>
                <span className="block text-xs text-[#6B6782] dark:text-[#9D98B5]">Alias</span>
                <span className="font-mono text-sm font-medium text-[#141320] dark:text-white">
                  {method.alias}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyText(method.alias, 'alias')}
                className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#242138] border border-[#E2DFEE] dark:border-[#322E4A] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedField === 'alias' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#059669]" /> Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copiar
                  </>
                )}
              </button>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="block text-xs text-[#6B6782] dark:text-[#9D98B5]">CVU / CBU</span>
                <span className="font-mono text-xs text-[#141320] dark:text-white break-all tabular-nums">
                  {method.cvuOrCbu}
                </span>
              </div>
              <button
                type="button"
                onClick={() => copyText(method.cvuOrCbu, 'cvu')}
                className="min-h-[36px] px-3 rounded-lg bg-white dark:bg-[#242138] border border-[#E2DFEE] dark:border-[#322E4A] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {copiedField === 'cvu' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#059669]" /> Copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copiar
                  </>
                )}
              </button>
            </div>
            <div className="px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                {amountLabel || 'Seña sugerida'}
              </span>
              <span className="font-display font-bold text-[#141320] dark:text-white tabular-nums">
                {formatARS(method.depositAmount)}
              </span>
            </div>
          </div>

          {/* Optional receipt attachment with simulated quick check */}
          <div className="p-3.5 rounded-2xl border border-dashed border-[#D5D1E6] dark:border-[#35304F] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#141320] dark:text-white">
                Adjuntar comprobante (PDF o imagen)
              </span>
              <label className="min-h-[34px] px-3 rounded-lg bg-[#F2EFFD] dark:bg-[#241E42] text-[#5B3DF5] dark:text-[#C4B5FD] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Elegir archivo
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>
            {receiptFile ? (
              <div className="p-2.5 rounded-xl bg-[#ECFDF5] dark:bg-[#0F2C22] text-xs text-[#047857] dark:text-[#6EE7B7] flex items-start gap-2">
                <FileCheck2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  Archivo listo: <strong>{receiptFile}</strong>. Verificación preliminar: titular {method.holder} y seña {formatARS(method.depositAmount)} listos para validar por el comercio.
                </span>
              </div>
            ) : (
              <p className="text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
                Opcional: acelera la confirmación del comercio al validar titular y monto automáticamente antes de revisión.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNotifyPaid(method.alias, receiptFile || undefined)}
            className="w-full min-h-[48px] rounded-2xl tous-btn-pink text-sm font-bold cursor-pointer"
          >
            Ya transferí, avisar al comercio
          </button>
        </div>
      </div>
    </div>
  );
}
