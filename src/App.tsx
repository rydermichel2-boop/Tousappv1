import { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  MessageCircle,
  Moon,
  Search,
  Settings,
  ShoppingBag,
  Sun,
  Users,
} from 'lucide-react';
import {
  AccountType,
  ActivityItem,
  AdminAuditEntry,
  AdminGlobalSettings,
  AutoReplyConfig,
  BillingStatus,
  BookingSlot,
  Business,
  BusinessPlanId,
  CartItem,
  ChatMessage,
  ChatThread,
  Contact,
  FeaturedTarget,
  ModerationReport,
  OrderStatus,
  PlanBillingRecord,
  Product,
  QuoteData,
  ReportStatus,
  SecurityNotice,
  ServiceItem,
  TabId,
  VerificationRequest,
  VerificationStatus,
} from './types';
import {
  INITIAL_ACTIVITY,
  INITIAL_BUSINESSES,
  INITIAL_CHATS,
  INITIAL_CONTACTS,
  PLANS,
  formatARS,
  normalizeText,
} from './data/mockData';
import {
  ADMIN_OPERATOR_EMAIL,
  INITIAL_ADMIN_SETTINGS,
  INITIAL_AUDIT_LOG,
  INITIAL_BILLING_RECORDS,
  INITIAL_BUSINESS_PLANS,
  INITIAL_MODERATION_REPORTS,
  INITIAL_VERIFICATION_REQUESTS,
} from './data/adminMockData';
import { ChatsView } from './components/ChatsView';
import { ContactsView } from './components/ContactsView';
import { SearchView } from './components/SearchView';
import { ActivityView } from './components/ActivityView';
import { SettingsView } from './components/SettingsView';
import { BusinessModal } from './components/BusinessModal';
import { CartDrawer } from './components/CartDrawer';
import { PaymentModal } from './components/PaymentModal';
import { AuthModal } from './components/AuthModal';
import { PromoteModal } from './components/PromoteModal';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminLoginGate } from './components/AdminLoginGate';
import {
  AuthScreen,
  RegisterSubmitPayload,
  RegisteredUserAccount,
} from './components/AuthScreen';
import { IMAGES } from './data/mockData';
import { api, getUserToken, setAdminToken, setUserToken } from './utils/api';
import { OfflineIndicator } from './components/OfflineIndicator';

const NAV_ITEMS: { id: TabId; label: string; icon: typeof MessageCircle }[] = [
  { id: 'chats', label: 'Chats', icon: MessageCircle },
  { id: 'contactos', label: 'Contactos', icon: Users },
  { id: 'buscar', label: 'Buscar', icon: Search },
  { id: 'actividad', label: 'Actividad', icon: ClipboardList },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
];

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tousapp-theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState<TabId>('chats');
  const [businesses, setBusinesses] = useState<Business[]>(INITIAL_BUSINESSES);
  const [chats, setChats] = useState<ChatThread[]>(INITIAL_CHATS);
  const [activeChatId, setActiveChatId] = useState<string | null>(INITIAL_CHATS[0].id);
  const [contacts, setContacts] = useState<Contact[]>(INITIAL_CONTACTS);
  const [contactsSynced, setContactsSynced] = useState(true);
  const [favorites, setFavorites] = useState<string[]>(['biz-fuego-grano', 'biz-navaja-norte']);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>(INITIAL_ACTIVITY);
  const [offlineMode, setOfflineMode] = useState(false);

  // User profile & session state (no pre-seeded PII before auth)
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUserAccount[]>([]);
  const [isUserAuthenticated, setIsUserAuthenticated] = useState(false);
  const [serverHydrated, setServerHydrated] = useState(false);
  const [userName, setUserName] = useState('Mateo Álvarez');
  const [userAccountType, setUserAccountType] = useState<AccountType>('Comercio');
  const [userPhone, setUserPhone] = useState('+54 9 11 5520-1984');
  const [userEmail, setUserEmail] = useState('mateo@ejemplo.com.ar');
  const [myBusinessId, setMyBusinessId] = useState<string>(INITIAL_BUSINESSES[0].id);
  const [verificationSent, setVerificationSent] = useState(false);
  const [securityNotices, setSecurityNotices] = useState<SecurityNotice[]>([
    {
      id: 'sec-1',
      timestamp: '20 dic · 10:15',
      title: 'Alias verificado',
      detail: 'Se validó con passkey la configuración inicial de fuegoygrano.cafe.',
    },
  ]);

  // Overlays
  const [openBusinessId, setOpenBusinessId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [paymentModal, setPaymentModal] = useState<{
    businessId: string;
    activityId?: string;
  } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [promoteTarget, setPromoteTarget] = useState<FeaturedTarget | null>(null);
  const [dataSaverMode, setDataSaverMode] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // External Admin Console route & shared live state
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => {
    try {
      const host = window.location.hostname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      return (
        host.startsWith('admin.') ||
        hash === '#admin' ||
        hash.startsWith('#admin/') ||
        params.get('panel') === 'admin'
      );
    } catch {
      return false;
    }
  });
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [suspendedBusinessIds, setSuspendedBusinessIds] = useState<string[]>([]);
  const [businessPlans, setBusinessPlans] = useState<Record<string, BusinessPlanId>>(
    INITIAL_BUSINESS_PLANS,
  );
  const [verificationRequests, setVerificationRequests] = useState<VerificationRequest[]>(
    INITIAL_VERIFICATION_REQUESTS,
  );
  const [moderationReports, setModerationReports] = useState<ModerationReport[]>(
    INITIAL_MODERATION_REPORTS,
  );
  const [billingRecords, setBillingRecords] = useState<PlanBillingRecord[]>(
    INITIAL_BILLING_RECORDS,
  );
  const [adminAuditLog, setAdminAuditLog] = useState<AdminAuditEntry[]>(INITIAL_AUDIT_LOG);
  const [adminGlobalSettings, setAdminGlobalSettings] =
    useState<AdminGlobalSettings>(INITIAL_ADMIN_SETTINGS);

  useEffect(() => {
    const syncRoute = () => {
      const host = window.location.hostname.toLowerCase();
      const hash = window.location.hash.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      setIsAdminRoute(
        host.startsWith('admin.') ||
          hash === '#admin' ||
          hash.startsWith('#admin/') ||
          params.get('panel') === 'admin',
      );
    };
    window.addEventListener('hashchange', syncRoute);
    return () => window.removeEventListener('hashchange', syncRoute);
  }, []);

  // Hydrate initial persisted data from local Express backend
  useEffect(() => {
    let active = true;
    api
      .bootstrap()
      .then((res) => {
        if (!active || !res.ok) return;
        const d = res.data;
        if (Array.isArray(d.businesses)) setBusinesses(d.businesses as Business[]);
        if (Array.isArray(d.suspendedBusinessIds)) {
          setSuspendedBusinessIds(d.suspendedBusinessIds as string[]);
        }
        if (Array.isArray(d.registeredUsers) && d.registeredUsers.length > 0) {
          setRegisteredUsers(d.registeredUsers as RegisteredUserAccount[]);
        }
        if (Array.isArray(d.chats)) setChats(d.chats as ChatThread[]);
        if (Array.isArray(d.contacts)) setContacts(d.contacts as Contact[]);
        if (Array.isArray(d.favorites)) setFavorites(d.favorites as string[]);
        if (Array.isArray(d.activity)) setActivity(d.activity as ActivityItem[]);
        if (Array.isArray(d.securityNotices)) {
          setSecurityNotices(d.securityNotices as SecurityNotice[]);
        }
        if (d.globalSettings) {
          setAdminGlobalSettings(d.globalSettings as AdminGlobalSettings);
        }
      })
      .catch(() => {
        // Fallback smoothly to in-memory seed if API is temporarily unreachable
      })
      .finally(() => {
        if (active) setServerHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Debounced workspace persistence for authenticated user sessions
  useEffect(() => {
    if (!serverHydrated || !isUserAuthenticated || !getUserToken()) return;
    const timer = setTimeout(() => {
      api
        .syncWorkspace({
          businesses,
          chats,
          activity,
          favorites,
          securityNotices,
        })
        .catch(() => {
          // ignore transient offline sync errors
        });
    }, 600);
    return () => clearTimeout(timer);
  }, [serverHydrated, isUserAuthenticated, businesses, chats, activity, favorites, securityNotices]);

  const hydrateAdminOverview = async () => {
    const res = await api.adminOverview();
    if (!res.ok) return;
    const d = res.data;
    if (Array.isArray(d.businesses)) setBusinesses(d.businesses as Business[]);
    if (Array.isArray(d.suspendedBusinessIds)) {
      setSuspendedBusinessIds(d.suspendedBusinessIds as string[]);
    }
    if (d.businessPlans) setBusinessPlans(d.businessPlans as Record<string, BusinessPlanId>);
    if (Array.isArray(d.verificationRequests)) {
      setVerificationRequests(d.verificationRequests as VerificationRequest[]);
    }
    if (Array.isArray(d.moderationReports)) {
      setModerationReports(d.moderationReports as ModerationReport[]);
    }
    if (Array.isArray(d.billingRecords)) {
      setBillingRecords(d.billingRecords as PlanBillingRecord[]);
    }
    if (Array.isArray(d.securityNotices)) {
      setSecurityNotices(d.securityNotices as SecurityNotice[]);
    }
    if (Array.isArray(d.auditLog)) setAdminAuditLog(d.auditLog as AdminAuditEntry[]);
    if (d.globalSettings) setAdminGlobalSettings(d.globalSettings as AdminGlobalSettings);
  };

  const unlockAdminSession = (token: string) => {
    setAdminToken(token);
    setAdminAuthenticated(true);
    hydrateAdminOverview().catch(() => {});
    notify('Sesión de administrador iniciada.');
  };

  const lockAdminSession = () => {
    api.adminLogout().catch(() => {});
    setAdminToken(null);
    setAdminAuthenticated(false);
    notify('Sesión de administrador cerrada.');
  };

  const exitExternalAdmin = () => {
    try {
      if (window.location.hash.toLowerCase().startsWith('#admin')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      // ignore
    }
    setIsAdminRoute(false);
  };
  const [autoReplyConfig, setAutoReplyConfig] = useState<AutoReplyConfig>({
    enabled: true,
    mode: 'device',
    afterHoursActive: false,
    greeting:
      '¡Hola! Gracias por escribirnos. Te paso al instante productos, servicios, precios o turnos para que no tengas que esperar.',
    afterHoursMessage:
      'Ahora estamos fuera de horario, pero ya registramos tu consulta. Te dejamos precios y alias para que puedas reservar tu pedido o turno y te confirmamos apenas abramos.',
    fallbackMessage:
      'Recibimos tu consulta. Ya avisamos al equipo para darte una respuesta personalizada. Mientras tanto podés ver el catálogo o elegir "Hablar con una persona".',
    respondProducts: true,
    respondServices: true,
    respondPrices: true,
    respondBookings: true,
    respondPayment: true,
  });

  const notify = (msg: string) => {
    setToast(msg);
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('tousapp-theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage restrictions
    }
  }, [darkMode]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const openBusiness = openBusinessId
    ? businesses.find((b) => b.id === openBusinessId) ?? null
    : null;

  const paymentBusiness = paymentModal
    ? businesses.find((b) => b.id === paymentModal.businessId) ?? null
    : null;

  const myBusiness =
    businesses.find((b) => b.id === myBusinessId) ?? businesses[0];

  const canReviewBusiness = (businessId: string) =>
    activity.some(
      (item) =>
        item.direction === 'compra' &&
        item.businessId === businessId &&
        item.status !== 'Cancelado' &&
        item.status !== 'Rechazado',
    );

  // Offline toggle flushes queued messages without duplicates
  const handleToggleOffline = () => {
    setOfflineMode((prev) => {
      const next = !prev;
      if (prev && !next) {
        let flushedCount = 0;
        setChats((current) =>
          current.map((thread) => {
            const seen = new Set<string>();
            const messages = thread.messages.filter((m) => {
              if (!m.clientTempId) return true;
              if (seen.has(m.clientTempId)) return false;
              seen.add(m.clientTempId);
              return true;
            }).map((m) => {
              if (m.pendingOffline) {
                flushedCount++;
                return { ...m, pendingOffline: false };
              }
              return m;
            });
            return { ...thread, messages };
          }),
        );
        if (flushedCount > 0) {
          notify(`Se enviaron ${flushedCount} mensaje(s) pendientes sin duplicados.`);
        } else {
          notify('Conexión restablecida.');
        }
      } else {
        notify('Modo sin conexión simulado: lo que escribas queda en cola.');
      }
      return next;
    });
  };

  const nowTime = () => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const handleSendMessage = (
    chatId: string,
    text: string,
    options?: {
      attachmentImage?: string;
      attachmentCaption?: string;
      voiceNote?: { durationLabel: string; transcript: string };
      quote?: QuoteData;
    },
  ) => {
    const stamp = nowTime();
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      clientTempId: `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'me',
      text,
      timestamp: stamp,
      attachmentImage: options?.attachmentImage,
      attachmentCaption: options?.attachmentCaption,
      voiceNote: options?.voiceNote,
      quote: options?.quote,
      pendingOffline: offlineMode,
    };

    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              unreadCount: 0,
              lastTimestamp: stamp,
              messages: [...c.messages, newMsg],
            }
          : c,
      ),
    );

    if (options?.voiceNote || options?.quote) return;

    // Smart automatic reply so no sale or service inquiry is missed
    const thread = chats.find((c) => c.id === chatId);
    const biz = thread?.businessId
      ? businesses.find((b) => b.id === thread.businessId)
      : undefined;

    if (
      !offlineMode &&
      autoReplyConfig.enabled &&
      thread?.isBusiness &&
      biz &&
      !thread.autoReplyPaused
    ) {
      const q = normalizeText(text);
      let replyText = '';

      if (
        autoReplyConfig.respondPayment &&
        /(pag|alias|cvu|cbu|transfer|sena|qr|tarjeta|mercado pago)/.test(q)
      ) {
        const pm = biz.paymentMethods[0];
        replyText = pm
          ? `Para asegurar tu pedido o servicio podés transferir a ${pm.entity} · Alias: ${pm.alias} · Titular: ${pm.holder} (seña ${formatARS(pm.depositAmount)}). Cuando transfieras, avisame por acá y te confirmamos.`
          : 'Podés abonar por transferencia directa. Escribinos y te pasamos el alias actualizado.';
      } else if (
        autoReplyConfig.respondBookings &&
        /(turno|hora|reserv|agenda|visita|cuando|disponib)/.test(q) &&
        biz.offersBookings
      ) {
        const free = biz.bookingSlots.filter((s) => !s.bookedBy);
        replyText =
          free.length > 0
            ? `Tenemos turnos libres: ${free.map((s) => `${s.dateLabel} ${s.time} (${s.serviceName})`).join(' · ')}. Reservalo desde "Ver ficha" para que nadie te lo gane.`
            : 'Hoy ya no quedan turnos libres, pero dejame tu horario preferido y te anotamos primero para mañana.';
      } else if (
        autoReplyConfig.respondServices &&
        /(servic|presupuest|arregl|destap|perdida|grifer|pintur|enduido|laquead|cata|taller|catering|barra|corte|barba|estampad|souvenir|plomer|pintor)/.test(q) &&
        biz.services.length > 0
      ) {
        replyText = `Estos son nuestros servicios: ${biz.services
          .map((s) => `${s.name} (${formatARS(s.price)} · ${s.durationMin} min)`)
          .join(' | ')}. Si querés coordinar o pedir presupuesto exacto, respondeme acá o tocá "Hablar con una persona".`;
      } else if (
        autoReplyConfig.respondPrices &&
        /(precio|cuanto|sale|valor|cuesta|costo|tarifa)/.test(q)
      ) {
        const items = [
          ...biz.products.map((p) => `${p.name}: ${formatARS(p.price)}`),
          ...biz.services.slice(0, 2).map((s) => `${s.name}: ${formatARS(s.price)}`),
        ];
        replyText = `Lista rápida de precios: ${items.join(' · ')}. ¿Te reservo alguno?`;
      } else if (
        autoReplyConfig.respondProducts &&
        /(talle|stock|queda|tienen|tenes|catalogo|producto|buzo|remera|cafe|pan|mate)/.test(q)
      ) {
        replyText = `Productos disponibles: ${biz.products
          .map((p) => `${p.name} (${formatARS(p.price)}${p.sizes?.length ? ` · ${p.sizes.join('/')}` : ''})`)
          .join(' · ')}. Tocá "Ver ficha" para sumar al carrito.`;
      } else if (autoReplyConfig.afterHoursActive) {
        replyText = autoReplyConfig.afterHoursMessage;
      } else if (/(hola|buen|buenas|ey|consulta|info)/.test(q)) {
        replyText = autoReplyConfig.greeting;
      } else {
        replyText = autoReplyConfig.fallbackMessage;
      }

      setTimeout(() => {
        const replyStamp = nowTime();
        const autoMsg: ChatMessage = {
          id: `auto-live-${Date.now()}`,
          sender: 'auto',
          senderName: 'Respuesta automática',
          text: replyText,
          timestamp: replyStamp,
        };
        setChats((current) =>
          current.map((c) =>
            c.id === chatId && !c.autoReplyPaused
              ? { ...c, lastTimestamp: replyStamp, messages: [...c.messages, autoMsg] }
              : c,
          ),
        );
      }, 450);
    }
  };

  const handleEditMessage = (chatId: string, msgId: string, newText: string) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId ? { ...m, text: newText, edited: true } : m,
              ),
            }
          : c,
      ),
    );
    notify('Mensaje corregido.');
  };

  const handleDeleteMessage = (chatId: string, msgId: string) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId ? { ...m, deleted: true, attachmentImage: undefined } : m,
              ),
            }
          : c,
      ),
    );
    notify('Mensaje eliminado.');
  };

  const handleTriggerAutoReply = (
    chatId: string,
    topic: 'productos' | 'servicios' | 'precios' | 'talles' | 'turnos' | 'pago' | 'persona' | 'reactivar',
  ) => {
    const chat = chats.find((c) => c.id === chatId);
    const biz = chat?.businessId
      ? businesses.find((b) => b.id === chat.businessId)
      : undefined;
    if (!chat || !biz) return;

    const stamp = nowTime();
    let replyText = '';
    if (topic === 'reactivar') {
      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? {
                ...c,
                autoReplyPaused: false,
                lastTimestamp: stamp,
                messages: [
                  ...c.messages,
                  {
                    id: `auto-on-${Date.now()}`,
                    sender: 'auto',
                    senderName: 'Respuesta automática',
                    text: 'Volvimos a activar la respuesta automática para responderte al instante.',
                    timestamp: stamp,
                  },
                ],
              }
            : c,
        ),
      );
      return;
    }

    if (topic === 'productos') {
      replyText = `Catálogo actual: ${biz.products.map((p) => p.name).join(' · ')}. Podés tocar "Ver ficha" para sumar al carrito.`;
    } else if (topic === 'servicios') {
      replyText =
        biz.services.length > 0
          ? biz.services
              .map((s) => `${s.name}: ${formatARS(s.price)} (${s.durationMin} min)`)
              .join(' | ')
          : 'Este comercio no cargó servicios adicionales por el momento.';
    } else if (topic === 'precios') {
      const list = [
        ...biz.products.map((p) => `${p.name}: ${formatARS(p.price)}`),
        ...biz.services.slice(0, 2).map((s) => `${s.name}: ${formatARS(s.price)}`),
      ];
      replyText = list.join(' | ');
    } else if (topic === 'talles') {
      replyText = biz.products
        .map((p) => `${p.name}: ${p.sizes?.join(', ') || 'Único'} (${p.stock} disp.)`)
        .join(' | ');
    } else if (topic === 'turnos') {
      const free = biz.bookingSlots.filter((s) => !s.bookedBy);
      replyText =
        free.length > 0
          ? `Turnos libres: ${free.map((s) => `${s.dateLabel} ${s.time}`).join(', ')}. Reservás desde "Ver ficha".`
          : 'Por el momento no quedan turnos libres hoy.';
    } else if (topic === 'pago') {
      const pm = biz.paymentMethods[0];
      replyText = pm
        ? `Datos de cobro: ${pm.entity} · Alias: ${pm.alias} · Titular: ${pm.holder} · Seña sugerida: ${formatARS(pm.depositAmount)}. También podés abrir el QR desde el botón superior.`
        : 'Pedinos el alias por acá y te lo enviamos.';
    } else {
      replyText = `Perfecto, pausamos el asistente y ya le avisamos a una persona de ${biz.name} para que te responda personalmente en este chat.`;
    }

    const botMsg: ChatMessage = {
      id: `auto-${Date.now()}`,
      sender: topic === 'persona' ? 'system' : 'auto',
      senderName: topic === 'persona' ? undefined : 'Respuesta automática',
      text: replyText,
      timestamp: stamp,
    };

    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              autoReplyPaused: topic === 'persona' ? true : c.autoReplyPaused,
              lastTimestamp: stamp,
              messages: [...c.messages, botMsg],
            }
          : c,
      ),
    );
  };

  const handleOpenOrCreateChatForBusiness = (business: Business) => {
    const existing = chats.find((c) => c.businessId === business.id);
    if (existing) {
      setActiveChatId(existing.id);
    } else {
      const newChat: ChatThread = {
        id: `chat-${business.id}`,
        title: business.name,
        subtitle: `${business.verified ? 'Comercio verificado' : 'Comercio'} · ${business.neighborhood}`,
        initials: business.name
          .split(' ')
          .map((w) => w[0])
          .slice(0, 2)
          .join('')
          .toUpperCase(),
        avatarTone: 'bg-[#5B3DF5] text-white',
        isBusiness: true,
        businessId: business.id,
        verified: business.verified,
        e2eeStatus: business.autoReplyMode === 'server' ? 'server-auto' : 'e2ee',
        lastTimestamp: nowTime(),
        unreadCount: 0,
        messages: [
          {
            id: `init-${Date.now()}`,
            sender: business.autoReplyMode === 'server' ? 'system' : 'auto',
            senderName: 'Respuesta automática',
            text:
              business.autoReplyMode === 'server'
                ? 'Las respuestas automáticas corren en el servidor. Este chat no es de extremo a extremo.'
                : `¡Hola! Soy el asistente en el dispositivo de ${business.name}. Consultame productos, precios o turnos.`,
            timestamp: nowTime(),
          },
        ],
      };
      setChats((prev) => [newChat, ...prev]);
      setActiveChatId(newChat.id);
    }
    setOpenBusinessId(null);
    setActiveTab('chats');
  };

  const handleStartContactChat = (contact: Contact) => {
    if (contact.businessId) {
      const biz = businesses.find((b) => b.id === contact.businessId);
      if (biz) {
        handleOpenOrCreateChatForBusiness(biz);
        return;
      }
    }
    const existing = chats.find((c) => c.title === contact.name);
    if (existing) {
      setActiveChatId(existing.id);
    } else {
      const newChat: ChatThread = {
        id: `chat-${contact.id}`,
        title: contact.name,
        subtitle: 'Cifrado de extremo a extremo',
        initials: contact.initials,
        avatarTone: contact.avatarTone,
        isBusiness: false,
        e2eeStatus: 'e2ee',
        lastTimestamp: nowTime(),
        unreadCount: 0,
        messages: [
          {
            id: `sys-${Date.now()}`,
            sender: 'system',
            text: 'Conversación cifrada de extremo a extremo.',
            timestamp: nowTime(),
          },
        ],
      };
      setChats((prev) => [newChat, ...prev]);
      setActiveChatId(newChat.id);
    }
    setActiveTab('chats');
  };

  const handleToggleBlock = (contactId: string) => {
    setContacts((prev) =>
      prev.map((c) => (c.id === contactId ? { ...c, blocked: !c.blocked } : c)),
    );
    notify('Estado de bloqueo actualizado.');
  };

  const handleToggleFavorite = (businessId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(businessId);
      notify(exists ? 'Quitado de favoritos.' : 'Guardado en favoritos.');
      return exists ? prev.filter((id) => id !== businessId) : [...prev, businessId];
    });
  };

  const handleAddToCart = (business: Business, product: Product, size?: string) => {
    const key = `${product.id}-${size || 'unico'}`;
    setCart((prev) => {
      const found = prev.find((i) => i.id === key);
      if (found) {
        return prev.map((i) =>
          i.id === key ? { ...i, quantity: i.quantity + 1 } : i,
        );
      }
      return [
        ...prev,
        {
          id: key,
          businessId: business.id,
          businessName: business.name,
          productId: product.id,
          productName: product.name,
          size,
          unitPrice: product.price,
          quantity: 1,
          image: product.image,
        },
      ];
    });
    notify(`Sumado al carrito: ${product.name}`);
  };

  const handleUpdateCartQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0),
    );
  };

  const handleCheckout = () => {
    const grouped = cart.reduce<Record<string, CartItem[]>>((acc, item) => {
      acc[item.businessId] = [...(acc[item.businessId] || []), item];
      return acc;
    }, {});

    const created: ActivityItem[] = Object.entries(grouped).map(([bizId, items], idx) => {
      const total = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
      const biz = businesses.find((b) => b.id === bizId);
      return {
        id: `PED-${Math.floor(3000 + Math.random() * 900) + idx}`,
        direction: 'compra',
        kind: 'pedido',
        businessId: bizId,
        businessName: items[0].businessName,
        counterpartyName: items[0].businessName,
        summary: items
          .map((i) => `${i.quantity}× ${i.productName}${i.size ? ` (${i.size})` : ''}`)
          .join(' · '),
        totalAmount: total,
        depositAmount: biz?.paymentMethods[0]?.depositAmount,
        status: 'Pendiente',
        createdAt: Date.now() + idx,
        dateLabel: `Hoy · ${nowTime()}`,
        paymentNotified: false,
        canCancelByRegret: true,
      };
    });

    setActivity((prev) => [...created, ...prev]);
    setCart([]);
    setCartOpen(false);
    setActiveTab('actividad');
    notify(
      created.length === 1
        ? 'Pedido creado. Avisá cuando transfieras al alias o QR.'
        : `Se crearon ${created.length} pedidos (uno por comercio).`,
    );
  };

  const handleBookSlot = (business: Business, slot: BookingSlot) => {
    setBusinesses((prev) =>
      prev.map((b) =>
        b.id === business.id
          ? {
              ...b,
              bookingSlots: b.bookingSlots.map((s) =>
                s.id === slot.id ? { ...s, bookedBy: userName.split(' ')[0] } : s,
              ),
            }
          : b,
      ),
    );
    const newActivity: ActivityItem = {
      id: `TUR-${Math.floor(4000 + Math.random() * 900)}`,
      direction: 'compra',
      kind: 'turno',
      businessId: business.id,
      businessName: business.name,
      counterpartyName: business.name,
      summary: `${slot.serviceName} · ${slot.dateLabel} ${slot.time}`,
      totalAmount: slot.price,
      depositAmount: slot.depositAmount,
      status: 'Pendiente',
      createdAt: Date.now(),
      dateLabel: `Hoy · ${nowTime()}`,
      paymentNotified: false,
    };
    setActivity((prev) => [newActivity, ...prev]);
    setOpenBusinessId(null);
    setPaymentModal({ businessId: business.id, activityId: newActivity.id });
    notify('Turno reservado. Transferí la seña para confirmarlo.');
  };

  const handleSubmitReview = (
    businessId: string,
    rating: number,
    comment: string,
    attributes: string[],
  ) => {
    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id !== businessId) return b;
        const newReviews = [
          {
            id: `rev-${Date.now()}`,
            authorName: userName,
            rating,
            comment,
            dateLabel: 'Ahora',
            verifiedPurchase: true,
            attributes,
          },
          ...b.reviews,
        ];
        const avg = (b.rating * b.reviewCount + rating) / (b.reviewCount + 1);
        return {
          ...b,
          reviews: newReviews,
          reviewCount: b.reviewCount + 1,
          rating: Number(avg.toFixed(1)),
        };
      }),
    );
    notify('¡Gracias! Publicaste tu reseña verificada.');
  };

  const handleNotifyPaid = (methodAlias: string, receiptFileName?: string) => {
    if (paymentModal?.activityId) {
      setActivity((prev) =>
        prev.map((item) =>
          item.id === paymentModal.activityId
            ? {
                ...item,
                paymentNotified: true,
                paymentMethodLabel: methodAlias,
                receiptFileName: receiptFileName || item.receiptFileName,
              }
            : item,
        ),
      );
    }
    setPaymentModal(null);
    notify(
      receiptFileName
        ? `Comprobante (${receiptFileName}) enviado al comercio.`
        : `Aviso enviado al comercio (${methodAlias}).`,
    );
  };

  const handleUpdateOrderStatus = (activityId: string, status: OrderStatus) => {
    setActivity((prev) =>
      prev.map((i) => (i.id === activityId ? { ...i, status } : i)),
    );
    notify(`Estado actualizado a ${status}.`);
  };

  const handleToggleHideActivity = (activityId: string) => {
    setActivity((prev) =>
      prev.map((i) =>
        i.id === activityId ? { ...i, hiddenFromView: !i.hiddenFromView } : i,
      ),
    );
  };

  const handleRateActivity = (activityId: string, businessId: string, rating: number) => {
    setActivity((prev) =>
      prev.map((i) => (i.id === activityId ? { ...i, rated: rating } : i)),
    );
    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id !== businessId) return b;
        const avg = (b.rating * b.reviewCount + rating) / (b.reviewCount + 1);
        return { ...b, rating: Number(avg.toFixed(1)), reviewCount: b.reviewCount + 1 };
      }),
    );
    notify(`Calificaste con ${rating} estrella${rating > 1 ? 's' : ''}.`);
  };

  const handleUpdateProductPrice = (
    businessId: string,
    productId: string,
    newPrice: number,
  ) => {
    setBusinesses((prev) =>
      prev.map((b) =>
        b.id === businessId
          ? {
              ...b,
              products: b.products.map((p) =>
                p.id === productId ? { ...p, price: newPrice } : p,
              ),
            }
          : b,
      ),
    );
  };

  const handleAddProduct = (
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
  ) => {
    const gallery =
      product.images && product.images.length > 0
        ? product.images
        : product.image
          ? [product.image]
          : undefined;
    const newProduct: Product = {
      id: `prod-${Date.now()}`,
      businessId,
      name: product.name,
      description: product.description,
      price: product.price,
      stock: product.stock,
      category: product.category,
      sizes: product.sizes,
      image: gallery?.[0],
      images: gallery,
    };
    setBusinesses((prev) =>
      prev.map((b) =>
        b.id === businessId ? { ...b, products: [newProduct, ...b.products] } : b,
      ),
    );
    notify(
      gallery && gallery.length > 1
        ? `Producto "${product.name}" agregado con ${gallery.length} fotos.`
        : `Producto "${product.name}" agregado al catálogo.`,
    );
  };

  const handleUpdateProductImages = (
    businessId: string,
    productId: string,
    images: string[],
  ) => {
    setBusinesses((prev) =>
      prev.map((b) =>
        b.id === businessId
          ? {
              ...b,
              products: b.products.map((p) =>
                p.id === productId
                  ? { ...p, images: images.length > 0 ? images : undefined, image: images[0] }
                  : p,
              ),
            }
          : b,
      ),
    );
  };

  const handleImportCsvProducts = (
    businessId: string,
    rows: {
      name: string;
      description: string;
      price: number;
      stock: number;
      category: string;
      sizes?: string[];
    }[],
  ) => {
    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id !== businessId) return b;
        const imported: Product[] = rows.map((r, idx) => ({
          id: `csv-${Date.now()}-${idx}`,
          businessId,
          name: r.name,
          description: r.description,
          price: r.price,
          stock: r.stock,
          category: r.category,
          sizes: r.sizes,
        }));
        return { ...b, products: [...imported, ...b.products] };
      }),
    );
    notify(`Se cargaron ${rows.length} producto(s) al catálogo.`);
  };

  const handleUpdatePaymentAlias = (
    businessId: string,
    methodId: string,
    newAlias: string,
    newQrLabel: string,
  ) => {
    setBusinesses((prev) =>
      prev.map((b) =>
        b.id === businessId
          ? {
              ...b,
              aliasChangedRecently: true,
              paymentMethods: b.paymentMethods.map((m) =>
                m.id === methodId
                  ? {
                      ...m,
                      alias: newAlias,
                      qrLabel: newQrLabel,
                      updatedAt: '2026-12-28',
                    }
                  : m,
              ),
            }
          : b,
      ),
    );
    setSecurityNotices((prev) => [
      {
        id: `sec-${Date.now()}`,
        timestamp: `Hoy · ${nowTime()}`,
        title: 'Aviso por cambio de alias/QR',
        detail: `Se actualizó el medio principal a ${newAlias} tras re-autenticación. Se muestra alerta por 48 h.`,
      },
      ...prev,
    ]);
    notify('Alias actualizado y alerta de 48 h activada.');
  };

  const handleAcceptQuote = (
    chatId: string,
    msgId: string,
    quote: QuoteData,
    business: Business,
  ) => {
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === msgId && m.quote
                  ? { ...m, quote: { ...m.quote, status: 'Aceptado' } }
                  : m,
              ),
            }
          : c,
      ),
    );
    const newItem: ActivityItem = {
      id: quote.id,
      direction: 'compra',
      kind: 'turno',
      businessId: business.id,
      businessName: business.name,
      counterpartyName: business.name,
      summary: quote.title,
      totalAmount: quote.price,
      depositAmount: quote.depositAmount,
      status: 'Pendiente',
      createdAt: Date.now(),
      dateLabel: `Hoy · ${nowTime()}`,
      paymentNotified: false,
      warrantyDays: 30,
      reminderEnabled: true,
    };
    setActivity((prev) => [newItem, ...prev]);
    setPaymentModal({ businessId: business.id, activityId: newItem.id });
    notify(`Presupuesto ${quote.id} aceptado. Transferí la seña para confirmar.`);
  };

  const handleSendSampleQuote = (chatId: string, business: Business) => {
    const srv = business.services[0];
    const prod = business.products[0];
    const title = srv?.name || prod?.name || `Pedido en ${business.name}`;
    const price = srv?.price || prod?.price || 15000;
    const depositAmount = srv?.depositAmount || Math.round(price * 0.3);
    const quoteMsg: ChatMessage = {
      id: `quote-${Date.now()}`,
      sender: 'other',
      senderName: business.name,
      text: 'Te enviamos el presupuesto listo para aceptar desde este chat:',
      timestamp: nowTime(),
      quote: {
        id: `PRES-${Math.floor(500 + Math.random() * 400)}`,
        title,
        scope: srv?.description || prod?.description || 'Incluye revisión y entrega garantizada.',
        materialsIncluded: true,
        price,
        depositAmount,
        validUntil: 'Válido por 48 h',
        status: 'Pendiente',
      },
    };
    setChats((prev) =>
      prev.map((c) =>
        c.id === chatId
          ? { ...c, lastTimestamp: quoteMsg.timestamp, messages: [...c.messages, quoteMsg] }
          : c,
      ),
    );
    notify('Presupuesto interactivo recibido en el chat.');
  };

  const handleRepeatLastOrder = (business: Business) => {
    const prod = business.products[0];
    if (!prod) return;
    handleAddToCart(business, prod, prod.sizes?.[0]);
    setCartOpen(true);
    notify(`Último pedido sumado al carrito: ${prod.name}`);
  };

  const handleCycleEphemeral = (chatId: string) => {
    setChats((prev) =>
      prev.map((c) => {
        if (c.id !== chatId) return c;
        const next: 'off' | '24h' | '7d' =
          !c.ephemeralMode || c.ephemeralMode === 'off'
            ? '24h'
            : c.ephemeralMode === '24h'
              ? '7d'
              : 'off';
        notify(
          next === 'off'
            ? 'Mensajes temporales desactivados.'
            : `Mensajes temporales configurados a ${next}.`,
        );
        return { ...c, ephemeralMode: next };
      }),
    );
  };

  const handleJoinWaitlist = (business: Business, slot: BookingSlot) => {
    notify(`Te sumamos a la lista de espera de ${business.name} (${slot.dateLabel} ${slot.time}).`);
  };

  const handleToggleReminder = (activityId: string) => {
    setActivity((prev) =>
      prev.map((i) =>
        i.id === activityId ? { ...i, reminderEnabled: !i.reminderEnabled } : i,
      ),
    );
    notify('Recordatorio de turno actualizado.');
  };

  const handleOpenWarrantyChat = (businessId: string, itemSummary: string) => {
    const biz = businesses.find((b) => b.id === businessId);
    if (!biz) return;
    handleOpenOrCreateChatForBusiness(biz);
    const targetChatId =
      chats.find((c) => c.businessId === biz.id)?.id || `chat-${biz.id}`;
    setTimeout(() => {
      handleSendMessage(
        targetChatId,
        `Hola, te escribo por la garantía / nuevo turno de: ${itemSummary}.`,
      );
    }, 60);
  };

  const handleConfirmPromote = (
    target: FeaturedTarget,
    days: number,
    hasPlan: boolean,
  ) => {
    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id !== target.businessId) return b;
        if (target.scope === 'comercio') {
          return { ...b, featured: true, featuredDays: days, featuredPlanLabel: 'Publicidad' };
        }
        if (target.scope === 'todos-servicios') {
          return {
            ...b,
            services: b.services.map((s) => ({ ...s, featured: true, featuredDays: days })),
          };
        }
        if (target.scope === 'producto' && target.itemId) {
          return {
            ...b,
            products: b.products.map((p) =>
              p.id === target.itemId ? { ...p, featured: true, featuredDays: days } : p,
            ),
          };
        }
        if (target.scope === 'servicio' && target.itemId) {
          return {
            ...b,
            services: b.services.map((s) =>
              s.id === target.itemId ? { ...s, featured: true, featuredDays: days } : s,
            ),
          };
        }
        return b;
      }),
    );
    setPromoteTarget(null);
    notify(
      `Destacado (${days}d · ${hasPlan ? 'Pro/Negocio' : 'Sin plan'}) aplicado como Publicidad.`,
    );
  };

  const handleRemoveFeatured = (target: FeaturedTarget) => {
    setBusinesses((prev) =>
      prev.map((b) => {
        if (b.id !== target.businessId) return b;
        if (target.scope === 'comercio') {
          return { ...b, featured: false, featuredDays: undefined };
        }
        if (target.scope === 'todos-servicios') {
          return {
            ...b,
            services: b.services.map((s) => ({ ...s, featured: false, featuredDays: undefined })),
          };
        }
        if (target.scope === 'producto' && target.itemId) {
          return {
            ...b,
            products: b.products.map((p) =>
              p.id === target.itemId ? { ...p, featured: false, featuredDays: undefined } : p,
            ),
          };
        }
        if (target.scope === 'servicio' && target.itemId) {
          return {
            ...b,
            services: b.services.map((s) =>
              s.id === target.itemId ? { ...s, featured: false, featuredDays: undefined } : s,
            ),
          };
        }
        return b;
      }),
    );
    setPromoteTarget(null);
    notify('Se quitó el destacado.');
  };

  const handleUpdateServicePrice = (
    businessId: string,
    serviceId: string,
    newPrice: number,
  ) => {
    setBusinesses((prev) =>
      prev.map((b) =>
        b.id === businessId
          ? {
              ...b,
              services: b.services.map((s) =>
                s.id === serviceId ? { ...s, price: newPrice } : s,
              ),
            }
          : b,
      ),
    );
  };

  const handleAddService = (
    businessId: string,
    service: {
      name: string;
      description: string;
      price: number;
      durationMin: number;
      depositAmount: number;
      category: string;
    },
  ) => {
    setBusinesses((prev) =>
      prev.map((b) =>
        b.id === businessId
          ? {
              ...b,
              services: [
                ...b.services,
                { id: `srv-${Date.now()}`, businessId, ...service },
              ],
            }
          : b,
      ),
    );
    notify(`Servicio agregado: ${service.name}`);
  };

  const handleConsultService = (business: Business, service: ServiceItem) => {
    handleOpenOrCreateChatForBusiness(business);
    const targetChatId =
      chats.find((c) => c.businessId === business.id)?.id || `chat-${business.id}`;
    setTimeout(() => {
      handleSendMessage(
        targetChatId,
        `Hola, quiero consultar por el servicio "${service.name}" (${formatARS(service.price)} · ${service.durationMin} min).`,
      );
    }, 60);
  };

  const promoteBusiness = promoteTarget
    ? businesses.find((b) => b.id === promoteTarget.businessId) ?? null
    : null;

  const isTargetFeatured = useMemo(() => {
    if (!promoteTarget || !promoteBusiness) return false;
    if (promoteTarget.scope === 'comercio') return promoteBusiness.featured;
    if (promoteTarget.scope === 'todos-servicios') {
      return promoteBusiness.services.some((s) => s.featured);
    }
    if (promoteTarget.scope === 'producto' && promoteTarget.itemId) {
      return Boolean(
        promoteBusiness.products.find((p) => p.id === promoteTarget.itemId)?.featured,
      );
    }
    if (promoteTarget.scope === 'servicio' && promoteTarget.itemId) {
      return Boolean(
        promoteBusiness.services.find((s) => s.id === promoteTarget.itemId)?.featured,
      );
    }
    return false;
  }, [promoteTarget, promoteBusiness]);

  const addAuditEntry = (action: string, entity: string, detail: string) => {
    setAdminAuditLog((prev) => [
      {
        id: `AUD-${Math.floor(520 + Math.random() * 450)}`,
        timestamp: `Hoy · ${nowTime()}`,
        operatorEmail: ADMIN_OPERATOR_EMAIL,
        action,
        entity,
        detail,
      },
      ...prev,
    ]);
  };

  const handleToggleVerifyBusiness = (businessId: string) => {
    const target = businesses.find((b) => b.id === businessId);
    if (!target) return;
    api
      .adminBusinessAction(businessId, { action: 'toggle-verify' })
      .then((res) => {
        if (!res.ok) return;
        const nextBiz = res.data.business as Business;
        setBusinesses((prev) => prev.map((b) => (b.id === businessId ? nextBiz : b)));
        if (Array.isArray(res.data.auditLog)) setAdminAuditLog(res.data.auditLog as AdminAuditEntry[]);
        notify(nextBiz.verified ? `${target.name} verificado.` : `Se quitó verificación a ${target.name}.`);
      })
      .catch(() => notify('Error al actualizar verificación.'));
  };

  const handleToggleSuspendBusiness = (businessId: string) => {
    const target = businesses.find((b) => b.id === businessId);
    if (!target) return;
    api
      .adminBusinessAction(businessId, { action: 'toggle-suspend' })
      .then((res) => {
        if (!res.ok) return;
        const list = (res.data.suspendedBusinessIds as string[]) || [];
        setSuspendedBusinessIds(list);
        if (Array.isArray(res.data.auditLog)) setAdminAuditLog(res.data.auditLog as AdminAuditEntry[]);
        notify(
          list.includes(businessId)
            ? `${target.name} suspendido temporalmente.`
            : `${target.name} reactivado en catálogo.`,
        );
      })
      .catch(() => notify('Error al actualizar estado.'));
  };

  const handleChangeBusinessPlan = (businessId: string, planId: BusinessPlanId) => {
    const target = businesses.find((b) => b.id === businessId);
    if (!target) return;
    api
      .adminBusinessAction(businessId, { action: 'change-plan', planId })
      .then((res) => {
        if (!res.ok) return;
        if (res.data.businessPlans) setBusinessPlans(res.data.businessPlans as Record<string, BusinessPlanId>);
        if (Array.isArray(res.data.auditLog)) setAdminAuditLog(res.data.auditLog as AdminAuditEntry[]);
        notify(`Plan de ${target.name} actualizado a ${planId}.`);
      })
      .catch(() => notify('Error al actualizar plan.'));
  };

  const handleToggleBusinessFeatured = (businessId: string, days: number) => {
    const target = businesses.find((b) => b.id === businessId);
    if (!target) return;
    api
      .adminBusinessAction(businessId, { action: 'toggle-featured', days })
      .then((res) => {
        if (!res.ok) return;
        const nextBiz = res.data.business as Business;
        setBusinesses((prev) => prev.map((b) => (b.id === businessId ? nextBiz : b)));
        if (Array.isArray(res.data.auditLog)) setAdminAuditLog(res.data.auditLog as AdminAuditEntry[]);
        notify(nextBiz.featured ? `${target.name} destacado por ${days}d.` : `Destacado quitado en ${target.name}.`);
      })
      .catch(() => notify('Error al actualizar destacado.'));
  };

  const handleClearAliasAlert = (businessId: string) => {
    const target = businesses.find((b) => b.id === businessId);
    if (!target) return;
    api
      .adminBusinessAction(businessId, { action: 'clear-alias-alert' })
      .then((res) => {
        if (!res.ok) return;
        const nextBiz = res.data.business as Business;
        setBusinesses((prev) => prev.map((b) => (b.id === businessId ? nextBiz : b)));
        if (Array.isArray(res.data.auditLog)) setAdminAuditLog(res.data.auditLog as AdminAuditEntry[]);
        notify(`Alerta de alias resuelta en ${target.name}.`);
      })
      .catch(() => notify('Error al cerrar alerta.'));
  };

  const handleToggleVerificationDoc = (
    requestId: string,
    docKey: 'identity' | 'taxProof' | 'aliasOwnership',
  ) => {
    api
      .adminVerificationAction(requestId, { toggleDoc: docKey })
      .then((res) => {
        if (!res.ok) return;
        if (Array.isArray(res.data.verificationRequests)) {
          setVerificationRequests(res.data.verificationRequests as VerificationRequest[]);
        }
      })
      .catch(() => {});
  };

  const handleUpdateVerificationStatus = (
    requestId: string,
    status: VerificationStatus,
    note?: string,
  ) => {
    api
      .adminVerificationAction(requestId, { status, note })
      .then((res) => {
        if (!res.ok) return;
        if (Array.isArray(res.data.verificationRequests)) {
          setVerificationRequests(res.data.verificationRequests as VerificationRequest[]);
        }
        if (Array.isArray(res.data.businesses)) setBusinesses(res.data.businesses as Business[]);
        if (Array.isArray(res.data.auditLog)) setAdminAuditLog(res.data.auditLog as AdminAuditEntry[]);
        notify(`Solicitud ${requestId}: ${status}.`);
      })
      .catch(() => notify('Error al actualizar verificación.'));
  };

  const handleUpdateReportStatus = (
    reportId: string,
    status: ReportStatus,
    note?: string,
  ) => {
    api
      .adminReportAction(reportId, { status, note })
      .then((res) => {
        if (!res.ok) return;
        if (Array.isArray(res.data.moderationReports)) {
          setModerationReports(res.data.moderationReports as ModerationReport[]);
        }
        if (Array.isArray(res.data.auditLog)) setAdminAuditLog(res.data.auditLog as AdminAuditEntry[]);
        notify(`Reporte ${reportId} actualizado a ${status}.`);
      })
      .catch(() => notify('Error al actualizar reporte.'));
  };

  const handleUpdateBillingStatus = (recordId: string, status: BillingStatus) => {
    api
      .adminBillingAction(recordId, { status })
      .then((res) => {
        if (!res.ok) return;
        if (Array.isArray(res.data.billingRecords)) {
          setBillingRecords(res.data.billingRecords as PlanBillingRecord[]);
        }
        if (Array.isArray(res.data.businesses)) setBusinesses(res.data.businesses as Business[]);
        if (res.data.businessPlans) setBusinessPlans(res.data.businessPlans as Record<string, BusinessPlanId>);
        if (Array.isArray(res.data.auditLog)) setAdminAuditLog(res.data.auditLog as AdminAuditEntry[]);
        notify(`${recordId} marcado como ${status}.`);
      })
      .catch(() => notify('Error al actualizar pago.'));
  };

  const handleUpdateGlobalSettings = (patch: Partial<AdminGlobalSettings>) => {
    api
      .adminUpdateSettings(patch)
      .then((res) => {
        if (!res.ok) return;
        if (res.data.globalSettings) {
          setAdminGlobalSettings(res.data.globalSettings as AdminGlobalSettings);
        }
        if (Array.isArray(res.data.auditLog)) setAdminAuditLog(res.data.auditLog as AdminAuditEntry[]);
        notify('Configuración global actualizada.');
      })
      .catch(() => notify('Error al guardar configuración global.'));
  };

  const handleUserLogin = (account: RegisteredUserAccount, token: string) => {
    setUserToken(token);
    setUserName(account.name);
    setUserPhone(account.phone);
    setUserEmail(account.email);
    setUserAccountType(account.accountType);
    if (account.businessId) setMyBusinessId(account.businessId);
    setRegisteredUsers([account]);
    setIsUserAuthenticated(true);
    api
      .bootstrap()
      .then((res) => {
        if (!res.ok) return;
        const d = res.data;
        if (Array.isArray(d.businesses)) setBusinesses(d.businesses as Business[]);
        if (Array.isArray(d.chats)) setChats(d.chats as ChatThread[]);
        if (Array.isArray(d.activity)) setActivity(d.activity as ActivityItem[]);
        if (Array.isArray(d.favorites)) setFavorites(d.favorites as string[]);
      })
      .catch(() => {});
    notify(`¡Hola de nuevo, ${account.name.split(' ')[0]}!`);
  };

  const handleUserRegister = async (payload: RegisterSubmitPayload): Promise<string | null> => {
    try {
      const res = await api.register(payload as unknown as Record<string, unknown>);
      if (!res.ok || !res.data.token || !res.data.user) {
        return res.data.error || 'No se pudo completar el registro.';
      }
      setUserToken(res.data.token);
      const srvUser = res.data.user as unknown as RegisteredUserAccount;
      const srvBiz = res.data.business as unknown as Business | undefined;

      if (srvBiz) {
        setBusinesses((prev) => [srvBiz, ...prev]);
        setBusinessPlans((prev) => ({ ...prev, [srvBiz.id]: 'inicial' }));
        setMyBusinessId(srvBiz.id);
      }

      setRegisteredUsers([srvUser]);
      setUserName(srvUser.name);
      setUserPhone(srvUser.phone);
      setUserEmail(srvUser.email);
      setUserAccountType(srvUser.accountType);
      setIsUserAuthenticated(true);
      notify(
        srvBiz
          ? `Cuenta creada y guardada: tousapp.com.ar/${srvBiz.slug}.`
          : `¡Bienvenido/a a tousapp, ${srvUser.name.split(' ')[0]}!`,
      );
      return null;
    } catch {
      return 'Error de conexión al registrar la cuenta.';
    }
  };

  const handleChangePassword = async (
    currentPassword: string,
    newPassword: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await api.changePassword(currentPassword, newPassword);
      if (!res.ok || !res.data.token) {
        return { ok: false, error: res.data.error || 'No se pudo cambiar la contraseña.' };
      }
      setUserToken(res.data.token);
      notify('Contraseña actualizada. Se cerraron las otras sesiones.');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Error de conexión con el servidor.' };
    }
  };

  const handleLogoutAllSessions = async () => {
    try {
      await api.logoutAll();
    } catch {
      // clear local session regardless
    }
    setUserToken(null);
    setIsUserAuthenticated(false);
    setRegisteredUsers([]);
    notify('Se cerraron todas tus sesiones activas.');
  };

  const handleUserSignOut = () => {
    api.logout().catch(() => {});
    setUserToken(null);
    setIsUserAuthenticated(false);
    setRegisteredUsers([]);
    notify('Sesión cerrada.');
  };

  if (isAdminRoute) {
    if (!adminAuthenticated) {
      return (
        <>
          <AdminLoginGate
            darkMode={darkMode}
            onToggleDarkMode={() => setDarkMode((v) => !v)}
            onAuthenticated={unlockAdminSession}
            onBackToApp={exitExternalAdmin}
          />
          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-lg whitespace-nowrap max-w-[90vw] truncate animate-sheet-up"
            >
              {toast}
            </div>
          )}
        </>
      );
    }

    return (
      <>
        <AdminDashboard
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((v) => !v)}
          onExitAdmin={exitExternalAdmin}
          onLockSession={lockAdminSession}
          businesses={businesses}
          suspendedBusinessIds={suspendedBusinessIds}
          businessPlans={businessPlans}
          verificationRequests={verificationRequests}
          moderationReports={moderationReports}
          billingRecords={billingRecords}
          securityNotices={securityNotices}
          auditLog={adminAuditLog}
          globalSettings={adminGlobalSettings}
          onToggleVerifyBusiness={handleToggleVerifyBusiness}
          onToggleSuspendBusiness={handleToggleSuspendBusiness}
          onChangeBusinessPlan={handleChangeBusinessPlan}
          onToggleBusinessFeatured={handleToggleBusinessFeatured}
          onClearAliasAlert={handleClearAliasAlert}
          onOpenBusinessInApp={(businessId) => {
            exitExternalAdmin();
            setIsUserAuthenticated(true);
            setActiveTab('buscar');
            setOpenBusinessId(businessId);
          }}
          onUpdateVerificationStatus={handleUpdateVerificationStatus}
          onToggleVerificationDoc={handleToggleVerificationDoc}
          onUpdateReportStatus={handleUpdateReportStatus}
          onUpdateBillingStatus={handleUpdateBillingStatus}
          onUpdateGlobalSettings={handleUpdateGlobalSettings}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold shadow-lg whitespace-nowrap max-w-[90vw] truncate animate-sheet-up"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  if (!isUserAuthenticated) {
    return (
      <>
        <AuthScreen
          darkMode={darkMode}
          onToggleDarkMode={() => setDarkMode((v) => !v)}
          businesses={businesses}
          registeredUsers={registeredUsers}
          onLoginSuccess={handleUserLogin}
          onRegisterSuccess={handleUserRegister}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-2xl bg-[#141320] dark:bg-white text-white dark:text-[#141320] text-xs font-semibold shadow-lg whitespace-nowrap max-w-[90vw] truncate animate-sheet-up"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen h-[100dvh] flex flex-col bg-[#F6F6FA] dark:bg-[#0C0B14] text-[#141320] dark:text-[#F4F3FA] overflow-hidden">
      {/* Persistent top bar: "tousapp" on every screen with violet gradient (#5B3DF5 to #A21CAF) */}
      <header className="h-14 shrink-0 tous-gradient text-white px-4 lg:px-6 flex items-center justify-between gap-4 z-30">
        <button
          type="button"
          onClick={() => setActiveTab('chats')}
          className="font-display text-xl font-extrabold tracking-tight lowercase whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-white/80 rounded-lg"
        >
          tousapp
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDarkMode((v) => !v)}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/12 hover:bg-white/22 flex items-center justify-center cursor-pointer transition-colors"
            aria-label={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={darkMode ? 'Modo claro' : 'Modo oscuro'}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="min-h-[40px] px-3 rounded-xl bg-[#D91A5B] hover:bg-[#BA144C] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            aria-label="Abrir carrito"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">Carrito{cartCount > 0 ? ` (${cartCount})` : ''}</span>
          </button>
        </div>
      </header>

      {/* Main layout: Desktop left rail + fluid workspace | Mobile full-height + bottom tab bar */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Desktop side navigation rail */}
        <nav
          aria-label="Navegación principal"
          className="hidden lg:flex w-60 shrink-0 flex-col justify-between bg-white dark:bg-[#12111C] border-r border-[#E6E4F0] dark:border-[#262338] p-3"
        >
          <div className="space-y-1">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#F2EFFD] dark:bg-[#231D40] text-[#5B3DF5] dark:text-[#C4B5FD]'
                      : 'text-[#524D6A] dark:text-[#A9A4C2] hover:bg-[#F6F5FB] dark:hover:bg-[#1A1826]'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-2xl bg-[#FAF9FD] dark:bg-[#181625] border border-[#ECEAF4] dark:border-[#242136] space-y-1">
            <p className="font-display text-xs font-bold text-[#141320] dark:text-white truncate">
              {userName}
            </p>
            <p className="text-[11px] text-[#6B6782] dark:text-[#9D98B5]">
              {userAccountType} · Argentina (ARS)
            </p>
          </div>
        </nav>

        {/* Fluid content area */}
        <main
          className={`flex-1 min-w-0 min-h-0 ${
            activeTab === 'chats'
              ? 'lg:p-4 flex flex-col overflow-hidden pb-[68px] lg:pb-4'
              : 'overflow-y-auto tous-scroll p-4 lg:p-6 pb-24 lg:pb-8'
          }`}
        >
          {activeTab === 'chats' && (
            <ChatsView
              chats={chats}
              businesses={businesses}
              activeChatId={activeChatId}
              offlineMode={offlineMode}
              onToggleOffline={handleToggleOffline}
              onSelectChat={(id) => {
                setActiveChatId(id);
                if (id) {
                  setChats((prev) =>
                    prev.map((c) => (c.id === id ? { ...c, unreadCount: 0 } : c)),
                  );
                }
              }}
              onSendMessage={handleSendMessage}
              onEditMessage={handleEditMessage}
              onDeleteMessage={handleDeleteMessage}
              onTriggerAutoReply={handleTriggerAutoReply}
              onAcceptQuote={handleAcceptQuote}
              onSendSampleQuote={handleSendSampleQuote}
              onRepeatLastOrder={handleRepeatLastOrder}
              onCycleEphemeral={handleCycleEphemeral}
              onOpenBusiness={(id) => setOpenBusinessId(id)}
              onOpenPayment={(businessId) => setPaymentModal({ businessId })}
            />
          )}

          {activeTab === 'contactos' && (
            <ContactsView
              contacts={contacts}
              contactsSynced={contactsSynced}
              onToggleSync={() => {
                setContactsSynced((v) => !v);
                notify(
                  contactsSynced
                    ? 'Permiso de agenda desactivado.'
                    : 'Agenda sincronizada con tu permiso.',
                );
              }}
              onStartChat={handleStartContactChat}
              onOpenBusiness={(id) => setOpenBusinessId(id)}
              onToggleBlock={handleToggleBlock}
            />
          )}

          {activeTab === 'buscar' && (
            <SearchView
              businesses={businesses.filter((b) => !suspendedBusinessIds.includes(b.id))}
              favorites={favorites}
              dataSaverMode={dataSaverMode}
              onToggleFavorite={handleToggleFavorite}
              onOpenBusiness={(id) => setOpenBusinessId(id)}
            />
          )}

          {activeTab === 'actividad' && (
            <ActivityView
              items={activity}
              onOpenPayment={(businessId, activityId) =>
                setPaymentModal({ businessId, activityId })
              }
              onUpdateStatus={handleUpdateOrderStatus}
              onToggleHide={handleToggleHideActivity}
              onRateActivity={handleRateActivity}
              onToggleReminder={handleToggleReminder}
              onOpenWarrantyChat={handleOpenWarrantyChat}
            />
          )}

          {activeTab === 'ajustes' && (
            <SettingsView
              darkMode={darkMode}
              onToggleDarkMode={() => setDarkMode((v) => !v)}
              userName={userName}
              userAccountType={userAccountType}
              userPhone={userPhone}
              userEmail={userEmail}
              myBusiness={myBusiness}
              securityNotices={securityNotices}
              onOpenAuth={() => setAuthOpen(true)}
              onUpdateProductPrice={handleUpdateProductPrice}
              onAddProduct={handleAddProduct}
              onUpdateProductImages={handleUpdateProductImages}
              onImportCsvProducts={handleImportCsvProducts}
              onUpdatePaymentAlias={handleUpdatePaymentAlias}
              onRequestPlan={(planName) => {
                api
                  .requestBillingPlan({ businessId: myBusiness.id, planName })
                  .then((res) => {
                    if (res.ok && res.data.record) {
                      setBillingRecords((prev) => [
                        res.data.record as unknown as PlanBillingRecord,
                        ...prev,
                      ]);
                    }
                  })
                  .catch(() => {});
                notify(`Solicitud de "${planName}" enviada al panel admin.`);
              }}
              onSubmitVerification={() => {
                setVerificationSent(true);
                api
                  .submitVerification({ businessId: myBusiness.id, ownerName: userName })
                  .then((res) => {
                    if (res.ok && res.data.request) {
                      setVerificationRequests((prev) => [
                        res.data.request as unknown as VerificationRequest,
                        ...prev.filter((r) => r.businessId !== myBusiness.id || r.status === 'Aprobada'),
                      ]);
                    }
                  })
                  .catch(() => {});
                notify('Documentación enviada a revisión en el panel admin.');
              }}
              verificationSent={verificationSent}
              onOpenPromote={(target) => setPromoteTarget(target)}
              onUpdateServicePrice={handleUpdateServicePrice}
              onAddService={handleAddService}
              autoReplyConfig={autoReplyConfig}
              onUpdateAutoReply={(patch) => {
                setAutoReplyConfig((prev) => {
                  const next = { ...prev, ...patch };
                  if (patch.mode) {
                    setChats((current) =>
                      current.map((c) =>
                        c.businessId === myBusiness.id
                          ? {
                              ...c,
                              e2eeStatus: patch.mode === 'server' ? 'server-auto' : 'e2ee',
                            }
                          : c,
                      ),
                    );
                    notify(
                      patch.mode === 'server'
                        ? 'Modo servidor activo: se avisa en el chat que no es E2EE.'
                        : 'Modo en dispositivo activo: se mantiene cifrado E2EE.',
                    );
                  }
                  return next;
                });
              }}
              onTestAutoReplyInChat={() => {
                handleOpenOrCreateChatForBusiness(myBusiness);
                notify('Escribí "precio", "servicio" o "alias" para probar la respuesta automática.');
              }}
              dataSaverMode={dataSaverMode}
              onToggleDataSaver={() => {
                setDataSaverMode((v) => !v);
                notify(
                  dataSaverMode
                    ? 'Ahorro de datos desactivado.'
                    : 'Ahorro de datos activado (catálogo liviano).',
                );
              }}
              onSignOut={handleUserSignOut}
              onChangePassword={handleChangePassword}
              onLogoutAll={handleLogoutAllSessions}
            />
          )}
        </main>
      </div>

      {/* Mobile fixed bottom navigation bar: Chats, Contactos, Buscar, Actividad, Ajustes */}
      <nav
        aria-label="Navegación inferior"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#12111C]/95 backdrop-blur-md border-t border-[#E6E4F0] dark:border-[#262338] grid grid-cols-5 items-center h-16 pb-safe"
      >
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                active
                  ? 'text-[#5B3DF5] dark:text-[#C4B5FD]'
                  : 'text-[#6B6782] dark:text-[#9D98B5]'
              }`}
            >
              <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.4 : 1.9} aria-hidden="true" />
              <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Drawers */}
      {openBusiness && (
        <BusinessModal
          business={openBusiness}
          isFavorite={favorites.includes(openBusiness.id)}
          canReview={canReviewBusiness(openBusiness.id)}
          onClose={() => setOpenBusinessId(null)}
          onToggleFavorite={() => handleToggleFavorite(openBusiness.id)}
          onAddToCart={handleAddToCart}
          onBookSlot={handleBookSlot}
          onJoinWaitlist={handleJoinWaitlist}
          onSubmitReview={handleSubmitReview}
          onOpenChat={handleOpenOrCreateChatForBusiness}
          onOpenPayment={(businessId) => setPaymentModal({ businessId })}
          onReport={(name) => {
            api
              .submitReport({
                businessId: openBusiness.id,
                reporterName: userName,
                reason: 'Denuncia enviada desde ficha',
                detail: `El usuario ${userName} reportó el comercio ${name} desde la app para revisión humana.`,
              })
              .then((res) => {
                if (res.ok && res.data.report) {
                  setModerationReports((prev) => [
                    res.data.report as unknown as ModerationReport,
                    ...prev,
                  ]);
                }
              })
              .catch(() => {});
            notify(`Denuncia registrada sobre ${name} en el panel admin.`);
          }}
          onOpenPromote={(target) => setPromoteTarget(target)}
          onConsultService={handleConsultService}
        />
      )}

      {cartOpen && (
        <CartDrawer
          items={cart}
          onClose={() => setCartOpen(false)}
          onUpdateQty={handleUpdateCartQty}
          onRemove={(id) => setCart((prev) => prev.filter((i) => i.id !== id))}
          onCheckout={handleCheckout}
        />
      )}

      {paymentBusiness && (
        <PaymentModal
          business={paymentBusiness}
          onClose={() => setPaymentModal(null)}
          onNotifyPaid={handleNotifyPaid}
        />
      )}

      {authOpen && (
        <AuthModal
          onClose={() => setAuthOpen(false)}
          onComplete={(profile) => {
            setUserName(profile.name);
            setUserAccountType(profile.accountType);
            setUserPhone(profile.phone);
            setAuthOpen(false);
            notify(`Sesión actualizada como ${profile.accountType}.`);
          }}
        />
      )}

      {promoteTarget && promoteBusiness && (
        <PromoteModal
          target={promoteTarget}
          businessName={promoteBusiness.name}
          isCurrentlyFeatured={isTargetFeatured}
          onClose={() => setPromoteTarget(null)}
          onConfirm={handleConfirmPromote}
          onRemove={handleRemoveFeatured}
        />
      )}

      {/* Subtle toast feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-2xl bg-[#141320] dark:bg-white text-white dark:text-[#141320] text-xs font-semibold shadow-lg whitespace-nowrap max-w-[90vw] truncate animate-sheet-up"
        >
          {toast}
        </div>
      )}
      <OfflineIndicator />
    </div>
  );
}
