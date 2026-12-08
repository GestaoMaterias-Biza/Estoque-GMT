import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import * as XLSX from 'xlsx';
import firebaseConfig from '../../firebase-applet-config.json';
import { extractTableObjectsFromMatrix } from '../utils/inventoryAnalysis';

const SCOPES = [
  'https://www.googleapis.com/auth/spreadsheets.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
];

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));

let isSigningIn = false;
// In-memory cache only (never localStorage or sessionStorage)
let cachedAccessToken: string | null = null;

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  folderName?: string;
  inTargetFolder?: boolean;
}

export interface LoadedGoogleSpreadsheet {
  fileId: string;
  fileName: string;
  mimeType: string;
  sheetNames: string[];
  activeSheetName: string;
  rows: Record<string, unknown>[];
}

const SPREADSHEET_MIME_FILTER =
  "(mimeType = 'application/vnd.google-apps.spreadsheet' or mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' or mimeType = 'application/vnd.ms-excel' or mimeType = 'text/csv')";

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user && cachedAccessToken) {
      onAuthSuccess?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      if (!user) cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string }> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Não foi possível obter o token de acesso do Google Drive e Sheets.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = (): string | null => cachedAccessToken;

export const logout = async (): Promise<void> => {
  await auth.signOut();
  cachedAccessToken = null;
};

export async function listDriveSpreadsheets(
  accessToken: string,
  targetFolderName = 'Estoque GMT'
): Promise<DriveSpreadsheetFile[]> {
  // 1. Search specifically for the user's target folder (e.g. "Estoque GMT")
  const escapedFolderName = targetFolderName.replace(/'/g, "\\'");
  const folderQuery = encodeURIComponent(
    `trashed = false and mimeType = 'application/vnd.google-apps.folder' and name contains '${escapedFolderName}'`
  );
  const folderRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${folderQuery}&fields=files(id,name)&supportsAllDrives=true&includeItemsFromAllDrives=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  const folderFiles: DriveSpreadsheetFile[] = [];
  const seenIds = new Set<string>();

  if (folderRes.ok) {
    const folderData = await folderRes.json();
    const folders: { id: string; name: string }[] = Array.isArray(folderData.files)
      ? folderData.files
      : [];

    for (const folder of folders) {
      const childQuery = encodeURIComponent(
        `trashed = false and '${folder.id}' in parents and ${SPREADSHEET_MIME_FILTER}`
      );
      const childRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${childQuery}&fields=files(id,name,mimeType,modifiedTime)&orderBy=modifiedTime desc&pageSize=25&supportsAllDrives=true&includeItemsFromAllDrives=true`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (childRes.ok) {
        const childData = await childRes.json();
        const files: DriveSpreadsheetFile[] = Array.isArray(childData.files)
          ? childData.files
          : [];
        for (const f of files) {
          if (!seenIds.has(f.id)) {
            seenIds.add(f.id);
            folderFiles.push({
              ...f,
              folderName: folder.name,
              inTargetFolder: true,
            });
          }
        }
      }
    }
  }

  // 2. Also list recent spreadsheets across Drive as fallback
  const query = encodeURIComponent(`trashed = false and ${SPREADSHEET_MIME_FILTER}`);
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,mimeType,modifiedTime)&orderBy=modifiedTime desc&pageSize=25&supportsAllDrives=true&includeItemsFromAllDrives=true`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Erro ao listar planilhas do Google Drive (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const generalFiles: DriveSpreadsheetFile[] = Array.isArray(data.files) ? data.files : [];

  const merged = [...folderFiles];
  for (const f of generalFiles) {
    if (!seenIds.has(f.id)) {
      seenIds.add(f.id);
      merged.push(f);
    }
  }

  return merged;
}

export async function loadInventoryFromGoogleFile(
  fileId: string,
  accessToken: string,
  preferredSheetName?: string
): Promise<LoadedGoogleSpreadsheet> {
  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,mimeType&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!metaRes.ok) {
    if (metaRes.status === 401) {
      cachedAccessToken = null;
      throw new Error('Sessão do Google expirada. Conecte sua conta Google novamente.');
    }
    if (metaRes.status === 404) {
      throw new Error('Planilha não encontrada no Google Drive ou sem permissão de acesso.');
    }
    throw new Error(`Falha ao acessar arquivo no Google Drive (HTTP ${metaRes.status}).`);
  }

  const meta = await metaRes.json();
  const fileName: string = meta.name || fileId;
  const mimeType: string = meta.mimeType || '';

  // Native Google Sheets
  if (mimeType === 'application/vnd.google-apps.spreadsheet') {
    const sheetMetaRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(fileId)}?fields=properties.title,sheets.properties.title`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!sheetMetaRes.ok) {
      throw new Error(`Não foi possível ler as abas da planilha (HTTP ${sheetMetaRes.status}).`);
    }
    const sheetMeta = await sheetMetaRes.json();
    const sheetNames: string[] = (sheetMeta.sheets || [])
      .map((s: { properties?: { title?: string } }) => s.properties?.title)
      .filter((t: string | undefined): t is string => Boolean(t));

    if (sheetNames.length === 0) {
      throw new Error('A planilha do Google Sheets não possui nenhuma aba legível.');
    }

    const activeSheetName =
      preferredSheetName && sheetNames.includes(preferredSheetName)
        ? preferredSheetName
        : sheetNames[0];

    const range = encodeURIComponent(`'${activeSheetName.replace(/'/g, "''")}'!A1:ZZ`);
    const valuesRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(fileId)}/values/${range}?valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!valuesRes.ok) {
      throw new Error(`Erro ao ler os dados da aba "${activeSheetName}" (HTTP ${valuesRes.status}).`);
    }

    const valuesData = await valuesRes.json();
    const rows = extractTableObjectsFromMatrix(valuesData.values || []);

    return {
      fileId,
      fileName,
      mimeType,
      sheetNames,
      activeSheetName,
      rows,
    };
  }

  // Uploaded Excel (.xlsx / .xls) or CSV stored on Google Drive
  const mediaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!mediaRes.ok) {
    throw new Error(`Erro ao baixar arquivo do Google Drive (HTTP ${mediaRes.status}).`);
  }

  const buffer = await mediaRes.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetNames = workbook.SheetNames;
  const activeSheetName =
    preferredSheetName && sheetNames.includes(preferredSheetName)
      ? preferredSheetName
      : sheetNames[0];
  const worksheet = workbook.Sheets[activeSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, defval: '' });
  const rows = extractTableObjectsFromMatrix(matrix);

  return {
    fileId,
    fileName,
    mimeType,
    sheetNames,
    activeSheetName,
    rows,
  };
}

export async function parseLocalSpreadsheetFile(
  file: File,
  preferredSheetName?: string
): Promise<{ sheetNames: string[]; activeSheetName: string; rows: Record<string, unknown>[] }> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetNames = workbook.SheetNames;
  const activeSheetName =
    preferredSheetName && sheetNames.includes(preferredSheetName)
      ? preferredSheetName
      : sheetNames[0];
  const worksheet = workbook.Sheets[activeSheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1, defval: '' });
  const rows = extractTableObjectsFromMatrix(matrix);
  return { sheetNames, activeSheetName, rows };
}
