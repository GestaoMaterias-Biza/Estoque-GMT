import React from 'react';
import { StockType, TypeBreakdown, formatBRL, formatPercentBR } from '../utils/inventoryAnalysis';

interface TypeComparisonSectionProps {
  byType: TypeBreakdown[];
  totalStagnantValue: number;
  selectedType: StockType | 'ALL';
  onSelectType: (type: StockType | 'ALL') => void;
}

export const TypeComparisonSection: React.FC<TypeComparisonSectionProps> = ({
  byType,
  totalStagnantValue,
  selectedType,
  onSelectType,
}) => {
  const sortedByStagnant = [...byType].sort((a, b) => b.stagnantValue - a.stagnantValue);
  const maxTypeValue = Math.max(
    ...byType.map((item) => Math.max(item.totalTypeValue, item.stagnantValue)),
    1
  );

  return (
    <section
      id="por-tipo"
      aria-labelledby="heading-por-tipo"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <h2 id="heading-por-tipo" className="text-lg font-semibold text-slate-900">
            Comparativo por Tipo de Material (Parado &gt; 1 Ano)
          </h2>
          <p className="text-sm text-slate-600">
            Distribuição do valor imobilizado há mais de 365 dias entre os 6 tipos oficiais. Clique em um tipo para filtrar a listagem detalhada.
          </p>
        </div>
        {selectedType !== 'ALL' && (
          <button
            type="button"
            onClick={() => onSelectType('ALL')}
            className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Mostrar Todos os 6 Tipos
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Horizontal Comparison Bars */}
        <div className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Comparação: Valor Parado (&gt; 1 ano) vs. Valor Total do Tipo</span>
            <div className="flex items-center gap-4 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 inline-block" aria-hidden="true" />
                <span>Parado &gt; 1 ano</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-200 inline-block" aria-hidden="true" />
                <span>Estoque total do tipo</span>
              </span>
            </div>
          </div>

          <div className="space-y-3" data-testid="type-comparison-bars">
            {sortedByStagnant.map((row) => {
              const totalWidthPct = Math.max((row.totalTypeValue / maxTypeValue) * 100, row.totalTypeValue > 0 ? 2 : 0);
              const stagnantWidthPct = Math.max((row.stagnantValue / maxTypeValue) * 100, row.stagnantValue > 0 ? 2 : 0);
              const isSelected = selectedType === row.type;

              return (
                <button
                  key={row.type}
                  type="button"
                  onClick={() => onSelectType(isSelected ? 'ALL' : row.type)}
                  className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-blue-700 bg-blue-50/50'
                      : 'border-transparent hover:bg-slate-50 hover:border-slate-200'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <span className="text-sm font-medium text-slate-900 truncate">
                      {row.type}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-700 shrink-0">
                      <strong className="font-semibold text-slate-900">
                        {formatBRL(row.stagnantValue)}
                      </strong>
                      <span className="text-slate-400 mx-1">/</span>
                      <span className="text-slate-500">{formatBRL(row.totalTypeValue)}</span>
                    </span>
                  </div>

                  <div className="relative h-3 w-full bg-slate-100 rounded-sm overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 bg-slate-200 rounded-sm"
                      style={{ width: `${totalWidthPct}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 bg-blue-700 rounded-sm"
                      style={{ width: `${stagnantWidthPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary Table for the 6 Exact Types */}
        <div className="lg:col-span-6 overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left border-collapse" data-testid="type-summary-table">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3">Tipo de Material</th>
                <th className="py-2.5 px-3 text-right">Itens Parados</th>
                <th className="py-2.5 px-3 text-right">Valor Parado (&gt; 1 Ano)</th>
                <th className="py-2.5 px-3 text-right">% do Parado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {sortedByStagnant.map((row) => {
                const isSelected = selectedType === row.type;
                return (
                  <tr
                    key={row.type}
                    onClick={() => onSelectType(isSelected ? 'ALL' : row.type)}
                    className={`transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {row.type}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {row.stagnantCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatBRL(row.stagnantValue)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {formatPercentBR(row.shareOfStagnantPct)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-200 text-sm font-semibold text-slate-900">
                <td className="py-2.5 px-3">Total Parado (6 Tipos)</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {byType.reduce((acc, r) => acc + r.stagnantCount, 0)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-red-700">
                  {formatBRL(totalStagnantValue)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">100,0%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </section>
  );
};
