import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { HeartGaugePrompt } from '../types/confession';
import { soundFX } from '../utils/sound';
import { PixelHeart } from './PixelSprites';

interface HeartSurveyStepProps {
  gauges: HeartGaugePrompt[];
  vibeOptions: string[];
  ratings: Record<string, number>;
  selectedVibes: string[];
  secretNote: string;
  senderName: string;
  onRateGauge: (gaugeId: string, rating: number) => void;
  onToggleVibe: (vibe: string) => void;
  onChangeNote: (note: string) => void;
  onContinue: () => void;
}

export const HeartSurveyStep: React.FC<HeartSurveyStepProps> = ({
  gauges,
  vibeOptions,
  ratings,
  selectedVibes,
  secretNote,
  senderName,
  onRateGauge,
  onToggleVibe,
  onChangeNote,
  onContinue,
}) => {
  const allRated = gauges.every((g) => (ratings[g.id] ?? 0) > 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#7A5643] mb-1">
          Heart Survey · Honest answers only
        </p>
        <h2 className="font-pixel text-lg sm:text-xl text-[#2A1912] leading-snug text-balance">
          Quick Check-In With Your Heart
        </h2>
        <p className="mt-1.5 text-sm text-[#5C4033] leading-relaxed">
          Tap the pixel hearts below so I can see how you feel so far.
        </p>
      </div>

      {/* 1-5 Pixel Heart Gauges */}
      <div className="space-y-5">
        {gauges.map((gauge) => {
          const value = ratings[gauge.id] ?? 0;
          return (
            <div
              key={gauge.id}
              className="pb-4 border-b border-[#E5D3BA] last:border-b-0 last:pb-0"
            >
              <div className="flex items-baseline justify-between gap-2 mb-2.5">
                <p className="text-sm font-semibold text-[#2A1912] leading-snug">
                  {gauge.question}
                </p>
                <span className="font-mono-num text-xs font-bold text-[#B82945] shrink-0">
                  {value > 0 ? `${value}/5` : 'Tap'}
                </span>
              </div>

              <div
                className="flex items-center justify-between gap-1 sm:gap-2"
                role="radiogroup"
                aria-label={gauge.question}
              >
                {[1, 2, 3, 4, 5].map((level) => {
                  const active = level <= value;
                  return (
                    <button
                      key={level}
                      type="button"
                      role="radio"
                      aria-checked={value === level}
                      aria-label={`${level} out of 5 hearts`}
                      onClick={() => {
                        soundFX.heartTap(level);
                        onRateGauge(gauge.id, level);
                      }}
                      className={`min-h-[44px] flex-1 flex items-center justify-center rounded-md border-2 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D93B58] ${
                        active
                          ? 'bg-[#FFE8EC] border-[#C92D4A]'
                          : 'bg-[#FFFDF9] border-[#DEC9AD] hover:border-[#B58963]'
                      }`}
                    >
                      <PixelHeart
                        filled={active}
                        size={24}
                        className={active ? 'animate-heart-pop' : 'opacity-65'}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="mt-1.5 flex items-center justify-between text-xs text-[#7A5643]">
                <span>{gauge.lowLabel}</span>
                <span>{gauge.highLabel}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Multi-select Cozy Vibes */}
      <div className="pt-1">
        <p className="text-sm font-semibold text-[#2A1912] mb-2.5">
          What little moments make your heart happiest? (Pick as many as you like)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {vibeOptions.map((vibe) => {
            const isSelected = selectedVibes.includes(vibe);
            return (
              <button
                key={vibe}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  soundFX.click();
                  onToggleVibe(vibe);
                }}
                className={`min-h-[46px] px-3.5 py-2.5 text-left text-sm font-medium flex items-center justify-between gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D93B58] ${
                  isSelected ? 'pixel-btn-choice-selected' : 'pixel-btn-choice'
                }`}
              >
                <span className="leading-snug">{vibe}</span>
                <span
                  className={`w-5 h-5 shrink-0 flex items-center justify-center border-2 ${
                    isSelected
                      ? 'bg-[#D93B58] border-[#7A1428] text-white'
                      : 'bg-white border-[#B99A78] text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={3} />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Secret Note */}
      <div>
        <label
          htmlFor="heart-secret-note"
          className="block text-sm font-semibold text-[#2A1912] mb-1.5"
        >
          Secret note for {senderName} (optional)
        </label>
        <textarea
          id="heart-secret-note"
          rows={2}
          maxLength={220}
          value={secretNote}
          onChange={(e) => onChangeNote(e.target.value)}
          placeholder="Anything you've been wanting to tell me..."
          className="w-full px-3.5 py-2.5 text-sm text-[#2A1912] bg-[#FFFDF9] border-2 border-[#B99A78] focus:border-[#C92D4A] focus:outline-none placeholder:text-[#9C7D68] resize-none"
        />
      </div>

      {/* Primary Continue CTA */}
      <div className="pt-1">
        <button
          type="button"
          onClick={() => {
            soundFX.openLetter();
            onContinue();
          }}
          className="pixel-btn-primary w-full min-h-[50px] px-5 py-3 font-pixel text-sm sm:text-base flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2A1912]"
        >
          <span>{allRated ? 'Unlock Final Question' : 'Continue to Final Question'}</span>
          <ArrowRight className="w-4 h-4 shrink-0" />
        </button>
      </div>
    </div>
  );
};
