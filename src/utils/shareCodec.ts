import { DEFAULT_CONFESSION } from '../data/defaultConfession';
import type {
  ConfessionConfig,
  StoredSurveyResponse,
  SurveyResult,
} from '../types/confession';

const DRAFT_STORAGE_KEY = 'heartpeak_creator_draft_v1';
const LOCAL_RESPONSES_KEY = 'heartpeak_local_responses_v1';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): Uint8Array<ArrayBuffer> {
  const padded =
    encoded.replace(/-/g, '+').replace(/_/g, '/') +
    '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressString(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  if (typeof CompressionStream !== 'undefined') {
    try {
      const cs = new CompressionStream('deflate-raw');
      const writer = cs.writable.getWriter();
      await writer.write(bytes);
      await writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return 'z' + toBase64Url(new Uint8Array(buf));
    } catch {
      // Fallback to raw base64url
    }
  }
  return 'r' + toBase64Url(bytes);
}

async function decompressString(token: string): Promise<string | null> {
  try {
    const mode = token[0];
    const payload = token.slice(1);
    const bytes = fromBase64Url(payload);
    if (mode === 'z' && typeof DecompressionStream !== 'undefined') {
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      await writer.write(bytes);
      await writer.close();
      const buf = await new Response(ds.readable).arrayBuffer();
      return new TextDecoder().decode(buf);
    }
    if (mode === 'r') {
      return new TextDecoder().decode(bytes);
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizeConfig(
  parsed: Partial<ConfessionConfig>
): ConfessionConfig {
  const rawGauges =
    Array.isArray(parsed.heartGauges) && parsed.heartGauges.length > 0
      ? parsed.heartGauges
      : DEFAULT_CONFESSION.heartGauges;

  const heartGauges = rawGauges.map((g) =>
    g.question === 'How happy are you when my name pops up on your phone?'
      ? { ...g, question: 'Have you ever feel good about me?' }
      : g
  );

  const rawVibes =
    Array.isArray(parsed.vibeOptions) && parsed.vibeOptions.length > 0
      ? parsed.vibeOptions
      : DEFAULT_CONFESSION.vibeOptions;

  const vibeOptions = rawVibes.map((v) =>
    v === 'Spontaneous food runs' ? 'Dating' : v
  );

  return {
    ...DEFAULT_CONFESSION,
    ...parsed,
    quizQuestions:
      Array.isArray(parsed.quizQuestions) && parsed.quizQuestions.length > 0
        ? parsed.quizQuestions
        : DEFAULT_CONFESSION.quizQuestions,
    heartGauges,
    vibeOptions,
    sheetWebhookUrl:
      parsed.sheetWebhookUrl?.trim() || DEFAULT_CONFESSION.sheetWebhookUrl,
  };
}

// Extract compact Apps Script ID if the user pasted a full script.google.com/macros/s/<ID>/exec URL
function shrinkWebhookUrl(url?: string): string | undefined {
  const trimmed = url?.trim();
  if (!trimmed) return undefined;
  const match = trimmed.match(
    /^https:\/\/script\.google\.com\/macros\/s\/([a-zA-Z0-9_-]+)\/exec\/?$/
  );
  if (match) return `gs:${match[1]}`;
  return trimmed;
}

function expandWebhookUrl(compact?: string): string | undefined {
  if (!compact) return undefined;
  if (compact.startsWith('gs:')) {
    return `https://script.google.com/macros/s/${compact.slice(3)}/exec`;
  }
  return compact;
}

interface CompactDiff {
  c?: string; // crushName
  s?: string; // senderName
  t?: string; // questTitle
  o?: string; // openingNote
  l?: string; // confessionLetter
  f?: string; // finalQuestion
  y?: string; // yesHeadline
  q?: ConfessionConfig['quizQuestions'];
  w?: string; // compact Google Apps Script webhook
}

function cleanQuestionsForCompare(qs: ConfessionConfig['quizQuestions']) {
  return qs.map((q) => ({
    prompt: q.prompt.trim(),
    options: q.options.map((o) => ({
      label: o.label.trim(),
      reaction: o.reaction.trim(),
    })),
  }));
}

/**
 * Builds the shortest possible static-website URL containing ONLY changes from defaults.
 * Zero backend required — works on free *.ai.studio, Vercel, Netlify, GitHub Pages.
 */
export async function buildCompactShareLink(
  config: ConfessionConfig
): Promise<string> {
  const diff: CompactDiff = {};
  if (config.crushName.trim() !== DEFAULT_CONFESSION.crushName.trim()) {
    diff.c = config.crushName.trim();
  }
  if (config.senderName.trim() !== DEFAULT_CONFESSION.senderName.trim()) {
    diff.s = config.senderName.trim();
  }
  if (config.questTitle.trim() !== DEFAULT_CONFESSION.questTitle.trim()) {
    diff.t = config.questTitle.trim();
  }
  if (config.openingNote.trim() !== DEFAULT_CONFESSION.openingNote.trim()) {
    diff.o = config.openingNote.trim();
  }
  if (
    config.confessionLetter.trim() !== DEFAULT_CONFESSION.confessionLetter.trim()
  ) {
    diff.l = config.confessionLetter.trim();
  }
  if (config.finalQuestion.trim() !== DEFAULT_CONFESSION.finalQuestion.trim()) {
    diff.f = config.finalQuestion.trim();
  }
  if (config.yesHeadline.trim() !== DEFAULT_CONFESSION.yesHeadline.trim()) {
    diff.y = config.yesHeadline.trim();
  }
  if (
    JSON.stringify(cleanQuestionsForCompare(config.quizQuestions)) !==
    JSON.stringify(cleanQuestionsForCompare(DEFAULT_CONFESSION.quizQuestions))
  ) {
    diff.q = config.quizQuestions;
  }
  const shrunkHook = shrinkWebhookUrl(config.sheetWebhookUrl);
  const defaultHook = shrinkWebhookUrl(DEFAULT_CONFESSION.sheetWebhookUrl);
  if (shrunkHook && shrunkHook !== defaultHook) {
    diff.w = shrunkHook;
  }

  const base = `${window.location.origin}${window.location.pathname}`;
  if (Object.keys(diff).length === 0) {
    return base;
  }

  const encoded = await compressString(JSON.stringify(diff));
  return `${base}?d=${encoded}`;
}

export function isRecipientUrlMode(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.has('admin')) return false;
  if (params.has('d') || params.has('play') || params.has('quest')) {
    return true;
  }
  const host = window.location.hostname;
  const isEditorOrLocal =
    host.startsWith('ais-dev-') || host === 'localhost' || host === '127.0.0.1';
  return !isEditorOrLocal;
}

export async function parseConfigFromCurrentUrl(): Promise<ConfessionConfig | null> {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);

  // Clean root or ?play=1 mode uses baked-in defaults directly
  if (!params.has('d') && !params.has('quest')) {
    return DEFAULT_CONFESSION;
  }

  // Compact diff + deflate mode (?d=...)
  const compact = params.get('d');
  if (compact) {
    const json = await decompressString(compact);
    if (json) {
      try {
        const diff = JSON.parse(json) as CompactDiff;
        return normalizeConfig({
          crushName: diff.c ?? DEFAULT_CONFESSION.crushName,
          senderName: diff.s ?? DEFAULT_CONFESSION.senderName,
          questTitle: diff.t ?? DEFAULT_CONFESSION.questTitle,
          openingNote: diff.o ?? DEFAULT_CONFESSION.openingNote,
          confessionLetter: diff.l ?? DEFAULT_CONFESSION.confessionLetter,
          finalQuestion: diff.f ?? DEFAULT_CONFESSION.finalQuestion,
          yesHeadline: diff.y ?? DEFAULT_CONFESSION.yesHeadline,
          quizQuestions: diff.q ?? DEFAULT_CONFESSION.quizQuestions,
          sheetWebhookUrl: expandWebhookUrl(diff.w),
        });
      } catch {
        return DEFAULT_CONFESSION;
      }
    }
  }

  // Backward-compatible legacy ?quest= link
  const legacy = params.get('quest');
  if (legacy) {
    try {
      const bytes = fromBase64Url(legacy);
      const parsed = JSON.parse(
        new TextDecoder().decode(bytes)
      ) as Partial<ConfessionConfig>;
      return normalizeConfig(parsed);
    } catch {
      return DEFAULT_CONFESSION;
    }
  }

  return null;
}

export function loadDraftConfession(): ConfessionConfig {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return DEFAULT_CONFESSION;
    const parsed = JSON.parse(raw) as Partial<ConfessionConfig>;
    return normalizeConfig(parsed);
  } catch {
    return DEFAULT_CONFESSION;
  }
}

export function saveDraftConfession(config: ConfessionConfig): void {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLocalResponses(): StoredSurveyResponse[] {
  try {
    const raw = localStorage.getItem(LOCAL_RESPONSES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredSurveyResponse[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSurveyResultLocally(
  result: SurveyResult
): StoredSurveyResponse {
  const entry: StoredSurveyResponse = {
    ...result,
    id: `resp_${Date.now().toString(36)}`,
    syncedToSheet: false,
  };
  try {
    const existing = loadLocalResponses();
    const updated = [entry, ...existing].slice(0, 50);
    localStorage.setItem(LOCAL_RESPONSES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return entry;
}

export function markLocalResponsesSynced(
  ids: string[]
): StoredSurveyResponse[] {
  const idSet = new Set(ids);
  const updated = loadLocalResponses().map((r) =>
    idSet.has(r.id) ? { ...r, syncedToSheet: true } : r
  );
  try {
    localStorage.setItem(LOCAL_RESPONSES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

/**
 * Sends her answers straight into a free Google Sheet via Google Apps Script Web App
 * (no backend server and no login required for her phone!).
 */
export async function submitResponseToGoogleWebhook(
  webhookUrl: string,
  config: ConfessionConfig,
  result: SurveyResult
): Promise<boolean> {
  const trimmed = webhookUrl.trim();
  if (!trimmed.startsWith('https://')) return false;

  const ratingsSummary = config.heartGauges
    .map((g) => `${g.question}: ${result.gaugeRatings[g.id] ?? '-'}/5`)
    .join(' | ');

  const quizSummary = result.quizAnswers
    .map((q, idx) => `Q${idx + 1}: ${q.selectedLabel}`)
    .join(' | ');

  const payload = {
    timestamp: new Date(result.completedAt).toLocaleString(),
    crushName: config.crushName,
    finalAnswer:
      result.finalChoice === 'YES' ? 'YES!' : "Let's talk in person",
    heartRatings: ratingsSummary,
    favoriteMoments: result.selectedVibes.join(', ') || '-',
    secretNote: result.secretNote.trim() || '-',
    quizPicks: quizSummary || '-',
    teaseTaps: result.teaseCount,
  };

  try {
    await fetch(trimmed, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    return true;
  } catch {
    return false;
  }
}

export const APPS_SCRIPT_SNIPPET = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  var data = JSON.parse(e.postData.contents);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "Timestamp", "Her Name", "Final Answer", "Heart Survey",
      "Favorite Moments", "Secret Note", "Quiz Picks", "Tease Taps"
    ]);
  }
  sheet.appendRow([
    data.timestamp, data.crushName, data.finalAnswer, data.heartRatings,
    data.favoriteMoments, data.secretNote, data.quizPicks, data.teaseTaps
  ]);
  return ContentService.createTextOutput("OK");
}`;
