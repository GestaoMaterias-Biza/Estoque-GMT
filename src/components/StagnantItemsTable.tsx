import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Download, Search } from 'lucide-react';
import {
  InventoryAnalysisResult,
  ParsedInventoryItem,
  STOCK_TYPES,
  StockType,
  buildCsvContent,
  downloadExcelReport,
  formatBRL,
  formatDateBR,
} from '../utils/inventoryAnalysis';

interface StagnantItemsTableProps {
  analysis: InventoryAnalysisResult;
  selectedType: StockType | 'ALL';
  onSelectType: (type: StockType | 'ALL') => void;
}

type SortKey = 'cost_desc' | 'cost_asc' | 'days_desc' | 'date_asc';

export const StagnantItemsTable: React.FC<StagnantItemsTableProps> = ({
  analysis,
  selectedType,
  onSelectType,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('cost_desc');

  const filteredItems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    const list = analysis.stagnantItems.filter((item) => {
      const matchesType = selectedType === 'ALL' || item.type === selectedType;
      const matchesSearch =
        !normalizedSearch ||
        item.itemCode.toLowerCase().includes(normalizedSearch) ||
        item.description.toLowerCase().includes(normalizedSearch) ||
        item.type.toLowerCase().includes(normalizedSearch);

      return matchesType && matchesSearch;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'cost_desc') return b.totalCost - a.totalCost;
      if (sortBy === 'cost_asc') return a.totalCost - b.totalCost;
      if (sortBy === 'days_desc') return (b.daysStagnant ?? 0) - (a.daysStagnant ?? 0);
      if (sortBy === 'date_asc') {
        const ta = a.lastMovementDate?.getTime() ?? 0;
        const tb = b.lastMovementDate?.getTime() ?? 0;
        return ta - tb;
      }
      return 0;
    });
  }, [analysis.stagnantItems, searchTerm, selectedType, sortBy]);

  const filteredSum = useMemo(
    () => filteredItems.reduce((sum, item) => sum + item.totalCost, 0),
    [filteredItems]
  );

  const handleExportCsv = () => {
    const csv = buildCsvContent(filteredItems);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'itens_parados_mais_1_ano.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    downloadExcelReport(analysis, filteredItems, 'analise_estoque_parado.xlsx');
  };

  const resetFilters = () => {
    setSearchTerm('');
    onSelectType('ALL');
    setSortBy('cost_desc');
  };

  return (
    <section
      id="itens-parados"
      aria-labelledby="heading-itens-parados"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <h2 id="heading-itens-parados" className="text-lg font-semibold text-slate-900">
            Listagem Detalhada de Itens Parados (&gt; 365 dias)
          </h2>
          <p className="text-sm text-slate-600 tabular-nums">
            Exibindo <strong className="font-semibold text-slate-900">{filteredItems.length}</strong> de{' '}
            {analysis.stagnantItemsCount} itens parados · Subtotal filtrado:{' '}
            <strong className="font-mono font-semibold text-slate-900">{formatBRL(filteredSum)}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredItems.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed min-h-10"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={analysis.stagnantItemsCount === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed min-h-10"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar Excel (.xlsx)</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="space-y-3">
        <div
          role="group"
          aria-label="Filtrar por tipo de estoque"
          className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            onClick={() => onSelectType('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedType === 'ALL'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todos os Tipos
          </button>
          {STOCK_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onSelectType(t)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedType === t
                  ? 'bg-white text-blue-700 font-semibold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <label htmlFor="search-stagnant-items" className="sr-only">
              Buscar por ítem ou descrição
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="search-stagnant-items"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por código do ítem ou descrição..."
              className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 min-h-10"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ArrowDownUp className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <label htmlFor="sort-stagnant-select" className="sr-only">
              Ordenar itens parados
            </label>
            <select
              id="sort-stagnant-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="text-sm text-slate-800 bg-white border border-slate-300 rounded-lg px-3 py-2 min-h-10 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="cost_desc">Maior Custo Total</option>
              <option value="cost_asc">Menor Custo Total</option>
              <option value="days_desc">Mais Dias Parado</option>
              <option value="date_asc">Movimentação Mais Antiga</option>
            </select>
          </div>
        </div>
      </div>

      {/* Unclassified Tipo notice when loading custom spreadsheets */}
      {analysis.unclassifiedStagnantCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-4 py-3 text-xs">
          Foram encontrados <strong>{analysis.unclassifiedStagnantCount}</strong> itens parados cuja coluna <strong>Tipo</strong> não corresponde exatamente aos 6 tipos oficiais (<em>Matéria Prima, Material de Consumo, Outros Insumos, PA, PI, Ferramentas</em>). Eles permanecem visíveis na tabela abaixo para conferência.
        </div>
      )}

      {/* Data Grid */}
      {filteredItems.length === 0 ? (
        <div className="border border-dashed border-slate-300 rounded-lg p-10 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800">
            Nenhum item parado há mais de 365 dias corresponde aos filtros selecionados.
          </p>
          <p className="text-xs text-slate-500">
            Ajuste o termo de busca ou selecione outro tipo de material.
          </p>
          {(searchTerm || selectedType !== 'ALL') && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
            >
              Limpar Filtros
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse" data-testid="stagnant-items-table">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3 whitespace-nowrap">Ítem</th>
                <th className="py-2.5 px-3">Descrição</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Tipo</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Última Movimentação</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Dias Parado</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Custo Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredItems.map((item: ParsedInventoryItem) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-2.5 px-3 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                    {item.itemCode}
                  </td>
                  <td className="py-2.5 px-3 text-slate-800 min-w-60">
                    {item.description}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">
                    {item.type === 'Não Classificado' && item.rawType
                      ? `${item.rawType} (Não classificado)`
                      : item.type}
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                    {formatDateBR(item.lastMovementDate)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs font-medium text-amber-800 whitespace-nowrap">
                    {item.daysStagnant !== null ? `${item.daysStagnant} dias` : '—'}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {formatBRL(item.totalCost)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
