import { useState } from 'react';
import {
  BadgeCheck,
  Bot,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Fingerprint,
  Gauge,
  Link2,
  Lock,
  LogOut,
  MessageCircle,
  Moon,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Store,
  Sun,
  Upload,
  Wrench,
  X,
  ImagePlus,
} from 'lucide-react';
import { AutoReplyConfig, Business, FeaturedTarget, SecurityNotice } from '../types';
import { QrCodeSvg } from './QrCodeSvg';
import { BulkProductRow, parseBulkProducts } from '../utils/productImport';
import { compressImageFiles } from '../utils/imageResize';
import {
  CSV_TEMPLATE_CONTENT,
  FEATURED_PRICING,
  PLANS,
  formatARS,
} from '../data/mockData';

interface SettingsViewProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  userName: string;
  userAccountType: 'Persona' | 'Comercio';
  userPhone: string;
  phoneVerified?: boolean;
  userEmail?: string;
  myBusiness: Business | null;
  securityNotices: SecurityNotice[];
  onOpenAuth: () => void;
  onUpdateProductPrice: (businessId: string, productId: string, newPrice: number) => void;
  onAddProduct: (
    businessId: string,
    product: {
      name: string;
      description: string;
      price: number;
      stock: number;
      category: string;
      sizes?: string[];
      image?: string;
      images?: string[];
    },
  ) => void;
  onUpdateProductImages: (businessId: string, productId: string, images: string[]) => void;
  onImportCsvProducts: (businessId: string, rows: BulkProductRow[]) => void;
  onUpdatePaymentAlias: (businessId: string, methodId: string, newAlias: string, newQrLabel: string) => void;
  onRequestPlan: (planName: string) => void;
  onSubmitVerification: () => void;
  verificationSent: boolean;
  onOpenPromote: (target: FeaturedTarget) => void;
  onUpdateServicePrice: (businessId: string, serviceId: string, newPrice: number) => void;
  onAddService: (businessId: string, service: { name: string; description: string; price: number; durationMin: number; depositAmount: number; category: string }) => void;
  autoReplyConfig: AutoReplyConfig;
  onUpdateAutoReply: (patch: Partial<AutoReplyConfig>) => void;
  onTestAutoReplyInChat: () => void;
  dataSaverMode: boolean;
  onToggleDataSaver: () => void;
  onSignOut?: () => void;
  onChangePassword?: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  onLogoutAll?: () => void;
}

export function SettingsView({
  darkMode,
  onToggleDarkMode,
  userName,
  userAccountType,
  userPhone,
  phoneVerified = false,
  userEmail,
  myBusiness,
  securityNotices,
  onOpenAuth,
  onUpdateProductPrice,
  onAddProduct,
  onUpdateProductImages,
  onImportCsvProducts,
  onUpdatePaymentAlias,
  onRequestPlan,
  onSubmitVerification,
  verificationSent,
  onOpenPromote,
  onUpdateServicePrice,
  onAddService,
  autoReplyConfig,
  onUpdateAutoReply,
  onTestAutoReplyInChat,
  dataSaverMode,
  onToggleDataSaver,
  onSignOut,
  onChangePassword,
  onLogoutAll,
}: SettingsViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [panelTab, setPanelTab] = useState<
    'productos' | 'respuestas' | 'cobros' | 'planes' | 'verificacion' | 'arquitectura'
  >('productos');

  // Account security panel state
  const [showSecurityPanel, setShowSecurityPanel] = useState(false);
  const [secCurrentPw, setSecCurrentPw] = useState('');
  const [secNewPw, setSecNewPw] = useState('');
  const [secConfirmPw, setSecConfirmPw] = useState('');
  const [secFeedback, setSecFeedback] = useState('');
  const [secError, setSecError] = useState('');
  const [secSaving, setSecSaving] = useState(false);

  // CSV / Bulk import modal state
  const [csvFeedback, setCsvFeedback] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkFileName, setBulkFileName] = useState('');

  // Quick new product form
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdPrice, setNewProdPrice] = useState('12000');
  const [newProdStock, setNewProdStock] = useState('10');
  const [newProdCategory, setNewProdCategory] = useState('General');
  const [newProdSizes, setNewProdSizes] = useState('');
  const [newProdImages, setNewProdImages] = useState<string[]>([]);
  const [isCompressingPhotos, setIsCompressingPhotos] = useState(false);
  const [editingGalleryProductId, setEditingGalleryProductId] = useState<string | null>(null);
  const MAX_PRODUCT_PHOTOS = 8;

  const bulkPreview = parseBulkProducts(bulkText);
  const editingGalleryProduct =
    editingGalleryProductId && myBusiness
      ? myBusiness.products.find((p) => p.id === editingGalleryProductId) ?? null
      : null;

  const handleAddProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myBusiness || !newProdName.trim()) return;
    const sizes = newProdSizes
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onAddProduct(myBusiness.id, {
      name: newProdName.trim(),
      description: newProdDesc.trim() || 'Producto disponible para consultar o pedir.',
      price: Math.max(0, Number(newProdPrice) || 0),
      stock: Math.max(0, Number(newProdStock) || 0),
      category: newProdCategory.trim() || 'General',
      sizes: sizes.length > 0 ? sizes : undefined,
      image: newProdImages[0],
      images: newProdImages.length > 0 ? newProdImages : undefined,
    });
    setCsvFeedback(
      newProdImages.length > 1
        ? `Se agregó "${newProdName.trim()}" con ${newProdImages.length} fotos.`
        : `Se agregó "${newProdName.trim()}" al catálogo.`,
    );
    setNewProdName('');
    setNewProdDesc('');
    setNewProdPrice('12000');
    setNewProdStock('10');
    setNewProdSizes('');
    setNewProdImages([]);
    setShowAddProduct(false);
  };

  const handleProductPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remaining = Math.max(0, MAX_PRODUCT_PHOTOS - newProdImages.length);
    if (remaining === 0) {
      e.target.value = '';
      return;
    }
    setIsCompressingPhotos(true);
    try {
      const compressed = await compressImageFiles(files, remaining);
      if (compressed.length > 0) {
        setNewProdImages((prev) => [...prev, ...compressed].slice(0, MAX_PRODUCT_PHOTOS));
      }
    } finally {
      setIsCompressingPhotos(false);
      e.target.value = '';
    }
  };

  const handleExistingProductPhotosAdd = async (
    productId: string,
    currentImages: string[],
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remaining = Math.max(0, MAX_PRODUCT_PHOTOS - currentImages.length);
    if (remaining === 0) {
      e.target.value = '';
      return;
    }
    setIsCompressingPhotos(true);
    try {
      const compressed = await compressImageFiles(files, remaining);
      if (compressed.length > 0 && myBusiness) {
        onUpdateProductImages(
          myBusiness.id,
          productId,
          [...currentImages, ...compressed].slice(0, MAX_PRODUCT_PHOTOS),
        );
      }
    } finally {
      setIsCompressingPhotos(false);
      e.target.value = '';
    }
  };

  // Quick new service form
  const [showAddService, setShowAddService] = useState(false);
  const [newSrvName, setNewSrvName] = useState('');
  const [newSrvDesc, setNewSrvDesc] = useState('');
  const [newSrvPrice, setNewSrvPrice] = useState('15000');
  const [newSrvDuration, setNewSrvDuration] = useState('60');
  const [newSrvDeposit, setNewSrvDeposit] = useState('5000');

  const handleAddServiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myBusiness || !newSrvName.trim()) return;
    onAddService(myBusiness.id, {
      name: newSrvName.trim(),
      description: newSrvDesc.trim() || 'Servicio disponible para reservar o consultar.',
      price: Number(newSrvPrice) || 0,
      durationMin: Number(newSrvDuration) || 45,
      depositAmount: Number(newSrvDeposit) || 0,
      category: 'Servicios',
    });
    setNewSrvName('');
    setNewSrvDesc('');
    setShowAddService(false);
  };

  // Alias change re-auth state
  const [pendingAlias, setPendingAlias] = useState(myBusiness?.paymentMethods[0]?.alias || '');
  const [pendingQrLabel, setPendingQrLabel] = useState(myBusiness?.paymentMethods[0]?.qrLabel || '');
  const [showReauthModal, setShowReauthModal] = useState(false);

  // Destacados calculator
  const [calcDays, setCalcDays] = useState(7);
  const [calcHasPlan, setCalcHasPlan] = useState(true);

  const selectedTier =
    FEATURED_PRICING.find((t) => t.days === calcDays) ?? FEATURED_PRICING[0];
  const calcPerDay = calcHasPlan
    ? selectedTier.proOrNegocioPerDay
    : selectedTier.noPlanPerDay;
  const calcTotal = calcPerDay * selectedTier.days;

  const handleDownloadTemplate = () => {
    const blob = new Blob(['\uFEFF' + CSV_TEMPLATE_CONTENT], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tousapp-plantilla-productos.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleUploadCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      setBulkFileName(file.name);
      setBulkText(text);
      setShowBulkModal(true);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleConfirmBulkImport = () => {
    if (!myBusiness || bulkPreview.rows.length === 0) return;
    onImportCsvProducts(myBusiness.id, bulkPreview.rows);
    const sourceLabel = bulkFileName ? ` desde ${bulkFileName}` : ' desde texto pegado';
    setCsvFeedback(
      `Se importaron ${bulkPreview.rows.length} producto(s)${sourceLabel}.`,
    );
    setBulkText('');
    setBulkFileName('');
    setShowBulkModal(false);
  };

  const handleConfirmReauth = () => {
    if (!myBusiness) return;
    const pm = myBusiness.paymentMethods[0];
    if (!pm) return;
    onUpdatePaymentAlias(
      myBusiness.id,
      pm.id,
      pendingAlias.trim() || pm.alias,
      pendingQrLabel.trim() || pm.qrLabel,
    );
    setShowReauthModal(false);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#141320] dark:text-[#F4F3FA]">
            Ajustes y panel del negocio
          </h2>
          <p className="text-sm text-[#6B6782] dark:text-[#9D98B5] mt-0.5">
            Configurá tu cuenta, apariencia, medios de cobro, planes y verificación.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={onToggleDataSaver}
            className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              dataSaverMode
                ? 'bg-[#5B3DF5] text-white'
                : 'bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] text-[#141320] dark:text-[#F4F3FA]'
            }`}
          >
            <Gauge className="w-4 h-4" aria-hidden="true" />
            {dataSaverMode ? 'Ahorro de datos ON' : 'Ahorro de datos'}
          </button>

          <button
            type="button"
            onClick={onToggleDarkMode}
            className="min-h-[44px] px-4 rounded-xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] text-xs font-semibold text-[#141320] dark:text-[#F4F3FA] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            {darkMode ? (
              <>
                <Sun className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
                Modo claro
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#5B3DF5]" aria-hidden="true" />
                Modo oscuro
              </>
            )}
          </button>
        </div>
      </div>

      {/* Account card */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl tous-gradient flex items-center justify-center font-display font-bold text-white shrink-0">
            {userName
              .split(' ')
              .map((w) => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-base text-[#141320] dark:text-white">
                {userName}
              </h3>
              <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                · {userAccountType}
              </span>
            </div>
            <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] tabular-nums">
              {userPhone}{userEmail ? ` · ${userEmail}` : ''} ·{' '}
              {phoneVerified ? 'Teléfono verificado por SMS' : 'Teléfono pendiente de SMS'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenAuth}
            className="min-h-[42px] px-4 rounded-xl bg-[#F2EFFD] dark:bg-[#231D40] text-[#5B3DF5] dark:text-[#C4B5FD] text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Fingerprint className="w-4 h-4" aria-hidden="true" />
            {phoneVerified ? 'SMS verificado' : 'Verificar teléfono por SMS'}
          </button>

          {(onChangePassword || onLogoutAll) && (
            <button
              type="button"
              onClick={() => {
                setShowSecurityPanel((v) => !v);
                setSecError('');
                setSecFeedback('');
              }}
              className="min-h-[42px] px-3.5 rounded-xl border border-[#E6E4F0] dark:border-[#2C2842] text-xs font-semibold text-[#5A5670] dark:text-[#CFCBE0] hover:text-[#5B3DF5] dark:hover:text-[#C4B5FD] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              Seguridad
            </button>
          )}

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[42px] px-3.5 rounded-xl border border-[#E6E4F0] dark:border-[#2C2842] text-xs font-semibold text-[#5A5670] dark:text-[#CFCBE0] hover:text-[#D91A5B] dark:hover:text-[#FB7185] inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Cerrar sesión
            </button>
          )}
        </div>
      </section>

      {showSecurityPanel && (onChangePassword || onLogoutAll) && (
        <section className="p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-base text-[#141320] dark:text-white inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#5B3DF5] dark:text-[#C4B5FD]" aria-hidden="true" />
                Seguridad de la cuenta
              </h3>
              <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                Tu contraseña se cifra con scrypt y tus sesiones se revocan al instante.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSecurityPanel(false)}
              className="p-1.5 rounded-lg text-[#6B6782] hover:bg-[#F4F3FA] dark:hover:bg-[#1C1A2A] cursor-pointer"
              aria-label="Cerrar seguridad"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {onChangePassword && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSecError('');
                setSecFeedback('');
                if (secNewPw.length < 8) {
                  setSecError('La nueva contraseña debe tener al menos 8 caracteres.');
                  return;
                }
                if (secNewPw !== secConfirmPw) {
                  setSecError('Las contraseñas nuevas no coinciden.');
                  return;
                }
                setSecSaving(true);
                const result = await onChangePassword(secCurrentPw, secNewPw);
                setSecSaving(false);
                if (!result.ok) {
                  setSecError(result.error || 'No se pudo actualizar la contraseña.');
                  return;
                }
                setSecCurrentPw('');
                setSecNewPw('');
                setSecConfirmPw('');
                setSecFeedback('Contraseña actualizada y otras sesiones cerradas.');
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
            >
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#45415E] dark:text-[#CFCBE0]">
                  Contraseña actual
                </span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={secCurrentPw}
                  onChange={(e) => setSecCurrentPw(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F5FB] dark:bg-[#1B1929] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#45415E] dark:text-[#CFCBE0]">
                  Nueva contraseña (mín. 8)
                </span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={secNewPw}
                  onChange={(e) => setSecNewPw(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F5FB] dark:bg-[#1B1929] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#45415E] dark:text-[#CFCBE0]">
                  Confirmar nueva
                </span>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={secConfirmPw}
                  onChange={(e) => setSecConfirmPw(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F5FB] dark:bg-[#1B1929] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>

              <div className="md:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="text-xs">
                  {secError && <span className="text-[#D91A5B] dark:text-[#FB7185]">{secError}</span>}
                  {secFeedback && <span className="text-emerald-700 dark:text-emerald-400">{secFeedback}</span>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {onLogoutAll && (
                    <button
                      type="button"
                      onClick={onLogoutAll}
                      className="min-h-[40px] px-3.5 rounded-xl border border-[#FBCFE8] dark:border-[#6B1F3A] text-xs font-semibold text-[#D91A5B] dark:text-[#FB7185] cursor-pointer"
                    >
                      Cerrar en todos los dispositivos
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={secSaving}
                    className="min-h-[40px] px-4 rounded-xl tous-btn-pink text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {secSaving ? 'Guardando…' : 'Actualizar contraseña'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>
      )}

      {!myBusiness ? (
        <section className="p-6 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display font-bold text-base text-[#141320] dark:text-white inline-flex items-center gap-2">
              <Store className="w-4 h-4 text-[#5B3DF5] dark:text-[#C4B5FD]" aria-hidden="true" />
              Sin comercio vinculado
            </h3>
            <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] max-w-lg leading-relaxed">
              La base de datos inició vacía y esta cuenta es de tipo <strong>{userAccountType}</strong>. Para administrar catálogo, servicios, cobros por alias/QR y verificación comercial, registrá una cuenta de tipo <strong>Comercio</strong>.
            </p>
          </div>
        </section>
      ) : (
      <>
      {/* Shareable business link and counter QR */}
      <section className="p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h3 className="font-display font-bold text-base text-[#141320] dark:text-white inline-flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#5B3DF5] dark:text-[#C4B5FD]" aria-hidden="true" />
            Tu enlace y QR propio
          </h3>
          <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] max-w-md">
            Pegalo en tu bio de Instagram o imprimilo para el mostrador: abre directo el chat, catálogo y turnos de <strong>{myBusiness.name}</strong>.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="font-mono text-xs px-3 py-2 rounded-xl bg-[#F4F3FA] dark:bg-[#1C1A2A] text-[#5B3DF5] dark:text-[#C4B5FD]">
              tousapp.com.ar/{myBusiness.slug}
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(`https://tousapp.com.ar/${myBusiness.slug}`).catch(() => {});
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 1600);
              }}
              className="min-h-[36px] px-3.5 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5" /> Copiado
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copiar link
                </>
              )}
            </button>
          </div>
        </div>
        <QrCodeSvg seed={`tousapp.com.ar/${myBusiness.slug}`} size={102} />
      </section>

      {/* Business panel navigation */}
      <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#ECEAF5] dark:bg-[#1A1826] overflow-x-auto tous-scroll">
        {(
          [
            { id: 'productos', label: 'Productos, servicios y CSV' },
            { id: 'respuestas', label: 'Respuestas automáticas' },
            { id: 'cobros', label: 'Cobros alias / QR' },
            { id: 'planes', label: 'Planes y destacados' },
            { id: 'verificacion', label: 'Verificación' },
            { id: 'arquitectura', label: 'Plan y datos' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setPanelTab(t.id)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              panelTab === t.id
                ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
                : 'text-[#5A5670] dark:text-[#A6A1BF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Productos, servicios y CSV */}
      {panelTab === 'productos' && (
        <div className="space-y-5">
          {/* Promotion summary bar for whole business vs services */}
          <section className="p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-display font-bold text-base text-[#141320] dark:text-white inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#D91A5B]" aria-hidden="true" />
                Visibilidad y destacados de {myBusiness.name}
              </h3>
              <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                Podés destacar un producto o servicio puntual, todos los servicios o el comercio completo. Todo destacado se muestra como publicidad.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onOpenPromote({
                    scope: 'todos-servicios',
                    businessId: myBusiness.id,
                    label: `Todos los servicios de ${myBusiness.name}`,
                  })
                }
                className="min-h-[40px] px-3.5 rounded-xl bg-[#F2EFFD] dark:bg-[#251E44] text-[#5B3DF5] dark:text-[#C4B5FD] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                Destacar servicios
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenPromote({
                    scope: 'comercio',
                    businessId: myBusiness.id,
                    label: myBusiness.name,
                  })
                }
                className="min-h-[40px] px-4 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Store className="w-3.5 h-3.5" aria-hidden="true" />
                {myBusiness.featured
                  ? `Comercio destacado${myBusiness.featuredDays ? ` (${myBusiness.featuredDays}d)` : ''}`
                  : 'Destacar todo el comercio'}
              </button>
            </div>
          </section>

          {/* Products list */}
          <section className="p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-base text-[#141320] dark:text-white">
                  Productos de {myBusiness.name}
                </h3>
                <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                  Editá precios al instante, destacá un producto individual o cargá masivamente con plantilla CSV.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddProduct((v) => !v)}
                  className="min-h-[40px] px-3.5 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Cargar producto
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkModal(true)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#F2EFFD] dark:bg-[#251E44] text-[#5B3DF5] dark:text-[#C4B5FD] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Carga masiva
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#F2F1F8] dark:bg-[#1F1D2E] text-xs font-semibold text-[#3B3752] dark:text-[#D5D1E6] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Plantilla CSV
                </button>
              </div>
            </div>

            {showAddProduct && (
              <form
                onSubmit={handleAddProductSubmit}
                className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#E2DFEE] dark:border-[#2B2742] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display font-bold text-sm text-[#141320] dark:text-white">
                    Nuevo producto
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowAddProduct(false)}
                    aria-label="Cerrar formulario"
                    className="p-1 rounded-lg text-[#6B6782] hover:bg-[#ECEAF5] dark:hover:bg-[#242038] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                      Nombre del producto *
                    </span>
                    <input
                      type="text"
                      required
                      value={newProdName}
                      onChange={(e) => setNewProdName(e.target.value)}
                      placeholder="Ej. Café de especialidad 250g"
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Categoría</span>
                    <input
                      type="text"
                      value={newProdCategory}
                      onChange={(e) => setNewProdCategory(e.target.value)}
                      placeholder="Ej. Café, Indumentaria, Deco"
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                    />
                  </label>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Descripción breve</span>
                  <input
                    type="text"
                    value={newProdDesc}
                    onChange={(e) => setNewProdDesc(e.target.value)}
                    placeholder="Detalles, origen o presentación"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                  />
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="space-y-1">
                    <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Precio ARS</span>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      required
                      value={newProdPrice}
                      onChange={(e) => setNewProdPrice(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm font-mono tabular-nums outline-none focus:border-[#5B3DF5]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Stock</span>
                    <input
                      type="number"
                      min={0}
                      required
                      value={newProdStock}
                      onChange={(e) => setNewProdStock(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm font-mono tabular-nums outline-none focus:border-[#5B3DF5]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                      Talles / variantes (opcional)
                    </span>
                    <input
                      type="text"
                      value={newProdSizes}
                      onChange={(e) => setNewProdSizes(e.target.value)}
                      placeholder="Ej. S, M, L"
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                    />
                  </label>
                </div>
                <div className="space-y-2.5 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                      Fotos del producto ({newProdImages.length}/{MAX_PRODUCT_PHOTOS}) · La primera es la portada
                    </span>
                    {newProdImages.length < MAX_PRODUCT_PHOTOS && (
                      <label className="min-h-[36px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-xs font-semibold text-[#45415E] dark:text-[#CFCBE0] inline-flex items-center gap-1.5 cursor-pointer">
                        <ImagePlus className="w-4 h-4 text-[#5B3DF5]" aria-hidden="true" />
                        {isCompressingPhotos
                          ? 'Optimizando fotos...'
                          : newProdImages.length > 0
                            ? 'Agregar más fotos'
                            : 'Cargar una o varias fotos'}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleProductPhotoChange}
                          className="sr-only"
                        />
                      </label>
                    )}
                  </div>

                  {newProdImages.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {newProdImages.map((src, idx) => (
                        <div
                          key={`${idx}-${src.slice(-16)}`}
                          className={`relative aspect-square rounded-xl overflow-hidden border ${
                            idx === 0
                              ? 'border-[#5B3DF5] ring-2 ring-[#5B3DF5]/30'
                              : 'border-[#E2DFEE] dark:border-[#2C2842]'
                          }`}
                        >
                          <img
                            src={src}
                            alt={`Foto ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setNewProdImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Quitar foto ${idx + 1}`}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          {idx === 0 ? (
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-[#5B3DF5] text-white text-[10px] font-semibold">
                              Portada
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                setNewProdImages((prev) => {
                                  const next = [...prev];
                                  const [picked] = next.splice(idx, 1);
                                  return [picked, ...next];
                                })
                              }
                              className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-medium cursor-pointer"
                            >
                              Portada
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAddProduct(false)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-[#F2F1F8] dark:bg-[#1F1D2E] text-xs font-semibold cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={isCompressingPhotos}
                      className="min-h-[38px] px-4 rounded-xl tous-btn-pink text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      Guardar producto
                    </button>
                  </div>
                </div>
              </form>
            )}

            {showBulkModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
                <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto tous-scroll rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] p-5 sm:p-6 shadow-2xl space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#141320] dark:text-white inline-flex items-center gap-2">
                        <FileSpreadsheet className="w-5 h-5 text-[#5B3DF5] dark:text-[#C4B5FD]" aria-hidden="true" />
                        Carga masiva de productos
                      </h3>
                      <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] mt-0.5">
                        Subí un archivo CSV o pegá filas directo desde Excel o Google Sheets. Columnas:{' '}
                        <span className="font-mono">Nombre, Descripción, Precio, Stock, Categoría, Talles</span>.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBulkModal(false)}
                      aria-label="Cerrar carga masiva"
                      className="p-1.5 rounded-lg text-[#6B6782] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="min-h-[40px] px-3.5 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      Elegir archivo CSV
                      <input
                        type="file"
                        accept=".csv,.tsv,.txt,text/csv"
                        onChange={handleUploadCsv}
                        className="sr-only"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#F2F1F8] dark:bg-[#1F1D2E] text-xs font-semibold text-[#3B3752] dark:text-[#D5D1E6] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      Descargar plantilla CSV
                    </button>
                    {bulkFileName && (
                      <span className="text-xs text-[#5B3DF5] dark:text-[#C4B5FD] font-medium">
                        Archivo: {bulkFileName}
                      </span>
                    )}
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#45415E] dark:text-[#CFCBE0]">
                      O pegá tus filas acá (se detectan comas, punto y coma o tabuladores):
                    </span>
                    <textarea
                      rows={5}
                      value={bulkText}
                      onChange={(e) => {
                        setBulkText(e.target.value);
                        if (bulkFileName) setBulkFileName('');
                      }}
                      placeholder={'Buzo Oversize, Algodón peinado, 38900, 12, Indumentaria, S|M|L\nCafé Colombia 250g, Tueste medio, 16500, 25, Café,'}
                      className="w-full p-3 rounded-xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#E2DFEE] dark:border-[#2B2742] text-xs font-mono leading-relaxed outline-none focus:border-[#5B3DF5]"
                    />
                  </label>

                  {bulkText.trim() && (
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#141320] dark:text-white">
                          Vista previa: {bulkPreview.rows.length} producto(s) listos
                        </span>
                        <span className="text-[#6B6782] dark:text-[#9D98B5]">
                          Separador detectado: {bulkPreview.delimiterLabel}
                        </span>
                      </div>

                      {bulkPreview.rows.length > 0 && (
                        <div className="max-h-48 overflow-auto rounded-xl border border-[#ECEAF4] dark:border-[#262338]">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-[#F4F3FA] dark:bg-[#1C1A2A] text-[#5A5670] dark:text-[#B4AFCB] sticky top-0">
                              <tr>
                                <th className="py-2 px-3 font-semibold">Nombre</th>
                                <th className="py-2 px-3 font-semibold">Categoría</th>
                                <th className="py-2 px-3 font-semibold text-right">Precio</th>
                                <th className="py-2 px-3 font-semibold text-right">Stock</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#F0EEF7] dark:divide-[#211E32]">
                              {bulkPreview.rows.slice(0, 25).map((r, idx) => (
                                <tr key={`${r.name}-${idx}`}>
                                  <td className="py-2 px-3 font-medium text-[#141320] dark:text-white">
                                    {r.name}
                                    {r.sizes?.length ? (
                                      <span className="text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
                                        {' '}({r.sizes.join('/')})
                                      </span>
                                    ) : null}
                                  </td>
                                  <td className="py-2 px-3 text-[#6B6782] dark:text-[#9D98B5]">
                                    {r.category}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums">
                                    {formatARS(r.price)}
                                  </td>
                                  <td className="py-2 px-3 text-right font-mono tabular-nums">
                                    {r.stock}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {bulkPreview.skipped.length > 0 && (
                        <div className="p-3 rounded-xl bg-[#FFF7ED] dark:bg-[#2A1D12] border border-[#FED7AA] dark:border-[#5B3A1E] text-xs text-[#9A3412] dark:text-[#FDBA74] space-y-1">
                          <p className="font-semibold">
                            Se omitieron {bulkPreview.skipped.length} fila(s):
                          </p>
                          {bulkPreview.skipped.slice(0, 3).map((err) => (
                            <p key={err.line}>
                              Línea {err.line}: {err.reason}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F0EEF7] dark:border-[#211E32]">
                    <button
                      type="button"
                      onClick={() => setShowBulkModal(false)}
                      className="min-h-[40px] px-4 rounded-xl bg-[#F2F1F8] dark:bg-[#1F1D2E] text-xs font-semibold cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={bulkPreview.rows.length === 0}
                      onClick={handleConfirmBulkImport}
                      className="min-h-[40px] px-4 rounded-xl tous-btn-pink text-xs font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      Importar {bulkPreview.rows.length > 0 ? `${bulkPreview.rows.length} producto(s)` : 'productos'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {csvFeedback && (
              <div className="p-3 rounded-xl bg-[#EDE9FE] dark:bg-[#231D42] text-xs text-[#4C32C2] dark:text-[#D0C4FF] flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 shrink-0" />
                {csvFeedback}
              </div>
            )}

            <div className="divide-y divide-[#F0EEF7] dark:divide-[#211E32]">
              {myBusiness.products.map((p) => {
                const productGallery =
                  p.images && p.images.length > 0 ? p.images : p.image ? [p.image] : [];
                return (
                  <div
                    key={p.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {productGallery.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setEditingGalleryProductId(p.id)}
                          className="relative w-12 h-12 rounded-xl overflow-hidden border border-[#E2DFEE] dark:border-[#2C2842] shrink-0 cursor-pointer"
                          title="Administrar fotos"
                        >
                          <img
                            src={productGallery[0]}
                            alt={p.name}
                            className="w-full h-full object-cover"
                          />
                          {productGallery.length > 1 && (
                            <span className="absolute bottom-0.5 right-0.5 px-1 rounded bg-black/70 text-[10px] font-semibold text-white tabular-nums">
                              {productGallery.length}
                            </span>
                          )}
                        </button>
                      ) : null}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <p className="text-sm font-semibold text-[#141320] dark:text-white">
                            {p.name}
                          </p>
                          {p.featured && (
                            <span className="text-[11px] font-semibold text-[#D91A5B] dark:text-[#FB7185]">
                              · Publicidad{p.featuredDays ? ` (${p.featuredDays}d)` : ''}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                          {p.category} · Stock {p.stock}
                          {p.sizes?.length ? ` · Talles: ${p.sizes.join(', ')}` : ''}
                          {productGallery.length > 0
                            ? ` · ${productGallery.length} foto${productGallery.length === 1 ? '' : 's'}`
                            : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingGalleryProductId(p.id)}
                        className="min-h-[38px] px-3 rounded-xl bg-[#F4F3FA] dark:bg-[#1E1C2E] text-xs font-semibold text-[#45415E] dark:text-[#CFCBE0] hover:bg-[#ECEAF7] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <ImagePlus className="w-3.5 h-3.5 text-[#5B3DF5] dark:text-[#C4B5FD]" aria-hidden="true" />
                        Fotos{productGallery.length > 0 ? ` (${productGallery.length})` : ''}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenPromote({
                            scope: 'producto',
                            businessId: myBusiness.id,
                            itemId: p.id,
                            label: p.name,
                          })
                        }
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                          p.featured
                            ? 'bg-[#FCE7F3] dark:bg-[#3A1628] text-[#BE144C] dark:text-[#F9A8D4]'
                            : 'bg-[#F4F3FA] dark:bg-[#1E1C2E] text-[#45415E] dark:text-[#CFCBE0] hover:bg-[#ECEAF7]'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        {p.featured ? 'Destacado' : 'Destacar'}
                      </button>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">ARS</span>
                        <input
                          type="number"
                          min={0}
                          step={100}
                          value={p.price}
                          onChange={(e) =>
                            onUpdateProductPrice(myBusiness.id, p.id, Number(e.target.value) || 0)
                          }
                          className="w-28 min-h-[38px] px-3 rounded-xl bg-[#F4F3FA] dark:bg-[#1C1A2A] border border-[#E2DFEE] dark:border-[#2C2842] text-sm font-mono text-right tabular-nums outline-none focus:border-[#5B3DF5]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {editingGalleryProduct && (() => {
              const currentImages =
                editingGalleryProduct.images && editingGalleryProduct.images.length > 0
                  ? editingGalleryProduct.images
                  : editingGalleryProduct.image
                    ? [editingGalleryProduct.image]
                    : [];
              return (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
                  <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] p-5 shadow-2xl space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-bold text-[#141320] dark:text-white">
                          Fotos de {editingGalleryProduct.name}
                        </h3>
                        <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] mt-0.5">
                          Cargá hasta {MAX_PRODUCT_PHOTOS} fotos. Podés elegir cuál va como portada.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditingGalleryProductId(null)}
                        aria-label="Cerrar fotos"
                        className="p-1.5 rounded-lg text-[#6B6782] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {currentImages.length > 0 ? (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                        {currentImages.map((src, idx) => (
                          <div
                            key={`${idx}-${src.slice(-16)}`}
                            className={`relative aspect-square rounded-xl overflow-hidden border ${
                              idx === 0
                                ? 'border-[#5B3DF5] ring-2 ring-[#5B3DF5]/30'
                                : 'border-[#E2DFEE] dark:border-[#2C2842]'
                            }`}
                          >
                            <img src={src} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateProductImages(
                                  myBusiness.id,
                                  editingGalleryProduct.id,
                                  currentImages.filter((_, i) => i !== idx),
                                )
                              }
                              aria-label={`Quitar foto ${idx + 1}`}
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                            {idx === 0 ? (
                              <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-[#5B3DF5] text-white text-[10px] font-semibold">
                                Portada
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  const next = [...currentImages];
                                  const [picked] = next.splice(idx, 1);
                                  onUpdateProductImages(myBusiness.id, editingGalleryProduct.id, [
                                    picked,
                                    ...next,
                                  ]);
                                }}
                                className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-black/65 text-white text-[10px] font-medium cursor-pointer"
                              >
                                Portada
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-6 rounded-xl bg-[#FAF9FD] dark:bg-[#191726] border border-dashed border-[#D6D2E6] dark:border-[#322E4A] text-center text-xs text-[#6B6782] dark:text-[#9D98B5]">
                        Este producto todavía no tiene fotos cargadas.
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0EEF7] dark:border-[#211E32]">
                      {currentImages.length < MAX_PRODUCT_PHOTOS ? (
                        <label className="min-h-[40px] px-3.5 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                          <ImagePlus className="w-4 h-4" aria-hidden="true" />
                          {isCompressingPhotos ? 'Optimizando...' : 'Agregar fotos'}
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={(e) =>
                              handleExistingProductPhotosAdd(
                                editingGalleryProduct.id,
                                currentImages,
                                e,
                              )
                            }
                            className="sr-only"
                          />
                        </label>
                      ) : (
                        <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                          Máximo alcanzado ({MAX_PRODUCT_PHOTOS} fotos).
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditingGalleryProductId(null)}
                        className="min-h-[40px] px-4 rounded-xl bg-[#F2F1F8] dark:bg-[#1F1D2E] text-xs font-semibold cursor-pointer"
                      >
                        Listo
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>

          {/* Services offered list */}
          <section className="p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-base text-[#141320] dark:text-white">
                  Servicios ofrecidos
                </h3>
                <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                  Ejemplos de experiencias, talleres o trabajos a pedido. Podés destacar cada uno o todos juntos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddService((v) => !v)}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#F2EFFD] dark:bg-[#251E44] text-[#5B3DF5] dark:text-[#C4B5FD] text-xs font-semibold inline-flex items-center gap-1.5 self-start cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Agregar servicio
              </button>
            </div>

            {showAddService && (
              <form
                onSubmit={handleAddServiceSubmit}
                className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#E2DFEE] dark:border-[#2B2742] space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Nombre del servicio</span>
                    <input
                      type="text"
                      required
                      value={newSrvName}
                      onChange={(e) => setNewSrvName(e.target.value)}
                      placeholder="Ej. Degustación privada"
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Descripción breve</span>
                    <input
                      type="text"
                      value={newSrvDesc}
                      onChange={(e) => setNewSrvDesc(e.target.value)}
                      placeholder="Qué incluye el servicio"
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <label className="space-y-1">
                    <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Precio ARS</span>
                    <input
                      type="number"
                      min={0}
                      value={newSrvPrice}
                      onChange={(e) => setNewSrvPrice(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm font-mono tabular-nums outline-none focus:border-[#5B3DF5]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Duración (min)</span>
                    <input
                      type="number"
                      min={15}
                      value={newSrvDuration}
                      onChange={(e) => setNewSrvDuration(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm font-mono tabular-nums outline-none focus:border-[#5B3DF5]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Seña ARS</span>
                    <input
                      type="number"
                      min={0}
                      value={newSrvDeposit}
                      onChange={(e) => setNewSrvDeposit(e.target.value)}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm font-mono tabular-nums outline-none focus:border-[#5B3DF5]"
                    />
                  </label>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddService(false)}
                    className="min-h-[38px] px-3.5 rounded-xl bg-[#F2F1F8] dark:bg-[#1F1D2E] text-xs font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-[38px] px-4 rounded-xl tous-btn-pink text-xs font-semibold cursor-pointer"
                  >
                    Guardar servicio
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-[#F0EEF7] dark:divide-[#211E32]">
              {myBusiness.services.map((s) => (
                <div
                  key={s.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <p className="text-sm font-semibold text-[#141320] dark:text-white">
                        {s.name}
                      </p>
                      {s.featured && (
                        <span className="text-[11px] font-semibold text-[#D91A5B] dark:text-[#FB7185]">
                          · Publicidad{s.featuredDays ? ` (${s.featuredDays}d)` : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                      {s.description}
                    </p>
                    <p className="text-[11px] text-[#7D7894] dark:text-[#8E89A8] tabular-nums">
                      {s.category} · {s.durationMin} min · Seña {formatARS(s.depositAmount)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPromote({
                          scope: 'servicio',
                          businessId: myBusiness.id,
                          itemId: s.id,
                          label: s.name,
                        })
                      }
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                        s.featured
                          ? 'bg-[#FCE7F3] dark:bg-[#3A1628] text-[#BE144C] dark:text-[#F9A8D4]'
                          : 'bg-[#F4F3FA] dark:bg-[#1E1C2E] text-[#45415E] dark:text-[#CFCBE0] hover:bg-[#ECEAF7]'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      {s.featured ? 'Destacado' : 'Destacar'}
                    </button>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">ARS</span>
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={s.price}
                        onChange={(e) =>
                          onUpdateServicePrice(myBusiness.id, s.id, Number(e.target.value) || 0)
                        }
                        className="w-28 min-h-[38px] px-3 rounded-xl bg-[#F4F3FA] dark:bg-[#1C1A2A] border border-[#E2DFEE] dark:border-[#2C2842] text-sm font-mono text-right tabular-nums outline-none focus:border-[#5B3DF5]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Respuestas automáticas */}
      {panelTab === 'respuestas' && (
        <section className="p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-display font-bold text-base text-[#141320] dark:text-white inline-flex items-center gap-2">
                <Bot className="w-5 h-5 text-[#5B3DF5] dark:text-[#C4B5FD]" aria-hidden="true" />
                Respuestas automáticas para no perder ventas ni servicios
              </h3>
              <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] leading-relaxed">
                Cada respuesta se identifica como automática y siempre ofrece la opción <strong>Hablar con una persona</strong>.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onUpdateAutoReply({ enabled: !autoReplyConfig.enabled })}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                  autoReplyConfig.enabled
                    ? 'bg-[#5B3DF5] text-white'
                    : 'bg-[#F2F1F8] dark:bg-[#1F1D2E] text-[#5A5670] dark:text-[#B4AFCB]'
                }`}
              >
                {autoReplyConfig.enabled ? 'Activadas' : 'Desactivadas'}
              </button>
              <button
                type="button"
                onClick={onTestAutoReplyInChat}
                className="min-h-[40px] px-3.5 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                Probar en chat
              </button>
            </div>
          </div>

          {/* Privacy mode selector */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onUpdateAutoReply({ mode: 'device' })}
              className={`p-4 rounded-2xl border text-left space-y-1 cursor-pointer transition-colors ${
                autoReplyConfig.mode === 'device'
                  ? 'bg-[#F2EFFD] dark:bg-[#231D40] border-[#5B3DF5]'
                  : 'bg-[#FAF9FD] dark:bg-[#191726] border-[#ECEAF4] dark:border-[#262338]'
              }`}
            >
              <p className="text-sm font-semibold text-[#141320] dark:text-white inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#5B3DF5] dark:text-[#C4B5FD]" />
                En el dispositivo del comercio
              </p>
              <p className="text-xs text-[#5A5670] dark:text-[#B4AFCB]">
                Recomendado: conserva el cifrado de extremo a extremo.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onUpdateAutoReply({ mode: 'server' })}
              className={`p-4 rounded-2xl border text-left space-y-1 cursor-pointer transition-colors ${
                autoReplyConfig.mode === 'server'
                  ? 'bg-[#FFF7ED] dark:bg-[#2D1F12] border-[#EA580C]'
                  : 'bg-[#FAF9FD] dark:bg-[#191726] border-[#ECEAF4] dark:border-[#262338]'
              }`}
            >
              <p className="text-sm font-semibold text-[#141320] dark:text-white inline-flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-[#EA580C] dark:text-[#FDBA74]" />
                En el servidor (24/7 sin señal)
              </p>
              <p className="text-xs text-[#5A5670] dark:text-[#B4AFCB]">
                Responde aunque el celular esté apagado. Avisa en el chat que no es E2EE.
              </p>
            </button>
          </div>

          {/* Topics covered */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-[#45415E] dark:text-[#CFCBE0]">
              ¿Qué consultas responde automáticamente?
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {(
                [
                  { key: 'respondProducts', label: 'Productos y stock' },
                  { key: 'respondServices', label: 'Servicios y presupuestos' },
                  { key: 'respondPrices', label: 'Precios en pesos' },
                  { key: 'respondBookings', label: 'Turnos libres' },
                  { key: 'respondPayment', label: 'Alias, CVU y seña' },
                  { key: 'afterHoursActive', label: 'Aviso fuera de horario' },
                ] as const
              ).map(({ key, label }) => (
                <label
                  key={key}
                  className="p-3 rounded-xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] flex items-center gap-2.5 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(autoReplyConfig[key])}
                    onChange={(e) => onUpdateAutoReply({ [key]: e.target.checked })}
                    className="accent-[#5B3DF5] w-4 h-4"
                  />
                  <span className="font-medium text-[#141320] dark:text-white">{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Message templates */}
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#45415E] dark:text-[#CFCBE0]">
                Saludo automático inicial
              </span>
              <textarea
                rows={2}
                value={autoReplyConfig.greeting}
                onChange={(e) => onUpdateAutoReply({ greeting: e.target.value })}
                className="w-full p-3 rounded-xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#E2DFEE] dark:border-[#2B2742] text-sm outline-none focus:border-[#5B3DF5]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#45415E] dark:text-[#CFCBE0]">
                Respuesta fuera de horario (para retener la venta)
              </span>
              <textarea
                rows={2}
                value={autoReplyConfig.afterHoursMessage}
                onChange={(e) => onUpdateAutoReply({ afterHoursMessage: e.target.value })}
                className="w-full p-3 rounded-xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#E2DFEE] dark:border-[#2B2742] text-sm outline-none focus:border-[#5B3DF5]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#45415E] dark:text-[#CFCBE0]">
                Respuesta cuando el cliente escribe algo distinto
              </span>
              <textarea
                rows={2}
                value={autoReplyConfig.fallbackMessage}
                onChange={(e) => onUpdateAutoReply({ fallbackMessage: e.target.value })}
                className="w-full p-3 rounded-xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#E2DFEE] dark:border-[#2B2742] text-sm outline-none focus:border-[#5B3DF5]"
              />
            </label>
          </div>
        </section>
      )}

      {/* Cobros alias / QR */}
      {panelTab === 'cobros' && (
        <section className="p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] space-y-5">
          <div className="space-y-1">
            <h3 className="font-display font-bold text-base text-[#141320] dark:text-white">
              Medios de cobro del negocio
            </h3>
            <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
              Cambiar un alias o QR exige volver a autenticarse y genera un aviso de seguridad automático.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myBusiness.paymentMethods.map((pm) => (
              <div
                key={pm.id}
                className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] space-y-1.5 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-[#141320] dark:text-white">
                    {pm.entity}
                  </span>
                  <span className="text-xs text-[#6B6782] dark:text-[#9D98B5] tabular-nums">
                    Seña {formatARS(pm.depositAmount)}
                  </span>
                </div>
                <p className="text-xs text-[#5A5670] dark:text-[#B4AFCB]">Titular: {pm.holder}</p>
                <p className="font-mono text-xs text-[#141320] dark:text-white">Alias: {pm.alias}</p>
                <p className="font-mono text-[11px] text-[#6B6782] dark:text-[#9D98B5] tabular-nums">
                  {pm.cvuOrCbu}
                </p>
                <p className="text-[11px] text-[#7D7894]">
                  {pm.qrLabel} · actualizado {pm.updatedAt}
                </p>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl border border-[#E2DFEE] dark:border-[#2B2742] space-y-3">
            <h4 className="font-display font-bold text-sm text-[#141320] dark:text-white">
              Modificar alias o QR principal
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Nuevo alias</span>
                <input
                  type="text"
                  value={pendingAlias}
                  onChange={(e) => setPendingAlias(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F5FB] dark:bg-[#1C1A2A] border border-[#E2DFEE] dark:border-[#2C2842] font-mono text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">Etiqueta de QR</span>
                <input
                  type="text"
                  value={pendingQrLabel}
                  onChange={(e) => setPendingQrLabel(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F5FB] dark:bg-[#1C1A2A] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={() => setShowReauthModal(true)}
              className="min-h-[42px] px-4 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              Re-autenticar y guardar cambio
            </button>
          </div>

          {securityNotices.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-[#5A5670] dark:text-[#B4AFCB]">
                Avisos recientes de seguridad
              </h4>
              {securityNotices.map((notice) => (
                <div
                  key={notice.id}
                  className="p-3 rounded-xl bg-[#FFF7ED] dark:bg-[#2A1D12] border border-[#FED7AA] dark:border-[#5B3A1E] flex items-start gap-2.5 text-xs text-[#9A3412] dark:text-[#FDBA74]"
                >
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">
                      {notice.title} · <span className="font-normal">{notice.timestamp}</span>
                    </p>
                    <p>{notice.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Planes y destacados */}
      {panelTab === 'planes' && (
        <section className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`p-5 rounded-2xl flex flex-col justify-between gap-4 border ${
                  plan.highlight
                    ? 'bg-white dark:bg-[#19162D] border-[#5B3DF5] dark:border-[#7C5DFA]'
                    : 'bg-white dark:bg-[#141320] border-[#E6E4F0] dark:border-[#262338]'
                }`}
              >
                <div className="space-y-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#141320] dark:text-white">
                      {plan.name}
                    </h3>
                    <p className="font-display text-2xl font-bold text-[#141320] dark:text-white tabular-nums mt-1">
                      {plan.priceLabel}
                    </p>
                  </div>
                  <ul className="space-y-2 text-xs text-[#4F4B66] dark:text-[#CFCBE0]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="w-4 h-4 text-[#5B3DF5] dark:text-[#C4B5FD] shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onRequestPlan(plan.name)}
                  className={`w-full min-h-[42px] rounded-xl text-xs font-semibold cursor-pointer ${
                    plan.highlight
                      ? 'tous-btn-pink'
                      : 'bg-[#F2F1F8] dark:bg-[#1F1D2E] text-[#141320] dark:text-white hover:bg-[#E7E4F3]'
                  }`}
                >
                  {plan.monthlyPrice === 0 ? 'Plan actual' : `Solicitar ${plan.name}`}
                </button>
              </div>
            ))}
          </div>

          {/* Destacados calculator + exact table */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-base text-[#141320] dark:text-white inline-flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#D91A5B]" aria-hidden="true" />
                  Destacar un producto (precios por día)
                </h3>
                <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                  Valores configurables desde el servidor. Se activan cuando un administrador verifica el pago.
                </p>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-[#ECEAF5] dark:bg-[#1A1826] self-start">
                <button
                  type="button"
                  onClick={() => setCalcHasPlan(false)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                    !calcHasPlan
                      ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
                      : 'text-[#5A5670] dark:text-[#A6A1BF]'
                  }`}
                >
                  Sin plan
                </button>
                <button
                  type="button"
                  onClick={() => setCalcHasPlan(true)}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                    calcHasPlan
                      ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
                      : 'text-[#5A5670] dark:text-[#A6A1BF]'
                  }`}
                >
                  Pro o Negocio
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#ECEAF4] dark:border-[#242136] text-xs text-[#6B6782] dark:text-[#9D98B5]">
                    <th className="py-2 pr-4 font-medium">Días</th>
                    <th className="py-2 px-4 font-medium text-right">Sin plan / día</th>
                    <th className="py-2 px-4 font-medium text-right">Pro o Negocio / día</th>
                    <th className="py-2 pl-4 font-medium text-right">Seleccionar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EEF7] dark:divide-[#201E30] tabular-nums">
                  {FEATURED_PRICING.map((tier) => (
                    <tr key={tier.days}>
                      <td className="py-2.5 pr-4 font-semibold text-[#141320] dark:text-white">
                        {tier.days} {tier.days === 1 ? 'día' : 'días'}
                      </td>
                      <td className="py-2.5 px-4 text-right text-[#5A5670] dark:text-[#B4AFCB]">
                        {formatARS(tier.noPlanPerDay)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold text-[#5B3DF5] dark:text-[#C4B5FD]">
                        {formatARS(tier.proOrNegocioPerDay)}
                      </td>
                      <td className="py-2.5 pl-4 text-right">
                        <button
                          type="button"
                          onClick={() => setCalcDays(tier.days)}
                          className={`min-h-[32px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                            calcDays === tier.days
                              ? 'bg-[#5B3DF5] text-white'
                              : 'bg-[#F2F1F8] dark:bg-[#1E1C2E] text-[#45415E] dark:text-[#CFCBE0]'
                          }`}
                        >
                          Calcular
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-[#4F4B66] dark:text-[#CFCBE0] tabular-nums">
                Estimación: <strong>{calcDays} {calcDays === 1 ? 'día' : 'días'}</strong> ×{' '}
                {formatARS(calcPerDay)}/día ({calcHasPlan ? 'Pro / Negocio' : 'Sin plan'})
              </div>
              <div className="flex items-center gap-3">
                <span className="font-display text-lg font-bold text-[#141320] dark:text-white tabular-nums">
                  {formatARS(calcTotal)}
                </span>
                <button
                  type="button"
                  onClick={() => onRequestPlan(`Destacado ${calcDays} días`)}
                  className="min-h-[40px] px-4 rounded-xl tous-btn-pink text-xs font-semibold cursor-pointer"
                >
                  Solicitar destacado
                </button>
              </div>
            </div>

            <p className="text-[11px] text-[#7D7894] dark:text-[#8E89A8]">
              Nota para publicación: revisá las reglas de Google Play y App Store sobre suscripciones y promociones digitales antes de publicar.
            </p>
          </div>
        </section>
      )}

      {/* Verificación de comercios */}
      {panelTab === 'verificacion' && (
        <section className="p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] space-y-4">
          <div className="flex items-start gap-3">
            <BadgeCheck className="w-6 h-6 text-[#5B3DF5] dark:text-[#C4B5FD] shrink-0" />
            <div>
              <h3 className="font-display font-bold text-base text-[#141320] dark:text-white">
                Verificación de comercio (Ley 25.326)
              </h3>
              <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] leading-relaxed">
                Los archivos se guardan cifrados con acceso restringido, registro de auditoría y plazo de borrado definido. Siempre hay revisión humana antes de mostrar “Verificado”.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { title: 'DNI frente y dorso', desc: 'Imagen legible sin reflejos, cifrada al subir' },
              { title: 'Selfie con DNI', desc: 'Prueba de identidad del titular responsable' },
              { title: 'CUIT y constancia ARCA', desc: 'Opcional si el rubro o facturación lo requiere' },
              { title: 'Consentimiento expreso', desc: 'Aceptación informada según Ley 25.326' },
            ].map((item) => (
              <div
                key={item.title}
                className="p-3.5 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338]"
              >
                <p className="font-semibold text-[#141320] dark:text-white">{item.title}</p>
                <p className="text-[#6B6782] dark:text-[#9D98B5] mt-0.5">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-[#5A5670] dark:text-[#B4AFCB]">
              {verificationSent
                ? 'Estado: En revisión humana'
                : 'Estado: Documentación lista para enviar'}
            </span>
            <button
              type="button"
              onClick={onSubmitVerification}
              disabled={verificationSent}
              className="min-h-[42px] px-4 rounded-xl tous-btn-pink text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {verificationSent ? 'Enviado para revisión' : 'Enviar solicitud de verificación'}
            </button>
          </div>
        </section>
      )}

      {/* Plan, arquitectura y modelo de datos */}
      {panelTab === 'arquitectura' && (
        <section className="p-5 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] space-y-5">
          <div>
            <h3 className="font-display font-bold text-base text-[#141320] dark:text-white">
              Arquitectura modular y modelo de datos propuesto
            </h3>
            <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
              Resumen técnico de referencia para avanzar por etapas en Flutter, NestJS y PostgreSQL + PostGIS.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] space-y-2">
              <h4 className="font-display font-bold text-sm text-[#141320] dark:text-white">
                Módulos del monolito modular
              </h4>
              <p className="text-[#4F4B66] dark:text-[#CFCBE0] leading-relaxed">
                usuarios · chat · comercios · catálogo · pedidos · turnos · cobros · planes · verificación · administración.
              </p>
              <p className="text-[#6B6782] dark:text-[#9D98B5]">
                Infraestructura: WebSockets + Redis (cola e idempotencia sin duplicados), S3/R2 cifrado, FCM y PostGIS para búsqueda por cercanía.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] space-y-2">
              <h4 className="font-display font-bold text-sm text-[#141320] dark:text-white">
                Entidades principales (PostgreSQL)
              </h4>
              <p className="font-mono text-[11px] text-[#45415E] dark:text-[#D0CBE6] leading-relaxed">
                users · passkeys · conversations · messages_ciphertext · businesses · branches(geography) · products · payment_methods · orders · booking_slots(unique) · reviews(verified_fk) · plans · verification_docs · audit_logs
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-display font-bold text-sm text-[#141320] dark:text-white">
              Etapas de implementación
            </h4>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#4F4B66] dark:text-[#CFCBE0]">
              {[
                '1. Registro, cuentas y chat cifrado E2EE',
                '2. Comercios, catálogo y búsqueda sin tildes',
                '3. Carrito multi-comercio, pedidos, turnos y actividad',
                '4. Cobros por alias/QR y respuestas automáticas',
                '5. Planes, destacados, sucursales y verificación',
                '6. Auditoría de seguridad, piloto (10 comercios) y publicación',
              ].map((step) => (
                <li
                  key={step}
                  className="px-3.5 py-2.5 rounded-xl bg-[#F4F3FA] dark:bg-[#1B1929]"
                >
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Re-auth modal when changing alias or QR */}
      {showReauthModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Re-autenticación requerida"
          onClick={() => setShowReauthModal(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-[#141320] rounded-3xl p-6 space-y-4 border border-[#E6E4F0] dark:border-[#2A263D] animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl tous-gradient flex items-center justify-center text-white">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-lg font-bold text-[#141320] dark:text-white">
                Confirmá tu identidad
              </h3>
              <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] leading-relaxed">
                Para cambiar el alias o QR a <span className="font-mono text-[#141320] dark:text-white">{pendingAlias}</span>, validá con tu passkey. Se enviará un aviso de seguridad automático.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowReauthModal(false)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#F2F1F8] dark:bg-[#1F1D2E] text-xs font-semibold text-[#45415E] dark:text-[#CFCBE0] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmReauth}
                className="flex-1 min-h-[44px] rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Fingerprint className="w-4 h-4" />
                Validar y guardar
              </button>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
