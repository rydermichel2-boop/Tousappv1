export type MobileTab = 'chats' | 'buscar' | 'actividad' | 'ajustes';

export interface Product {
  id: string;
  businessId: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  sizes?: string[];
  image?: string;
  images?: string[];
  featured?: boolean;
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  neighborhood: string;
  city: string;
  distanceKm: number;
  hours: string;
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
  rating: number;
  reviewCount: number;
  responseTimeLabel: string;
  openToday: boolean;
  coverImage: string;
  branches: Branch[];
  products: Product[];
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'business' | 'auto' | 'system';
  senderName: string;
  text: string;
  timestamp: string;
}

export interface ChatThread {
  id: string;
  businessId: string;
  businessName: string;
  businessRubro: string;
  lastTimestamp: string;
  unread: number;
  messages: ChatMessage[];
}

export interface ActivityItem {
  id: string;
  kind: 'pedido' | 'turno';
  businessId: string;
  businessName: string;
  title: string;
  detail: string;
  amount: number;
  status: string;
  createdAt: string;
}

export interface UserSession {
  id: string;
  name: string;
  phone: string;
  phoneVerified?: boolean;
  email: string;
  accountType: 'Persona' | 'Comercio';
  businessId?: string;
}

export function formatARS(value: number): string {
  return `$ ${Math.round(value).toLocaleString('es-AR')}`;
}

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function slugify(input: string): string {
  return normalizeText(input)
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function normalizeToE164(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits) return '';
  return `+${digits}`;
}

export function isValidE164(input: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(normalizeToE164(input));
}
