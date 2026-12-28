import { useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, Lock, Moon, ShieldCheck, Sun } from 'lucide-react';
import { api } from '../utils/api';

interface AdminLoginGateProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onAuthenticated: (token: string, operatorEmail: string) => void;
  onBackToApp: () => void;
}

export function AdminLoginGate({
  darkMode,
  onToggleDarkMode,
  onAuthenticated,
  onBackToApp,
}: AdminLoginGateProps) {
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [adminEmailHint, setAdminEmailHint] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .adminStatus()
      .then((res) => {
        if (!active) return;
        if (res.ok) {
          setConfigured(res.data.configured);
          setAdminEmailHint(res.data.adminEmail);
          setEmail(res.data.adminEmail);
        }
      })
      .catch(() => {
        if (active) setError('No se pudo conectar con el servidor local.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('La clave inicial debe tener al menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await api.adminBootstrap(email.trim(), password);
      if (res.ok && res.data.token && res.data.adminEmail) {
        onAuthenticated(res.data.token, res.data.adminEmail);
      } else {
        setError(res.data.error || 'No se pudo crear la clave de administrador.');
      }
    } catch {
      setError('Error de conexión con el servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Completá tu correo y clave.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await api.adminLogin(email.trim(), password);
      if (res.ok && res.data.token && res.data.adminEmail) {
        onAuthenticated(res.data.token, res.data.adminEmail);
      } else {
        setError(res.data.error || 'Credenciales inválidas.');
      }
    } catch {
      setError('Error de conexión con el servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      <header className="h-14 px-4 lg:px-8 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]">
        <span className="font-display text-base font-extrabold tracking-tight lowercase text-slate-900 dark:text-white whitespace-nowrap">
          tousapp
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer transition-colors"
            aria-label={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[38px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Volver a la app
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        <section className="w-full max-w-md rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-lg bg-[#5B3DF5]/10 dark:bg-[#5B3DF5]/20 text-[#5B3DF5] dark:text-[#C4B5FD] flex items-center justify-center">
              {configured ? (
                <Lock className="w-5 h-5" aria-hidden="true" />
              ) : (
                <KeyRound className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {loading
                ? 'Verificando estado...'
                : configured
                  ? 'Acceso a consola de administración'
                  : 'Configuración inicial del administrador'}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {configured
                ? 'Autenticación verificada en el servidor. En producción corre en admin.tousapp.com.ar detrás de Cloudflare Access y 2FA.'
                : 'Todavía no existe una clave configurada en este entorno. Creá tu clave de administrador por única vez (se guarda con hash scrypt en el servidor).'}
            </p>
          </div>

          {!loading && !configured && (
            <form onSubmit={handleSetupSubmit} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Correo administrador autorizado
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={adminEmailHint}
                  className="w-full min-h-[42px] px-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Nueva clave (mínimo 8 caracteres)
                </span>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Repetir clave
                </span>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#5B3DF5] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  En producción también podés fijar <span className="font-mono">ADMIN_PASSCODE</span> como variable de entorno para sobrescribir esta clave.
                </span>
              </div>

              {error && (
                <p role="alert" className="text-xs text-red-700 dark:text-red-400 font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[42px] px-4 rounded-lg bg-[#5B3DF5] hover:bg-[#4B2ED9] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                {submitting ? 'Guardando...' : 'Crear clave y entrar a consola'}
              </button>
            </form>
          )}

          {!loading && configured && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Correo autorizado
                </span>
                <input
                  type="email"
                  required
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={adminEmailHint}
                  className="w-full min-h-[42px] px-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Clave de administrador
                </span>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>

              {error && (
                <p role="alert" className="text-xs text-red-700 dark:text-red-400 font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[42px] px-4 rounded-lg bg-[#5B3DF5] hover:bg-[#4B2ED9] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                {submitting ? 'Verificando...' : 'Ingresar a consola'}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
