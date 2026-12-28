export interface BulkProductRow {
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  sizes?: string[];
}

export interface BulkImportParseResult {
  rows: BulkProductRow[];
  skipped: { line: number; reason: string }[];
  delimiterLabel: string;
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function detectDelimiter(sampleLine: string): string {
  const counts: Record<string, number> = {
    '\t': (sampleLine.match(/\t/g) || []).length,
    ';': (sampleLine.match(/;/g) || []).length,
    ',': (sampleLine.match(/,/g) || []).length,
  };
  if (counts['\t'] > counts[';'] && counts['\t'] > counts[',']) return '\t';
  if (counts[';'] > counts[',']) return ';';
  return ',';
}

function parseArsNumber(raw: string | undefined, fallback = 0): number {
  if (!raw) return fallback;
  const cleaned = raw
    .replace(/\$/g, '')
    .replace(/ars/gi, '')
    .replace(/\s+/g, '')
    .replace(/\.(?=\d{3}(\D|$))/g, '')
    .replace(',', '.');
  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : NaN;
}

export function parseBulkProducts(rawInput: string): BulkImportParseResult {
  const sanitized = rawInput.replace(/^\uFEFF/, '');
  const lines = sanitized
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { rows: [], skipped: [], delimiterLabel: 'Comas (,)' };
  }

  const delimiter = detectDelimiter(lines[0]);
  const delimiterLabel =
    delimiter === '\t'
      ? 'Tabulador (Excel / Sheets)'
      : delimiter === ';'
        ? 'Punto y coma (;)'
        : 'Comas (,)';

  const firstCells = splitCsvLine(lines[0], delimiter).map((c) => c.toLowerCase());
  const looksLikeHeader =
    firstCells[0]?.includes('nombre') ||
    firstCells[0]?.includes('name') ||
    firstCells[0]?.includes('producto') ||
    firstCells[2]?.includes('precio');

  const startIndex = looksLikeHeader ? 1 : 0;
  const rows: BulkProductRow[] = [];
  const skipped: { line: number; reason: string }[] = [];

  for (let i = startIndex; i < lines.length; i += 1) {
    const lineNumber = i + 1;
    const cols = splitCsvLine(lines[i], delimiter);
    const name = (cols[0] || '').trim();
    if (!name) {
      skipped.push({ line: lineNumber, reason: 'Falta el nombre del producto' });
      continue;
    }

    const description = (cols[1] || '').trim() || 'Cargado por carga masiva.';
    const price = parseArsNumber(cols[2], 0);
    if (Number.isNaN(price)) {
      skipped.push({ line: lineNumber, reason: `Precio inválido en "${name}"` });
      continue;
    }

    const stockRaw = parseArsNumber(cols[3], 10);
    const stock = Number.isNaN(stockRaw) ? 0 : stockRaw;
    const category = (cols[4] || '').trim() || 'General';
    const sizes = cols[5]
      ? cols[5]
          .split(/[|/]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : undefined;

    rows.push({
      name,
      description,
      price,
      stock,
      category,
      sizes: sizes && sizes.length > 0 ? sizes : undefined,
    });
  }

  return { rows, skipped, delimiterLabel };
}
