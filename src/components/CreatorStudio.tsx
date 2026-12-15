import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  FileSpreadsheet,
  Link2,
  Plus,
  RotateCcw,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { DEFAULT_CONFESSION } from '../data/defaultConfession';
import type { ConfessionConfig, QuizQuestion } from '../types/confession';
import { buildCompactShareLink } from '../utils/shareCodec';
import { soundFX } from '../utils/sound';
import { PixelHeart } from './PixelSprites';

interface CreatorStudioProps {
  config: ConfessionConfig;
  onChange: (next: ConfessionConfig) => void;
  onPreview: () => void;
  onOpenSheets: () => void;
}

export const CreatorStudio: React.FC<CreatorStudioProps> = ({
  config,
  onChange,
  onPreview,
  onOpenSheets,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareUrl, setShareUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    void buildCompactShareLink(config).then((url) => {
      if (active) setShareUrl(url);
    });
    return () => {
      active = false;
    };
  }, [config]);

  const updateField = <K extends keyof ConfessionConfig>(
    key: K,
    value: ConfessionConfig[K]
  ) => {
    onChange({ ...config, [key]: value });
  };

  const updateQuestion = (index: number, nextQ: QuizQuestion) => {
    const next = [...config.quizQuestions];
    next[index] = nextQ;
    updateField('quizQuestions', next);
  };

  const addQuestion = () => {
    soundFX.click();
    const id = `q_${Date.now()}`;
    const newQ: QuizQuestion = {
      id,
      prompt: 'What is your favorite memory of us so far?',
      memoryHint: `Chapter ${config.quizQuestions.length + 1} · Our Story`,
      options: [
        {
          id: `${id}_a`,
          label: 'Our very first long conversation',
          reaction: 'I still remember how happy I felt after that talk.',
          heartsBonus: 20,
        },
        {
          id: `${id}_b`,
          label: 'All the inside jokes we made along the way',
          reaction: 'Nobody else gets our jokes like you do.',
          heartsBonus: 20,
        },
        {
          id: `${id}_c`,
          label: 'Every late-night text check-in',
          reaction: 'Honestly, those mean the world to me.',
          heartsBonus: 25,
        },
      ],
    };
    updateField('quizQuestions', [...config.quizQuestions, newQ]);
  };

  const removeQuestion = (index: number) => {
    if (config.quizQuestions.length <= 1) return;
    soundFX.click();
    updateField(
      'quizQuestions',
      config.quizQuestions.filter((_, i) => i !== index)
    );
  };

  const handleCopyShortLink = async () => {
    soundFX.selectChoice();
    const url = shareUrl || (await buildCompactShareLink(config));
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const el = document.createElement('textarea');
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2600);
  };

  const handleReset = () => {
    soundFX.click();
    onChange(DEFAULT_CONFESSION);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Personalize Names, Memories & Letters */}
        <div className="lg:col-span-8 space-y-6">
          <div className="wood-panel p-2 sm:p-2.5">
            <div className="parchment-panel p-4 sm:p-6 space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#7A5643]">
                  Step 1 · Personal Details
                </p>
                <h1 className="font-pixel text-lg sm:text-xl text-[#2A1912] mt-0.5">
                  Customize Your Confession Quest
                </h1>
                <p className="text-sm text-[#5C4033] mt-1">
                  Personalize your names, inside-joke memories, and final letter. Only your edits are compressed into the link so it stays short and works on any free website host.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="crush-name"
                    className="block text-xs font-semibold text-[#5C4033] mb-1"
                  >
                    Her Name
                  </label>
                  <input
                    id="crush-name"
                    type="text"
                    maxLength={40}
                    value={config.crushName}
                    onChange={(e) => updateField('crushName', e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border-2 border-[#B99A78] focus:border-[#C92D4A] focus:outline-none text-[#2A1912]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sender-name"
                    className="block text-xs font-semibold text-[#5C4033] mb-1"
                  >
                    Your Name
                  </label>
                  <input
                    id="sender-name"
                    type="text"
                    maxLength={40}
                    value={config.senderName}
                    onChange={(e) => updateField('senderName', e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border-2 border-[#B99A78] focus:border-[#C92D4A] focus:outline-none text-[#2A1912]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="quest-title"
                  className="block text-xs font-semibold text-[#5C4033] mb-1"
                >
                  Title Screen Headline
                </label>
                <input
                  id="quest-title"
                  type="text"
                  maxLength={70}
                  value={config.questTitle}
                  onChange={(e) => updateField('questTitle', e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border-2 border-[#B99A78] focus:border-[#C92D4A] focus:outline-none text-[#2A1912]"
                />
              </div>

              <div>
                <label
                  htmlFor="opening-note"
                  className="block text-xs font-semibold text-[#5C4033] mb-1"
                >
                  Opening Note (before the quiz)
                </label>
                <textarea
                  id="opening-note"
                  rows={3}
                  maxLength={420}
                  value={config.openingNote}
                  onChange={(e) => updateField('openingNote', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border-2 border-[#B99A78] focus:border-[#C92D4A] focus:outline-none text-[#2A1912]"
                />
              </div>
            </div>
          </div>

          {/* Step 2: Memory Quiz Questions */}
          <div className="wood-panel p-2 sm:p-2.5">
            <div className="parchment-panel p-4 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#7A5643]">
                    Step 2 · Mini Memory Quiz
                  </p>
                  <h2 className="font-pixel text-base sm:text-lg text-[#2A1912] mt-0.5">
                    Questions About Your Memories
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={addQuestion}
                  className="pixel-btn-choice min-h-[40px] px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Question</span>
                </button>
              </div>

              <div className="space-y-6">
                {config.quizQuestions.map((q, qIdx) => (
                  <div
                    key={q.id}
                    className="pt-5 first:pt-0 border-t first:border-t-0 border-[#E5D3BA] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-bold text-[#6E3B18]">
                        Question {qIdx + 1}
                      </span>
                      {config.quizQuestions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeQuestion(qIdx)}
                          className="min-h-[36px] px-2 text-xs font-medium text-[#A6203B] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={q.prompt}
                      aria-label={`Question ${qIdx + 1} prompt`}
                      onChange={(e) =>
                        updateQuestion(qIdx, { ...q, prompt: e.target.value })
                      }
                      className="w-full min-h-[42px] px-3 py-2 text-sm font-medium bg-white border-2 border-[#B99A78] focus:border-[#C92D4A] focus:outline-none text-[#2A1912]"
                    />

                    <div className="space-y-2.5 pl-2 sm:pl-3">
                      {q.options.map((opt, oIdx) => (
                        <div
                          key={opt.id}
                          className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                        >
                          <input
                            type="text"
                            value={opt.label}
                            placeholder={`Choice ${oIdx + 1}`}
                            aria-label={`Question ${qIdx + 1} choice ${oIdx + 1}`}
                            onChange={(e) => {
                              const nextOpts = [...q.options];
                              nextOpts[oIdx] = { ...opt, label: e.target.value };
                              updateQuestion(qIdx, { ...q, options: nextOpts });
                            }}
                            className="w-full min-h-[40px] px-2.5 py-1.5 text-xs sm:text-sm bg-[#FFFDF9] border border-[#C9B093] focus:border-[#C92D4A] focus:outline-none text-[#2A1912]"
                          />
                          <input
                            type="text"
                            value={opt.reaction}
                            placeholder="Your cute reaction reply"
                            aria-label={`Question ${qIdx + 1} reaction ${oIdx + 1}`}
                            onChange={(e) => {
                              const nextOpts = [...q.options];
                              nextOpts[oIdx] = { ...opt, reaction: e.target.value };
                              updateQuestion(qIdx, { ...q, options: nextOpts });
                            }}
                            className="w-full min-h-[40px] px-2.5 py-1.5 text-xs sm:text-sm bg-[#FFF7ED] border border-[#D9C0A3] focus:border-[#C92D4A] focus:outline-none text-[#5C4033]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Step 3: Final Romantic Confession */}
          <div className="wood-panel p-2 sm:p-2.5">
            <div className="parchment-panel p-4 sm:p-6 space-y-4">
              <div>
                <p className="text-xs font-semibold text-[#7A5643]">
                  Step 3 · The Big Moment
                </p>
                <h2 className="font-pixel text-base sm:text-lg text-[#2A1912] mt-0.5">
                  Final Confession &amp; Question
                </h2>
              </div>

              <div>
                <label
                  htmlFor="confession-letter"
                  className="block text-xs font-semibold text-[#5C4033] mb-1"
                >
                  Heartfelt Confession Message
                </label>
                <textarea
                  id="confession-letter"
                  rows={3}
                  maxLength={460}
                  value={config.confessionLetter}
                  onChange={(e) => updateField('confessionLetter', e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border-2 border-[#B99A78] focus:border-[#C92D4A] focus:outline-none text-[#2A1912]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="final-question"
                    className="block text-xs font-semibold text-[#5C4033] mb-1"
                  >
                    The Final Question
                  </label>
                  <input
                    id="final-question"
                    type="text"
                    maxLength={80}
                    value={config.finalQuestion}
                    onChange={(e) => updateField('finalQuestion', e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border-2 border-[#B99A78] focus:border-[#C92D4A] focus:outline-none text-[#2A1912]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="yes-headline"
                    className="block text-xs font-semibold text-[#5C4033] mb-1"
                  >
                    Celebration Headline (When She Says Yes)
                  </label>
                  <input
                    id="yes-headline"
                    type="text"
                    maxLength={60}
                    value={config.yesHeadline}
                    onChange={(e) => updateField('yesHeadline', e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-white border-2 border-[#B99A78] focus:border-[#C92D4A] focus:outline-none text-[#2A1912]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Compact Share Link & Sheets Panel */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="wood-panel p-2 sm:p-2.5">
            <div className="parchment-panel p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-[#B82542] shrink-0" />
                <h2 className="font-pixel text-base text-[#2A1912]">
                  Compact Phone Link
                </h2>
              </div>

              <p className="text-sm text-[#5C4033] leading-relaxed">
                This app runs 100% as a free static website (no paid server needed). Copy the compact link below from your free shared <span className="font-mono-num">*.ai.studio</span> site to send to her iPhone or Android.
              </p>

              {typeof window !== 'undefined' &&
                window.location.hostname.startsWith('ais-dev-') && (
                  <div className="bg-[#FFF4D6] border-2 border-[#D99B26] px-3 py-2.5 text-xs text-[#593506] leading-relaxed">
                    <strong className="block mb-0.5">Private Editor Preview (403 on phones)</strong>
                    Open your free shared <span className="font-mono-num">*.ai.studio</span> link first, then copy the link from there so her phone opens it without 403.
                  </div>
                )}

              {shareUrl && (
                <div className="bg-[#FFFDF9] border-2 border-[#DEC8AC] px-3 py-2 flex items-center gap-2 text-xs text-[#3B1F0E]">
                  <Link2 className="w-3.5 h-3.5 text-[#B82542] shrink-0" />
                  <span className="font-mono-num truncate">{shareUrl}</span>
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleCopyShortLink}
                  className="pixel-btn-primary w-full min-h-[50px] px-4 py-3 font-pixel text-xs sm:text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" />
                      <span>Compact Link Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>Copy Compact Link</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.click();
                    onOpenSheets();
                  }}
                  className="pixel-btn-wood w-full min-h-[46px] px-4 py-2.5 text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span>Google Sheets Setup</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFX.click();
                    onPreview();
                  }}
                  className="pixel-btn-choice w-full min-h-[44px] px-4 py-2 text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Eye className="w-4 h-4 shrink-0" />
                  <span>Preview Experience</span>
                </button>
              </div>

              <div className="pt-3 border-t border-[#E5D3BA] space-y-2 text-xs text-[#6C4D3E]">
                <div className="flex items-start gap-2">
                  <PixelHeart size={14} className="shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    Connect your free Apps Script URL under{' '}
                    <strong className="text-[#2A1912]">Sheets</strong> so her answers save straight into your Google Sheet automatically.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleReset}
                className="w-full min-h-[40px] text-xs font-semibold text-[#7A5643] hover:text-[#2A1912] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset to Default Prompts</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
