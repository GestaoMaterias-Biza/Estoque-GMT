import React, { useRef, useState } from 'react';
import {
  FileSpreadsheet,
  FolderOpen,
  Link2,
  LogOut,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { DriveSpreadsheetFile } from '../services/googleDriveSheets';
import { GoogleSignInButton } from './GoogleSignInButton';

interface DriveConnectionBarProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  needsAuth: boolean;
  isLoggingIn: boolean;
  isLoadingData: boolean;
  isListingFiles: boolean;
  driveFiles: DriveSpreadsheetFile[];
  sheetUrlInput: string;
  onChangeSheetUrlInput: (val: string) => void;
  availableTabs: string[];
  activeTabName: string;
  onSelectSheetTab: (tabName: string) => void;
  sourceLabel: string;
  isDemoData: boolean;
  errorMessage: string | null;
  onGoogleLogin: () => void;
  onGoogleLogout: () => void;
  onLoadByUrlOrId: (urlOrId: string) => void;
  onFetchDriveFiles: () => void;
  onSelectDriveFile: (fileId: string) => void;
  onUploadLocalFile: (file: File) => void;
  onRestoreDemo: () => void;
  onOpenPanel?: () => void;
}

export const DriveConnectionBar: React.FC<DriveConnectionBarProps> = ({
  isOpen,
  onClose,
  user,
  needsAuth,
  isLoggingIn,
  isLoadingData,
  isListingFiles,
  driveFiles,
  sheetUrlInput,
  onChangeSheetUrlInput,
  availableTabs,
  activeTabName,
  onSelectSheetTab,
  sourceLabel,
  isDemoData,
  errorMessage,
  onGoogleLogin,
  onGoogleLogout,
  onLoadByUrlOrId,
  onFetchDriveFiles,
  onSelectDriveFile,
  onUploadLocalFile,
  onRestoreDemo,
  onOpenPanel,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showDriveList, setShowDriveList] = useState(true);

  const handleSubmitUrl = (e: React.FormEvent) => {
    e.preventDefault();
    onLoadByUrlOrId(sheetUrlInput);
  };

  return (
    <section className="space-y-4">
      {/* Compact active source bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-700">Fonte de Dados Ativa</span>
            <span aria-hidden="true">·</span>
            <span className={isDemoData ? 'text-amber-700 font-medium' : 'text-emerald-700 font-medium'}>
              {isDemoData ? 'Simulação de Exemplo (Não Conectado ao Drive)' : 'Conectado ao Inventário Real'}
            </span>
            {user?.email && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{user.email}</span>
              </>
            )}
          </div>
          <p className="text-sm font-semibold text-slate-900 truncate">{sourceLabel}</p>
          {isDemoData && (
            <p className="text-xs text-slate-600">
              Os itens abaixo são apenas ilustrativos. Conecte sua conta Google para ler a planilha real da pasta <strong className="font-medium text-slate-800">Estoque GMT</strong> no seu Google Drive.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isDemoData && onOpenPanel && !isOpen && (
            <button
              type="button"
              onClick={onOpenPanel}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-10"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Carregar da Pasta Estoque GMT</span>
            </button>
          )}

          {availableTabs.length > 1 && (
            <div className="flex items-center gap-2">
              <label htmlFor="sheet-tab-select" className="text-xs font-medium text-slate-600">
                Aba:
              </label>
              <select
                id="sheet-tab-select"
                value={activeTabName}
                onChange={(e) => onSelectSheetTab(e.target.value)}
                className="text-xs font-medium text-slate-800 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-2 min-h-10 focus-visible:outline-2 focus-visible:outline-blue-700"
              >
                {availableTabs.map((tab) => (
                  <option key={tab} value={tab}>
                    {tab}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!isDemoData && sheetUrlInput && !needsAuth && (
            <button
              type="button"
              onClick={() => onLoadByUrlOrId(sheetUrlInput)}
              disabled={isLoadingData}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-10 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
              <span>Recarregar Planilha</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-10"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Carregar .xlsx / .csv</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            aria-label="Selecionar planilha local Excel ou CSV"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onUploadLocalFile(file);
                e.target.value = '';
              }
            }}
          />

          {!isDemoData && (
            <button
              type="button"
              onClick={onRestoreDemo}
              className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer min-h-10"
            >
              Usar Base de Exemplo
            </button>
          )}
        </div>
      </div>

      {/* Expandable Google Drive & Sheets Connection Panel */}
      {isOpen && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-slate-900">
                Conectar Planilha do Google Drive / Google Sheets
              </h2>
              <p className="text-sm text-slate-600">
                Conecte sua conta Google para ler diretamente a planilha da pasta <strong className="font-medium text-slate-800">Estoque GMT</strong> ou qualquer planilha Google Sheets, Excel (.xlsx) ou CSV no seu Google Drive.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar painel de conexão Google Drive"
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {needsAuth || !user ? (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-slate-900">
                  Autenticação necessária para acessar o Google Drive
                </p>
                <p className="text-xs text-slate-600">
                  Autorize acesso somente leitura para buscar automaticamente suas planilhas na pasta Estoque GMT.
                </p>
              </div>
              <GoogleSignInButton
                onClick={onGoogleLogin}
                disabled={isLoggingIn}
                label={isLoggingIn ? 'Conectando...' : 'Sign in with Google'}
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div className="text-xs text-slate-600">
                  Conectado como <span className="font-semibold text-slate-900">{user.email || user.displayName}</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDriveList(true);
                      onFetchDriveFiles();
                    }}
                    disabled={isListingFiles}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-10"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>{isListingFiles ? 'Buscando no Drive...' : 'Atualizar Lista do Drive (Estoque GMT)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onGoogleLogout}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-10"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sair</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmitUrl} className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1">
                  <label htmlFor="drive-url-input" className="block text-xs font-medium text-slate-700 mb-1.5">
                    Link ou ID da Planilha no Google Drive
                  </label>
                  <div className="relative">
                    <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="drive-url-input"
                      type="text"
                      value={sheetUrlInput}
                      onChange={(e) => onChangeSheetUrlInput(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/1AbC.../edit ou ID do arquivo"
                      className="w-full pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 min-h-10"
                    />
                  </div>
                </div>
                <div className="sm:self-end">
                  <button
                    type="submit"
                    disabled={isLoadingData || !sheetUrlInput.trim()}
                    className="w-full sm:w-auto px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed min-h-10"
                  >
                    {isLoadingData ? 'Carregando...' : 'Carregar Planilha'}
                  </button>
                </div>
              </form>

              {showDriveList && (
                <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {isListingFiles ? (
                    <div className="p-4 text-xs text-slate-500">Buscando planilhas na pasta Estoque GMT e no Google Drive...</div>
                  ) : driveFiles.length === 0 ? (
                    <div className="p-4 text-xs text-slate-500">
                      Nenhuma planilha (.gsheet, .xlsx, .csv) encontrada. Clique em &quot;Atualizar Lista do Drive&quot; ou cole o link da planilha acima.
                    </div>
                  ) : (
                    driveFiles.map((file) => (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => {
                          onSelectDriveFile(file.id);
                          setShowDriveList(false);
                        }}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0" />
                          <div className="min-w-0">
                            <span className="text-sm font-medium text-slate-800 truncate block">
                              {file.name}
                            </span>
                            {file.folderName && (
                              <span className="text-xs text-blue-700 font-medium">
                                Pasta: {file.folderName}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-xs text-slate-500 font-mono shrink-0">
                          {file.mimeType.includes('spreadsheet') ? 'Google Sheets' : 'Arquivo Excel/CSV'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm"
            >
              {errorMessage}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
