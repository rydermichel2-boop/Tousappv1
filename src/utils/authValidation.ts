import { Business } from '../types';
import { normalizeText } from '../data/mockData';

export function slugify(input: string): string {
  return normalizeText(input)
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = normalizePhone(phone);
  return digits.length >= 8 && digits.length <= 15;
}

export interface BusinessNameValidationResult {
  valid: boolean;
  duplicateParent: Business | null;
  branchConflict?: boolean;
  message?: string;
}

export function validateBusinessName(
  businessName: string,
  isNewBranch: boolean,
  branchName: string,
  branchNeighborhood: string,
  businesses: Business[],
): BusinessNameValidationResult {
  const cleanName = businessName.trim();
  if (!cleanName) {
    return { valid: false, duplicateParent: null, message: 'Ingresá el nombre del comercio.' };
  }

  const targetNorm = normalizeText(cleanName);
  const matchingBusinesses = businesses.filter((b) => normalizeText(b.name) === targetNorm);

  if (matchingBusinesses.length === 0) {
    return { valid: true, duplicateParent: null };
  }

  const parent = matchingBusinesses[0];

  if (!isNewBranch) {
    return {
      valid: false,
      duplicateParent: parent,
      message: `Ya existe "${parent.name}". No se puede repetir el nombre a menos que sea otra sucursal distinta.`,
    };
  }

  const cleanBranch = branchName.trim();
  const cleanNeighborhood = branchNeighborhood.trim();

  if (!cleanBranch || !cleanNeighborhood) {
    return {
      valid: false,
      duplicateParent: parent,
      message: 'Completá el nombre y el barrio de la nueva sucursal para diferenciarla.',
    };
  }

  const normBranch = normalizeText(cleanBranch);
  const normNeighborhood = normalizeText(cleanNeighborhood);

  const existingBranches = matchingBusinesses.flatMap((b) => b.branches);
  const hasConflict = existingBranches.some(
    (br) =>
      normalizeText(br.name) === normBranch ||
      normalizeText(br.neighborhood) === normNeighborhood,
  );

  if (hasConflict) {
    return {
      valid: false,
      duplicateParent: parent,
      branchConflict: true,
      message: `Ya existe una sucursal de "${parent.name}" con ese nombre o en ese barrio. Elegí una ubicación distinta.`,
    };
  }

  return { valid: true, duplicateParent: parent };
}

export function validateUniqueSlug(
  rawSlug: string,
  businesses: Business[],
): { valid: boolean; slug: string; message?: string } {
  const slug = slugify(rawSlug);
  if (slug.length < 3) {
    return {
      valid: false,
      slug,
      message: 'El slug debe tener al menos 3 caracteres (letras, números o guiones).',
    };
  }

  const exists = businesses.some((b) => b.slug.toLowerCase() === slug.toLowerCase());
  if (exists) {
    return {
      valid: false,
      slug,
      message: `El slug "tousapp.com.ar/${slug}" ya está en uso. Debe ser único.`,
    };
  }

  return { valid: true, slug };
}

export function suggestUniqueSlugs(
  businessName: string,
  branchOrNeighborhood: string,
  businesses: Business[],
): string[] {
  const taken = new Set(businesses.map((b) => b.slug.toLowerCase()));
  const base = slugify(businessName) || 'comercio';
  const branch = slugify(branchOrNeighborhood);

  const candidates = [
    branch ? `${base}-${branch}` : `${base}-ar`,
    `${base}-sucursal`,
    `${base}-ba`,
    `${base}-2`,
    `${base}-3`,
    `${base}-ok`,
  ];

  const unique: string[] = [];
  for (const c of candidates) {
    const clean = slugify(c);
    if (clean.length >= 3 && !taken.has(clean) && !unique.includes(clean)) {
      unique.push(clean);
    }
    if (unique.length === 3) break;
  }

  let idx = 4;
  while (unique.length < 3) {
    const fallback = `${base}-${idx}`;
    if (!taken.has(fallback) && !unique.includes(fallback)) {
      unique.push(fallback);
    }
    idx += 1;
  }

  return unique;
}
