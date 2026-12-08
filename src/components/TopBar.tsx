import React from 'react';

export type ActiveTab = 'dashboard' | 'streamlit';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenConnectPanel: () => void;
  isGoogleConnected: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onScrollToSection,
  onOpenConnectPanel,
  isGoogleConnected,
}) => {
  const handleSectionClick = (sectionId: string) => {
    if (activeTab !== 'dashboard') {
      onSelectTab('dashboard');
      setTimeout(() => onScrollToSection(sectionId), 60);
    } else {
      onScrollToSection(sectionId);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#visao-geral"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded"
        >
          Gestão de Estoque
        </a>

        <nav
          aria-label="Navegação principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          <button
            type="button"
            onClick={() => handleSectionClick('visao-geral')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'dashboard'
                ? 'border-blue-700 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Visão Geral
          </button>
          <button
            type="button"
            onClick={() => handleSectionClick('por-tipo')}
            className="py-1 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Por Tipo
          </button>
          <button
            type="button"
            onClick={() => handleSectionClick('itens-parados')}
            className="py-1 border-b-2 border-transparent text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Itens Parados
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('streamlit')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'streamlit'
                ? 'border-blue-700 text-slate-900 font-semibold'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            Código Streamlit
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenConnectPanel}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 min-h-10"
          >
            {isGoogleConnected ? 'Planilha Google Drive' : 'Conectar Google Drive'}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
        <button
          type="button"
          onClick={() => handleSectionClick('visao-geral')}
          className={`whitespace-nowrap shrink-0 py-1 ${
            activeTab === 'dashboard' ? 'text-blue-700 font-semibold' : 'text-slate-600'
          }`}
        >
          Visão Geral
        </button>
        <button
          type="button"
          onClick={() => handleSectionClick('por-tipo')}
          className="whitespace-nowrap shrink-0 py-1 text-slate-600"
        >
          Por Tipo
        </button>
        <button
          type="button"
          onClick={() => handleSectionClick('itens-parados')}
          className="whitespace-nowrap shrink-0 py-1 text-slate-600"
        >
          Itens Parados
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('streamlit')}
          className={`whitespace-nowrap shrink-0 py-1 ${
            activeTab === 'streamlit' ? 'text-blue-700 font-semibold' : 'text-slate-600'
          }`}
        >
          Código Streamlit
        </button>
      </div>
    </header>
  );
};
