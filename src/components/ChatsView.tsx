import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Bot,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Languages,
  Lock,
  Mic,
  Pencil,
  QrCode,
  Repeat,
  Send,
  ShieldAlert,
  Store,
  Timer,
  Trash2,
  UserRound,
  WifiOff,
  X,
} from 'lucide-react';
import { Business, ChatMessage, ChatThread, QuoteData } from '../types';
import { SafeImage } from './QrCodeSvg';
import { IMAGES, formatARS } from '../data/mockData';

interface ChatsViewProps {
  chats: ChatThread[];
  businesses: Business[];
  activeChatId: string | null;
  offlineMode: boolean;
  onToggleOffline: () => void;
  onSelectChat: (chatId: string | null) => void;
  onSendMessage: (
    chatId: string,
    text: string,
    options?: {
      attachmentImage?: string;
      attachmentCaption?: string;
      voiceNote?: { durationLabel: string; transcript: string };
      quote?: QuoteData;
    },
  ) => void;
  onEditMessage: (chatId: string, msgId: string, newText: string) => void;
  onDeleteMessage: (chatId: string, msgId: string) => void;
  onTriggerAutoReply: (
    chatId: string,
    topic:
      | 'productos'
      | 'servicios'
      | 'precios'
      | 'talles'
      | 'turnos'
      | 'pago'
      | 'persona'
      | 'reactivar',
  ) => void;
  onAcceptQuote: (chatId: string, msgId: string, quote: QuoteData, business: Business) => void;
  onSendSampleQuote: (chatId: string, business: Business) => void;
  onRepeatLastOrder: (business: Business) => void;
  onCycleEphemeral: (chatId: string) => void;
  onOpenBusiness: (businessId: string) => void;
  onOpenPayment: (businessId: string) => void;
}

export function ChatsView({
  chats,
  businesses,
  activeChatId,
  offlineMode,
  onToggleOffline,
  onSelectChat,
  onSendMessage,
  onEditMessage,
  onDeleteMessage,
  onTriggerAutoReply,
  onAcceptQuote,
  onSendSampleQuote,
  onRepeatLastOrder,
  onCycleEphemeral,
  onOpenBusiness,
  onOpenPayment,
}: ChatsViewProps) {
  const [draft, setDraft] = useState('');
  const [translateEnabled, setTranslateEnabled] = useState(false);
  const [revealedTranscripts, setRevealedTranscripts] = useState<Record<string, boolean>>({});
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const activeChat = chats.find((c) => c.id === activeChatId) ?? null;
  const linkedBusiness = activeChat?.businessId
    ? businesses.find((b) => b.id === activeChat.businessId)
    : undefined;

  const filteredChats = chats.filter((c) => {
    if (!searchTerm.trim()) return true;
    const q = searchTerm.toLowerCase();
    return c.title.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q);
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages.length, activeChatId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !draft.trim()) return;
    onSendMessage(activeChat.id, draft.trim());
    setDraft('');
  };

  const handleAttachPhoto = () => {
    if (!activeChat) return;
    const sampleImage = linkedBusiness?.coverImage || IMAGES.cafe;
    onSendMessage(activeChat.id, 'Te mando esta foto de referencia.', {
      attachmentImage: sampleImage,
      attachmentCaption: linkedBusiness
        ? `${linkedBusiness.name} · consulta por foto`
        : 'Foto adjunta cifrada',
    });
  };

  const handleSendVoiceNote = () => {
    if (!activeChat) return;
    onSendMessage(activeChat.id, 'Nota de voz', {
      voiceNote: {
        durationLabel: '0:07',
        transcript: linkedBusiness
          ? `Hola ${linkedBusiness.name}, ¿tienen disponibilidad hoy a la tarde? Gracias.`
          : 'Hola, te aviso en un rato apenas salgo.',
      },
    });
  };

  const startEditing = (msg: ChatMessage) => {
    setEditingMsgId(msg.id);
    setEditDraft(msg.text);
  };

  const saveEdit = () => {
    if (!activeChat || !editingMsgId || !editDraft.trim()) return;
    onEditMessage(activeChat.id, editingMsgId, editDraft.trim());
    setEditingMsgId(null);
    setEditDraft('');
  };

  const ephemeralLabel =
    activeChat?.ephemeralMode === '24h'
      ? '24 h'
      : activeChat?.ephemeralMode === '7d'
        ? '7 d'
        : 'Off';

  return (
    <div className="flex h-full min-h-0 bg-white dark:bg-[#12111C] lg:rounded-2xl lg:border lg:border-[#E6E4F0] lg:dark:border-[#262338] overflow-hidden">
      {/* Thread list */}
      <aside
        className={`w-full lg:w-[340px] lg:shrink-0 flex flex-col border-r border-[#E6E4F0] dark:border-[#262338] min-h-0 ${
          activeChat ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="p-4 border-b border-[#ECEAF4] dark:border-[#222033] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold tracking-tight text-[#141320] dark:text-[#F4F3FA]">
                Chats
              </h2>
              <p className="text-xs text-[#6B6782] dark:text-[#9D98B5]">
                Cifrados · presupuestos · sin conexión
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleOffline}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                offlineMode
                  ? 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#3B2A0E] dark:text-[#FCD34D]'
                  : 'bg-[#F2F1F8] text-[#45415E] dark:bg-[#1D1B2B] dark:text-[#C9C6DC] hover:bg-[#E7E5F2] dark:hover:bg-[#262338]'
              }`}
              title="Probar cola de envío sin conexión"
            >
              <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
              {offlineMode ? 'Sin conexión' : 'Simular offline'}
            </button>
          </div>

          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filtrar conversaciones"
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F4F3FA] dark:bg-[#1A1826] border border-transparent focus:border-[#5B3DF5] focus:bg-white dark:focus:bg-[#141220] text-sm text-[#141320] dark:text-[#F4F3FA] placeholder:text-[#7D7894] outline-none transition-colors"
          />
        </div>

        <div className="flex-1 overflow-y-auto tous-scroll divide-y divide-[#F0EEF7] dark:divide-[#1F1D2E]">
          {filteredChats.map((chat) => {
            const last = chat.messages[chat.messages.length - 1];
            const isSelected = chat.id === activeChatId;
            return (
              <button
                key={chat.id}
                type="button"
                onClick={() => onSelectChat(chat.id)}
                className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer min-h-[68px] ${
                  isSelected
                    ? 'bg-[#F2EFFD] dark:bg-[#1F1B35]'
                    : 'hover:bg-[#F8F7FC] dark:hover:bg-[#181624]'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-2xl shrink-0 flex items-center justify-center font-display text-sm font-bold ${chat.avatarTone}`}
                >
                  {chat.initials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="font-semibold text-sm text-[#141320] dark:text-[#F4F3FA] truncate">
                        {chat.title}
                      </span>
                      {chat.verified && (
                        <BadgeCheck
                          className="w-4 h-4 text-[#5B3DF5] dark:text-[#A78BFA] shrink-0"
                          aria-label="Comercio verificado"
                        />
                      )}
                    </div>
                    <span className="text-[11px] text-[#7D7894] tabular-nums shrink-0">
                      {chat.lastTimestamp}
                    </span>
                  </div>

                  <p className="text-xs text-[#6B6782] dark:text-[#A6A1BF] truncate mt-0.5">
                    {last?.deleted
                      ? 'Mensaje eliminado'
                      : last?.quote
                        ? `Presupuesto · ${formatARS(last.quote.price)}`
                        : last?.voiceNote
                          ? `Nota de voz (${last.voiceNote.durationLabel})`
                          : last?.pendingOffline
                            ? `En cola offline · ${last.text}`
                            : last?.text}
                  </p>

                  <div className="flex items-center justify-between mt-1.5 text-[11px] text-[#7D7894] dark:text-[#8E89A8]">
                    <span className="inline-flex items-center gap-1">
                      {chat.e2eeStatus === 'e2ee' ? (
                        <>
                          <Lock className="w-3 h-3" aria-hidden="true" />
                          <span>Cifrado E2EE</span>
                        </>
                      ) : (
                        <>
                          <ShieldAlert className="w-3 h-3 text-[#B45309] dark:text-[#FBBF24]" aria-hidden="true" />
                          <span className="text-[#92400E] dark:text-[#FCD34D]">Auto en servidor</span>
                        </>
                      )}
                    </span>
                    {chat.unreadCount > 0 && (
                      <span className="font-semibold text-[#D91A5B] dark:text-[#FB7185] tabular-nums">
                        {chat.unreadCount} nuevo{chat.unreadCount > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}

          {filteredChats.length === 0 && (
            <div className="p-8 text-center text-sm text-[#6B6782] dark:text-[#9D98B5]">
              No encontramos chats con ese filtro.
            </div>
          )}
        </div>
      </aside>

      {/* Active Conversation */}
      <section
        className={`flex-1 flex flex-col min-w-0 min-h-0 bg-[#FAF9FD] dark:bg-[#0F0E18] ${
          activeChat ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {!activeChat ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-14 h-14 rounded-2xl tous-gradient-subtle flex items-center justify-center text-[#5B3DF5] dark:text-[#C4B5FD] mb-4">
              <Lock className="w-6 h-6" aria-hidden="true" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#141320] dark:text-[#F4F3FA]">
              Elegí una conversación
            </h3>
            <p className="text-sm text-[#6B6782] dark:text-[#9D98B5] max-w-sm mt-1">
              Chateá, aceptá presupuestos interactivos, escuchá notas de voz transcritas en el dispositivo y repetí pedidos en un toque.
            </p>
          </div>
        ) : (
          <>
            {/* Thread header */}
            <div className="px-4 py-3 bg-white dark:bg-[#141320] border-b border-[#E6E4F0] dark:border-[#262338] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectChat(null)}
                  className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl text-[#45415E] dark:text-[#C9C6DC] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
                  aria-label="Volver a la lista de chats"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div
                  className={`w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center font-display text-xs font-bold ${activeChat.avatarTone}`}
                >
                  {activeChat.initials}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display font-bold text-sm sm:text-base text-[#141320] dark:text-[#F4F3FA] truncate">
                      {activeChat.title}
                    </h3>
                    {activeChat.verified && (
                      <BadgeCheck
                        className="w-4 h-4 text-[#5B3DF5] dark:text-[#A78BFA] shrink-0"
                        aria-label="Comercio verificado"
                      />
                    )}
                  </div>
                  <p className="text-xs text-[#6B6782] dark:text-[#9D98B5] truncate">
                    {activeChat.e2eeStatus === 'e2ee'
                      ? `Cifrado E2EE${activeChat.ephemeralMode && activeChat.ephemeralMode !== 'off' ? ` · Temporal ${ephemeralLabel}` : ''}`
                      : 'Automático en servidor · sin E2EE'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onCycleEphemeral(activeChat.id)}
                  className={`min-h-[38px] px-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                    activeChat.ephemeralMode && activeChat.ephemeralMode !== 'off'
                      ? 'bg-[#EDE9FE] text-[#5B3DF5] dark:bg-[#2A204E] dark:text-[#C4B5FD]'
                      : 'text-[#5A5670] dark:text-[#B4AFCB] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E]'
                  }`}
                  title="Cambiar mensajes temporales"
                >
                  <Timer className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{ephemeralLabel}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTranslateEnabled((v) => !v)}
                  className={`min-h-[38px] px-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                    translateEnabled
                      ? 'bg-[#EDE9FE] text-[#5B3DF5] dark:bg-[#2A204E] dark:text-[#C4B5FD]'
                      : 'text-[#5A5670] dark:text-[#B4AFCB] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E]'
                  }`}
                  title="Traducir mensajes en el dispositivo"
                  aria-label="Traducir mensajes en el dispositivo"
                >
                  <Languages className="w-4 h-4" aria-hidden="true" />
                </button>

                {linkedBusiness && (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenPayment(linkedBusiness.id)}
                      className="min-h-[38px] min-w-[38px] px-2 rounded-xl text-xs font-medium inline-flex items-center justify-center text-[#5A5670] dark:text-[#B4AFCB] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
                      aria-label="Ver alias y QR del comercio"
                      title="Alias y QR"
                    >
                      <QrCode className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenBusiness(linkedBusiness.id)}
                      className="min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 bg-[#F2EFFD] text-[#5B3DF5] dark:bg-[#221C3C] dark:text-[#C4B5FD] hover:bg-[#E7E2FC] dark:hover:bg-[#2D254E] whitespace-nowrap cursor-pointer"
                    >
                      <Store className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Ver ficha</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Offline banner */}
            {offlineMode && (
              <div className="px-4 py-2 bg-[#FEF3C7] dark:bg-[#31230A] border-b border-[#FDE68A] dark:border-[#5C4114] text-xs text-[#92400E] dark:text-[#FCD34D] flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  Sin conexión: tus mensajes quedan guardados y se envían sin duplicarse al volver.
                </span>
                <button
                  type="button"
                  onClick={onToggleOffline}
                  className="font-semibold underline whitespace-nowrap cursor-pointer"
                >
                  Reconectar
                </button>
              </div>
            )}

            {/* E2EE warning if server auto-reply */}
            {activeChat.e2eeStatus === 'server-auto' && (
              <div className="px-4 py-2 bg-[#FFF7ED] dark:bg-[#2A1D12] border-b border-[#FED7AA] dark:border-[#5B3A1E] text-xs text-[#9A3412] dark:text-[#FDBA74] flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Aviso: este comercio usa respuesta automática en servidor. El chat no es de extremo a extremo.
                </span>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto tous-scroll p-4 space-y-3">
              {activeChat.messages.map((msg) => {
                if (msg.sender === 'system') {
                  return (
                    <div key={msg.id} className="flex justify-center py-1">
                      <p className="text-[11px] text-[#6B6782] dark:text-[#9D98B5] bg-[#EEEDF6] dark:bg-[#1B1929] px-3.5 py-1.5 rounded-xl max-w-md text-center">
                        {msg.text}
                      </p>
                    </div>
                  );
                }

                const isMine = msg.sender === 'me';
                const isAuto = msg.sender === 'auto';
                const isEditing = editingMsgId === msg.id;
                const transcriptOpen = Boolean(revealedTranscripts[msg.id]);

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    {isAuto && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#5B3DF5] dark:text-[#C4B5FD] mb-1 px-1">
                        <Bot className="w-3 h-3" aria-hidden="true" />
                        <span>Respuesta automática</span>
                      </span>
                    )}
                    {!isMine && !isAuto && msg.senderName && (
                      <span className="text-[11px] text-[#6B6782] dark:text-[#9D98B5] mb-1 px-1">
                        {msg.senderName}
                      </span>
                    )}

                    <div
                      className={`group relative max-w-[88%] sm:max-w-[72%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                        isMine
                          ? 'bg-[#5B3DF5] text-white rounded-br-md'
                          : isAuto
                            ? 'bg-white dark:bg-[#19172A] text-[#141320] dark:text-[#F4F3FA] border border-[#DDD6FE] dark:border-[#392F69] rounded-bl-md'
                            : 'bg-white dark:bg-[#181625] text-[#141320] dark:text-[#F4F3FA] border border-[#E6E4F0] dark:border-[#262338] rounded-bl-md'
                      }`}
                    >
                      {msg.deleted ? (
                        <span className="italic opacity-75 text-xs">Eliminaste este mensaje</span>
                      ) : isEditing ? (
                        <div className="space-y-2 min-w-[210px]">
                          <input
                            type="text"
                            value={editDraft}
                            onChange={(e) => setEditDraft(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white/15 border border-white/30 text-white text-sm outline-none"
                            autoFocus
                          />
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingMsgId(null)}
                              className="px-2 py-1 text-xs rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer inline-flex items-center gap-1"
                            >
                              <X className="w-3 h-3" /> Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={saveEdit}
                              className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-[#D91A5B] hover:bg-[#BA144C] cursor-pointer inline-flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" /> Guardar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          {msg.attachmentImage && (
                            <div className="mb-2 rounded-xl overflow-hidden border border-black/10">
                              <SafeImage
                                src={msg.attachmentImage}
                                alt={msg.attachmentCaption || 'Foto adjunta'}
                                className="w-full max-h-52 object-cover"
                              />
                              {msg.attachmentCaption && (
                                <div className={`px-2.5 py-1.5 text-[11px] ${isMine ? 'bg-black/20 text-white' : 'bg-[#F4F3FA] dark:bg-[#11101B] text-[#5A5670] dark:text-[#B4AFCB]'}`}>
                                  {msg.attachmentCaption}
                                </div>
                              )}
                            </div>
                          )}

                          {msg.voiceNote ? (
                            <div className="space-y-2 min-w-[200px]">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                                    isMine
                                      ? 'bg-white/20 text-white'
                                      : 'bg-[#EDE9FE] dark:bg-[#271F4A] text-[#5B3DF5] dark:text-[#C4B5FD]'
                                  }`}
                                >
                                  <Mic className="w-4 h-4" />
                                </span>
                                <div className="flex-1 space-y-1">
                                  <div className="flex items-center gap-1 h-3">
                                    {[3, 7, 11, 6, 10, 4, 9, 12, 5, 8, 4, 7].map((h, i) => (
                                      <span
                                        key={i}
                                        style={{ height: `${h}px` }}
                                        className={`w-1 rounded-full ${
                                          isMine ? 'bg-white/80' : 'bg-[#5B3DF5]/60 dark:bg-[#C4B5FD]/70'
                                        }`}
                                      />
                                    ))}
                                  </div>
                                  <span
                                    className={`block text-[10px] tabular-nums ${
                                      isMine ? 'text-white/80' : 'text-[#6B6782] dark:text-[#9D98B5]'
                                    }`}
                                  >
                                    Audio · {msg.voiceNote.durationLabel}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedTranscripts((prev) => ({
                                    ...prev,
                                    [msg.id]: !prev[msg.id],
                                  }))
                                }
                                className={`text-[11px] font-semibold underline cursor-pointer ${
                                  isMine ? 'text-white/95' : 'text-[#5B3DF5] dark:text-[#C4B5FD]'
                                }`}
                              >
                                {transcriptOpen ? 'Ocultar transcripción' : 'Transcribir en el dispositivo'}
                              </button>
                              {transcriptOpen && (
                                <p
                                  className={`text-xs pt-1 border-t ${
                                    isMine
                                      ? 'border-white/20 text-white/90'
                                      : 'border-[#ECEAF4] dark:border-[#2B2742] text-[#423E59] dark:text-[#CFCBE0]'
                                  }`}
                                >
                                  “{msg.voiceNote.transcript}”
                                </p>
                              )}
                            </div>
                          ) : (
                            <p>{msg.text}</p>
                          )}

                          {/* Interactive Quote Card */}
                          {msg.quote && linkedBusiness && (
                            <div className="mt-2.5 p-3.5 rounded-xl bg-[#FAF9FD] dark:bg-[#13111E] border border-[#DFDCEE] dark:border-[#2F2B48] text-[#141320] dark:text-[#F4F3FA] space-y-2.5">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <p className="text-[11px] font-mono text-[#6B6782] dark:text-[#9D98B5] inline-flex items-center gap-1">
                                    <FileText className="w-3 h-3" />
                                    {msg.quote.id} · {msg.quote.validUntil}
                                  </p>
                                  <h4 className="font-display font-bold text-sm mt-0.5">
                                    {msg.quote.title}
                                  </h4>
                                </div>
                                <span className="font-display font-bold text-sm text-[#5B3DF5] dark:text-[#C4B5FD] tabular-nums shrink-0">
                                  {formatARS(msg.quote.price)}
                                </span>
                              </div>
                              <p className="text-xs text-[#5A5670] dark:text-[#B4AFCB] leading-relaxed">
                                {msg.quote.scope}
                              </p>
                              <p className="text-[11px] text-[#6B6782] dark:text-[#9D98B5] tabular-nums">
                                {msg.quote.materialsIncluded ? 'Materiales incluidos' : 'Solo mano de obra'} · Seña {formatARS(msg.quote.depositAmount)}
                              </p>
                              {msg.quote.status === 'Aceptado' ? (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] dark:text-[#6EE7B7]">
                                  <CheckCircle2 className="w-4 h-4" />
                                  Presupuesto aceptado (cargado en Actividad)
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onAcceptQuote(activeChat.id, msg.id, msg.quote!, linkedBusiness)
                                  }
                                  className="w-full min-h-[38px] rounded-xl tous-btn-pink text-xs font-semibold cursor-pointer"
                                >
                                  Aceptar presupuesto y señar
                                </button>
                              )}
                            </div>
                          )}

                          {translateEnabled && msg.translatedText && (
                            <p
                              className={`mt-1.5 pt-1.5 border-t text-xs italic ${
                                isMine
                                  ? 'border-white/20 text-white/90'
                                  : 'border-[#ECEAF4] dark:border-[#2A263D] text-[#5B3DF5] dark:text-[#C4B5FD]'
                              }`}
                            >
                              Traducción local: {msg.translatedText}
                            </p>
                          )}
                        </>
                      )}

                      <div
                        className={`mt-1 flex items-center justify-end gap-2 text-[10px] tabular-nums ${
                          isMine ? 'text-white/75' : 'text-[#7D7894] dark:text-[#8E89A8]'
                        }`}
                      >
                        {msg.edited && !msg.deleted && <span>Corregido</span>}
                        {msg.pendingOffline && (
                          <span className="inline-flex items-center gap-0.5 text-[#FDE68A]">
                            <Clock className="w-3 h-3" /> En cola
                          </span>
                        )}
                        <span>{msg.timestamp}</span>
                      </div>
                    </div>

                    {isMine && !msg.deleted && !isEditing && !msg.voiceNote && (
                      <div className="flex items-center gap-2 mt-1 px-1">
                        <button
                          type="button"
                          onClick={() => startEditing(msg)}
                          className="text-[11px] text-[#6B6782] dark:text-[#9D98B5] hover:text-[#5B3DF5] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" aria-hidden="true" />
                          Corregir
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMessage(activeChat.id, msg.id)}
                          className="text-[11px] text-[#6B6782] dark:text-[#9D98B5] hover:text-[#D91A5B] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                          Eliminar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            {/* Quick auto-reply & commerce prompts */}
            {linkedBusiness && (
              <div className="px-4 py-2 bg-white dark:bg-[#141320] border-t border-[#ECEAF4] dark:border-[#222033] overflow-x-auto tous-scroll">
                <div className="flex items-center gap-2 min-w-max">
                  {activeChat.autoReplyPaused ? (
                    <button
                      type="button"
                      onClick={() => onTriggerAutoReply(activeChat.id, 'reactivar')}
                      className="min-h-[34px] px-3 rounded-lg bg-[#EDE9FE] dark:bg-[#271F4A] text-xs font-semibold text-[#5B3DF5] dark:text-[#C4B5FD] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5" aria-hidden="true" />
                      Reactivar respuesta automática
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => onRepeatLastOrder(linkedBusiness)}
                        className="min-h-[34px] px-3 rounded-lg bg-[#EDE9FE] dark:bg-[#271F4A] text-xs font-semibold text-[#5B3DF5] dark:text-[#C4B5FD] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
                        Repetir último pedido
                      </button>
                      <button
                        type="button"
                        onClick={() => onSendSampleQuote(activeChat.id, linkedBusiness)}
                        className="min-h-[34px] px-3 rounded-lg bg-[#F4F3FA] dark:bg-[#1D1B2B] hover:bg-[#ECEAF7] dark:hover:bg-[#27243A] text-xs font-medium text-[#3C3854] dark:text-[#D4D0E5] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        Pedir presupuesto
                      </button>
                      <button
                        type="button"
                        onClick={() => onTriggerAutoReply(activeChat.id, 'productos')}
                        className="min-h-[34px] px-3 rounded-lg bg-[#F4F3FA] dark:bg-[#1D1B2B] hover:bg-[#ECEAF7] dark:hover:bg-[#27243A] text-xs font-medium text-[#3C3854] dark:text-[#D4D0E5] whitespace-nowrap cursor-pointer"
                      >
                        Productos
                      </button>
                      {linkedBusiness.services.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onTriggerAutoReply(activeChat.id, 'servicios')}
                          className="min-h-[34px] px-3 rounded-lg bg-[#F4F3FA] dark:bg-[#1D1B2B] hover:bg-[#ECEAF7] dark:hover:bg-[#27243A] text-xs font-medium text-[#3C3854] dark:text-[#D4D0E5] whitespace-nowrap cursor-pointer"
                        >
                          Servicios
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onTriggerAutoReply(activeChat.id, 'precios')}
                        className="min-h-[34px] px-3 rounded-lg bg-[#F4F3FA] dark:bg-[#1D1B2B] hover:bg-[#ECEAF7] dark:hover:bg-[#27243A] text-xs font-medium text-[#3C3854] dark:text-[#D4D0E5] whitespace-nowrap cursor-pointer"
                      >
                        Precios
                      </button>
                      {linkedBusiness.offersBookings && (
                        <button
                          type="button"
                          onClick={() => onTriggerAutoReply(activeChat.id, 'turnos')}
                          className="min-h-[34px] px-3 rounded-lg bg-[#F4F3FA] dark:bg-[#1D1B2B] hover:bg-[#ECEAF7] dark:hover:bg-[#27243A] text-xs font-medium text-[#3C3854] dark:text-[#D4D0E5] whitespace-nowrap cursor-pointer"
                        >
                          Turnos libres
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onTriggerAutoReply(activeChat.id, 'pago')}
                        className="min-h-[34px] px-3 rounded-lg bg-[#F4F3FA] dark:bg-[#1D1B2B] hover:bg-[#ECEAF7] dark:hover:bg-[#27243A] text-xs font-medium text-[#3C3854] dark:text-[#D4D0E5] whitespace-nowrap cursor-pointer"
                      >
                        Alias y seña
                      </button>
                      <button
                        type="button"
                        onClick={() => onTriggerAutoReply(activeChat.id, 'persona')}
                        className="min-h-[34px] px-3 rounded-lg bg-[#FCE7F3] dark:bg-[#3A1628] text-xs font-semibold text-[#BE144C] dark:text-[#F9A8D4] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <UserRound className="w-3.5 h-3.5" aria-hidden="true" />
                        Hablar con una persona
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={handleSubmit}
              className="p-3 bg-white dark:bg-[#141320] border-t border-[#E6E4F0] dark:border-[#262338] flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={handleAttachPhoto}
                className="min-h-[44px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5A5670] dark:text-[#B4AFCB] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
                aria-label="Adjuntar foto"
                title="Enviar foto de muestra"
              >
                <Camera className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={handleSendVoiceNote}
                className="min-h-[44px] min-w-[40px] rounded-xl flex items-center justify-center text-[#5A5670] dark:text-[#B4AFCB] hover:bg-[#F2F1F8] dark:hover:bg-[#1F1D2E] cursor-pointer"
                aria-label="Enviar nota de voz"
                title="Enviar nota de voz con transcripción local"
              >
                <Mic className="w-5 h-5" />
              </button>
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={offlineMode ? 'Escribí (cola offline)...' : 'Escribí un mensaje...'}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F4F3FA] dark:bg-[#1D1B2B] text-sm text-[#141320] dark:text-[#F4F3FA] placeholder:text-[#7D7894] outline-none focus:ring-2 focus:ring-[#5B3DF5]/35"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl tous-btn-pink disabled:opacity-40 disabled:pointer-events-none inline-flex items-center justify-center gap-1.5 text-sm font-semibold cursor-pointer"
                aria-label="Enviar mensaje"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Enviar</span>
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}
