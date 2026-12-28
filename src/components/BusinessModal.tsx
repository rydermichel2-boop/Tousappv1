import { useState } from 'react';
import {
  BadgeCheck,
  Bell,
  CalendarClock,
  Check,
  Clock,
  Copy,
  Flag,
  Heart,
  Link2,
  MapPin,
  MessageCircle,
  QrCode,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  X,
} from 'lucide-react';
import { BookingSlot, Business, FeaturedTarget, Product, ServiceItem } from '../types';
import { formatARS } from '../data/mockData';
import { QrCodeSvg, SafeImage } from './QrCodeSvg';

const REVIEW_TOPICS = ['Puntualidad', 'Prolijidad', 'Calidad', 'Precio claro'];

interface BusinessModalProps {
  business: Business;
  isFavorite: boolean;
  canReview: boolean;
  onClose: () => void;
  onToggleFavorite: () => void;
  onAddToCart: (business: Business, product: Product, size?: string) => void;
  onBookSlot: (business: Business, slot: BookingSlot) => void;
  onJoinWaitlist: (business: Business, slot: BookingSlot) => void;
  onSubmitReview: (businessId: string, rating: number, comment: string, attributes: string[]) => void;
  onOpenChat: (business: Business) => void;
  onOpenPayment: (businessId: string) => void;
  onReport: (businessName: string) => void;
  onOpenPromote: (target: FeaturedTarget) => void;
  onConsultService: (business: Business, service: ServiceItem) => void;
}

export function BusinessModal({
  business,
  isFavorite,
  canReview,
  onClose,
  onToggleFavorite,
  onAddToCart,
  onBookSlot,
  onJoinWaitlist,
  onSubmitReview,
  onOpenChat,
  onOpenPayment,
  onReport,
  onOpenPromote,
  onConsultService,
}: BusinessModalProps) {
  const [section, setSection] = useState<
    'catalogo' | 'servicios' | 'turnos' | 'sucursales' | 'resenas'
  >('catalogo');
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [activePhotoIndex, setActivePhotoIndex] = useState<Record<string, number>>({});
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewAttributes, setReviewAttributes] = useState<string[]>(['Puntualidad']);
  const [showShareLink, setShowShareLink] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [beforeMode, setBeforeMode] = useState<'despues' | 'antes'>('despues');

  const businessUrl = `tousapp.com.ar/${business.slug}`;

  const copyBusinessLink = () => {
    navigator.clipboard?.writeText(`https://${businessUrl}`).catch(() => {});
    setCopiedSlug(true);
    setTimeout(() => setCopiedSlug(false), 1600);
  };

  const toggleTopic = (topic: string) => {
    setReviewAttributes((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic],
    );
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canReview || !reviewComment.trim()) return;
    onSubmitReview(business.id, reviewRating, reviewComment.trim(), reviewAttributes);
    setReviewComment('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Ficha de ${business.name}`}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[92vh] bg-white dark:bg-[#141320] rounded-t-3xl sm:rounded-3xl overflow-hidden flex flex-col animate-sheet-up border border-transparent dark:border-[#2A263D]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle on mobile */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center bg-white dark:bg-[#141320]">
          <div className="w-10 h-1.5 rounded-full bg-[#D7D4E5] dark:bg-[#322E4A]" />
        </div>

        {/* Cover */}
        <div className="relative h-44 sm:h-52 shrink-0">
          <SafeImage
            src={business.coverImage}
            alt={business.name}
            fallbackTitle={business.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />

          <div className="absolute top-3 right-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowShareLink((v) => !v)}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-black/45 backdrop-blur-md text-white hover:bg-black/65 flex items-center justify-center cursor-pointer"
              aria-label="Compartir link y QR propio"
              title="Link y QR del comercio"
            >
              <Link2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleFavorite}
              className={`min-h-[40px] min-w-[40px] rounded-xl backdrop-blur-md flex items-center justify-center cursor-pointer transition-colors ${
                isFavorite
                  ? 'bg-[#D91A5B] text-white'
                  : 'bg-black/45 text-white hover:bg-black/65'
              }`}
              aria-label={isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-black/45 backdrop-blur-md text-white hover:bg-black/65 flex items-center justify-center cursor-pointer"
              aria-label="Cerrar ficha"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="absolute bottom-3.5 left-5 right-5 text-white">
            {business.featured && (
              <p className="text-[11px] font-medium text-white/85 mb-0.5">
                Destacado · Publicidad
                {business.featuredDays ? ` · ${business.featuredDays} días` : ''}
              </p>
            )}
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                {business.name}
              </h2>
              {business.verified && (
                <BadgeCheck
                  className="w-5 h-5 text-[#C4B5FD] shrink-0"
                  aria-label="Comercio verificado"
                />
              )}
            </div>
            <p className="text-xs text-white/85 mt-0.5 flex flex-wrap items-center gap-x-2">
              <span>{business.rubro}</span>
              <span aria-hidden="true">·</span>
              <span>
                {business.neighborhood}, {business.city}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-[#FBBF24] text-[#FBBF24]" aria-hidden="true" />
                {business.rating.toFixed(1)} ({business.reviewCount})
              </span>
            </p>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto tous-scroll p-5 space-y-5">
          {/* Verifiable trust metrics strip */}
          <div className="grid grid-cols-3 gap-3 p-3.5 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] text-center">
            <div>
              <span className="block text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
                Respuesta prom.
              </span>
              <span className="font-display text-sm font-bold text-[#141320] dark:text-white tabular-nums">
                {business.responseTimeLabel}
              </span>
            </div>
            <div className="border-x border-[#ECEAF4] dark:border-[#262338]">
              <span className="block text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
                Trabajos / pedidos
              </span>
              <span className="font-display text-sm font-bold text-[#141320] dark:text-white tabular-nums">
                {business.deliveredCount}
              </span>
            </div>
            <div>
              <span className="block text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
                En tousapp desde
              </span>
              <span className="font-display text-sm font-bold text-[#141320] dark:text-white tabular-nums">
                {business.memberSince}
              </span>
            </div>
          </div>

          {/* Shareable business link & QR drawer */}
          {showShareLink && (
            <div className="p-4 rounded-2xl bg-[#F2EFFD] dark:bg-[#201A3B] border border-[#D7CEF9] dark:border-[#392F69] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1.5 text-center sm:text-left">
                <p className="font-display font-bold text-sm text-[#141320] dark:text-white">
                  Link directo para Instagram o vidriera
                </p>
                <p className="font-mono text-xs text-[#5B3DF5] dark:text-[#C4B5FD]">
                  {businessUrl}
                </p>
                <button
                  type="button"
                  onClick={copyBusinessLink}
                  className="min-h-[36px] px-3.5 rounded-xl bg-white dark:bg-[#2D2550] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedSlug ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#059669]" /> Enlace copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copiar enlace
                    </>
                  )}
                </button>
              </div>
              <QrCodeSvg seed={businessUrl} size={96} />
            </div>
          )}

          {/* Before / After portfolio preview for trades */}
          {business.hasBeforeAfter && (
            <div className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="font-display font-bold text-sm text-[#141320] dark:text-white">
                  Portfolio: antes y después
                </h4>
                <div className="inline-flex p-0.5 rounded-lg bg-[#ECEAF5] dark:bg-[#12111C]">
                  <button
                    type="button"
                    onClick={() => setBeforeMode('antes')}
                    className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                      beforeMode === 'antes'
                        ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
                        : 'text-[#5A5670] dark:text-[#9D98B5]'
                    }`}
                  >
                    Antes
                  </button>
                  <button
                    type="button"
                    onClick={() => setBeforeMode('despues')}
                    className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-semibold cursor-pointer ${
                      beforeMode === 'despues'
                        ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
                        : 'text-[#5A5670] dark:text-[#9D98B5]'
                    }`}
                  >
                    Después
                  </button>
                </div>
              </div>
              <div className="relative h-36 rounded-xl overflow-hidden">
                <SafeImage
                  src={business.coverImage}
                  alt={`Resultado ${beforeMode} de ${business.name}`}
                  className={`w-full h-full object-cover transition-all duration-200 ${
                    beforeMode === 'antes' ? 'grayscale contrast-75 brightness-90 blur-[0.6px]' : ''
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <p className="absolute bottom-2.5 left-3 right-3 text-xs text-white">
                  <strong>{beforeMode === 'antes' ? 'Antes:' : 'Después:'}</strong>{' '}
                  {beforeMode === 'antes'
                    ? 'Estado previo al diagnóstico en domicilio.'
                    : business.beforeAfterNote}
                </p>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#423E59] dark:text-[#CFCBE0] leading-relaxed max-w-xl">
              {business.description}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenPayment(business.id)}
                className="min-h-[40px] px-3 rounded-xl border border-[#DFDCEE] dark:border-[#2E2A44] text-xs font-semibold text-[#141320] dark:text-[#F4F3FA] hover:bg-[#F4F3FA] dark:hover:bg-[#1E1C2E] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-4 h-4" aria-hidden="true" />
                Alias / QR
              </button>
              <button
                type="button"
                onClick={() => onOpenChat(business)}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#5B3DF5] hover:bg-[#4C30DE] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                Chatear
              </button>
            </div>
          </div>

          {/* Section tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F0EEF7] dark:bg-[#1C1A2A] overflow-x-auto tous-scroll">
            {(
              [
                { id: 'catalogo', label: `Productos (${business.products.length})` },
                { id: 'servicios', label: `Servicios (${business.services.length})` },
                ...(business.offersBookings
                  ? [{ id: 'turnos', label: `Turnos (${business.bookingSlots.filter((s) => !s.bookedBy).length})` }]
                  : []),
                { id: 'sucursales', label: `Sucursales (${business.branches.length})` },
                { id: 'resenas', label: `Reseñas (${business.reviews.length})` },
              ] as {
                id: 'catalogo' | 'servicios' | 'turnos' | 'sucursales' | 'resenas';
                label: string;
              }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSection(t.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  section === t.id
                    ? 'bg-white dark:bg-[#2B2740] text-[#141320] dark:text-white shadow-sm'
                    : 'text-[#5A5670] dark:text-[#A6A1BF]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {section === 'catalogo' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                  Elegí destacar un producto puntual, sus servicios o todo el comercio.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onOpenPromote({
                      scope: 'comercio',
                      businessId: business.id,
                      label: business.name,
                    })
                  }
                  className="min-h-[36px] px-3 rounded-xl bg-[#F2EFFD] dark:bg-[#251E44] text-[#5B3DF5] dark:text-[#C4B5FD] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Store className="w-3.5 h-3.5" aria-hidden="true" />
                  {business.featured ? 'Comercio destacado' : 'Destacar todo el comercio'}
                </button>
              </div>

              {business.products.map((prod) => {
                const chosenSize = selectedSizes[prod.id] || prod.sizes?.[0];
                const gallery =
                  prod.images && prod.images.length > 0
                    ? prod.images
                    : prod.image
                      ? [prod.image]
                      : [];
                const currentPhotoIdx = Math.min(
                  activePhotoIndex[prod.id] ?? 0,
                  Math.max(0, gallery.length - 1),
                );
                return (
                  <div
                    key={prod.id}
                    className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex flex-col sm:flex-row gap-3.5 min-w-0 flex-1">
                      {gallery.length > 0 && (
                        <div className="space-y-1.5 shrink-0 sm:w-28">
                          <div className="relative aspect-square w-full max-w-[160px] sm:max-w-none rounded-xl overflow-hidden border border-[#E2DFEE] dark:border-[#2C2842] bg-[#ECEAF5] dark:bg-[#1F1D2E]">
                            <SafeImage
                              src={gallery[currentPhotoIdx]}
                              alt={prod.name}
                              className="w-full h-full object-cover"
                            />
                            {gallery.length > 1 && (
                              <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-black/70 text-[10px] font-semibold text-white tabular-nums">
                                {currentPhotoIdx + 1}/{gallery.length}
                              </span>
                            )}
                          </div>
                          {gallery.length > 1 && (
                            <div className="flex items-center gap-1 overflow-x-auto">
                              {gallery.map((imgUrl, idx) => (
                                <button
                                  key={`${prod.id}-img-${idx}`}
                                  type="button"
                                  onClick={() =>
                                    setActivePhotoIndex((prev) => ({ ...prev, [prod.id]: idx }))
                                  }
                                  className={`w-7 h-7 rounded-lg overflow-hidden shrink-0 border cursor-pointer ${
                                    idx === currentPhotoIdx
                                      ? 'border-[#5B3DF5] ring-1 ring-[#5B3DF5]'
                                      : 'border-transparent opacity-70 hover:opacity-100'
                                  }`}
                                >
                                  <img
                                    src={imgUrl}
                                    alt={`${prod.name} foto ${idx + 1}`}
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2">
                          <h4 className="font-display font-bold text-sm sm:text-base text-[#141320] dark:text-white">
                            {prod.name}
                          </h4>
                          <span className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                            {prod.category} · {prod.stock} disp.
                          </span>
                          {prod.featured && (
                            <span className="text-[11px] font-semibold text-[#D91A5B] dark:text-[#FB7185]">
                              · Publicidad{prod.featuredDays ? ` (${prod.featuredDays}d)` : ''}
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-[#5A5670] dark:text-[#B4AFCB] leading-relaxed">
                          {prod.description}
                        </p>

                        {prod.sizes && prod.sizes.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <span className="text-[11px] text-[#6B6782] dark:text-[#9D98B5] mr-1">
                              Opción / talle:
                            </span>
                            {prod.sizes.map((sz) => (
                              <button
                                key={sz}
                                type="button"
                                onClick={() =>
                                  setSelectedSizes((prev) => ({ ...prev, [prod.id]: sz }))
                                }
                                className={`min-h-[30px] px-2.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                                  chosenSize === sz
                                    ? 'bg-[#5B3DF5] text-white'
                                    : 'bg-white dark:bg-[#232036] text-[#45415E] dark:text-[#CFCBE0] border border-[#E2DFEE] dark:border-[#322E4A]'
                                }`}
                              >
                                {sz}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <span className="font-display text-base font-bold text-[#141320] dark:text-white tabular-nums">
                        {formatARS(prod.price)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenPromote({
                              scope: 'producto',
                              businessId: business.id,
                              itemId: prod.id,
                              label: prod.name,
                            })
                          }
                          className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                            prod.featured
                              ? 'bg-[#FCE7F3] dark:bg-[#3A1628] text-[#BE144C] dark:text-[#F9A8D4]'
                              : 'bg-white dark:bg-[#232036] border border-[#E2DFEE] dark:border-[#322E4A] text-[#524D6A] dark:text-[#CFCBE0] hover:border-[#5B3DF5]/50'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                          {prod.featured ? 'Destacado' : 'Destacar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onAddToCart(business, prod, chosenSize)}
                          className="min-h-[40px] px-4 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                          Agregar
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {section === 'servicios' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                  Servicios ofrecidos por {business.name}. Podés consultarlos por chat o destacarlos.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onOpenPromote({
                      scope: 'todos-servicios',
                      businessId: business.id,
                      label: `Todos los servicios de ${business.name}`,
                    })
                  }
                  className="min-h-[36px] px-3 rounded-xl bg-[#F2EFFD] dark:bg-[#251E44] text-[#5B3DF5] dark:text-[#C4B5FD] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Destacar servicios
                </button>
              </div>

              {business.services.map((srv) => (
                <div
                  key={srv.id}
                  className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <h4 className="font-display font-bold text-sm sm:text-base text-[#141320] dark:text-white">
                        {srv.name}
                      </h4>
                      <span className="text-xs text-[#6B6782] dark:text-[#9D98B5] inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {srv.durationMin} min · {srv.category}
                      </span>
                      {srv.featured && (
                        <span className="text-[11px] font-semibold text-[#D91A5B] dark:text-[#FB7185]">
                          · Publicidad{srv.featuredDays ? ` (${srv.featuredDays}d)` : ''}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-[#5A5670] dark:text-[#B4AFCB] leading-relaxed">
                      {srv.description}
                    </p>
                    <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] tabular-nums">
                      {srv.depositAmount > 0
                        ? `Seña sugerida: ${formatARS(srv.depositAmount)}`
                        : 'Sin seña previa'}
                    </p>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <span className="font-display text-base font-bold text-[#141320] dark:text-white tabular-nums">
                      {formatARS(srv.price)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenPromote({
                            scope: 'servicio',
                            businessId: business.id,
                            itemId: srv.id,
                            label: srv.name,
                          })
                        }
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                          srv.featured
                            ? 'bg-[#FCE7F3] dark:bg-[#3A1628] text-[#BE144C] dark:text-[#F9A8D4]'
                            : 'bg-white dark:bg-[#232036] border border-[#E2DFEE] dark:border-[#322E4A] text-[#524D6A] dark:text-[#CFCBE0] hover:border-[#5B3DF5]/50'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        {srv.featured ? 'Destacado' : 'Destacar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onConsultService(business, srv)}
                        className="min-h-[40px] px-4 rounded-xl tous-btn-pink text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        Consultar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === 'turnos' && (
            <div className="space-y-3">
              <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                Cada horario se bloquea al reservar. Si está ocupado podés sumarte a la lista de espera.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {business.bookingSlots.map((slot) => {
                  const taken = Boolean(slot.bookedBy);
                  return (
                    <div
                      key={slot.id}
                      className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                        taken
                          ? 'bg-[#F4F3F8] dark:bg-[#161522] border-[#E6E4F0] dark:border-[#242136]'
                          : 'bg-[#FAF9FD] dark:bg-[#191726] border-[#DFDCEE] dark:border-[#2B2742]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-[#6B6782] dark:text-[#9D98B5]">
                          <span className="inline-flex items-center gap-1 font-medium text-[#5B3DF5] dark:text-[#C4B5FD]">
                            <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                            {slot.dateLabel} · {slot.time}
                          </span>
                          <span className="tabular-nums">{slot.durationMin} min</span>
                        </div>
                        <h4 className="font-display font-bold text-sm text-[#141320] dark:text-white mt-1">
                          {slot.serviceName}
                        </h4>
                        <p className="text-xs text-[#5A5670] dark:text-[#B4AFCB] mt-0.5 tabular-nums">
                          Total {formatARS(slot.price)} · Seña {formatARS(slot.depositAmount)}
                        </p>
                      </div>
                      {taken ? (
                        <button
                          type="button"
                          onClick={() => onJoinWaitlist(business, slot)}
                          className="min-h-[40px] rounded-xl bg-[#F2EFFD] dark:bg-[#241E42] text-[#5B3DF5] dark:text-[#C4B5FD] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Bell className="w-3.5 h-3.5" aria-hidden="true" />
                          Ocupado · Avisarme si se libera
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onBookSlot(business, slot)}
                          className="min-h-[40px] rounded-xl tous-btn-pink text-xs font-semibold cursor-pointer"
                        >
                          Reservar turno
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {section === 'sucursales' && (
            <div className="space-y-3">
              {business.branches.map((br) => (
                <div
                  key={br.id}
                  className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#ECEAF4] dark:border-[#262338] flex items-start gap-3"
                >
                  <MapPin className="w-4 h-4 text-[#5B3DF5] dark:text-[#C4B5FD] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-0.5">
                    <h4 className="font-display font-bold text-sm text-[#141320] dark:text-white">
                      {br.name}
                    </h4>
                    <p className="text-xs text-[#5A5670] dark:text-[#B4AFCB]">
                      {br.address} · {br.neighborhood}, {br.city}
                    </p>
                    <p className="text-xs text-[#7D7894] dark:text-[#8E89A8] tabular-nums">
                      {br.hours} · a {br.distanceKm} km
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === 'resenas' && (
            <div className="space-y-4">
              {canReview ? (
                <form
                  onSubmit={handleReviewSubmit}
                  className="p-4 rounded-2xl bg-[#FAF9FD] dark:bg-[#191726] border border-[#E6E4F0] dark:border-[#262338] space-y-3"
                >
                  <p className="text-xs font-semibold text-[#141320] dark:text-white">
                    Calificá tu compra o turno verificado
                  </p>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setReviewRating(n)}
                        className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center hover:bg-[#EDE9FE] dark:hover:bg-[#29214A] cursor-pointer"
                        aria-label={`${n} estrellas`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            n <= reviewRating
                              ? 'fill-[#F59E0B] text-[#F59E0B]'
                              : 'text-[#C8C4DA] dark:text-[#4D486A]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
                      Destacá qué salió bien:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {REVIEW_TOPICS.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => toggleTopic(topic)}
                          className={`min-h-[32px] px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                            reviewAttributes.includes(topic)
                              ? 'bg-[#5B3DF5] text-white'
                              : 'bg-white dark:bg-[#232036] border border-[#E2DFEE] dark:border-[#322E4A] text-[#524D6A] dark:text-[#CFCBE0]'
                          }`}
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    rows={2}
                    placeholder="Contá cómo fue tu experiencia..."
                    className="w-full p-3 rounded-xl bg-white dark:bg-[#12111C] border border-[#E2DFEE] dark:border-[#2C2842] text-sm outline-none focus:border-[#5B3DF5]"
                  />
                  <button
                    type="submit"
                    disabled={!reviewComment.trim()}
                    className="min-h-[40px] px-4 rounded-xl tous-btn-pink text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Publicar reseña
                  </button>
                </form>
              ) : (
                <p className="p-3.5 rounded-2xl bg-[#F4F3FA] dark:bg-[#1A1826] text-xs text-[#5A5670] dark:text-[#B4AFCB]">
                  Solo pueden calificar de 1 a 5 estrellas quienes compraron o reservaron un turno en este comercio.
                </p>
              )}

              <div className="space-y-3">
                {business.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-4 rounded-2xl border border-[#ECEAF4] dark:border-[#262338] space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#141320] dark:text-white">
                        {rev.authorName}
                      </span>
                      <span className="text-xs text-[#7D7894]">{rev.dateLabel}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < rev.rating
                                ? 'fill-[#F59E0B] text-[#F59E0B]'
                                : 'text-[#D6D2E6] dark:text-[#3A3554]'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
                        Compra verificada
                        {rev.attributes?.length ? ` · ${rev.attributes.join(' · ')}` : ''}
                      </span>
                    </div>
                    <p className="text-sm text-[#423E59] dark:text-[#CFCBE0] pt-1">{rev.comment}</p>
                  </div>
                ))}
                {business.reviews.length === 0 && (
                  <p className="text-xs text-[#7D7894] text-center py-4">
                    Todavía no hay reseñas publicadas.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Report button (Ley 25.326 / safety) */}
          <div className="pt-2 border-t border-[#F0EEF7] dark:border-[#222033] flex items-center justify-between">
            <span className="text-[11px] text-[#7D7894]">
              {business.verified
                ? 'Identidad verificada con revisión humana'
                : 'Comercio en proceso de verificación'}
            </span>
            <button
              type="button"
              onClick={() => onReport(business.name)}
              className="text-xs text-[#6B6782] dark:text-[#9D98B5] hover:text-[#D91A5B] inline-flex items-center gap-1 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" aria-hidden="true" />
              Denunciar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
