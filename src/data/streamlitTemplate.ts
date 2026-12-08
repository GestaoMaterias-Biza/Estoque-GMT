export const STREAMLIT_REQUIREMENTS = `streamlit>=1.39.0
pandas>=2.2.0
openpyxl>=3.1.5
gspread>=6.1.2
google-auth>=2.35.0
google-api-python-client>=2.149.0
plotly>=5.24.0
`;

export const STREAMLIT_SECRETS_TOML = `# Salve este arquivo em: .streamlit/secrets.toml
# NUNCA envie este arquivo para repositórios públicos (adicione ao .gitignore)

[google_drive]
# Cole aqui o link completo ou apenas o ID da sua planilha no Google Drive
spreadsheet_url_or_id = "https://docs.google.com/spreadsheets/d/SEU_ID_DA_PLANILHA_AQUI/edit"
worksheet_name = "" # Deixe vazio para ler automaticamente a primeira aba

[gcp_service_account]
type = "service_account"
project_id = "seu-projeto-gcp"
private_key_id = "sua-private-key-id"
private_key = "-----BEGIN PRIVATE KEY-----\\nSUA_CHAVE_PRIVADA_AQUI\\n-----END PRIVATE KEY-----\\n"
client_email = "leitor-estoque@seu-projeto-gcp.iam.gserviceaccount.com"
client_id = "123456789012345678901"
auth_uri = "https://accounts.google.com/o/oauth2/auth"
token_uri = "https://oauth2.googleapis.com/token"
auth_provider_x509_cert_url = "https://www.googleapis.com/oauth2/v1/certs"
client_x509_cert_url = "https://www.googleapis.com/robot/v1/metadata/x509/leitor-estoque%40seu-projeto-gcp.iam.gserviceaccount.com"
`;

export const STREAMLIT_APP_PY = `import io
import re
import unicodedata
from datetime import datetime
from typing import Optional

import gspread
import pandas as pd
import plotly.express as px
import streamlit as st
from google.oauth2.service_account import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseDownload

# ==============================================================================
# CONFIGURAÇÃO DA PÁGINA E CONSTANTES DE NEGÓCIO
# ==============================================================================
st.set_page_config(
    page_title="Análise de Estoque Parado (> 1 Ano)",
    page_icon="📦",
    layout="wide",
    initial_sidebar_state="expanded",
)

TIPOS_OFICIAIS = [
    "Matéria Prima",
    "Material de Consumo",
    "Outros Insumos",
    "PA",
    "PI",
    "Ferramentas",
]

DIAS_LIMITE_PARADO = 365

SCOPES = [
    "https://www.googleapis.com/auth/spreadsheets.readonly",
    "https://www.googleapis.com/auth/drive.readonly",
]


# ==============================================================================
# FUNÇÕES UTILITÁRIAS DE EXTRAÇÃO E LIMPEZA DE DADOS
# ==============================================================================
def extrair_id_google_drive(url_ou_id: str) -> Optional[str]:
    """Extrai o File ID de URLs do Google Sheets/Drive ou retorna o ID direto."""
    texto = (url_ou_id or "").strip()
    if not texto:
        return None
    match_d = re.search(r"/d/([a-zA-Z0-9_-]{15,})", texto)
    if match_d:
        return match_d.group(1)
    match_id = re.search(r"[?&]id=([a-zA-Z0-9_-]{15,})", texto)
    if match_id:
        return match_id.group(1)
    if re.fullmatch(r"[a-zA-Z0-9_-]{15,}", texto):
        return texto
    return None


def remover_acentos(texto: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFD", str(texto))
        if unicodedata.category(c) != "Mn"
    ).lower().strip()


def normalizar_tipo_estoque(valor: object) -> str:
    """Agrupa exatamente dentro dos 6 tipos oficiais definidos na regra de negócio."""
    if pd.isna(valor):
        return "Não Classificado"
    limpo = " ".join(remover_acentos(str(valor)).split())
    mapa = {
        "materia prima": "Matéria Prima",
        "materia-prima": "Matéria Prima",
        "material de consumo": "Material de Consumo",
        "materiais de consumo": "Material de Consumo",
        "outros insumos": "Outros Insumos",
        "outro insumo": "Outros Insumos",
        "pa": "PA",
        "produto acabado": "PA",
        "pi": "PI",
        "produto intermediario": "PI",
        "ferramentas": "Ferramentas",
        "ferramenta": "Ferramentas",
    }
    return mapa.get(limpo, "Não Classificado")


def converter_moeda_brl(valor: object) -> float:
    """Converte strings como 'R$ 12.450,75' ou floats para float numérico."""
    if pd.isna(valor):
        return 0.0
    if isinstance(valor, (int, float)):
        return float(valor)
    texto = str(valor).replace("R$", "").replace("r$", "").strip()
    if not texto:
        return 0.0
    if "," in texto and "." in texto:
        if texto.rfind(",") > texto.rfind("."):
            texto = texto.replace(".", "").replace(",", ".")
        else:
            texto = texto.replace(",", "")
    elif "," in texto:
        texto = texto.replace(",", ".")
    try:
        return float(texto)
    except ValueError:
        return 0.0


def formatar_brl(valor: float) -> str:
    return f"R$ {valor:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def mapear_colunas_obrigatorias(df: pd.DataFrame) -> pd.DataFrame:
    """Localiza e padroniza as colunas da planilha independente de variações de acento."""
    aliases = {
        "Ítem": ["item", "ítem", "codigo", "código", "sku"],
        "Descrição": ["descricao", "descrição", "produto", "nome"],
        "Tipo": ["tipo", "categoria", "grupo"],
        "Custo Total": ["custo total", "valor total", "custo", "valor"],
        "Última Movimentação": [
            "ultima movimentacao",
            "última movimentação",
            "ultima mov",
            "data ultima movimentacao",
        ],
    }

    colunas_originais = {remover_acentos(c): c for c in df.columns}
    renomear = {}
    faltantes = []

    for col_destino, candidatos in aliases.items():
        encontrada = None
        for cand in candidatos:
            if cand in colunas_originais:
                encontrada = colunas_originais[cand]
                break
        if not encontrada:
            for norm_col, orig_col in colunas_originais.items():
                if any(cand in norm_col for cand in candidatos):
                    encontrada = orig_col
                    break
        if encontrada:
            renomear[encontrada] = col_destino
        else:
            faltantes.append(col_destino)

    if faltantes:
        raise ValueError(
            f"Colunas obrigatórias não encontradas na planilha: {', '.join(faltantes)}"
        )

    return df.rename(columns=renomear)


# ==============================================================================
# CONEXÃO COM GOOGLE DRIVE / GOOGLE SHEETS
# ==============================================================================
def obter_credenciais() -> Credentials:
    """Lê as credenciais da Service Account a partir de st.secrets."""
    if "gcp_service_account" not in st.secrets:
        raise RuntimeError(
            "Credenciais [gcp_service_account] não configuradas em .streamlit/secrets.toml."
        )
    return Credentials.from_service_account_info(
        dict(st.secrets["gcp_service_account"]),
        scopes=SCOPES,
    )


@st.cache_data(ttl=300, show_spinner="Carregando planilha do Google Drive...")
def carregar_planilha_google_drive(file_id: str, aba_nome: str = "") -> tuple[pd.DataFrame, str]:
    """
    Lê tanto Google Sheets nativos (via gspread) quanto arquivos .xlsx / .csv
    salvos diretamente no Google Drive (via Google Drive API v3).
    """
    creds = obter_credenciais()
    drive_service = build("drive", "v3", credentials=creds)
    meta = (
        drive_service.files()
        .get(fileId=file_id, fields="id, name, mimeType", supportsAllDrives=True)
        .execute()
    )

    nome_arquivo = meta.get("name", file_id)
    mime_type = meta.get("mimeType", "")

    if mime_type == "application/vnd.google-apps.spreadsheet":
        cliente_gs = gspread.authorize(creds)
        planilha = cliente_gs.open_by_key(file_id)
        aba = planilha.worksheet(aba_nome) if aba_nome else planilha.sheet1
        registros = aba.get_all_records()
        return pd.DataFrame(registros), f"{nome_arquivo} (Aba: {aba.title})"

    # Caso seja .xlsx, .xls ou .csv armazenado no Google Drive
    request = drive_service.files().get_media(fileId=file_id, supportsAllDrives=True)
    buffer = io.BytesIO()
    downloader = MediaIoBaseDownload(buffer, request)
    concluido = False
    while not concluido:
        _, concluido = downloader.next_chunk()
    buffer.seek(0)

    if mime_type == "text/csv" or nome_arquivo.lower().endswith(".csv"):
        df = pd.read_csv(buffer, sep=None, engine="python")
    else:
        df = pd.read_excel(buffer, sheet_name=aba_nome or 0)

    return df, nome_arquivo


# ==============================================================================
# MOTOR DE REGRAS DE NEGÓCIO (ESTOQUE PARADO > 365 DIAS)
# ==============================================================================
def processar_regras_estoque(df_bruto: pd.DataFrame) -> dict:
    df = mapear_colunas_obrigatorias(df_bruto.copy())

    df["Custo Total Numerico"] = df["Custo Total"].apply(converter_moeda_brl)
    df["Tipo Padronizado"] = df["Tipo"].apply(normalizar_tipo_estoque)
    df["Data Movimentacao"] = pd.to_datetime(
        df["Última Movimentação"], dayfirst=True, errors="coerce"
    )

    hoje = pd.Timestamp(datetime.now().date())
    df["Dias Parado"] = (hoje - df["Data Movimentacao"]).dt.days

    # Regra 2: Apenas itens com mais de 1 ano (> 365 dias) sem movimentação
    df_parados = df[df["Dias Parado"] > DIAS_LIMITE_PARADO].copy()

    # Regra 3: Filtrar e agrupar exatamente pelos 6 tipos existentes
    df_parados_6_tipos = df_parados[df_parados["Tipo Padronizado"].isin(TIPOS_OFICIAIS)].copy()

    # Regra 4: Cálculos obrigatórios
    valor_total_geral = float(df["Custo Total Numerico"].sum())
    valor_total_parado = float(df_parados["Custo Total Numerico"].sum())

    resumo_tipos = (
        df_parados_6_tipos.groupby("Tipo Padronizado", as_index=False)
        .agg(
            Qtd_Itens_Parados=("Ítem", "count"),
            Valor_Parado=("Custo Total Numerico", "sum"),
        )
    )

    # Garantir que todos os 6 tipos apareçam mesmo se algum tiver valor R$ 0,00
    base_tipos = pd.DataFrame({"Tipo Padronizado": TIPOS_OFICIAIS})
    resumo_tipos = base_tipos.merge(resumo_tipos, on="Tipo Padronizado", how="left").fillna(
        {"Qtd_Itens_Parados": 0, "Valor_Parado": 0.0}
    )
    resumo_tipos["Qtd_Itens_Parados"] = resumo_tipos["Qtd_Itens_Parados"].astype(int)
    resumo_tipos["Participacao_%"] = (
        (resumo_tipos["Valor_Parado"] / valor_total_parado * 100)
        if valor_total_parado > 0
        else 0.0
    )
    resumo_tipos = resumo_tipos.sort_values("Valor_Parado", ascending=False)

    return {
        "df_completo": df,
        "df_parados": df_parados_6_tipos.sort_values("Custo Total Numerico", ascending=False),
        "resumo_tipos": resumo_tipos,
        "valor_total_geral": valor_total_geral,
        "valor_total_parado": valor_total_parado,
        "qtd_total_itens": len(df),
        "qtd_itens_parados": len(df_parados_6_tipos),
        "data_referencia": hoje.strftime("%d/%m/%Y"),
    }


# ==============================================================================
# INTERFACE GRÁFICA (STREAMLIT)
# ==============================================================================
def main():
    st.title("Análise de Estoque Parado (> 1 Ano)")
    st.caption(
        "Monitoramento direto do inventário conectado ao Google Drive com recorte de itens sem movimentação há mais de 365 dias."
    )

    with st.sidebar:
        st.header("Conexão Google Drive")
        default_url = st.secrets.get("google_drive", {}).get("spreadsheet_url_or_id", "")
        default_aba = st.secrets.get("google_drive", {}).get("worksheet_name", "")

        url_ou_id = st.text_input(
            "Link ou ID da Planilha no Google Drive",
            value=default_url,
            placeholder="https://docs.google.com/spreadsheets/d/...",
        )
        aba_nome = st.text_input(
            "Nome da Aba (opcional)",
            value=default_aba,
            placeholder="Deixe vazio para a 1ª aba",
        )
        if st.button("Atualizar Dados do Drive", type="primary", use_container_width=True):
            st.cache_data.clear()

    file_id = extrair_id_google_drive(url_ou_id)
    if not file_id:
        st.info("Informe um Link ou ID válido de planilha do Google Drive na barra lateral para iniciar.")
        st.stop()

    try:
        df_bruto, origem = carregar_planilha_google_drive(file_id, aba_nome)
        resultado = processar_regras_estoque(df_bruto)
    except Exception as erro:
        st.error(f"Erro ao carregar ou processar a planilha: {erro}")
        st.stop()

    st.caption(f"Fonte ativa: **{origem}** · Data de referência: **{resultado['data_referencia']}**")

    # 1. Cards de Métricas (KPIs)
    perc_parado = (
        (resultado["valor_total_parado"] / resultado["valor_total_geral"] * 100)
        if resultado["valor_total_geral"] > 0
        else 0.0
    )

    col1, col2, col3, col4 = st.columns(4)
    col1.metric(
        "Valor Total do Estoque",
        formatar_brl(resultado["valor_total_geral"]),
        f"{resultado['qtd_total_itens']} itens no inventário",
    )
    col2.metric(
        "Valor Parado (> 1 Ano)",
        formatar_brl(resultado["valor_total_parado"]),
        f"{perc_parado:.1f}% do estoque total",
        delta_color="inverse",
    )
    col3.metric(
        "Itens Parados (> 365 dias)",
        f"{resultado['qtd_itens_parados']}",
        f"de {resultado['qtd_total_itens']} itens",
    )
    top_tipo = resultado["resumo_tipos"].iloc[0]
    col4.metric(
        "Maior Concentração Parada",
        top_tipo["Tipo Padronizado"],
        formatar_brl(float(top_tipo["Valor_Parado"])),
    )

    st.divider()

    # 2. Gráfico Comparativo e Tabela Resumo dos 6 Tipos
    st.subheader("Valor Parado há Mais de 1 Ano por Tipo de Material")
    col_grafico, col_tabela = st.columns([1.3, 1])

    resumo = resultado["resumo_tipos"]
    with col_grafico:
        fig = px.bar(
            resumo.sort_values("Valor_Parado", ascending=True),
            x="Valor_Parado",
            y="Tipo Padronizado",
            orientation="h",
            text=resumo.sort_values("Valor_Parado", ascending=True)["Valor_Parado"].apply(formatar_brl),
            labels={"Valor_Parado": "Valor Parado (R$)", "Tipo Padronizado": "Tipo"},
            color_discrete_sequence=["#1D4ED8"],
        )
        fig.update_traces(textposition="outside")
        fig.update_layout(margin=dict(l=10, r=40, t=10, b=10), height=340)
        st.plotly_chart(fig, use_container_width=True)

    with col_tabela:
        tabela_exibicao = resumo.copy()
        tabela_exibicao["Valor Parado (R$)"] = tabela_exibicao["Valor_Parado"].apply(formatar_brl)
        tabela_exibicao["% do Parado"] = tabela_exibicao["Participacao_%"].map("{:.1f}%".format)
        st.dataframe(
            tabela_exibicao[["Tipo Padronizado", "Qtd_Itens_Parados", "Valor Parado (R$)", "% do Parado"]].rename(
                columns={"Tipo Padronizado": "Tipo", "Qtd_Itens_Parados": "Qtd. Itens"}
            ),
            use_container_width=True,
            hide_index=True,
        )

    st.divider()

    # 3. Listagem Detalhada dos Itens Parados + Exportação
    st.subheader("Listagem Detalhada dos Itens Parados (> 365 dias)")
    filtro_col1, filtro_col2 = st.columns([1, 1.5])

    tipos_selecionados = filtro_col1.multiselect(
        "Filtrar por Tipo",
        options=TIPOS_OFICIAIS,
        default=TIPOS_OFICIAIS,
    )
    busca_texto = filtro_col2.text_input(
        "Buscar por Ítem ou Descrição",
        placeholder="Digite o código ou palavra-chave...",
    )

    df_filtrado = resultado["df_parados"][
        resultado["df_parados"]["Tipo Padronizado"].isin(tipos_selecionados)
    ].copy()

    if busca_texto.strip():
        termo = busca_texto.strip().lower()
        df_filtrado = df_filtrado[
            df_filtrado["Ítem"].astype(str).str.lower().str.contains(termo, na=False)
            | df_filtrado["Descrição"].astype(str).str.lower().str.contains(termo, na=False)
        ]

    colunas_finais = pd.DataFrame(
        {
            "Ítem": df_filtrado["Ítem"],
            "Descrição": df_filtrado["Descrição"],
            "Tipo": df_filtrado["Tipo Padronizado"],
            "Custo Total (R$)": df_filtrado["Custo Total Numerico"].round(2),
            "Última Movimentação": df_filtrado["Data Movimentacao"].dt.strftime("%d/%m/%Y"),
            "Dias Parado": df_filtrado["Dias Parado"],
        }
    )

    st.dataframe(colunas_finais, use_container_width=True, hide_index=True)

    # Exportação CSV e Excel
    exp_col1, exp_col2, _ = st.columns([1, 1, 3])
    csv_bytes = colunas_finais.to_csv(index=False, sep=";", decimal=",").encode("utf-8-sig")
    exp_col1.download_button(
        label="Exportar CSV (Excel PT-BR)",
        data=csv_bytes,
        file_name="estoque_parado_mais_1_ano.csv",
        mime="text/csv",
        use_container_width=True,
    )

    excel_buffer = io.BytesIO()
    with pd.ExcelWriter(excel_buffer, engine="openpyxl") as writer:
        resumo.to_excel(writer, sheet_name="Resumo por Tipo", index=False)
        colunas_finais.to_excel(writer, sheet_name="Itens Parados > 1 Ano", index=False)
    exp_col2.download_button(
        label="Exportar Excel (.xlsx)",
        data=excel_buffer.getvalue(),
        file_name="estoque_parado_mais_1_ano.xlsx",
        mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        use_container_width=True,
    )


if __name__ == "__main__":
    main()
`;
