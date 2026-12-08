import * as XLSX from 'xlsx';

export const STOCK_TYPES = [
  'Matéria Prima',
  'Material de Consumo',
  'Outros Insumos',
  'PA',
  'PI',
  'Ferramentas',
] as const;

export type StockType = (typeof STOCK_TYPES)[number];

export const STAGNANT_DAYS_THRESHOLD = 365;

export interface ParsedInventoryItem {
  id: string;
  itemCode: string;
  description: string;
  rawType: string;
  type: StockType | 'Não Classificado';
  totalCost: number;
  lastMovementDate: Date | null;
  lastMovementRaw: string;
  daysStagnant: number | null;
  isStagnantOverOneYear: boolean;
}

export interface TypeBreakdown {
  type: StockType;
  stagnantValue: number;
  stagnantCount: number;
  totalTypeValue: number;
  totalTypeCount: number;
  shareOfStagnantPct: number;
  shareOfTypePct: number;
}

export interface InventoryAnalysisResult {
  referenceDate: Date;
  totalItemsCount: number;
  validDateItemsCount: number;
  invalidDateItemsCount: number;
  totalStockValue: number;
  totalStagnantValue: number;
  stagnantItemsCount: number;
  stagnantPercentageOfTotalValue: number;
  stagnantPercentageOfItems: number;
  byType: TypeBreakdown[];
  stagnantItems: ParsedInventoryItem[];
  allItems: ParsedInventoryItem[];
  unclassifiedStagnantValue: number;
  unclassifiedStagnantCount: number;
}

function stripAccents(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function normalizeStockType(rawType: unknown): StockType | 'Não Classificado' {
  if (rawType === null || rawType === undefined) return 'Não Classificado';
  const cleaned = stripAccents(String(rawType))
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return 'Não Classificado';

  if (
    cleaned === 'materia prima' ||
    cleaned === 'mat prima' ||
    cleaned === 'mat. prima' ||
    cleaned === 'materias primas' ||
    cleaned === 'mp'
  ) {
    return 'Matéria Prima';
  }
  if (
    cleaned === 'material de consumo' ||
    cleaned === 'materiais de consumo' ||
    cleaned === 'mat de consumo' ||
    cleaned === 'mat. consumo' ||
    cleaned === 'consumo' ||
    cleaned === 'mc'
  ) {
    return 'Material de Consumo';
  }
  if (
    cleaned === 'outros insumos' ||
    cleaned === 'outro insumo' ||
    cleaned === 'insumos' ||
    cleaned === 'oi'
  ) {
    return 'Outros Insumos';
  }
  if (
    cleaned === 'pa' ||
    cleaned === 'p.a' ||
    cleaned === 'p.a.' ||
    cleaned === 'produto acabado' ||
    cleaned === 'produtos acabados' ||
    cleaned === 'prod acabado'
  ) {
    return 'PA';
  }
  if (
    cleaned === 'pi' ||
    cleaned === 'p.i' ||
    cleaned === 'p.i.' ||
    cleaned === 'produto intermediario' ||
    cleaned === 'produtos intermediarios' ||
    cleaned === 'prod intermediario' ||
    cleaned === 'processo intermediario'
  ) {
    return 'PI';
  }
  if (
    cleaned === 'ferramentas' ||
    cleaned === 'ferramenta' ||
    cleaned === 'ferramentaria'
  ) {
    return 'Ferramentas';
  }

  return 'Não Classificado';
}

const HEADER_KEYWORDS = [
  'item',
  'codigo',
  'sku',
  'descricao',
  'tipo',
  'categoria',
  'custo',
  'valor',
  'movimentacao',
];

export function extractTableObjectsFromMatrix(matrix: unknown[][]): Record<string, unknown>[] {
  if (!matrix || matrix.length === 0) return [];

  // Scan the first 25 rows to locate the true header row (handles title/blank rows above table)
  let headerRowIndex = 0;
  let bestScore = -1;
  const maxScan = Math.min(matrix.length, 25);

  for (let r = 0; r < maxScan; r += 1) {
    const row = matrix[r];
    if (!Array.isArray(row)) continue;
    let score = 0;
    for (const cell of row) {
      if (cell === null || cell === undefined) continue;
      const norm = stripAccents(String(cell));
      if (!norm) continue;
      if (HEADER_KEYWORDS.some((kw) => norm === kw || norm.includes(kw))) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      headerRowIndex = r;
    }
  }

  // Fallback to row 0 if no recognizable header keywords were found
  if (bestScore < 2) {
    headerRowIndex = 0;
  }

  const rawHeaders = matrix[headerRowIndex] || [];
  const headerRow = rawHeaders.map((cell, idx) => {
    const text = cell !== undefined && cell !== null ? String(cell).trim() : '';
    return text || `Coluna_${idx + 1}`;
  });

  const rows: Record<string, unknown>[] = [];
  for (let i = headerRowIndex + 1; i < matrix.length; i += 1) {
    const rowArr = matrix[i];
    if (!rowArr || rowArr.every((c) => c === undefined || c === null || String(c).trim() === '')) {
      continue;
    }
    const obj: Record<string, unknown> = {};
    headerRow.forEach((header, colIdx) => {
      obj[header] = rowArr[colIdx] ?? '';
    });
    rows.push(obj);
  }

  return rows;
}

export function parseBrazilianCurrency(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (value === null || value === undefined) return 0;

  let str = String(value).trim();
  if (!str) return 0;

  // Remove currency symbol and spaces
  str = str.replace(/R\$/gi, '').replace(/\s+/g, '');

  // Handle negative parentheses e.g. (1.200,50)
  const isNegative = str.startsWith('-') || (str.startsWith('(') && str.endsWith(')'));
  str = str.replace(/[()-]/g, '');

  const hasComma = str.includes(',');
  const hasDot = str.includes('.');

  if (hasComma && hasDot) {
    // Check which separator appears last
    if (str.lastIndexOf(',') > str.lastIndexOf('.')) {
      // Brazilian format: 1.234,56
      str = str.replace(/\./g, '').replace(',', '.');
    } else {
      // US format: 1,234.56
      str = str.replace(/,/g, '');
    }
  } else if (hasComma) {
    // Only comma: e.g. 1234,56
    str = str.replace(',', '.');
  } else if (hasDot) {
    // Only dot: could be 1.234 (thousands) or 1234.56 (decimal)
    // If multiple dots, all are thousands separators
    const dotParts = str.split('.');
    if (dotParts.length > 2) {
      str = dotParts.join('');
    }
  }

  const parsed = Number.parseFloat(str);
  if (!Number.isFinite(parsed)) return 0;
  return isNegative ? -parsed : parsed;
}

export function parseMovementDate(value: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }

  // Excel serial date number (days since 1899-12-30)
  if (typeof value === 'number' && Number.isFinite(value) && value > 1000 && value < 100000) {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const utcDate = new Date(excelEpoch.getTime() + Math.floor(value) * 86400000);
    return new Date(utcDate.getUTCFullYear(), utcDate.getUTCMonth(), utcDate.getUTCDate());
  }

  const str = String(value).trim();
  if (!str) return null;

  // Match DD/MM/YYYY or DD-MM-YYYY (with optional time)
  const brMatch = str.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})(?:\s.*)?$/);
  if (brMatch) {
    const day = Number.parseInt(brMatch[1], 10);
    const month = Number.parseInt(brMatch[2], 10);
    let year = Number.parseInt(brMatch[3], 10);
    if (year < 100) year += 2000;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const d = new Date(year, month - 1, day);
      if (d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day) {
        return d;
      }
    }
  }

  // Match ISO YYYY-MM-DD (with optional T... or space)
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const year = Number.parseInt(isoMatch[1], 10);
    const month = Number.parseInt(isoMatch[2], 10);
    const day = Number.parseInt(isoMatch[3], 10);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const d = new Date(year, month - 1, day);
      if (d.getFullYear() === year && d.getMonth() === month - 1 && d.getDate() === day) {
        return d;
      }
    }
  }

  const fallback = new Date(str);
  if (!Number.isNaN(fallback.getTime())) {
    return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
  }

  return null;
}

function getColumnValue(row: Record<string, unknown>, candidates: string[]): unknown {
  const keys = Object.keys(row);
  // First exact normalized match
  for (const candidate of candidates) {
    const normCandidate = stripAccents(candidate);
    for (const key of keys) {
      if (stripAccents(key) === normCandidate) {
        return row[key];
      }
    }
  }
  // Second partial match
  for (const candidate of candidates) {
    const normCandidate = stripAccents(candidate);
    for (const key of keys) {
      if (stripAccents(key).includes(normCandidate)) {
        return row[key];
      }
    }
  }
  return undefined;
}

export function calculateDaysBetween(earlier: Date, later: Date): number {
  const utcEarlier = Date.UTC(earlier.getFullYear(), earlier.getMonth(), earlier.getDate());
  const utcLater = Date.UTC(later.getFullYear(), later.getMonth(), later.getDate());
  return Math.floor((utcLater - utcEarlier) / 86400000);
}

export function analyzeInventory(
  rows: Record<string, unknown>[],
  referenceDate: Date = new Date()
): InventoryAnalysisResult {
  const refDay = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());

  const typeMap = new Map<
    StockType,
    { stagnantValue: number; stagnantCount: number; totalTypeValue: number; totalTypeCount: number }
  >();
  for (const t of STOCK_TYPES) {
    typeMap.set(t, { stagnantValue: 0, stagnantCount: 0, totalTypeValue: 0, totalTypeCount: 0 });
  }

  const allItems: ParsedInventoryItem[] = [];
  const stagnantItems: ParsedInventoryItem[] = [];

  let totalStockValue = 0;
  let totalStagnantValue = 0;
  let validDateItemsCount = 0;
  let invalidDateItemsCount = 0;
  let unclassifiedStagnantValue = 0;
  let unclassifiedStagnantCount = 0;

  rows.forEach((row, index) => {
    const rawItemCode = getColumnValue(row, [
      'Ítem',
      'Item',
      'Código',
      'Codigo',
      'Cod. Item',
      'Cód. Item',
      'SKU',
      'Cod',
    ]);
    const rawDesc = getColumnValue(row, [
      'Descrição',
      'Descricao',
      'Descrição do Item',
      'Descricao do Item',
      'Produto',
      'Nome',
    ]);
    const rawTypeVal = getColumnValue(row, [
      'Tipo',
      'Tipo de Material',
      'Tipo Material',
      'Tipo de Item',
      'Tipo Item',
      'Categoria',
      'Grupo',
      'Classificação',
      'Classificacao',
    ]);
    const rawCost = getColumnValue(row, [
      'Custo Total',
      'Valor Total',
      'Custo',
      'Valor',
      'Total',
    ]);
    const rawDate = getColumnValue(row, [
      'Última Movimentação',
      'Ultima Movimentacao',
      'Última Mov.',
      'Ultima Mov',
      'Data Última Movimentação',
      'Data Ultima Movimentacao',
      'Data Movimentação',
      'Data Movimentacao',
      'Movimentação',
      'Movimentacao',
    ]);

    const itemCode = rawItemCode !== undefined && rawItemCode !== null ? String(rawItemCode).trim() : '';
    const description = rawDesc !== undefined && rawDesc !== null ? String(rawDesc).trim() : '';

    // Skip blank rows or spreadsheet summary/total footer rows
    if (!itemCode && !description && (rawCost === undefined || rawCost === '')) {
      return;
    }
    const normCode = stripAccents(itemCode);
    const normDesc = stripAccents(description);
    if (
      (normCode === 'total' || normCode === 'total geral' || normDesc === 'total' || normDesc === 'total geral') &&
      !rawDate
    ) {
      return;
    }

    const totalCost = parseBrazilianCurrency(rawCost);
    const type = normalizeStockType(rawTypeVal);
    const parsedDate = parseMovementDate(rawDate);
    const lastMovementRaw = rawDate !== undefined && rawDate !== null ? String(rawDate).trim() : '';

    let daysStagnant: number | null = null;
    if (parsedDate) {
      validDateItemsCount += 1;
      daysStagnant = calculateDaysBetween(parsedDate, refDay);
    } else {
      invalidDateItemsCount += 1;
    }

    const isStagnantOverOneYear = daysStagnant !== null && daysStagnant > STAGNANT_DAYS_THRESHOLD;

    const item: ParsedInventoryItem = {
      id: `${itemCode || 'item'}-${index}`,
      itemCode: itemCode || `ITEM-${index + 1}`,
      description: description || 'Sem descrição',
      rawType: rawTypeVal !== undefined && rawTypeVal !== null ? String(rawTypeVal).trim() : '',
      type,
      totalCost,
      lastMovementDate: parsedDate,
      lastMovementRaw,
      daysStagnant,
      isStagnantOverOneYear,
    };

    allItems.push(item);
    totalStockValue += totalCost;

    if (type !== 'Não Classificado') {
      const bucket = typeMap.get(type)!;
      bucket.totalTypeValue += totalCost;
      bucket.totalTypeCount += 1;

      if (isStagnantOverOneYear) {
        bucket.stagnantValue += totalCost;
        bucket.stagnantCount += 1;
      }
    } else if (isStagnantOverOneYear) {
      unclassifiedStagnantValue += totalCost;
      unclassifiedStagnantCount += 1;
    }

    if (isStagnantOverOneYear) {
      totalStagnantValue += totalCost;
      stagnantItems.push(item);
    }
  });

  const byType: TypeBreakdown[] = STOCK_TYPES.map((t) => {
    const bucket = typeMap.get(t)!;
    return {
      type: t,
      stagnantValue: bucket.stagnantValue,
      stagnantCount: bucket.stagnantCount,
      totalTypeValue: bucket.totalTypeValue,
      totalTypeCount: bucket.totalTypeCount,
      shareOfStagnantPct: totalStagnantValue > 0 ? (bucket.stagnantValue / totalStagnantValue) * 100 : 0,
      shareOfTypePct: bucket.totalTypeValue > 0 ? (bucket.stagnantValue / bucket.totalTypeValue) * 100 : 0,
    };
  });

  return {
    referenceDate: refDay,
    totalItemsCount: allItems.length,
    validDateItemsCount,
    invalidDateItemsCount,
    totalStockValue,
    totalStagnantValue,
    stagnantItemsCount: stagnantItems.length,
    stagnantPercentageOfTotalValue: totalStockValue > 0 ? (totalStagnantValue / totalStockValue) * 100 : 0,
    stagnantPercentageOfItems: allItems.length > 0 ? (stagnantItems.length / allItems.length) * 100 : 0,
    byType,
    stagnantItems,
    allItems,
    unclassifiedStagnantValue,
    unclassifiedStagnantCount,
  };
}

export function extractGoogleFileId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Match /d/<FILE_ID> in Google Sheets or Google Drive URLs
  const dMatch = trimmed.match(/\/d\/([a-zA-Z0-9_-]{15,})/);
  if (dMatch) return dMatch[1];

  // Match ?id=<FILE_ID> or &id=<FILE_ID>
  const idParamMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (idParamMatch) return idParamMatch[1];

  // Match raw ID
  if (/^[a-zA-Z0-9_-]{15,}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

export function formatBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatPercentBR(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}%`;
}

export function formatDateBR(date: Date | null): string {
  if (!date) return '—';
  return new Intl.DateTimeFormat('pt-BR').format(date);
}

function escapeCsvField(field: string): string {
  if (field.includes(';') || field.includes('"') || field.includes('\n')) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

export function buildCsvContent(items: ParsedInventoryItem[]): string {
  const headers = ['Ítem', 'Descrição', 'Tipo', 'Custo Total (R$)', 'Última Movimentação', 'Dias Parado'];
  const lines = [headers.join(';')];

  for (const item of items) {
    lines.push(
      [
        escapeCsvField(item.itemCode),
        escapeCsvField(item.description),
        escapeCsvField(item.type),
        item.totalCost.toFixed(2).replace('.', ','),
        escapeCsvField(formatDateBR(item.lastMovementDate)),
        item.daysStagnant !== null ? String(item.daysStagnant) : '',
      ].join(';')
    );
  }

  // UTF-8 BOM for direct opening in Brazilian Excel
  return '\uFEFF' + lines.join('\r\n');
}

export function downloadExcelReport(
  analysis: InventoryAnalysisResult,
  filteredStagnantItems: ParsedInventoryItem[],
  filename = 'analise_estoque_parado.xlsx'
): void {
  const wb = XLSX.utils.book_new();

  const summaryRows = [
    { Métrica: 'Data de Referência', Valor: formatDateBR(analysis.referenceDate) },
    { Métrica: 'Valor Total do Estoque Geral (R$)', Valor: analysis.totalStockValue },
    { Métrica: 'Valor Total Parado > 1 Ano (R$)', Valor: analysis.totalStagnantValue },
    { Métrica: 'Percentual Parado sobre o Estoque (%)', Valor: Number(analysis.stagnantPercentageOfTotalValue.toFixed(2)) },
    { Métrica: 'Total de Itens no Inventário', Valor: analysis.totalItemsCount },
    { Métrica: 'Itens Parados > 365 Dias', Valor: analysis.stagnantItemsCount },
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo Executivo');

  const typeRows = analysis.byType.map((t) => ({
    Tipo: t.type,
    'Qtd. Itens Parados (>1 ano)': t.stagnantCount,
    'Valor Parado (>1 ano) R$': Number(t.stagnantValue.toFixed(2)),
    '% do Total Parado': Number(t.shareOfStagnantPct.toFixed(2)),
    'Valor Total do Tipo R$': Number(t.totalTypeValue.toFixed(2)),
    '% Parado dentro do Tipo': Number(t.shareOfTypePct.toFixed(2)),
  }));
  const wsTypes = XLSX.utils.json_to_sheet(typeRows);
  XLSX.utils.book_append_sheet(wb, wsTypes, 'Parado por Tipo');

  const itemRows = filteredStagnantItems.map((item) => ({
    Ítem: item.itemCode,
    Descrição: item.description,
    Tipo: item.type,
    'Custo Total (R$)': Number(item.totalCost.toFixed(2)),
    'Última Movimentação': formatDateBR(item.lastMovementDate),
    'Dias Parado': item.daysStagnant ?? '',
  }));
  const wsItems = XLSX.utils.json_to_sheet(itemRows);
  XLSX.utils.book_append_sheet(wb, wsItems, 'Itens Parados > 1 Ano');

  XLSX.writeFile(wb, filename);
}
