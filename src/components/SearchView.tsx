import { useMemo, useState } from 'react';
import {
  BadgeCheck,
  CalendarClock,
  Clock,
  Coffee,
  Globe,
  Heart,
  MapPin,
  Search,
  Star,
  Store,
  Zap,
} from 'lucide-react';
import { Business } from '../types';
import { formatARS, normalizeText } from '../data/mockData';
import { SafeImage } from './QrCodeSvg';

interface SearchViewProps {
  businesses: Business[];
  favorites: string[];
  dataSaverMode: boolean;
  onToggleFavorite: (businessId: string) => void;
  onOpenBusiness: (businessId: string) => void;
}

type QuickFilter = 'todos' | 'hoy' | 'urgencias' | 'turnos' | 'desayuno';

export function SearchView({
  businesses,
  favorites,
  dataSaverMode,
  onToggleFavorite,
  onOpenBusiness,
}: SearchViewProps) {
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<'cerca' | 'global'>('global');
  const [selectedRubro, setSelectedRubro] = useState('Todos');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('todos');

  const rubros = useMemo(() => {
    const unique = Array.from(new Set(businesses.map((b) => b.rubro)));
    return ['Todos', ...unique];
  }, [businesses]);

  const results = useMemo(() => {
    const q = normalizeText(query);
    return businesses
      .filter((b) => {
        if (scope === 'cerca' && b.distanceKm > 15) return false;
        if (selectedRubro !== 'Todos' && b.rubro !== selectedRubro) return false;
        if (quickFilter === 'hoy' && !b.openToday) return false;
        if (quickFilter === 'urgencias' && !b.urgent24h) return false;
        if (quickFilter === 'turnos' && !b.bookingSlots.some((s) => !s.bookedBy)) return false;
        if (quickFilter === 'desayuno' && !b.breakfastNow) return false;
        if (!q) return true;
        const haystack = normalizeText(
          [
            b.name,
            b.rubro,
            b.tagline,
            b.neighborhood,
            b.city,
            ...b.products.map((p) => `${p.name} ${p.description} ${p.category}`),
            ...b.services.map((s) => `${s.name} ${s.description} ${s.category}`),
          ].join(' '),
        );
        return haystack.includes(q);
      })
      .sort((a, b) => {
        const aBoost =
          a.featured ||
          a.products.some((p) => p.featured) ||
          a.services.some((s) => s.featured);
        const bBoost =
          b.featured ||
          b.products.some((p) => p.featured) ||
          b.services.some((s) => s.featured);
        if (aBoost !== bBoost) return aBoost ? -1 : 1;
        if (scope === 'cerca') return a.distanceKm - b.distanceKm;
        return b.rating - a.rating;
      });
  }, [businesses, query, scope, selectedRubro, quickFilter]);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#141320] dark:text-[#F4F3FA]">
            Buscar comercios, productos y servicios
          </h2>
          <p className="text-sm text-[#6B6782] dark:text-[#9D98B5]">
            Buscá por producto, servicio, rubro o negocio sin importar las tildes. Los destacados figuran primero como publicidad.
          </p>
        </div>
        {dataSaverMode && (
          <span className="text-xs font-medium text-[#5B3DF5] dark:text-[#C4B5FD] whitespace-nowrap">
            Ahorro de datos activo
          </span>
        )}
      </div>

      {/* Contextual quick access shortcuts */}
      <div className="flex items-center gap-2 overflow-x-auto tous-scroll pb-1">
        {(
          [
            { id: 'todos', label: 'Todo', icon: Store },
            { id: 'hoy', label: 'Atiende hoy', icon: Clock },
            { id: 'urgencias', label: 'Urgencias 24 h', icon: Zap },
            { id: 'turnos', label: 'Turnos libres hoy', icon: CalendarClock },
            { id: 'desayuno', label: 'Desayuno ahora', icon: Coffee },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setQuickFilter(id)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              quickFilter === id
                ? 'bg-[#D91A5B] text-white'
                : 'bg-white dark:bg-[#141320] text-[#45415E] dark:text-[#CFCBE0] border border-[#E6E4F0] dark:border-[#262338] hover:border-[#D91A5B]/45'
            }`}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {/* Search bar + scope control */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#7D7894] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Probá con: plomero, pintor, cafe, cata, buzo o barberia"
            className="w-full min-h-[46px] pl-11 pr-4 rounded-2xl bg-white dark:bg-[#141320] border border-[#E2DFEE] dark:border-[#28253A] text-sm text-[#141320] dark:text-[#F4F3FA] placeholder:text-[#7D7894] outline-none focus:border-[#5B3DF5] focus:ring-2 focus:ring-[#5B3DF5]/15"
          />
        </div>

        <div className="inline-flex p-1 rounded-2xl bg-[#ECEAF5] dark:bg-[#1A1826] self-start">
          <button
            type="button"
            onClick={() => setScope('cerca')}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              scope === 'cerca'
                ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
                : 'text-[#5A5670] dark:text-[#A6A1BF]'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            Cerca de mí
          </button>
          <button
            type="button"
            onClick={() => setScope('global')}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
              scope === 'global'
                ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
                : 'text-[#5A5670] dark:text-[#A6A1BF]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            Global
          </button>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-2 overflow-x-auto tous-scroll pb-1">
        {rubros.map((rubro) => (
          <button
            key={rubro}
            type="button"
            onClick={() => setSelectedRubro(rubro)}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedRubro === rubro
                ? 'bg-[#5B3DF5] text-white'
                : 'bg-white dark:bg-[#141320] text-[#524D6A] dark:text-[#B8B3CF] border border-[#E6E4F0] dark:border-[#262338] hover:border-[#5B3DF5]/50'
            }`}
          >
            {rubro}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {results.map((biz) => {
          const isFav = favorites.includes(biz.id);
          const allPrices = [
            ...biz.products.map((p) => p.price),
            ...biz.services.map((s) => s.price),
          ];
          const minPrice = allPrices.length > 0 ? Math.min(...allPrices) : 0;
          const hasFeaturedProduct = biz.products.some((p) => p.featured);
          const hasFeaturedService = biz.services.some((s) => s.featured);
          const adLabel = biz.featured
            ? 'Destacado · Publicidad'
            : hasFeaturedService
              ? 'Servicio destacado · Publicidad'
              : hasFeaturedProduct
                ? 'Producto destacado · Publicidad'
                : null;
          return (
            <article
              key={biz.id}
              className="group rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
            >
              {dataSaverMode ? (
                <button
                  type="button"
                  onClick={() => onOpenBusiness(biz.id)}
                  className="p-4 text-left bg-[#F4F2FC] dark:bg-[#1C192E] border-b border-[#ECEAF4] dark:border-[#262338] cursor-pointer"
                >
                  {adLabel && (
                    <p className="text-[11px] font-semibold text-[#D91A5B] dark:text-[#FB7185] mb-0.5">
                      {adLabel}
                    </p>
                  )}
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display text-lg font-bold text-[#141320] dark:text-white truncate">
                      {biz.name}
                    </h3>
                    {biz.verified && (
                      <BadgeCheck className="w-4 h-4 text-[#5B3DF5] dark:text-[#A78BFA] shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#6B6782] dark:text-[#9D98B5] mt-0.5">
                    Vista liviana · Respuesta {biz.responseTimeLabel}
                  </p>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenBusiness(biz.id)}
                  className="relative aspect-[4/3] w-full overflow-hidden text-left cursor-pointer"
                >
                  <SafeImage
                    src={biz.coverImage}
                    alt={biz.name}
                    fallbackTitle={biz.name}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    {adLabel && (
                      <p className="text-[11px] font-medium text-white/90 mb-0.5">
                        {adLabel}
                      </p>
                    )}
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-display text-lg font-bold tracking-tight truncate">
                        {biz.name}
                      </h3>
                      {biz.verified && (
                        <BadgeCheck
                          className="w-4 h-4 text-[#C4B5FD] shrink-0"
                          aria-label="Comercio verificado"
                        />
                      )}
                    </div>
                  </div>
                </button>
              )}

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-[#6B6782] dark:text-[#9D98B5]">
                    <span>{biz.rubro}</span>
                    <span aria-hidden="true">·</span>
                    <span>{biz.neighborhood}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {biz.distanceKm < 10 ? `${biz.distanceKm} km` : biz.city}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Resp. {biz.responseTimeLabel}</span>
                  </div>
                  <p className="text-sm text-[#322E47] dark:text-[#D5D1E6] leading-snug">
                    {biz.tagline}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5A5670] dark:text-[#AEA9C6] pt-1">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#141320] dark:text-white tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                      {biz.rating.toFixed(1)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{biz.deliveredCount} entregados</span>
                    {biz.services.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {biz.services.length} servicio{biz.services.length > 1 ? 's' : ''}
                        </span>
                      </>
                    )}
                    {biz.urgent24h && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#D91A5B] dark:text-[#FB7185] font-medium">
                          Urgencias 24 h
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#F0EEF7] dark:border-[#211E32]">
                  <div>
                    <span className="block text-[11px] text-[#7D7894]">Desde</span>
                    <span className="font-display font-bold text-sm text-[#141320] dark:text-white tabular-nums">
                      {formatARS(minPrice)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(biz.id)}
                      className={`min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        isFav
                          ? 'bg-[#FCE7F3] text-[#D91A5B] dark:bg-[#3A1628] dark:text-[#FB7185]'
                          : 'bg-[#F4F3FA] text-[#6B6782] dark:bg-[#1D1B2B] dark:text-[#A6A1BF] hover:text-[#D91A5B]'
                      }`}
                      aria-label={isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenBusiness(biz.id)}
                      className="min-h-[40px] px-4 rounded-xl tous-btn-pink text-xs font-semibold whitespace-nowrap cursor-pointer"
                    >
                      {biz.offersBookings ? 'Ver y reservar' : 'Ver catálogo'}
                    </button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {results.length === 0 && (
        <div className="rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] p-10 text-center space-y-2">
          <p className="font-display font-bold text-base text-[#141320] dark:text-white">
            No encontramos resultados con ese filtro
          </p>
          <p className="text-sm text-[#6B6782] dark:text-[#9D98B5]">
            Probá volver a “Todo” o cambiar a búsqueda Global.
          </p>
        </div>
      )}
    </div>
  );
}
