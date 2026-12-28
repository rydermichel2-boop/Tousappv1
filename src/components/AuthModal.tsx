import { useState } from 'react';
import { CheckCircle2, Fingerprint, ShieldCheck, Smartphone, X } from 'lucide-react';
import { AccountType } from '../types';

interface AuthModalProps {
  onClose: () => void;
  onComplete: (profile: { name: string; accountType: AccountType; phone: string }) => void;
}

export function AuthModal({ onClose, onComplete }: AuthModalProps) {
  const [step, setStep] = useState<'datos' | 'sms' | 'passkey' | 'listo'>('datos');
  const [name, setName] = useState('Mateo Álvarez');
  const [phone, setPhone] = useState('+54 9 11 5520-1984');
  const [email, setEmail] = useState('mateo@ejemplo.com.ar');
  const [accountType, setAccountType] = useState<AccountType>('Comercio');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [smsCode, setSmsCode] = useState('');
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [errorMsg, setErrorMsg] = useState('');

  const handleDataSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !email.trim() || !acceptedTerms) {
      setErrorMsg('Completá tus datos y aceptá los términos para seguir.');
      return;
    }
    setErrorMsg('');
    setStep('sms');
  };

  const handleVerifySms = (e: React.FormEvent) => {
    e.preventDefault();
    if (smsCode.trim().length === 6) {
      setErrorMsg('');
      setStep('passkey');
      return;
    }
    const next = Math.max(0, attemptsLeft - 1);
    setAttemptsLeft(next);
    setErrorMsg(
      next > 0
        ? `Ingresá 6 dígitos para la vista previa. Te quedan ${next} intento${next === 1 ? '' : 's'}.`
        : 'Límite de intentos alcanzado. Esperá unos minutos para reenviar.',
    );
  };

  const handlePasskey = () => {
    setStep('listo');
    setTimeout(() => {
      onComplete({ name: name.trim(), accountType, phone: phone.trim() });
    }, 900);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Registro y passkey"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[92vh] bg-white dark:bg-[#141320] rounded-t-3xl sm:rounded-3xl border border-transparent dark:border-[#2A263D] overflow-hidden flex flex-col animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#ECEAF4] dark:border-[#232033] flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#141320] dark:text-white">
              Registro y passkey
            </h2>
            <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
              La huella o rostro nunca sale de tu teléfono
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5A5670] dark:text-[#B4AFCB] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
            aria-label="Cerrar registro"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto tous-scroll p-5">
          {step === 'datos' && (
            <form onSubmit={handleDataSubmit} className="space-y-4">
              <div className="inline-flex w-full p-1 rounded-xl bg-[#F0EEF7] dark:bg-[#1C1A2A]">
                {(['Persona', 'Comercio'] as AccountType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setAccountType(type)}
                    className={`flex-1 min-h-[38px] rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      accountType === type
                        ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
                        : 'text-[#5A5670] dark:text-[#A6A1BF]'
                    }`}
                  >
                    Cuenta {type}
                  </button>
                ))}
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#45415E] dark:text-[#CFCBE0]">
                  Nombre completo
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F5FB] dark:bg-[#1B1929] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#45415E] dark:text-[#CFCBE0]">
                  Celular
                </span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F5FB] dark:bg-[#1B1929] border border-[#E2DFEE] dark:border-[#2C2842] text-sm tabular-nums outline-none focus:border-[#5B3DF5]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#45415E] dark:text-[#CFCBE0]">
                  Correo electrónico
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F6F5FB] dark:bg-[#1B1929] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>

              <label className="flex items-start gap-2.5 text-xs text-[#4F4B66] dark:text-[#BEB9D4] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 accent-[#5B3DF5]"
                />
                <span>
                  Acepto los términos, política de privacidad y el tratamiento de datos según la Ley 25.326.
                </span>
              </label>

              {errorMsg && <p className="text-xs text-[#D91A5B]">{errorMsg}</p>}

              <button
                type="submit"
                className="w-full min-h-[48px] rounded-2xl tous-btn-pink text-sm font-bold cursor-pointer"
              >
                Continuar con código SMS
              </button>
            </form>
          )}

          {step === 'sms' && (
            <form onSubmit={handleVerifySms} className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#F4F3FA] dark:bg-[#1B1929] flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-[#5B3DF5] dark:text-[#C4B5FD] shrink-0 mt-0.5" />
                <div className="text-xs text-[#4F4B66] dark:text-[#CFCBE0] leading-relaxed">
                  Simulación de validación SMS para <strong>{phone}</strong>. Ingresá cualquier código de 6 dígitos (ej. <span className="font-mono">123456</span>). Límite de intentos activo.
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#45415E] dark:text-[#CFCBE0]">
                  Código SMS (6 dígitos)
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={smsCode}
                  onChange={(e) => setSmsCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[#F6F5FB] dark:bg-[#1B1929] border border-[#E2DFEE] dark:border-[#2C2842] text-center font-mono text-xl tracking-[0.35em] outline-none focus:border-[#5B3DF5]"
                />
              </label>

              <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] tabular-nums">
                Intentos disponibles: {attemptsLeft} de 3
              </p>

              {errorMsg && <p className="text-xs text-[#D91A5B]">{errorMsg}</p>}

              <button
                type="submit"
                disabled={attemptsLeft === 0}
                className="w-full min-h-[48px] rounded-2xl tous-btn-pink text-sm font-bold disabled:opacity-40 cursor-pointer"
              >
                Validar código
              </button>
            </form>
          )}

          {step === 'passkey' && (
            <div className="py-4 text-center space-y-4">
              <div className="w-16 h-16 rounded-3xl tous-gradient mx-auto flex items-center justify-center text-white shadow-lg shadow-[#5B3DF5]/25">
                <Fingerprint className="w-8 h-8" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-[#141320] dark:text-white">
                  Activá tu passkey
                </h3>
                <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] max-w-xs mx-auto leading-relaxed">
                  Tu llave criptográfica se guarda en el Keystore o Keychain del dispositivo. La biometría nunca sale de tu teléfono.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F2EFFD] dark:bg-[#201A3B] text-xs text-[#3C2F80] dark:text-[#D5CEFB] inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Claves locales preparadas para E2EE
              </div>
              <button
                type="button"
                onClick={handlePasskey}
                className="w-full min-h-[48px] rounded-2xl tous-btn-pink text-sm font-bold cursor-pointer"
              >
                Confirmar con passkey
              </button>
            </div>
          )}

          {step === 'listo' && (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-[#059669] mx-auto" />
              <h3 className="font-display text-lg font-bold text-[#141320] dark:text-white">
                ¡Cuenta lista, {name.split(' ')[0]}!
              </h3>
              <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                Entrando como {accountType}...
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
