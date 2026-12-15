import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Heart, Sparkles } from 'lucide-react';
import { TEASE_REPLIES } from '../data/defaultConfession';
import type {
  ConfessionConfig,
  QuestStage,
  QuizAnswerRecord,
  QuizOption,
  SurveyResult,
} from '../types/confession';
import {
  saveSurveyResultLocally,
  submitResponseToGoogleWebhook,
} from '../utils/shareCodec';
import { soundFX } from '../utils/sound';
import { AlpinePixelCanvas } from './AlpinePixelCanvas';
import { CelebrationCard } from './CelebrationCard';
import { HeartSurveyStep } from './HeartSurveyStep';
import {
  PixelAvatar,
  PixelEdelweiss,
  PixelEnvelope,
  PixelHeart,
  PixelHollyAccent,
} from './PixelSprites';

interface ConfessionPlayerProps {
  config: ConfessionConfig;
  isRecipientLink: boolean;
  onOpenCustomize?: () => void;
}

function useTypewriter(fullText: string, active: boolean, speedMs = 22) {
  const [shownCount, setShownCount] = useState(0);

  useEffect(() => {
    if (!active) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setShownCount(fullText.length);
      return;
    }

    setShownCount(0);
    const interval = window.setInterval(() => {
      setShownCount((prev) => {
        if (prev >= fullText.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, speedMs);

    return () => window.clearInterval(interval);
  }, [fullText, active, speedMs]);

  const isDone = shownCount >= fullText.length;
  const finishNow = () => setShownCount(fullText.length);
  return {
    displayed: fullText.slice(0, shownCount),
    isDone,
    finishNow,
  };
}

export const ConfessionPlayer: React.FC<ConfessionPlayerProps> = ({
  config,
  isRecipientLink,
  onOpenCustomize,
}) => {
  const [stage, setStage] = useState<QuestStage>('TITLE');
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<QuizOption | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<QuizAnswerRecord[]>([]);
  const [gaugeRatings, setGaugeRatings] = useState<Record<string, number>>({});
  const [selectedVibes, setSelectedVibes] = useState<string[]>([]);
  const [secretNote, setSecretNote] = useState('');
  const [teaseCount, setTeaseCount] = useState(0);
  const [burstNonce, setBurstNonce] = useState(0);
  const [finalResult, setFinalResult] = useState<SurveyResult | null>(null);

  const totalQuiz = config.quizQuestions.length;
  const currentQuestion = config.quizQuestions[quizIndex];

  const introTypewriter = useTypewriter(config.openingNote, stage === 'INTRO_LETTER', 18);
  const confessionTypewriter = useTypewriter(config.confessionLetter, stage === 'CONFESSION', 20);

  // Compute progress / pixel character closeness (0 -> 1)
  const { closeness, heartPercent, stageLabel } = useMemo(() => {
    switch (stage) {
      case 'TITLE':
        return { closeness: 0.05, heartPercent: 10, stageLabel: 'Snowy Trailhead' };
      case 'INTRO_LETTER':
        return { closeness: 0.2, heartPercent: 20, stageLabel: 'Opening Letter' };
      case 'MEMORY_QUIZ': {
        const stepProgress = (quizIndex + (selectedOption ? 1 : 0)) / Math.max(1, totalQuiz);
        return {
          closeness: 0.25 + stepProgress * 0.45,
          heartPercent: Math.round(25 + stepProgress * 45),
          stageLabel: `Memory ${quizIndex + 1} of ${totalQuiz}`,
        };
      }
      case 'HEART_SURVEY':
        return { closeness: 0.8, heartPercent: 85, stageLabel: 'Heart Survey' };
      case 'CONFESSION':
        return { closeness: 0.96, heartPercent: 95, stageLabel: 'Alpine Summit' };
      case 'CELEBRATION':
        return { closeness: 1, heartPercent: 100, stageLabel: 'Quest Cleared' };
    }
  }, [stage, quizIndex, selectedOption, totalQuiz]);

  const handleReset = () => {
    setStage('TITLE');
    setQuizIndex(0);
    setSelectedOption(null);
    setQuizAnswers([]);
    setGaugeRatings({});
    setSelectedVibes([]);
    setSecretNote('');
    setTeaseCount(0);
    setFinalResult(null);
  };

  const handleSelectQuizOption = (opt: QuizOption) => {
    if (selectedOption) return;
    soundFX.selectChoice();
    setSelectedOption(opt);
    setBurstNonce((n) => n + 1);
    setQuizAnswers((prev) => [
      ...prev.filter((a) => a.questionId !== currentQuestion.id),
      {
        questionId: currentQuestion.id,
        questionPrompt: currentQuestion.prompt,
        selectedOptionId: opt.id,
        selectedLabel: opt.label,
      },
    ]);
  };

  const handleAdvanceQuiz = () => {
    soundFX.click();
    setSelectedOption(null);
    if (quizIndex + 1 < totalQuiz) {
      setQuizIndex((idx) => idx + 1);
    } else {
      setStage('HEART_SURVEY');
    }
  };

  const handleToggleVibe = (vibe: string) => {
    setSelectedVibes((prev) =>
      prev.includes(vibe) ? prev.filter((v) => v !== vibe) : [...prev, vibe]
    );
  };

  const handleFinalAnswer = (choice: 'YES' | 'TALK_FIRST') => {
    if (choice === 'YES') {
      soundFX.fanfareYes();
    } else {
      soundFX.openLetter();
    }
    const result: SurveyResult = {
      quizAnswers,
      gaugeRatings,
      selectedVibes,
      secretNote,
      finalChoice: choice,
      teaseCount,
      completedAt: new Date().toISOString(),
    };
    saveSurveyResultLocally(result);
    if (config.sheetWebhookUrl) {
      void submitResponseToGoogleWebhook(config.sheetWebhookUrl, config, result);
    }
    setFinalResult(result);
    setBurstNonce((n) => n + 1);
    setStage('CELEBRATION');
  };

  const handlePlayfulNotYet = () => {
    if (teaseCount < TEASE_REPLIES.length) {
      soundFX.playfulBoop();
      setTeaseCount((c) => c + 1);
    } else {
      handleFinalAnswer('TALK_FIRST');
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-3.5 sm:px-6 py-3 sm:py-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-start">
        {/* LEFT COLUMN (Desktop 7 cols, Mobile top stage): Living 16-Bit Alpine Village Scene */}
        <section className="lg:col-span-7 space-y-3.5">
          {/* Wooden-Framed Living Pixel Stage */}
          <div className="wood-panel p-2 sm:p-3 relative">
            {/* Brass corner brackets echoing Alpine Peak signboard */}
            <span className="pointer-events-none absolute top-1 left-1 w-3 h-3 bg-[#E6B94E] border border-[#3B1F0E]" />
            <span className="pointer-events-none absolute top-1 right-1 w-3 h-3 bg-[#E6B94E] border border-[#3B1F0E]" />
            <span className="pointer-events-none absolute bottom-1 left-1 w-3 h-3 bg-[#E6B94E] border border-[#3B1F0E]" />
            <span className="pointer-events-none absolute bottom-1 right-1 w-3 h-3 bg-[#E6B94E] border border-[#3B1F0E]" />

            <div className="relative aspect-[16/10] sm:aspect-[16/9.4] w-full overflow-hidden border-2 border-[#2A1408] bg-[#73A9D8]">
              <AlpinePixelCanvas
                stage={stage}
                closeness={closeness}
                burstNonce={burstNonce}
              />

              {/* Subtle Top-Right Tap Hint on Canvas */}
              <div className="pointer-events-none absolute bottom-2 right-2.5 text-[11px] font-medium text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.75)]">
                Tap sky for hearts
              </div>
            </div>

            {/* Decorative Holly & Edelweiss Corners */}
            <PixelHollyAccent className="pointer-events-none absolute -top-2.5 -left-2 hidden sm:block" />
            <PixelEdelweiss className="pointer-events-none absolute -bottom-2 -right-1.5 hidden sm:block" />
          </div>

          {/* Cozy Wooden HUD Bar: Heart Meter & Distance Progress */}
          <div className="wood-panel px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <PixelHeart size={22} filled />
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#F7DFC2]">
                  <span className="font-semibold truncate">{stageLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-[#FFE082] shrink-0">
                    {heartPercent}%
                  </span>
                </div>
                <div
                  className="mt-1 h-2.5 w-36 sm:w-52 bg-[#2B1509] border border-[#1B0C05] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={heartPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Heart meter progress"
                >
                  <div
                    className="h-full bg-gradient-to-r from-[#E54B6B] to-[#FF8EA3] transition-transform duration-300 origin-left"
                    style={{ transform: `scaleX(${heartPercent / 100})` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <PixelAvatar who="sender" size={28} />
              <span className="text-xs text-[#FFE082] font-pixel">&hearts;</span>
              <PixelAvatar who="crush" size={28} />
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN (Desktop 5 cols, Mobile thumb-zone console): Wooden RPG Quest Console */}
        <section className="lg:col-span-5">
          <div className="wood-panel p-2 sm:p-2.5">
            <div className="parchment-panel p-4 sm:p-6">
              {/* STAGE 1: TITLE SCREEN */}
              {stage === 'TITLE' && (
                <div className="text-center space-y-5 py-1">
                  <div className="flex justify-center">
                    <div className="animate-float-slow">
                      <PixelEnvelope open={false} size={74} />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-[#7A5643]">
                      From {config.senderName} · For {config.crushName}
                    </p>
                    <h1 className="font-pixel text-2xl sm:text-[1.65rem] text-[#2A1912] leading-snug text-balance">
                      {config.questTitle}
                    </h1>
                    <p className="text-sm text-[#5C4033] leading-relaxed">
                      A short pixel-art memory quiz, a quick heart check-in, and one special question waiting at the summit.
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        soundFX.openLetter();
                        setBurstNonce((n) => n + 1);
                        setStage('INTRO_LETTER');
                      }}
                      className="pixel-btn-primary w-full min-h-[52px] px-5 py-3 font-pixel text-sm sm:text-base flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2A1912]"
                    >
                      <span>Open the Letter</span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>

                    {!isRecipientLink && onOpenCustomize && (
                      <button
                        type="button"
                        onClick={() => {
                          soundFX.click();
                          onOpenCustomize();
                        }}
                        className="w-full min-h-[44px] px-4 py-2 text-xs sm:text-sm font-semibold text-[#6E3B18] hover:text-[#2A1912] underline underline-offset-4 transition-colors cursor-pointer"
                      >
                        Customize names &amp; memories before sending
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* STAGE 2: INTRO LETTER */}
              {stage === 'INTRO_LETTER' && (
                <div className="space-y-5">
                  <div className="flex items-center gap-3 pb-3 border-b border-[#E5D3BA]">
                    <PixelAvatar who="sender" size={40} />
                    <div>
                      <p className="font-pixel text-sm text-[#2A1912]">
                        {config.senderName}
                      </p>
                      <p className="text-xs text-[#7A5643]">
                        Letter to {config.crushName}
                      </p>
                    </div>
                  </div>

                  <div
                    onClick={() => {
                      if (!introTypewriter.isDone) introTypewriter.finishNow();
                    }}
                    className="min-h-[124px] text-[15px] leading-relaxed text-[#2A1912] cursor-pointer"
                  >
                    <p>{introTypewriter.displayed}</p>
                    {!introTypewriter.isDone && (
                      <p className="mt-3 text-xs text-[#8F6A54]">
                        Tap text to reveal all
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (!introTypewriter.isDone) {
                        introTypewriter.finishNow();
                        return;
                      }
                      soundFX.selectChoice();
                      setBurstNonce((n) => n + 1);
                      setStage('MEMORY_QUIZ');
                    }}
                    className="pixel-btn-primary w-full min-h-[50px] px-5 py-3 font-pixel text-sm sm:text-base flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2A1912]"
                  >
                    <span>
                      {introTypewriter.isDone ? 'Start Memory Quiz' : 'Reveal Full Note'}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              )}

              {/* STAGE 3: MEMORY QUIZ */}
              {stage === 'MEMORY_QUIZ' && currentQuestion && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#7A5643]">
                    <span>{currentQuestion.memoryHint || 'Our Memories'}</span>
                    <span className="font-mono-num font-bold text-[#6E3B18]">
                      0{quizIndex + 1} / 0{totalQuiz}
                    </span>
                  </div>

                  <h2 className="font-pixel text-base sm:text-lg text-[#2A1912] leading-snug text-balance">
                    {currentQuestion.prompt}
                  </h2>

                  <div className="space-y-2.5 pt-1">
                    {currentQuestion.options.map((opt) => {
                      const isPicked = selectedOption?.id === opt.id;
                      const isMuted = Boolean(selectedOption && !isPicked);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(selectedOption)}
                          onClick={() => handleSelectQuizOption(opt)}
                          className={`w-full min-h-[48px] px-3.5 py-3 text-left text-sm font-medium leading-snug flex items-center justify-between gap-3 cursor-pointer disabled:cursor-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D93B58] ${
                            isPicked
                              ? 'pixel-btn-choice-selected'
                              : isMuted
                                ? 'pixel-btn-choice opacity-55'
                                : 'pixel-btn-choice'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {isPicked && (
                            <PixelHeart
                              size={18}
                              className="shrink-0 animate-heart-pop"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Reaction Dialogue Box after picking */}
                  {selectedOption && (
                    <div className="pt-2 space-y-3.5 animate-heart-pop">
                      <div className="bg-[#FFF2E3] border-2 border-[#CFA982] p-3.5 flex items-start gap-3">
                        <PixelAvatar who="sender" size={34} className="shrink-0 mt-0.5" />
                        <div className="text-sm text-[#2A1912] leading-relaxed">
                          <p className="text-xs font-semibold text-[#7A4421] mb-0.5">
                            {config.senderName} says:
                          </p>
                          <p>{selectedOption.reaction}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleAdvanceQuiz}
                        className="pixel-btn-primary w-full min-h-[48px] px-5 py-3 font-pixel text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2A1912]"
                      >
                        <span>
                          {quizIndex + 1 < totalQuiz
                            ? 'Next Memory'
                            : 'Go to Heart Survey'}
                        </span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* STAGE 4: HEART SURVEY */}
              {stage === 'HEART_SURVEY' && (
                <HeartSurveyStep
                  gauges={config.heartGauges}
                  vibeOptions={config.vibeOptions}
                  ratings={gaugeRatings}
                  selectedVibes={selectedVibes}
                  secretNote={secretNote}
                  senderName={config.senderName}
                  onRateGauge={(id, rating) => {
                    setGaugeRatings((prev) => ({ ...prev, [id]: rating }));
                    setBurstNonce((n) => n + 1);
                  }}
                  onToggleVibe={handleToggleVibe}
                  onChangeNote={setSecretNote}
                  onContinue={() => {
                    setBurstNonce((n) => n + 1);
                    setStage('CONFESSION');
                  }}
                />
              )}

              {/* STAGE 5: THE BIG ROMANTIC CONFESSION */}
              {stage === 'CONFESSION' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-[#E5D3BA]">
                    <div className="flex items-center gap-2.5">
                      <PixelAvatar who="sender" size={36} />
                      <div>
                        <p className="font-pixel text-xs text-[#6E3B18]">
                          At the Summit
                        </p>
                        <p className="text-xs text-[#7A5643]">
                          One final question for {config.crushName}
                        </p>
                      </div>
                    </div>
                    <Sparkles className="w-4 h-4 text-[#C98A2E]" aria-hidden="true" />
                  </div>

                  <div
                    onClick={() => {
                      if (!confessionTypewriter.isDone) confessionTypewriter.finishNow();
                    }}
                    className="text-[15px] leading-relaxed text-[#2A1912] cursor-pointer"
                  >
                    <p>{confessionTypewriter.displayed}</p>
                  </div>

                  {/* Highlighted Romantic Question Plaque */}
                  <div className="wood-panel px-4 py-5 text-center space-y-2">
                    <div className="flex justify-center">
                      <PixelHeart size={28} className="animate-float-slow" />
                    </div>
                    <h2 className="font-pixel text-lg sm:text-xl text-[#FFF9F0] snow-title-shadow leading-snug text-balance">
                      {config.finalQuestion}
                    </h2>
                  </div>

                  {/* Playful tease reply bubble */}
                  {teaseCount > 0 && (
                    <div className="bg-[#FFF2E3] border-2 border-[#CFA982] px-3.5 py-2.5 text-sm text-[#4A2511] animate-heart-pop">
                      {TEASE_REPLIES[Math.min(teaseCount - 1, TEASE_REPLIES.length - 1)]}
                    </div>
                  )}

                  {/* Choice Buttons */}
                  <div className="space-y-3 pt-1">
                    <button
                      type="button"
                      onClick={() => handleFinalAnswer('YES')}
                      style={{
                        transform: `scale(${1 + Math.min(teaseCount, 3) * 0.025})`,
                      }}
                      className="pixel-btn-primary w-full min-h-[54px] px-5 py-3.5 font-pixel text-sm sm:text-base flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2A1912]"
                    >
                      <Heart className="w-4 h-4 fill-current shrink-0" />
                      <span>Yes, I&apos;d Love To!</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePlayfulNotYet}
                      className="pixel-btn-choice w-full min-h-[46px] px-4 py-2.5 text-sm font-medium text-[#5C4033] flex items-center justify-center whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D93B58]"
                    >
                      {teaseCount < TEASE_REPLIES.length
                        ? 'Let me think a second...'
                        : 'Let us talk in person first'}
                    </button>
                  </div>
                </div>
              )}

              {/* STAGE 6: CELEBRATION & SHAREABLE KEEPSAKE */}
              {stage === 'CELEBRATION' && finalResult && (
                <CelebrationCard
                  config={config}
                  result={finalResult}
                  onReplay={handleReset}
                />
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
