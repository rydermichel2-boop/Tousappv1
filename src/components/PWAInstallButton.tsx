import { useState } from 'react';
import { Download, MonitorDown, Share2, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          compact
            ? 'min-h-[38px] px-3 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer'
            : 'min-h-[44px] px-4 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer'
        }
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        Instalar app en esta PC
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={
            compact
              ? 'min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] text-xs font-semibold text-[#141320] dark:text-[#F4F3FA] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer'
              : 'min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] text-xs font-semibold text-[#141320] dark:text-[#F4F3FA] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer'
          }
        >
          <Share2 className="w-4 h-4 text-[#5B3DF5]" aria-hidden="true" />
          Instalar en iPhone
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] p-6 shadow-xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-base font-bold text-[#141320] dark:text-white">
                  Instalar tousapp en iPhone o iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Cerrar"
                  className="p-1 rounded-lg text-[#6B6782] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-xs text-[#4F4B66] dark:text-[#CFCBE0] list-decimal list-inside leading-relaxed">
                <li>
                  Tocá el botón <strong>Compartir</strong> en la barra de Safari.
                </li>
                <li>
                  Bajá y elegí <strong>Agregar a inicio</strong>.
                </li>
                <li>
                  Confirmá tocando <strong>Agregar</strong> para abrirla como app.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full min-h-[40px] rounded-xl bg-[#F2F1F8] dark:bg-[#1F1D2E] text-xs font-semibold text-[#141320] dark:text-white cursor-pointer"
              >
                Listo
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={
          compact
            ? 'min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] text-xs font-semibold text-[#141320] dark:text-[#F4F3FA] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer'
            : 'min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] text-xs font-semibold text-[#141320] dark:text-[#F4F3FA] inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer'
        }
      >
        <MonitorDown className="w-4 h-4 text-[#5B3DF5] dark:text-[#C4B5FD]" aria-hidden="true" />
        App de escritorio
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-base font-bold text-[#141320] dark:text-white">
                Usar tousapp como app en tu PC
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Cerrar"
                className="p-1 rounded-lg text-[#6B6782] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#4F4B66] dark:text-[#CFCBE0] leading-relaxed">
              En <strong>Chrome o Edge</strong>, abrí el menú ⋮ (arriba a la derecha) →{' '}
              <strong>Guardar y compartir / Aplicaciones</strong> →{' '}
              <strong>Instalar tousapp</strong>.
            </p>
            <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] leading-relaxed">
              Si bajaste la carpeta del proyecto a tu PC, también podés hacer doble clic en{' '}
              <span className="font-mono">iniciar-tousapp.bat</span> (Windows) o{' '}
              <span className="font-mono">iniciar-tousapp.sh</span> (Mac/Linux).
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[40px] rounded-xl tous-btn-pink text-xs font-semibold cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
