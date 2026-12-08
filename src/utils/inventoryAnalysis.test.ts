import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STOCK_TYPES,
  analyzeInventory,
  buildCsvContent,
  extractGoogleFileId,
  extractTableObjectsFromMatrix,
  formatPercentBR,
  normalizeStockType,
  parseBrazilianCurrency,
  parseMovementDate,
} from './inventoryAnalysis';

test('parseBrazilianCurrency handles BRL formatting, US floats, and numbers', () => {
  assert.equal(parseBrazilianCurrency('R$ 12.450,75'), 12450.75);
  assert.equal(parseBrazilianCurrency('1.200,00'), 1200);
  assert.equal(parseBrazilianCurrency('450,5'), 450.5);
  assert.equal(parseBrazilianCurrency('1,234.56'), 1234.56);
  assert.equal(parseBrazilianCurrency(980.25), 980.25);
  assert.equal(parseBrazilianCurrency(''), 0);
});

test('parseMovementDate parses DD/MM/YYYY, YYYY-MM-DD, and Excel serial dates', () => {
  const br = parseMovementDate('15/03/2025');
  assert.ok(br);
  assert.equal(br.getFullYear(), 2025);
  assert.equal(br.getMonth(), 2);
  assert.equal(br.getDate(), 15);

  const iso = parseMovementDate('2024-11-01');
  assert.ok(iso);
  assert.equal(iso.getFullYear(), 2024);
  assert.equal(iso.getMonth(), 10);
  assert.equal(iso.getDate(), 1);

  // Excel serial 45000 -> 2023-03-15
  const serial = parseMovementDate(45000);
  assert.ok(serial);
  assert.equal(serial.getFullYear(), 2023);
});

test('normalizeStockType maps variations strictly to the 6 exact types', () => {
  assert.equal(normalizeStockType('Matéria Prima'), 'Matéria Prima');
  assert.equal(normalizeStockType('materia prima '), 'Matéria Prima');
  assert.equal(normalizeStockType('Material de Consumo'), 'Material de Consumo');
  assert.equal(normalizeStockType('Outros Insumos'), 'Outros Insumos');
  assert.equal(normalizeStockType('PA'), 'PA');
  assert.equal(normalizeStockType('PI'), 'PI');
  assert.equal(normalizeStockType('Ferramentas'), 'Ferramentas');
  assert.equal(normalizeStockType('Desconhecido'), 'Não Classificado');
});

test('analyzeInventory filters > 365 days and sums total vs stagnant vs 6 types accurately', () => {
  const refDate = new Date(2026, 11, 4); // 2026-12-04
  const rows = [
    // 366 days stagnant -> INCLUDED
    {
      'Ítem': 'MP-01',
      'Descrição': 'Aço Carbono',
      'Tipo': 'Matéria Prima',
      'Custo Total': 'R$ 10.000,00',
      'Última Movimentação': '03/12/2025',
    },
    // Exactly 365 days -> NOT included (> 365 required)
    {
      'Ítem': 'MP-02',
      'Descrição': 'Alumínio',
      'Tipo': 'Matéria Prima',
      'Custo Total': 'R$ 5.000,00',
      'Última Movimentação': '04/12/2025',
    },
    // > 1 year stagnant
    {
      'Ítem': 'FER-01',
      'Descrição': 'Fresa Carbide',
      'Tipo': 'Ferramentas',
      'Custo Total': '2.500,50',
      'Última Movimentação': '2024-05-10',
    },
    // Recent item
    {
      'Ítem': 'PA-01',
      'Descrição': 'Válvula Hidráulica',
      'Tipo': 'PA',
      'Custo Total': 8000,
      'Última Movimentação': '01/11/2026',
    },
  ];

  const result = analyzeInventory(rows, refDate);

  assert.equal(result.totalItemsCount, 4);
  assert.equal(result.totalStockValue, 25500.5);
  assert.equal(result.stagnantItemsCount, 2);
  assert.equal(result.totalStagnantValue, 12500.5);
  assert.equal(result.byType.length, STOCK_TYPES.length);

  const mp = result.byType.find((t) => t.type === 'Matéria Prima')!;
  assert.equal(mp.stagnantCount, 1);
  assert.equal(mp.stagnantValue, 10000);
  assert.equal(mp.totalTypeValue, 15000);

  const fer = result.byType.find((t) => t.type === 'Ferramentas')!;
  assert.equal(fer.stagnantCount, 1);
  assert.equal(fer.stagnantValue, 2500.5);

  const pa = result.byType.find((t) => t.type === 'PA')!;
  assert.equal(pa.stagnantCount, 0);
  assert.equal(pa.stagnantValue, 0);
  assert.equal(pa.totalTypeValue, 8000);
});

test('extractGoogleFileId extracts ID from Sheets, Drive URLs, and raw IDs', () => {
  assert.equal(
    extractGoogleFileId('https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=0'),
    '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms'
  );
  assert.equal(
    extractGoogleFileId('https://drive.google.com/file/d/1A2B3C4D5E6F7G8H9I0J/view?usp=sharing'),
    '1A2B3C4D5E6F7G8H9I0J'
  );
  assert.equal(
    extractGoogleFileId('https://drive.google.com/open?id=1A2B3C4D5E6F7G8H9I0J'),
    '1A2B3C4D5E6F7G8H9I0J'
  );
  assert.equal(extractGoogleFileId('1A2B3C4D5E6F7G8H9I0J'), '1A2B3C4D5E6F7G8H9I0J');
  assert.equal(extractGoogleFileId('invalid'), null);
});

test('buildCsvContent outputs UTF-8 BOM and semicolon-delimited PT-BR CSV', () => {
  const result = analyzeInventory(
    [
      {
        'Ítem': 'PI-10',
        'Descrição': 'Eixo Usinado; Aço',
        'Tipo': 'PI',
        'Custo Total': 1500.25,
        'Última Movimentação': '01/01/2024',
      },
    ],
    new Date(2026, 11, 4)
  );
  const csv = buildCsvContent(result.stagnantItems);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('PI-10;"Eixo Usinado; Aço";PI;1500,25;01/01/2024;'));
});

test('formatPercentBR formats percentages with Brazilian comma decimal separator', () => {
  assert.equal(formatPercentBR(41.06), '41,1%');
  assert.equal(formatPercentBR(100), '100,0%');
});

test('extractTableObjectsFromMatrix skips title rows above real headers and keeps Pa-4012 as Matéria Prima', () => {
  const matrix = [
    ['Relatório de Inventário - Estoque GMT'],
    ['Gerado em: 07/12/2026'],
    [],
    ['Ítem', 'Descrição', 'Tipo', 'Custo Total', 'Última Movimentação'],
    ['Pa-4012', 'Chapa Galvanizada', 'Matéria-Prima', 'R$ 12.000,00', '10/01/2025'],
    ['Total Geral', '', '', 'R$ 12.000,00', ''],
  ];

  const rows = extractTableObjectsFromMatrix(matrix);
  assert.equal(rows.length, 2);

  const analysis = analyzeInventory(rows, new Date(2026, 11, 7));
  assert.equal(analysis.totalItemsCount, 1);
  assert.equal(analysis.stagnantItemsCount, 1);
  assert.equal(analysis.stagnantItems[0].itemCode, 'Pa-4012');
  assert.equal(analysis.stagnantItems[0].type, 'Matéria Prima');
  assert.equal(analysis.totalStockValue, 12000);
});
