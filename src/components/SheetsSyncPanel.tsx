import React, { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  LogOut,
  Plus,
  RefreshCw,
  Upload,
} from 'lucide-react';
import type { ConfessionConfig, StoredSurveyResponse } from '../types/confession';
import {
  clearCachedToken,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from '../utils/googleAuth';
import {
  appendResponsesToSheet,
  createConfessionSpreadsheet,
  getSpreadsheetMetadata,
  listUserSpreadsheets,
  readRecentSheetRows,
  WorkspaceAuthError,
  type DriveSpreadsheetItem,
} from '../utils/googleSheets';
import {
  APPS_SCRIPT_SNIPPET,
  loadLocalResponses,
  markLocalResponsesSynced,
} from '../utils/shareCodec';
import { soundFX } from '../utils/sound';
import { PixelHeart } from './PixelSprites';

interface SheetsSyncPanelProps {
  config: ConfessionConfig;
  onChangeConfig: (next: ConfessionConfig) => void;
}

interface PendingConfirmAction {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
}

const SELECTED_SHEET_KEY = 'heartpeak_selected_sheet_id_v1';

export const SheetsSyncPanel: React.FC<SheetsSyncPanelProps> = ({
  config,
  onChangeConfig,
}) => {
  // Google Workspace Auth state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Local test responses saved on this browser
  const [responses, setResponses] = useState<StoredSurveyResponse[]>(() =>
    loadLocalResponses()
  );
  const [copiedScript, setCopiedScript] = useState(false);

  // Google Sheets state
  const [spreadsheets, setSpreadsheets] = useState<DriveSpreadsheetItem[]>([]);
  const [loadingSheets, setLoadingSheets] = useState(false);
  const [selectedSheetId, setSelectedSheetId] = useState<string>(() => {
    try {
      return localStorage.getItem(SELECTED_SHEET_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [sheetTabs, setSheetTabs] = useState<string[]>([]);
  const [selectedTab, setSelectedTab] = useState<string>('');
  const [sheetRows, setSheetRows] = useState<string[][]>([]);
  const [loadingRows, setLoadingRows] = useState(false);

  // Create & Sync action states
  const [newSheetTitle, setNewSheetTitle] = useState(
    `SomSlanh Answers — ${config.crushName}`
  );
  const [busyAction, setBusyAction] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] =
    useState<PendingConfirmAction | null>(null);

  const handleWorkspaceError = useCallback((err: unknown) => {
    if (err instanceof WorkspaceAuthError) {
      clearCachedToken();
      setToken(null);
      setNeedsAuth(true);
      setAuthNotice(err.message);
      return;
    }
    setErrorMessage(
      err instanceof Error ? err.message : 'Something went wrong with Google Sheets.'
    );
  }, []);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const refreshSpreadsheets = useCallback(
    async (activeToken: string) => {
      setLoadingSheets(true);
      setErrorMessage(null);
      try {
        const files = await listUserSpreadsheets(activeToken);
        setSpreadsheets(files);
        if (files.length > 0) {
          setSelectedSheetId((prev) => {
            const exists = files.some((f) => f.id === prev);
            return exists ? prev : files[0].id;
          });
        }
      } catch (err) {
        handleWorkspaceError(err);
      } finally {
        setLoadingSheets(false);
      }
    },
    [handleWorkspaceError]
  );

  useEffect(() => {
    if (!needsAuth && token) {
      void refreshSpreadsheets(token);
    }
  }, [needsAuth, token, refreshSpreadsheets]);

  useEffect(() => {
    if (!token || !selectedSheetId) {
      setSheetTabs([]);
      setSelectedTab('');
      setSheetRows([]);
      return;
    }
    try {
      localStorage.setItem(SELECTED_SHEET_KEY, selectedSheetId);
    } catch {
      // Ignore storage error
    }

    let cancelled = false;
    const loadMeta = async () => {
      setLoadingRows(true);
      setErrorMessage(null);
      try {
        const meta = await getSpreadsheetMetadata(token, selectedSheetId);
        if (cancelled) return;
        setSheetTabs(meta.sheetTitles);
        setSelectedTab(meta.sheetTitles[0] ?? '');
      } catch (err) {
        if (!cancelled) handleWorkspaceError(err);
      } finally {
        if (!cancelled) setLoadingRows(false);
      }
    };
    void loadMeta();
    return () => {
      cancelled = true;
    };
  }, [token, selectedSheetId, handleWorkspaceError]);

  const refreshSheetRows = useCallback(async () => {
    if (!token || !selectedSheetId || !selectedTab) return;
    setLoadingRows(true);
    setErrorMessage(null);
    try {
      const rows = await readRecentSheetRows(token, selectedSheetId, selectedTab);
      setSheetRows(rows);
    } catch (err) {
      handleWorkspaceError(err);
    } finally {
      setLoadingRows(false);
    }
  }, [token, selectedSheetId, selectedTab, handleWorkspaceError]);

  useEffect(() => {
    if (token && selectedSheetId && selectedTab) {
      void refreshSheetRows();
    }
  }, [token, selectedSheetId, selectedTab, refreshSheetRows]);

  const handleGoogleSignIn = async () => {
    soundFX.click();
    setIsSigningIn(true);
    setAuthNotice(null);
    setErrorMessage(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
    } catch {
      setAuthNotice(
        'Sign-in was cancelled or blocked. Please allow pop-ups and try again.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    soundFX.click();
    await logoutGoogle();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setSpreadsheets([]);
    setSheetRows([]);
  };

  const handleCopyAppsScript = async () => {
    soundFX.click();
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
    } catch {
      const el = document.createElement('textarea');
      el.value = APPS_SCRIPT_SNIPPET;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2400);
  };

  const requestCreateSpreadsheet = () => {
    if (!token) return;
    const trimmedTitle =
      newSheetTitle.trim() || `SomSlanh Answers — ${config.crushName}`;

    setPendingConfirm({
      title: 'Create New Google Sheet?',
      description: `This will create a new Google Sheet named "${trimmedTitle}" in your Google Drive with an "Answers" tab and column headers.`,
      confirmLabel: 'Create Sheet',
      onConfirm: async () => {
        setBusyAction(true);
        setErrorMessage(null);
        setStatusMessage(null);
        try {
          const created = await createConfessionSpreadsheet(token, trimmedTitle);
          await refreshSpreadsheets(token);
          setSelectedSheetId(created.id);
          setSelectedTab(created.sheetTitle);
          setStatusMessage(`Created "${created.title}" in your Google Drive.`);
        } catch (err) {
          handleWorkspaceError(err);
        } finally {
          setBusyAction(false);
        }
      },
    });
  };

  const requestSyncResponses = (onlyUnsynced: boolean) => {
    if (!token || !selectedSheetId || !selectedTab) return;
    const targetList = onlyUnsynced
      ? responses.filter((r) => !r.syncedToSheet)
      : responses;
    if (targetList.length === 0) return;

    const sheetObj = spreadsheets.find((s) => s.id === selectedSheetId);
    const sheetName = sheetObj?.name ?? 'selected spreadsheet';

    setPendingConfirm({
      title: 'Save Answers to Google Sheet?',
      description: `Append ${targetList.length} response row${targetList.length === 1 ? '' : 's'} into "${sheetName}" (tab: "${selectedTab}")?`,
      confirmLabel: `Append ${targetList.length} Row${targetList.length === 1 ? '' : 's'}`,
      onConfirm: async () => {
        setBusyAction(true);
        setErrorMessage(null);
        setStatusMessage(null);
        try {
          const count = await appendResponsesToSheet(
            token,
            selectedSheetId,
            selectedTab,
            config,
            targetList
          );
          const updated = markLocalResponsesSynced(targetList.map((r) => r.id));
          setResponses(updated);
          await refreshSheetRows();
          soundFX.selectChoice();
          setStatusMessage(
            `Saved ${count} answer row${count === 1 ? '' : 's'} to "${sheetName}".`
          );
        } catch (err) {
          handleWorkspaceError(err);
        } finally {
          setBusyAction(false);
        }
      },
    });
  };

  const unsyncedCount = responses.filter((r) => !r.syncedToSheet).length;
  const selectedSheetObj = spreadsheets.find((s) => s.id === selectedSheetId);
  const webhookConnected = Boolean(
    config.sheetWebhookUrl?.trim().startsWith('https://')
  );

  return (
    <div className="w-full max-w-6xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Free Zero-Backend Auto-Save from Her iPhone/Android */}
        <section className="lg:col-span-6 space-y-6">
          <div className="wood-panel p-2 sm:p-2.5">
            <div className="parchment-panel p-4 sm:p-6 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#7A5643]">
                  100% Free · Zero Server Required
                </p>
                <h2 className="font-pixel text-base sm:text-lg text-[#2A1912] mt-0.5">
                  Auto-Save Her Answers From Any Phone
                </h2>
                <p className="text-sm text-[#5C4033] mt-1 leading-relaxed">
                  Connect a free Google Apps Script URL so the moment she taps Yes on her iPhone or Android, her full heart survey writes straight into your Google Sheet automatically.
                </p>
              </div>

              <ol className="text-xs sm:text-sm text-[#4A3126] space-y-2 list-decimal pl-5 leading-relaxed">
                <li>
                  Open your Google Sheet, click{' '}
                  <strong className="text-[#2A1912]">Extensions &rarr; Apps Script</strong>, and paste the short script below.
                </li>
                <li>
                  Click{' '}
                  <strong className="text-[#2A1912]">Deploy &rarr; New deployment &rarr; Web app</strong>, set Who has access to <strong className="text-[#2A1912]">Anyone</strong>, and copy the Web app URL.
                </li>
                <li>Paste that URL below — it is automatically packed into her link.</li>
              </ol>

              <button
                type="button"
                onClick={handleCopyAppsScript}
                className="pixel-btn-choice w-full min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                {copiedScript ? (
                  <>
                    <Check className="w-4 h-4 text-[#2D6A3E]" />
                    <span>Apps Script Code Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy Apps Script Code</span>
                  </>
                )}
              </button>

              <div>
                <label
                  htmlFor="sheet-webhook-url"
                  className="block text-xs font-semibold text-[#5C4033] mb-1"
                >
                  Google Apps Script Web App URL
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Link2 className="w-4 h-4 text-[#8C6A54] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="sheet-webhook-url"
                      type="url"
                      value={config.sheetWebhookUrl ?? ''}
                      onChange={(e) =>
                        onChangeConfig({
                          ...config,
                          sheetWebhookUrl: e.target.value,
                        })
                      }
                      placeholder="https://script.google.com/macros/s/.../exec"
                      className="w-full min-h-[44px] pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border-2 border-[#B99A78] focus:border-[#2D6A3E] focus:outline-none text-[#2A1912]"
                    />
                  </div>
                </div>
                {webhookConnected && (
                  <p className="mt-1.5 text-xs font-semibold text-[#1E5230] flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>Ready — her phone answers will save straight to your Sheet!</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Local Test Answers on This Device */}
          <div className="wood-panel p-2 sm:p-2.5">
            <div className="parchment-panel p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-pixel text-sm text-[#2A1912]">
                  Local Preview Answers
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    soundFX.click();
                    setResponses(loadLocalResponses());
                  }}
                  className="text-xs font-semibold text-[#6E3B18] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Refresh</span>
                </button>
              </div>

              {responses.length === 0 ? (
                <div className="py-3 text-center text-xs text-[#6C4D3E] space-y-1.5">
                  <div className="flex justify-center">
                    <PixelHeart size={20} filled={false} />
                  </div>
                  <p>
                    Play through Preview to test how answers look before exporting to Google Sheets.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {responses.slice(0, 4).map((resp) => (
                    <div
                      key={resp.id}
                      className="bg-[#FFFDF9] border border-[#DEC8AC] p-3 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-[#B82542]">
                          {resp.finalChoice === 'YES' ? 'YES!' : 'Talk First'}
                        </span>
                        <span className="font-mono-num text-[#7A5643]">
                          {new Date(resp.completedAt).toLocaleTimeString()}
                          {resp.syncedToSheet ? ' · Synced' : ''}
                        </span>
                      </div>
                      {resp.secretNote.trim() && (
                        <p className="text-[#4A3126] italic">
                          &ldquo;{resp.secretNote.trim()}&rdquo;
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Direct Google Sheets Workspace Viewer & Creator */}
        <section className="lg:col-span-6">
          <div className="wood-panel p-2 sm:p-2.5">
            <div className="parchment-panel p-4 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <FileSpreadsheet className="w-5 h-5 text-[#2D6A3E] shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-[#7A5643]">
                      Google Workspace
                    </p>
                    <h2 className="font-pixel text-base sm:text-lg text-[#2A1912]">
                      Your Google Sheets
                    </h2>
                  </div>
                </div>
                {!needsAuth && user && (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="min-h-[38px] px-2.5 text-xs font-semibold text-[#6C4D3E] hover:text-[#2A1912] flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out</span>
                  </button>
                )}
              </div>

              {isCheckingAuth ? (
                <div className="py-8 text-center text-sm text-[#6C4D3E]">
                  Checking Google connection...
                </div>
              ) : needsAuth ? (
                <div className="bg-[#FFFDF9] border-2 border-[#DEC8AC] p-5 space-y-4">
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-bold text-[#2A1912]">
                      Connect Google Drive &amp; Google Sheets
                    </h3>
                    <p className="text-xs sm:text-sm text-[#5C4033] leading-relaxed">
                      Sign in with Google to create your answers spreadsheet in one click, view live rows as they arrive, or push local preview answers directly into your sheet.
                    </p>
                  </div>

                  {authNotice && (
                    <p className="text-xs text-[#A6203B] bg-[#FFE8EC] border border-[#F2B5C1] px-3 py-2">
                      {authNotice}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={handleGoogleSignIn}
                    className="w-full min-h-[48px] px-4 py-2.5 bg-white hover:bg-[#F8FAFC] active:bg-[#F1F5F9] text-[#1F1F1F] border border-[#747775] rounded-[4px] shadow-xs font-medium text-sm flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                    <span>
                      {isSigningIn ? 'Connecting...' : 'Sign in with Google'}
                    </span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5C4033] pb-2 border-b border-[#E5D3BA]">
                    <span className="truncate">
                      Signed in as{' '}
                      <strong className="text-[#2A1912]">
                        {user?.email ?? user?.displayName}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => token && void refreshSpreadsheets(token)}
                      className="text-[#6E3B18] hover:underline shrink-0 cursor-pointer"
                    >
                      Reload Drive
                    </button>
                  </div>

                  {statusMessage && (
                    <div className="bg-[#EAF7EE] border border-[#A5D6B3] px-3 py-2 text-xs text-[#1E5230] flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />
                      <span>{statusMessage}</span>
                    </div>
                  )}

                  {errorMessage && (
                    <div className="bg-[#FFE8EC] border border-[#F2B5C1] px-3 py-2 text-xs text-[#A6203B]">
                      {errorMessage}
                    </div>
                  )}

                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="sheet-select"
                        className="block text-xs font-semibold text-[#5C4033] mb-1"
                      >
                        Choose Destination Spreadsheet
                      </label>
                      {loadingSheets ? (
                        <div className="h-11 bg-[#EFE1CE] animate-pulse" />
                      ) : spreadsheets.length === 0 ? (
                        <p className="text-xs text-[#6C4D3E]">
                          No Google Sheets found yet. Create one below.
                        </p>
                      ) : (
                        <div className="flex items-center gap-2">
                          <select
                            id="sheet-select"
                            value={selectedSheetId}
                            onChange={(e) => setSelectedSheetId(e.target.value)}
                            className="flex-1 min-h-[44px] px-3 py-2 text-sm bg-white border-2 border-[#B99A78] focus:border-[#2D6A3E] focus:outline-none text-[#2A1912]"
                          >
                            {spreadsheets.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                          </select>
                          {selectedSheetObj?.webViewLink && (
                            <a
                              href={selectedSheetObj.webViewLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Open selected Google Sheet"
                              className="pixel-btn-choice min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>

                    {sheetTabs.length > 0 && (
                      <div>
                        <label
                          htmlFor="tab-select"
                          className="block text-xs font-semibold text-[#5C4033] mb-1"
                        >
                          Sheet Tab
                        </label>
                        <select
                          id="tab-select"
                          value={selectedTab}
                          onChange={(e) => setSelectedTab(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 text-sm bg-white border-2 border-[#B99A78] focus:border-[#2D6A3E] focus:outline-none text-[#2A1912]"
                        >
                          {sheetTabs.map((tab) => (
                            <option key={tab} value={tab}>
                              {tab}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {responses.length > 0 && (
                    <button
                      type="button"
                      disabled={busyAction || !selectedSheetId || !selectedTab}
                      onClick={() => requestSyncResponses(unsyncedCount > 0)}
                      className="pixel-btn-primary w-full min-h-[48px] px-4 py-2.5 font-pixel text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4 shrink-0" />
                      <span>
                        {unsyncedCount > 0
                          ? `Save ${unsyncedCount} Local Answer${unsyncedCount === 1 ? '' : 's'} to Sheet`
                          : `Re-Append All ${responses.length} Local Answer${responses.length === 1 ? '' : 's'}`}
                      </span>
                    </button>
                  )}

                  <div className="pt-3 border-t border-[#E5D3BA] space-y-2">
                    <label
                      htmlFor="new-sheet-name"
                      className="block text-xs font-semibold text-[#5C4033]"
                    >
                      Or Create a Fresh Google Sheet
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        id="new-sheet-name"
                        type="text"
                        maxLength={80}
                        value={newSheetTitle}
                        onChange={(e) => setNewSheetTitle(e.target.value)}
                        className="flex-1 min-h-[42px] px-3 py-1.5 text-sm bg-white border-2 border-[#B99A78] focus:border-[#2D6A3E] focus:outline-none text-[#2A1912]"
                      />
                      <button
                        type="button"
                        disabled={busyAction}
                        onClick={requestCreateSpreadsheet}
                        className="pixel-btn-wood min-h-[42px] px-3.5 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Create Sheet</span>
                      </button>
                    </div>
                  </div>

                  {selectedSheetId && selectedTab && (
                    <div className="pt-3 border-t border-[#E5D3BA] space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#5C4033]">
                          Live Rows in &ldquo;{selectedTab}&rdquo;
                        </span>
                        <button
                          type="button"
                          onClick={() => void refreshSheetRows()}
                          className="font-mono-num text-[#6E3B18] hover:underline cursor-pointer"
                        >
                          {loadingRows
                            ? 'Loading...'
                            : `${Math.max(0, sheetRows.length - 1)} row(s) · Refresh`}
                        </button>
                      </div>

                      {!loadingRows && sheetRows.length > 0 && (
                        <div className="overflow-x-auto border border-[#DFC9AD] bg-white">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="bg-[#F6E9D7] text-[#3B1F0E]">
                                {sheetRows[0].slice(0, 4).map((cell, i) => (
                                  <th
                                    key={i}
                                    className="px-2.5 py-1.5 font-semibold border-b border-[#DFC9AD] whitespace-nowrap"
                                  >
                                    {cell}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {sheetRows.slice(1, 8).map((row, rIdx) => (
                                <tr
                                  key={rIdx}
                                  className="border-b last:border-b-0 border-[#EFE1CE]"
                                >
                                  {row.slice(0, 4).map((cell, cIdx) => (
                                    <td
                                      key={cIdx}
                                      className="px-2.5 py-1.5 text-[#2A1912] max-w-[150px] truncate"
                                    >
                                      {cell}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-workspace-title"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="wood-panel p-2 max-w-md w-full">
            <div className="parchment-panel p-5 space-y-4">
              <h3
                id="confirm-workspace-title"
                className="font-pixel text-base text-[#2A1912]"
              >
                {pendingConfirm.title}
              </h3>
              <p className="text-sm text-[#5C4033] leading-relaxed">
                {pendingConfirm.description}
              </p>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingConfirm(null)}
                  className="pixel-btn-choice min-h-[42px] px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const action = pendingConfirm;
                    setPendingConfirm(null);
                    await action.onConfirm();
                  }}
                  className="pixel-btn-primary min-h-[42px] px-4 py-2 font-pixel text-xs cursor-pointer"
                >
                  {pendingConfirm.confirmLabel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
