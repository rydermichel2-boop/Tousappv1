import { useState } from 'react';
import {
  BadgeCheck,
  Ban,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { Contact } from '../types';

interface ContactsViewProps {
  contacts: Contact[];
  contactsSynced: boolean;
  onToggleSync: () => void;
  onStartChat: (contact: Contact) => void;
  onOpenBusiness: (businessId: string) => void;
  onToggleBlock: (contactId: string) => void;
}

export function ContactsView({
  contacts,
  contactsSynced,
  onToggleSync,
  onStartChat,
  onOpenBusiness,
  onToggleBlock,
}: ContactsViewProps) {
  const [filter, setFilter] = useState<'todos' | 'persona' | 'comercio'>('todos');
  const [query, setQuery] = useState('');

  const filtered = contacts.filter((c) => {
    if (filter !== 'todos' && c.kind !== filter) return false;
    if (!contactsSynced && c.syncedFromPhone && c.kind === 'persona') return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.handle.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#141320] dark:text-[#F4F3FA]">
            Contactos
          </h2>
          <p className="text-sm text-[#6B6782] dark:text-[#9D98B5] mt-0.5">
            Personas y comercios guardados. La sincronización es opcional.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleSync}
          className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
            contactsSynced
              ? 'bg-[#EDE9FE] text-[#5B3DF5] dark:bg-[#271F4A] dark:text-[#C4B5FD]'
              : 'tous-btn-pink'
          }`}
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          {contactsSynced ? 'Agenda sincronizada' : 'Sincronizar agenda'}
        </button>
      </div>

      {/* Consent privacy note */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#5B3DF5] dark:text-[#A78BFA] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs sm:text-sm text-[#4F4B66] dark:text-[#BEB9D4] leading-relaxed">
          {contactsSynced
            ? 'Tu permiso está activo solo para detectar contactos que ya usan tousapp. Podés revocarlo cuando quieras desde acá.'
            : 'Sin permiso de agenda, podés buscar comercios o agregar personas por usuario sin subir tus contactos.'}
        </p>
      </div>

      {/* Filter & search */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="inline-flex p-1 rounded-xl bg-[#ECEAF5] dark:bg-[#1A1826] self-start">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'persona', label: 'Personas' },
              { id: 'comercio', label: 'Comercios' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab.id
                  ? 'bg-white dark:bg-[#2A263D] text-[#141320] dark:text-white shadow-sm'
                  : 'text-[#5A5670] dark:text-[#A6A1BF] hover:text-[#141320] dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nombre o @usuario"
          className="sm:w-72 min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] text-sm text-[#141320] dark:text-[#F4F3FA] placeholder:text-[#7D7894] outline-none focus:border-[#5B3DF5]"
        />
      </div>

      {/* List */}
      <div className="rounded-2xl bg-white dark:bg-[#141320] border border-[#E6E4F0] dark:border-[#262338] divide-y divide-[#F0EEF7] dark:divide-[#201E30] overflow-hidden">
        {filtered.map((c) => (
          <div
            key={c.id}
            className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#FAF9FD] dark:hover:bg-[#181625] transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center font-display text-sm font-bold ${
                  c.blocked ? 'bg-[#E5E7EB] text-[#6B7280] dark:bg-[#27272A] dark:text-[#9CA3AF]' : c.avatarTone
                }`}
              >
                {c.initials}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className={`text-sm font-semibold truncate ${c.blocked ? 'line-through text-[#8E89A8]' : 'text-[#141320] dark:text-[#F4F3FA]'}`}>
                    {c.name}
                  </p>
                  {c.verified && (
                    <BadgeCheck className="w-4 h-4 text-[#5B3DF5] dark:text-[#A78BFA] shrink-0" aria-label="Verificado" />
                  )}
                </div>
                <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] truncate tabular-nums">
                  {c.handle} · {c.phone}
                  {c.blocked ? ' · Bloqueado' : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {c.businessId && !c.blocked && (
                <button
                  type="button"
                  onClick={() => onOpenBusiness(c.businessId!)}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-medium text-[#5A5670] dark:text-[#C4BFE0] hover:bg-[#F2F1F8] dark:hover:bg-[#242136] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Store className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Ficha</span>
                </button>
              )}
              {!c.blocked && (
                <button
                  type="button"
                  onClick={() => onStartChat(c)}
                  className="min-h-[40px] px-3 rounded-xl text-xs font-semibold bg-[#F2EFFD] text-[#5B3DF5] dark:bg-[#251E44] dark:text-[#C4B5FD] hover:bg-[#E7E1FC] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Chatear</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleBlock(c.id)}
                className={`min-h-[40px] min-w-[40px] px-2.5 rounded-xl text-xs font-medium inline-flex items-center justify-center cursor-pointer transition-colors ${
                  c.blocked
                    ? 'bg-[#F2F1F8] text-[#141320] dark:bg-[#27243A] dark:text-white'
                    : 'text-[#8E89A8] hover:text-[#D91A5B] hover:bg-[#FCE7F3] dark:hover:bg-[#3A1628]'
                }`}
                title={c.blocked ? 'Desbloquear contacto' : 'Bloquear contacto'}
                aria-label={c.blocked ? 'Desbloquear contacto' : 'Bloquear contacto'}
              >
                <Ban className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <div className="p-8 text-center text-sm text-[#6B6782] dark:text-[#9D98B5]">
            No hay contactos para mostrar en este filtro.
          </div>
        )}
      </div>
    </div>
  );
}
