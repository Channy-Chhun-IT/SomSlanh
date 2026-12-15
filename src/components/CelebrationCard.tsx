import React, { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { ConfessionConfig, SurveyResult } from '../types/confession';
import { soundFX } from '../utils/sound';
import { PixelHeart, PixelLaughSticker } from './PixelSprites';

interface CelebrationCardProps {
  config: ConfessionConfig;
  result: SurveyResult;
  onReplay: () => void;
}

export const CelebrationCard: React.FC<CelebrationCardProps> = ({
  config,
  result,
  onReplay,
}) => {
  const [sparkled, setSparkled] = useState(false);

  const isYes = result.finalChoice === 'YES';

  const handleSavedTap = () => {
    soundFX.selectChoice();
    setSparkled(true);
    setTimeout(() => setSparkled(false), 1800);
  };

  return (
    <div className="space-y-5">
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2">
          <PixelHeart size={24} className="animate-heart-pop" />
          <PixelHeart size={30} className="animate-heart-pop" />
          <PixelHeart size={24} className="animate-heart-pop" />
        </div>
        <h2 className="font-pixel text-xl sm:text-2xl text-[#B82542] leading-tight text-balance">
          {isYes ? config.yesHeadline : 'Thank You For Being Honest'}
        </h2>
        <p className="text-sm text-[#5C4033] leading-relaxed max-w-md mx-auto">
          {isYes
            ? config.yesSubmessage
            : `No pressure at all — thank you for playing through this little quest. Your answers have been saved for ${config.senderName}.`}
        </p>
      </div>

      {/* Heart Receipt Summary */}
      <div className="bg-[#FFFDF9] border-2 border-[#DEC8AC] p-4 space-y-3.5 text-sm">
        <div className="flex items-center justify-between pb-2 border-b border-[#EAD9C2]">
          <span className="font-pixel text-xs text-[#6E3B18]">Heart Receipt</span>
          <span className="text-xs text-[#7A5643] font-mono-num">
            {config.crushName} · {config.senderName}
          </span>
        </div>

        {/* Heart Ratings */}
        <div className="space-y-2">
          {config.heartGauges.map((g) => {
            const score = result.gaugeRatings[g.id] ?? 5;
            return (
              <div key={g.id} className="flex items-center justify-between gap-3">
                <span className="text-[#4A3126] text-xs sm:text-sm leading-snug">
                  {g.question}
                </span>
                <span className="font-mono-num text-xs font-bold text-[#C92D4A] shrink-0">
                  {score}/5
                </span>
              </div>
            );
          })}
        </div>

        {/* Selected Vibes */}
        {result.selectedVibes.length > 0 && (
          <div className="pt-2 border-t border-[#EFE1CE]">
            <p className="text-xs font-semibold text-[#6E3B18] mb-1">Favorite moments</p>
            <p className="text-xs text-[#4A3126] leading-relaxed">
              {result.selectedVibes.join(' · ')}
            </p>
          </div>
        )}

        {/* Secret Note */}
        {result.secretNote.trim() && (
          <div className="pt-2 border-t border-[#EFE1CE]">
            <p className="text-xs font-semibold text-[#6E3B18] mb-1">
              Note for {config.senderName}
            </p>
            <p className="text-sm text-[#2A1912] italic leading-relaxed">
              &ldquo;{result.secretNote.trim()}&rdquo;
            </p>
          </div>
        )}
      </div>

      {/* Saved Confirmation Button & Combined Laugh Sticker Message Box */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={handleSavedTap}
          className="pixel-btn-primary w-full min-h-[50px] px-4 py-3 font-pixel text-xs sm:text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2A1912]"
        >
          <Check className="w-4 h-4 shrink-0" strokeWidth={3} />
          <span>
            {sparkled ? 'Saved With Love!' : 'Your answer has been saved'}
          </span>
        </button>

        {/* Single Combined Cute Text Box with Pixel Laugh Sticker */}
        <div className="bg-[#FFF2E3] border-2 border-[#C99B6B] shadow-[0_3px_0_#3B1F0E] px-4 py-3.5 flex items-center justify-between gap-3">
          <p className="text-sm sm:text-[15px] font-semibold text-[#3B1F0E] leading-snug">
            Finally you say yes som somroul arom sin
          </p>
          <PixelLaughSticker
            size={46}
            className="shrink-0 animate-float-slow"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            soundFX.click();
            onReplay();
          }}
          className="w-full min-h-[44px] py-2 text-xs font-semibold text-[#6C4D3E] hover:text-[#2A1912] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Replay Quest From Beginning</span>
        </button>
      </div>
    </div>
  );
};
