import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { ActiveTab, TopBar } from './components/TopBar';
import { DriveConnectionBar } from './components/DriveConnectionBar';
import { KpiStrip } from './components/KpiStrip';
import { TypeComparisonSection } from './components/TypeComparisonSection';
import { StagnantItemsTable } from './components/StagnantItemsTable';
import { StreamlitCodeView } from './components/StreamlitCodeView';
import { SAMPLE_INVENTORY_ROWS } from './data/sampleInventory';
import {
  DriveSpreadsheetFile,
  getAccessToken,
  googleSignIn,
  initAuth,
  listDriveSpreadsheets,
  loadInventoryFromGoogleFile,
  logout,
  parseLocalSpreadsheetFile,
} from './services/googleDriveSheets';
import {
  StockType,
  analyzeInventory,
  extractGoogleFileId,
} from './utils/inventoryAnalysis';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [isConnectPanelOpen, setIsConnectPanelOpen] = useState(false);

  // Google Auth state
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Data loading & source state
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>(SAMPLE_INVENTORY_ROWS);
  const [isDemoData, setIsDemoData] = useState(true);
  const [sourceLabel, setSourceLabel] = useState(
    'Inventário Fictício de Exemplo (28 itens · Conecte o Google Drive para ver seus dados reais)'
  );
  const [sheetUrlInput, setSheetUrlInput] = useState('');
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [availableTabs, setAvailableTabs] = useState<string[]>([]);
  const [activeSheetTabName, setActiveSheetTabName] = useState<string>('');

  const [driveFiles, setDriveFiles] = useState<DriveSpreadsheetFile[]>([]);
  const [isListingFiles, setIsListingFiles] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filter state shared between Type Comparison chart/table and Detailed Stagnant list
  const [selectedType, setSelectedType] = useState<StockType | 'ALL'>('ALL');

  useEffect(() => {
    const unsubscribe = initAuth(
      (authedUser) => {
        setUser(authedUser);
        setNeedsAuth(false);
      },
      () => {
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const analysis = useMemo(() => analyzeInventory(rawRows, new Date()), [rawRows]);

  const handleScrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMessage(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setNeedsAuth(false);

      // Automatically search for spreadsheets in the user's "Estoque GMT" Drive folder
      setIsListingFiles(true);
      try {
        const files = await listDriveSpreadsheets(result.accessToken, 'Estoque GMT');
        setDriveFiles(files);
        const targetFolderFiles = files.filter((f) => f.inTargetFolder);
        if (targetFolderFiles.length === 1) {
          setSheetUrlInput(targetFolderFiles[0].id);
          await loadFromGoogleId(targetFolderFiles[0].id, undefined, result.accessToken);
        }
      } finally {
        setIsListingFiles(false);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Falha na autenticação com o Google.';
      setErrorMessage(msg);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleLogout = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setDriveFiles([]);
  };

  const handleFetchDriveFiles = async () => {
    const token = getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setIsListingFiles(true);
    setErrorMessage(null);
    try {
      const files = await listDriveSpreadsheets(token, 'Estoque GMT');
      setDriveFiles(files);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Não foi possível listar arquivos do Google Drive.';
      setErrorMessage(msg);
    } finally {
      setIsListingFiles(false);
    }
  };

  const loadFromGoogleId = async (
    fileId: string,
    preferredTab?: string,
    overrideToken?: string
  ) => {
    const token = overrideToken || getAccessToken();
    if (!token) {
      setNeedsAuth(true);
      setIsConnectPanelOpen(true);
      setErrorMessage('Faça login com o Google para carregar a planilha do Drive.');
      return;
    }
    setIsLoadingData(true);
    setErrorMessage(null);
    try {
      const loaded = await loadInventoryFromGoogleFile(fileId, token, preferredTab);
      if (loaded.rows.length === 0) {
        throw new Error('A aba selecionada está vazia ou não possui cabeçalhos legíveis.');
      }
      setRawRows(loaded.rows);
      setIsDemoData(false);
      setActiveFileId(loaded.fileId);
      setLocalFile(null);
      setAvailableTabs(loaded.sheetNames);
      setActiveSheetTabName(loaded.activeSheetName);
      setSourceLabel(`${loaded.fileName} (Aba: ${loaded.activeSheetName})`);
      setSelectedType('ALL');
      setIsConnectPanelOpen(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao ler dados da planilha do Google Drive.';
      setErrorMessage(msg);
      if (msg.toLowerCase().includes('expirada')) {
        setNeedsAuth(true);
      }
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleLoadByUrlOrId = (input: string) => {
    const fileId = extractGoogleFileId(input);
    if (!fileId) {
      setErrorMessage(
        'Link ou ID inválido. Cole a URL completa da planilha do Google Sheets/Drive ou o File ID.'
      );
      return;
    }
    loadFromGoogleId(fileId);
  };

  const handleSelectDriveFile = (fileId: string) => {
    setSheetUrlInput(fileId);
    loadFromGoogleId(fileId);
  };

  const handleUploadLocalFile = async (file: File, preferredTab?: string) => {
    setIsLoadingData(true);
    setErrorMessage(null);
    try {
      const parsed = await parseLocalSpreadsheetFile(file, preferredTab);
      if (parsed.rows.length === 0) {
        throw new Error('O arquivo selecionado está vazio.');
      }
      setRawRows(parsed.rows);
      setIsDemoData(false);
      setActiveFileId(null);
      setLocalFile(file);
      setAvailableTabs(parsed.sheetNames);
      setActiveSheetTabName(parsed.activeSheetName);
      setSourceLabel(`${file.name} (Aba: ${parsed.activeSheetName})`);
      setSelectedType('ALL');
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao processar a planilha local.';
      setErrorMessage(msg);
    } finally {
      setIsLoadingData(false);
    }
  };

  const handleSelectSheetTab = (tabName: string) => {
    if (activeFileId) {
      loadFromGoogleId(activeFileId, tabName);
    } else if (localFile) {
      handleUploadLocalFile(localFile, tabName);
    }
  };

  const handleRestoreDemo = () => {
    setRawRows(SAMPLE_INVENTORY_ROWS);
    setIsDemoData(true);
    setActiveFileId(null);
    setLocalFile(null);
    setAvailableTabs([]);
    setActiveSheetTabName('');
    setSourceLabel('Inventário Fictício de Exemplo (28 itens · Conecte o Google Drive para ver seus dados reais)');
    setErrorMessage(null);
    setSelectedType('ALL');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onScrollToSection={handleScrollToSection}
        onOpenConnectPanel={() => {
          if (activeTab !== 'dashboard') {
            handleSelectTab('dashboard');
            setIsConnectPanelOpen(true);
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setIsConnectPanelOpen((prev) => !prev);
          }
        }}
        isGoogleConnected={!needsAuth && Boolean(user)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {activeTab === 'streamlit' ? (
          <StreamlitCodeView />
        ) : (
          <>
            {/* Header & Workspace Source Toolbar */}
            <div id="visao-geral" className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1">
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                    Análise de Estoque Parado (&gt; 1 Ano)
                  </h1>
                  <p className="text-sm text-slate-600 max-w-2xl">
                    Comparativo entre o capital total imobilizado no inventário e os itens sem movimentação há mais de 365 dias agrupados pelos 6 tipos oficiais.
                  </p>
                </div>
              </div>

              <DriveConnectionBar
                isOpen={isConnectPanelOpen}
                onClose={() => setIsConnectPanelOpen(false)}
                user={user}
                needsAuth={needsAuth}
                isLoggingIn={isLoggingIn}
                isLoadingData={isLoadingData}
                isListingFiles={isListingFiles}
                driveFiles={driveFiles}
                sheetUrlInput={sheetUrlInput}
                onChangeSheetUrlInput={setSheetUrlInput}
                availableTabs={availableTabs}
                activeTabName={activeSheetTabName}
                onSelectSheetTab={handleSelectSheetTab}
                sourceLabel={sourceLabel}
                isDemoData={isDemoData}
                errorMessage={errorMessage}
                onGoogleLogin={handleGoogleLogin}
                onGoogleLogout={handleGoogleLogout}
                onLoadByUrlOrId={handleLoadByUrlOrId}
                onFetchDriveFiles={handleFetchDriveFiles}
                onSelectDriveFile={handleSelectDriveFile}
                onUploadLocalFile={(file) => handleUploadLocalFile(file)}
                onRestoreDemo={handleRestoreDemo}
                onOpenPanel={() => setIsConnectPanelOpen(true)}
              />
            </div>

            {/* KPIs */}
            <KpiStrip analysis={analysis} isLoading={isLoadingData} />

            {/* 6 Types Comparison */}
            <TypeComparisonSection
              byType={analysis.byType}
              totalStagnantValue={analysis.totalStagnantValue}
              selectedType={selectedType}
              onSelectType={setSelectedType}
            />

            {/* Detailed Stagnant List & Export */}
            <StagnantItemsTable
              analysis={analysis}
              selectedType={selectedType}
              onSelectType={setSelectedType}
            />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Gestão de Estoque Parado · Regra de corte: Última Movimentação &gt; 365 dias</span>
          <button
            type="button"
            onClick={() => handleSelectTab(activeTab === 'dashboard' ? 'streamlit' : 'dashboard')}
            className="text-blue-700 hover:underline font-medium cursor-pointer"
          >
            {activeTab === 'dashboard'
              ? 'Ver código Python (Streamlit) e guia de credenciais'
              : 'Voltar para o Painel de Análise'}
          </button>
        </div>
      </footer>
    </div>
  );
}
