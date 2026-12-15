import type { ConfessionConfig, StoredSurveyResponse } from '../types/confession';

export class WorkspaceAuthError extends Error {
  constructor(message = 'Your Google session expired. Please sign in again.') {
    super(message);
    this.name = 'WorkspaceAuthError';
  }
}

export interface DriveSpreadsheetItem {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SpreadsheetMeta {
  id: string;
  title: string;
  sheetTitles: string[];
}

const SHEET_HEADERS = [
  'Timestamp',
  'Her Name',
  'Final Answer',
  'Heart Survey Ratings',
  'Favorite Moments',
  'Secret Note',
  'Memory Quiz Picks',
  'Tease Taps',
];

async function authorizedFetch(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });
  if (res.status === 401) {
    throw new WorkspaceAuthError();
  }
  return res;
}

function escapeSheetTitle(sheetTitle: string): string {
  return `'${sheetTitle.replace(/'/g, "''")}'`;
}

export async function listUserSpreadsheets(
  accessToken: string
): Promise<DriveSpreadsheetItem[]> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const fields = encodeURIComponent('files(id,name,modifiedTime,webViewLink)');
  const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=${fields}&orderBy=modifiedTime desc&pageSize=20`;

  const res = await authorizedFetch(url, accessToken);
  if (!res.ok) {
    throw new Error('Could not load your Google Sheets from Drive.');
  }
  const data = (await res.json()) as { files?: DriveSpreadsheetItem[] };
  return data.files ?? [];
}

export async function getSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMeta> {
  const fields = encodeURIComponent('properties.title,sheets.properties.title');
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=${fields}`;
  const res = await authorizedFetch(url, accessToken);
  if (!res.ok) {
    throw new Error('Could not read spreadsheet tabs.');
  }
  const data = (await res.json()) as {
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  };
  const sheetTitles = (data.sheets ?? [])
    .map((s) => s.properties?.title)
    .filter((t): t is string => Boolean(t));

  return {
    id: spreadsheetId,
    title: data.properties?.title ?? 'Untitled Spreadsheet',
    sheetTitles,
  };
}

export async function createConfessionSpreadsheet(
  accessToken: string,
  title: string
): Promise<{
  id: string;
  title: string;
  sheetTitle: string;
  spreadsheetUrl: string;
}> {
  const createRes = await authorizedFetch(
    'https://sheets.googleapis.com/v4/spreadsheets',
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        properties: { title },
        sheets: [{ properties: { title: 'Answers' } }],
      }),
    }
  );
  if (!createRes.ok) {
    throw new Error('Could not create a new Google Sheet.');
  }
  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  };

  const sheetTitle = created.sheets?.[0]?.properties?.title ?? 'Answers';
  const headerRange = encodeURIComponent(`${escapeSheetTitle(sheetTitle)}!A1:H1`);

  await authorizedFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(created.spreadsheetId)}/values/${headerRange}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: [SHEET_HEADERS] }),
    }
  );

  return {
    id: created.spreadsheetId,
    title: created.properties?.title ?? title,
    sheetTitle,
    spreadsheetUrl: created.spreadsheetUrl,
  };
}

export async function readRecentSheetRows(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string
): Promise<string[][]> {
  const range = encodeURIComponent(`${escapeSheetTitle(sheetTitle)}!A1:H25`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}`;
  const res = await authorizedFetch(url, accessToken);
  if (!res.ok) {
    throw new Error('Could not read rows from the selected Google Sheet.');
  }
  const data = (await res.json()) as { values?: string[][] };
  return data.values ?? [];
}

export function formatResponseRow(
  config: ConfessionConfig,
  resp: StoredSurveyResponse
): string[] {
  const ratingsSummary = config.heartGauges
    .map((g) => `${g.question}: ${resp.gaugeRatings[g.id] ?? '-'}/5`)
    .join(' | ');

  const quizSummary = resp.quizAnswers
    .map((q, idx) => `Q${idx + 1}: ${q.selectedLabel}`)
    .join(' | ');

  return [
    new Date(resp.completedAt).toLocaleString(),
    config.crushName,
    resp.finalChoice === 'YES' ? 'YES!' : "Let's talk in person",
    ratingsSummary,
    resp.selectedVibes.join(', ') || '-',
    resp.secretNote.trim() || '-',
    quizSummary || '-',
    String(resp.teaseCount),
  ];
}

export async function appendResponsesToSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  config: ConfessionConfig,
  responses: StoredSurveyResponse[]
): Promise<number> {
  if (responses.length === 0) return 0;

  // Check if the sheet is completely empty; if so, prepend header row
  const existingRows = await readRecentSheetRows(accessToken, spreadsheetId, sheetTitle);
  const rowsToAppend: string[][] = [];
  if (existingRows.length === 0) {
    rowsToAppend.push(SHEET_HEADERS);
  }
  for (const r of responses) {
    rowsToAppend.push(formatResponseRow(config, r));
  }

  const range = encodeURIComponent(`${escapeSheetTitle(sheetTitle)}!A1`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  const res = await authorizedFetch(url, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ values: rowsToAppend }),
  });
  if (!res.ok) {
    throw new Error('Could not save answers into your Google Sheet.');
  }
  return responses.length;
}
