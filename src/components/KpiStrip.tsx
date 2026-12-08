import React from 'react';
import {
  InventoryAnalysisResult,
  formatBRL,
  formatDateBR,
  formatPercentBR,
} from '../utils/inventoryAnalysis';

interface KpiStripProps {
  analysis: InventoryAnalysisResult;
  isLoading: boolean;
}

export const KpiStrip: React.FC<KpiStripProps> = ({ analysis, isLoading }) => {
  const topStagnantType = [...analysis.byType].sort((a, b) => b.stagnantValue - a.stagnantValue)[0];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse space-y-3"
          >
            <div className="h-3.5 w-32 bg-slate-200 rounded" />
            <div className="h-7 w-40 bg-slate-200 rounded" />
            <div className="h-3 w-28 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="kpi-strip">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
        <p className="text-xs font-medium text-slate-600">Valor Total do Estoque</p>
        <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
          {formatBRL(analysis.totalStockValue)}
        </p>
        <p className="text-xs text-slate-500 tabular-nums">
          {analysis.totalItemsCount} itens no inventário · Ref. {formatDateBR(analysis.referenceDate)}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
        <p className="text-xs font-medium text-slate-600">Valor Parado (&gt; 1 Ano)</p>
        <p className="text-2xl font-bold text-red-700 font-mono tabular-nums tracking-tight">
          {formatBRL(analysis.totalStagnantValue)}
        </p>
        <p className="text-xs text-red-700/90 font-medium tabular-nums">
          {formatPercentBR(analysis.stagnantPercentageOfTotalValue)} do capital imobilizado
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
        <p className="text-xs font-medium text-slate-600">Itens Sem Movimentação (&gt; 365 dias)</p>
        <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums tracking-tight">
          {analysis.stagnantItemsCount}
          <span className="text-sm font-normal text-slate-500 ml-1.5">
            / {analysis.totalItemsCount}
          </span>
        </p>
        <p className="text-xs text-slate-500 tabular-nums">
          {formatPercentBR(analysis.stagnantPercentageOfItems)} do catálogo parado
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
        <p className="text-xs font-medium text-slate-600">Maior Concentração Parada</p>
        <p className="text-xl font-bold text-slate-900 truncate" title={topStagnantType?.type}>
          {topStagnantType && topStagnantType.stagnantValue > 0 ? topStagnantType.type : '—'}
        </p>
        <p className="text-xs text-slate-600 font-mono tabular-nums">
          {topStagnantType && topStagnantType.stagnantValue > 0
            ? `${formatBRL(topStagnantType.stagnantValue)} (${formatPercentBR(topStagnantType.shareOfStagnantPct)} do parado)`
            : 'Nenhum item parado'}
        </p>
      </div>
    </div>
  );
};
