import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Fingerprint,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { api } from '../utils/api';
import { isValidPhone } from '../utils/authValidation';

interface AuthModalProps {
  currentPhone: string;
  phoneVerified: boolean;
  onClose: () => void;
  onVerified: (phone: string) => void;
}

export function AuthModal({
  currentPhone,
  phoneVerified,
  onClose,
  onVerified,
}: AuthModalProps) {
  const [step, setStep] = useState<'phone' | 'code' | 'done'>('phone');
  const [phone, setPhone] = useState(currentPhone);
  const [code, setCode] = useState('');
  const [maskedPhone, setMaskedPhone] = useState('');
  const [delivery, setDelivery] = useState<'twilio' | 'webhook' | 'preview' | null>(null);
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isValidPhone(phone)) {
      setErrorMsg('Ingresá un número de teléfono válido (con código de área).');
      return;
    }
    setErrorMsg('');
    setBusy(true);
    try {
      const res = await api.sendSmsCode(phone.trim(), 'verify-phone');
      if (!res.ok) {
        if (res.data.retryAfterSec) setCooldown(res.data.retryAfterSec);
        setErrorMsg(res.data.error || 'No se pudo enviar el código SMS.');
        return;
      }
      setMaskedPhone(res.data.maskedPhone || phone.trim());
      setDelivery(res.data.delivery || null);
      setPreviewCode(res.data.previewCode || null);
      setCooldown(res.data.resendAfterSec || 45);
      setAttemptsLeft(5);
      setCode('');
      setStep('code');
    } catch {
      setErrorMsg('No pudimos conectar con el servidor para enviar el SMS.');
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      setErrorMsg('Ingresá los 6 dígitos del código SMS.');
      return;
    }
    setErrorMsg('');
    setBusy(true);
    try {
      const res = await api.verifySmsCode(phone.trim(), code, 'verify-phone');
      if (!res.ok || !res.data.verified) {
        if (typeof res.data.attemptsLeft === 'number') {
          setAttemptsLeft(res.data.attemptsLeft);
        }
        setErrorMsg(res.data.error || 'Código incorrecto.');
        return;
      }
      setStep('done');
      setTimeout(() => {
        onVerified(phone.trim());
      }, 900);
    } catch {
      setErrorMsg('Error de conexión al validar el código.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Verificación por SMS"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[92vh] bg-white dark:bg-[#141320] rounded-t-3xl sm:rounded-3xl border border-transparent dark:border-[#2A263D] overflow-hidden flex flex-col animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#ECEAF4] dark:border-[#232033] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#141320] dark:text-white">
              Verificación por SMS
            </h2>
            <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
              Código de 6 dígitos validado en el servidor
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5A5670] dark:text-[#B4AFCB] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
            aria-label="Cerrar verificación"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto tous-scroll p-5">
          {step === 'phone' && (
            <form onSubmit={sendCode} className="space-y-4">
              {phoneVerified && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Tu número actual ya está verificado por SMS. Podés volver a validarlo o cambiarlo.</span>
                </div>
              )}

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#45415E] dark:text-[#CFCBE0]">
                  Número de celular (con código de país/área)
                </span>
                <input
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="+54 9 11 1234-5678"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F6F5FB] dark:bg-[#1B1929] border border-[#E2DFEE] dark:border-[#2C2842] text-sm tabular-nums outline-none focus:border-[#5B3DF5]"
                />
              </label>

              <div className="p-3 rounded-xl bg-[#F2EFFD] dark:bg-[#201A3B] text-xs text-[#3C2F80] dark:text-[#D5CEFB] flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  El código se genera de forma aleatoria, vence en 5 minutos y se almacena cifrado en el servidor.
                </span>
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs text-[#D91A5B] dark:text-[#FB7185] flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full min-h-[48px] rounded-2xl tous-btn-pink text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {busy ? 'Enviando código…' : 'Enviar código SMS de 6 dígitos'}
              </button>
            </form>
          )}

          {step === 'code' && (
            <form onSubmit={verifyCode} className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#F4F3FA] dark:bg-[#1B1929] flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-[#5B3DF5] dark:text-[#C4B5FD] shrink-0 mt-0.5" />
                <div className="text-xs text-[#4F4B66] dark:text-[#CFCBE0] leading-relaxed">
                  Enviamos un código de 6 dígitos al número terminado en <strong className="font-mono">{maskedPhone}</strong>.
                  {delivery === 'preview' && previewCode && (
                    <span className="block mt-2 px-2.5 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 font-medium">
                      Modo vista previa (sin Twilio): tu código temporal es{' '}
                      <strong className="font-mono tracking-widest">{previewCode}</strong>
                    </span>
                  )}
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#45415E] dark:text-[#CFCBE0]">
                  Código SMS (6 dígitos)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                    setErrorMsg('');
                  }}
                  placeholder="000000"
                  className="w-full min-h-[50px] px-4 rounded-xl bg-[#F6F5FB] dark:bg-[#1B1929] border border-[#E2DFEE] dark:border-[#2C2842] text-center font-mono text-2xl tracking-[0.35em] outline-none focus:border-[#5B3DF5]"
                />
              </label>

              <div className="flex items-center justify-between text-xs text-[#6B6782] dark:text-[#9D98B5]">
                <span className="tabular-nums">
                  {attemptsLeft !== null ? `Intentos: ${attemptsLeft} restantes` : 'Válido por 5 min'}
                </span>
                <button
                  type="button"
                  disabled={cooldown > 0 || busy}
                  onClick={() => sendCode()}
                  className="inline-flex items-center gap-1 font-semibold text-[#5B3DF5] dark:text-[#C4B5FD] disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {cooldown > 0 ? `Reenviar en ${cooldown}s` : 'Reenviar SMS'}
                </button>
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs text-[#D91A5B] dark:text-[#FB7185] flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </p>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setErrorMsg('');
                  }}
                  className="min-h-[46px] px-4 rounded-xl bg-[#F2F1F8] dark:bg-[#1F1D2E] text-xs font-semibold cursor-pointer"
                >
                  Cambiar
                </button>
                <button
                  type="submit"
                  disabled={busy || code.length !== 6 || attemptsLeft === 0}
                  className="flex-1 min-h-[46px] rounded-2xl tous-btn-pink text-sm font-bold disabled:opacity-40 cursor-pointer"
                >
                  {busy ? 'Validando…' : 'Confirmar código'}
                </button>
              </div>
            </form>
          )}

          {step === 'done' && (
            <div className="py-8 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 mx-auto flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Fingerprint className="w-7 h-7" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#141320] dark:text-white">
                ¡Teléfono verificado!
              </h3>
              <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                Tu número {phone} quedó confirmado con SMS de 6 dígitos.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
