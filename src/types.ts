export type TabId = 'chats' | 'contactos' | 'buscar' | 'actividad' | 'ajustes';

export type OrderStatus = 'Pendiente' | 'Aceptado' | 'Rechazado' | 'Cancelado' | 'Entregado';

export type AccountType = 'Persona' | 'Comercio';

export interface Branch {
  id: string;
  name: string;
  address: string;
  neighborhood: string;
  city: string;
  distanceKm: number;
  hours: string;
}

export interface Product {
  id: string;
  businessId: string;
  name: string;
  description: string;
  price: number;
  sizes?: string[];
  stock: number;
  category: string;
  image?: string;
  images?: string[];
  featured?: boolean;
  featuredDays?: number;
}

export interface ServiceItem {
  id: string;
  businessId: string;
  name: string;
  description: string;
  price: number;
  durationMin: number;
  depositAmount: number;
  category: string;
  featured?: boolean;
  featuredDays?: number;
}

export interface FeaturedTarget {
  scope: 'producto' | 'servicio' | 'comercio' | 'todos-servicios';
  businessId: string;
  itemId?: string;
  label: string;
}

export interface BookingSlot {
  id: string;
  businessId: string;
  serviceName: string;
  dateLabel: string;
  time: string;
  durationMin: number;
  price: number;
  depositAmount: number;
  bookedBy?: string;
}

export interface PaymentMethod {
  id: string;
  entity: string;
  holder: string;
  alias: string;
  cvuOrCbu: string;
  depositAmount: number;
  qrLabel: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  authorName: string;
  rating: number;
  comment: string;
  dateLabel: string;
  verifiedPurchase: boolean;
  attributes?: string[];
}

export interface Business {
  id: string;
  slug: string;
  name: string;
  rubro: string;
  tagline: string;
  description: string;
  city: string;
  neighborhood: string;
  distanceKm: number;
  verified: boolean;
  featured: boolean;
  featuredDays?: number;
  featuredPlanLabel?: string;
  rating: number;
  reviewCount: number;
  responseTimeLabel: string;
  deliveredCount: number;
  memberSince: string;
  openToday: boolean;
  urgent24h?: boolean;
  breakfastNow?: boolean;
  aliasChangedRecently?: boolean;
  hasBeforeAfter?: boolean;
  beforeAfterNote?: string;
  coverImage: string;
  autoReplyMode: 'device' | 'server' | 'off';
  offersBookings: boolean;
  branches: Branch[];
  products: Product[];
  services: ServiceItem[];
  paymentMethods: PaymentMethod[];
  bookingSlots: BookingSlot[];
  reviews: Review[];
}

export interface QuoteData {
  id: string;
  title: string;
  scope: string;
  materialsIncluded: boolean;
  price: number;
  depositAmount: number;
  validUntil: string;
  status: 'Pendiente' | 'Aceptado';
}

export interface VoiceNoteData {
  durationLabel: string;
  transcript: string;
}

export interface ChatMessage {
  id: string;
  sender: 'me' | 'other' | 'auto' | 'system';
  senderName?: string;
  text: string;
  translatedText?: string;
  timestamp: string;
  edited?: boolean;
  deleted?: boolean;
  attachmentImage?: string;
  attachmentCaption?: string;
  quote?: QuoteData;
  voiceNote?: VoiceNoteData;
  pendingOffline?: boolean;
  clientTempId?: string;
}

export interface ChatThread {
  id: string;
  title: string;
  subtitle: string;
  initials: string;
  avatarTone: string;
  isBusiness: boolean;
  businessId?: string;
  verified?: boolean;
  e2eeStatus: 'e2ee' | 'server-auto';
  autoReplyPaused?: boolean;
  ephemeralMode?: 'off' | '24h' | '7d';
  lastTimestamp: string;
  unreadCount: number;
  messages: ChatMessage[];
}

export interface AutoReplyConfig {
  enabled: boolean;
  mode: 'device' | 'server';
  afterHoursActive: boolean;
  greeting: string;
  afterHoursMessage: string;
  fallbackMessage: string;
  respondProducts: boolean;
  respondServices: boolean;
  respondPrices: boolean;
  respondBookings: boolean;
  respondPayment: boolean;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  handle: string;
  initials: string;
  avatarTone: string;
  kind: 'persona' | 'comercio';
  businessId?: string;
  verified?: boolean;
  syncedFromPhone?: boolean;
  blocked?: boolean;
}

export interface CartItem {
  id: string;
  businessId: string;
  businessName: string;
  productId: string;
  productName: string;
  size?: string;
  unitPrice: number;
  quantity: number;
  image?: string;
}

export interface ActivityItem {
  id: string;
  direction: 'compra' | 'venta';
  kind: 'pedido' | 'turno';
  businessId: string;
  businessName: string;
  counterpartyName: string;
  summary: string;
  totalAmount: number;
  depositAmount?: number;
  status: OrderStatus;
  createdAt: number;
  dateLabel: string;
  paymentNotified?: boolean;
  paymentMethodLabel?: string;
  hiddenFromView?: boolean;
  rated?: number;
  canCancelByRegret?: boolean;
  warrantyDays?: number;
  receiptFileName?: string;
  reminderEnabled?: boolean;
}

export interface SecurityNotice {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
}

export interface PlanDefinition {
  id: 'inicial' | 'pro' | 'negocio';
  name: string;
  monthlyPrice: number;
  priceLabel: string;
  features: string[];
  highlight?: boolean;
}

export interface FeaturedPricingTier {
  days: number;
  noPlanPerDay: number;
  proOrNegocioPerDay: number;
}

export type AdminSectionId =
  | 'resumen'
  | 'comercios'
  | 'verificaciones'
  | 'planes'
  | 'moderacion'
  | 'configuracion';

export type BusinessPlanId = 'inicial' | 'pro' | 'negocio';

export type VerificationStatus = 'Pendiente' | 'Aprobada' | 'Corrección pedida' | 'Rechazada';

export interface VerificationRequest {
  id: string;
  businessId: string;
  businessName: string;
  ownerName: string;
  cuitOrDni: string;
  city: string;
  submittedAt: string;
  status: VerificationStatus;
  docsChecked: {
    identity: boolean;
    taxProof: boolean;
    aliasOwnership: boolean;
  };
  reviewerNote?: string;
}

export type ReportStatus = 'Abierta' | 'En revisión' | 'Resuelta' | 'Descartada';

export interface ModerationReport {
  id: string;
  businessId: string;
  businessName: string;
  reporterName: string;
  reason: string;
  detail: string;
  createdAt: string;
  severity: 'Alta' | 'Media' | 'Baja';
  status: ReportStatus;
  resolutionNote?: string;
}

export type BillingStatus = 'Pendiente' | 'Aprobado' | 'Rechazado';

export interface PlanBillingRecord {
  id: string;
  businessId: string;
  businessName: string;
  kind: 'Plan mensual' | 'Destacado';
  description: string;
  amount: number;
  planId?: BusinessPlanId;
  featuredDays?: number;
  paymentRef: string;
  submittedAt: string;
  status: BillingStatus;
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  operatorEmail: string;
  action: string;
  entity: string;
  detail: string;
}

export interface AdminGlobalSettings {
  allowFeaturedCampaigns: boolean;
  allowServerAutoReplies: boolean;
  defaultServiceWarrantyDays: number;
  aliasAlertHours: number;
}

export interface RevenueSeriesPoint {
  month: string;
  plansArs: number;
  featuredArs: number;
  activeBusinesses: number;
}

