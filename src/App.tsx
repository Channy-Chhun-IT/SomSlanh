import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Volume2, VolumeX } from 'lucide-react';
import { ConfessionPlayer } from './components/ConfessionPlayer';
import { CreatorStudio } from './components/CreatorStudio';
import { SheetsSyncPanel } from './components/SheetsSyncPanel';
import { DEFAULT_CONFESSION } from './data/defaultConfession';
import type { ConfessionConfig } from './types/confession';
import {
  buildCompactShareLink,
  isRecipientUrlMode,
  loadDraftConfession,
  parseConfigFromCurrentUrl,
  saveDraftConfession,
} from './utils/shareCodec';
import { soundFX } from './utils/sound';

type AppView = 'PLAY' | 'CUSTOMIZE' | 'SHEETS';

export default function App() {
  const initialRecipientMode = useMemo(() => isRecipientUrlMode(), []);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [logoTapCount, setLogoTapCount] = useState(0);
  const isRecipientLink = initialRecipientMode && !adminUnlocked;

  const [config, setConfig] = useState<ConfessionConfig>(() =>
    initialRecipientMode ? DEFAULT_CONFESSION : loadDraftConfession()
  );
  const [loadingUrlQuest, setLoadingUrlQuest] = useState(() => {
    if (typeof window === 'undefined') return false;
    const p = new URLSearchParams(window.location.search);
    return p.has('d') || p.has('quest');
  });
  const [view, setView] = useState<AppView>('PLAY');
  const [soundOn, setSoundOn] = useState(true);
  const [headerCopied, setHeaderCopied] = useState(false);
  const [precomputedLink, setPrecomputedLink] = useState('');
  const [manualCopyLink, setManualCopyLink] = useState<string | null>(null);

  // Decode compact ?d= or ?play=1 link on mount (100% client-side, zero backend needed)
  useEffect(() => {
    if (!isRecipientLink) return;
    let active = true;
    void parseConfigFromCurrentUrl().then((parsed) => {
      if (!active) return;
      if (parsed) setConfig(parsed);
      setLoadingUrlQuest(false);
    });
    return () => {
      active = false;
    };
  }, [isRecipientLink]);

  useEffect(() => {
    if (!isRecipientLink) {
      saveDraftConfession(config);
      let active = true;
      void buildCompactShareLink(config).then((url) => {
        if (active) setPrecomputedLink(url);
      });
      return () => {
        active = false;
      };
    }
  }, [config, isRecipientLink]);

  const toggleSound = () => {
    const next = !soundOn;
    soundFX.setEnabled(next);
    setSoundOn(next);
    if (next) soundFX.click();
  };

  const handleHeaderCopyLink = () => {
    soundFX.selectChoice();
    const link =
      precomputedLink ||
      `${window.location.origin}${window.location.pathname}?play=1`;

    let copiedOk = false;
    try {
      const el = document.createElement('textarea');
      el.value = link;
      el.setAttribute('readonly', '');
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      copiedOk = document.execCommand('copy');
      document.body.removeChild(el);
    } catch {
      copiedOk = false;
    }

    if (!copiedOk && navigator.clipboard?.writeText) {
      void navigator.clipboard
        .writeText(link)
        .then(() => {
          setHeaderCopied(true);
          setTimeout(() => setHeaderCopied(false), 2400);
        })
        .catch(() => {
          setManualCopyLink(link);
        });
      return;
    }

    if (copiedOk) {
      setHeaderCopied(true);
      setTimeout(() => setHeaderCopied(false), 2400);
    } else {
      setManualCopyLink(link);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-gradient-to-b from-[#232642] via-[#2C243D] to-[#1A1626] text-[#FFF8F0]">
      {/* Compact Top Bar */}
      <header className="sticky top-0 z-30 h-14 bg-[#2C180D]/95 backdrop-blur-sm border-b-2 border-[#160A04]">
        <div className="h-full max-w-6xl mx-auto px-3.5 sm:px-6 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Brand Wordmark (tap 5 times to unlock Customize/Sheets on live site) */}
          <button
            type="button"
            onClick={() => {
              soundFX.click();
              setView('PLAY');
              if (initialRecipientMode && !adminUnlocked) {
                const next = logoTapCount + 1;
                if (next >= 5) {
                  setAdminUnlocked(true);
                  setLogoTapCount(0);
                } else {
                  setLogoTapCount(next);
                }
              }
            }}
            className="font-pixel text-base sm:text-lg tracking-tight text-[#FFF4E2] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6B94E]"
          >
            SomSlanh
          </button>

          {/* Zone 2: Navigation (hidden when she opens the shared link) */}
          {!isRecipientLink && (
            <nav
              aria-label="Primary"
              className="flex items-center gap-3.5 sm:gap-6 text-xs sm:text-sm font-medium overflow-x-auto"
            >
              <button
                type="button"
                onClick={() => {
                  soundFX.click();
                  setView('PLAY');
                }}
                className={`min-h-[44px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  view === 'PLAY'
                    ? 'text-[#FFE082] underline underline-offset-4'
                    : 'text-[#E7D3BC] hover:text-white'
                }`}
              >
                Preview
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.click();
                  setView('CUSTOMIZE');
                }}
                className={`min-h-[44px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  view === 'CUSTOMIZE'
                    ? 'text-[#FFE082] underline underline-offset-4'
                    : 'text-[#E7D3BC] hover:text-white'
                }`}
              >
                Customize
              </button>
              <button
                type="button"
                onClick={() => {
                  soundFX.click();
                  setView('SHEETS');
                }}
                className={`min-h-[44px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  view === 'SHEETS'
                    ? 'text-[#FFE082] underline underline-offset-4'
                    : 'text-[#E7D3BC] hover:text-white'
                }`}
              >
                Sheets
              </button>
              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
                className="min-h-[44px] hidden md:inline-flex items-center gap-1.5 text-[#E7D3BC] hover:text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                {soundOn ? (
                  <Volume2 className="w-4 h-4 shrink-0" />
                ) : (
                  <VolumeX className="w-4 h-4 shrink-0" />
                )}
                <span>{soundOn ? 'Sound' : 'Muted'}</span>
              </button>
            </nav>
          )}

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {isRecipientLink ? (
              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundOn ? 'Mute sound effects' : 'Enable sound effects'}
                className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#F5DFC4] hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {soundOn ? (
                  <Volume2 className="w-4 h-4 shrink-0" />
                ) : (
                  <VolumeX className="w-4 h-4 shrink-0" />
                )}
                <span>{soundOn ? 'Sound' : 'Muted'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleHeaderCopyLink}
                className="pixel-btn-primary min-h-[38px] px-2.5 sm:px-4 py-1.5 text-xs font-pixel flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {headerCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center">
        {loadingUrlQuest ? (
          <div className="max-w-md mx-auto px-4 py-16 text-center space-y-3">
            <p className="font-pixel text-base text-[#FFE082]">
              Opening Your Letter...
            </p>
            <p className="text-sm text-[#D6C5DF]">
              Loading your pixel-art alpine village.
            </p>
          </div>
        ) : view === 'CUSTOMIZE' && !isRecipientLink ? (
          <CreatorStudio
            config={config}
            onChange={setConfig}
            onPreview={() => setView('PLAY')}
            onOpenSheets={() => setView('SHEETS')}
          />
        ) : view === 'SHEETS' && !isRecipientLink ? (
          <SheetsSyncPanel config={config} onChangeConfig={setConfig} />
        ) : (
          <ConfessionPlayer
            config={config}
            isRecipientLink={isRecipientLink}
            onOpenCustomize={
              !isRecipientLink ? () => setView('CUSTOMIZE') : undefined
            }
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="py-3 px-4 text-center text-xs text-[#A798AF]">
        {isRecipientLink ? (
          <span>Made with care for {config.crushName}</span>
        ) : (
          <div className="flex items-center justify-center gap-3 flex-wrap">
            <span>SomSlanh · 16-bit Confession Quest</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={toggleSound}
              className="md:hidden underline underline-offset-2 text-[#D5C3DE] cursor-pointer"
            >
              {soundOn ? 'Sound On' : 'Sound Muted'}
            </button>
            <span className="hidden md:inline">
              Free static site · Works on iPhone &amp; Android
            </span>
          </div>
        )}
      </footer>

      {manualCopyLink && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="wood-panel p-2 max-w-md w-full">
            <div className="parchment-panel p-5 space-y-3">
              <h3 className="font-pixel text-sm text-[#2A1912]">
                Copy Her Link
              </h3>
              <p className="text-xs text-[#5C4033]">
                Your browser blocked automatic copying. Select and copy the link below:
              </p>
              <input
                type="text"
                readOnly
                value={manualCopyLink}
                onFocus={(e) => e.currentTarget.select()}
                className="w-full min-h-[42px] px-3 py-2 text-xs font-mono-num bg-white border-2 border-[#B99A78] text-[#2A1912]"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setManualCopyLink(null)}
                  className="pixel-btn-primary min-h-[40px] px-4 py-1.5 font-pixel text-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
