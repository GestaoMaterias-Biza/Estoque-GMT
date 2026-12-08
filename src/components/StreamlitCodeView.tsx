import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  STREAMLIT_APP_PY,
  STREAMLIT_REQUIREMENTS,
  STREAMLIT_SECRETS_TOML,
} from '../data/streamlitTemplate';

type CodeFileTab = 'app.py' | 'requirements.txt' | 'secrets.toml';

export const StreamlitCodeView: React.FC = () => {
  const [activeFile, setActiveFile] = useState<CodeFileTab>('app.py');
  const [copied, setCopied] = useState(false);

  const fileContents: Record<CodeFileTab, string> = {
    'app.py': STREAMLIT_APP_PY,
    'requirements.txt': STREAMLIT_REQUIREMENTS,
    'secrets.toml': STREAMLIT_SECRETS_TOML,
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fileContents[activeFile]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleDownload = (filename: CodeFileTab) => {
    const blob = new Blob([fileContents[filename]], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8" data-testid="streamlit-code-view">
      {/* Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Código Completo Python (Streamlit) + Guia Google Drive
        </h1>
        <p className="text-sm text-slate-600 max-w-3xl">
          Abaixo está o código Python completo em Streamlit pronto para execução local ou deploy no Streamlit Community Cloud, implementando todas as regras de negócio (&gt; 365 dias parado, os 6 tipos oficiais, KPIs, gráfico comparativo e exportação CSV/Excel) conectado diretamente ao Google Drive.
        </p>
      </section>

      {/* Step-by-Step Credentials Guide */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h2 className="text-lg font-semibold text-slate-900">
          Passo a Passo: Como Configurar as Credenciais do Google Drive
        </h2>

        <ol className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-700">
          <li className="border border-slate-200 rounded-lg p-4 space-y-1.5">
            <p className="font-semibold text-slate-900">
              1. Criar projeto no Google Cloud Console
            </p>
            <p className="text-slate-600 leading-relaxed">
              Acesse <span className="font-mono text-xs text-slate-800">console.cloud.google.com</span>, clique em <strong>Novo Projeto</strong> e dê um nome (ex.: <span className="font-mono text-xs">analise-estoque</span>).
            </p>
          </li>

          <li className="border border-slate-200 rounded-lg p-4 space-y-1.5">
            <p className="font-semibold text-slate-900">
              2. Ativar Google Drive API e Google Sheets API
            </p>
            <p className="text-slate-600 leading-relaxed">
              No menu <strong>APIs e Serviços &rarr; Biblioteca</strong>, pesquise e clique em <strong>Ativar</strong> para <strong>Google Drive API</strong> e <strong>Google Sheets API</strong>.
            </p>
          </li>

          <li className="border border-slate-200 rounded-lg p-4 space-y-1.5">
            <p className="font-semibold text-slate-900">
              3. Criar Conta de Serviço (Service Account) e chave JSON
            </p>
            <p className="text-slate-600 leading-relaxed">
              Vá em <strong>Credenciais &rarr; Criar Credenciais &rarr; Conta de Serviço</strong>. Depois de criada, abra a conta, vá na aba <strong>Chaves &rarr; Adicionar Chave &rarr; Criar nova chave (JSON)</strong> e baixe o arquivo.
            </p>
          </li>

          <li className="border border-slate-200 rounded-lg p-4 space-y-1.5">
            <p className="font-semibold text-slate-900">
              4. Compartilhar sua planilha no Google Drive
            </p>
            <p className="text-slate-600 leading-relaxed">
              Copie o e-mail da conta de serviço (<span className="font-mono text-xs">...@...iam.gserviceaccount.com</span>) do JSON e clique em <strong>Compartilhar</strong> na sua planilha do Google Drive dando permissão de <strong>Leitor</strong>.
            </p>
          </li>

          <li className="border border-slate-200 rounded-lg p-4 space-y-1.5">
            <p className="font-semibold text-slate-900">
              5. Configurar o arquivo .streamlit/secrets.toml
            </p>
            <p className="text-slate-600 leading-relaxed">
              Crie a pasta <span className="font-mono text-xs">.streamlit/secrets.toml</span> na raiz do projeto (veja o modelo na aba <span className="font-mono text-xs">secrets.toml</span> abaixo) colando os campos do JSON e o link/ID da planilha.
            </p>
          </li>

          <li className="border border-slate-200 rounded-lg p-4 space-y-1.5">
            <p className="font-semibold text-slate-900">
              6. Instalar dependências e executar o aplicativo
            </p>
            <p className="text-slate-600 leading-relaxed">
              No terminal, execute <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">pip install -r requirements.txt</span> e depois <span className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">streamlit run app.py</span>.
            </p>
          </li>
        </ol>
      </section>

      {/* Code Viewer */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {(['app.py', 'requirements.txt', 'secrets.toml'] as CodeFileTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveFile(tab)}
                className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeFile === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer min-h-9"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copiado' : 'Copiar Código'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleDownload(activeFile)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer min-h-9"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar {activeFile}</span>
            </button>
          </div>
        </div>

        <pre className="p-5 text-xs font-mono text-slate-800 bg-slate-50/40 overflow-x-auto leading-relaxed max-h-[600px]">
          <code>{fileContents[activeFile]}</code>
        </pre>
      </section>
    </div>
  );
};
