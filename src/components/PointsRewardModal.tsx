import React, { useEffect } from 'react';
import { Sparkles, Trophy, X } from 'lucide-react';

interface PointsRewardModalProps {
  open: boolean;
  pointsEarned?: number;
  examScoreLabel: string;
  language?: string;
  onClose: () => void;
  onOpenScore?: () => void;
}

const CONFETTI_DOTS = [
  { left: '12%', top: '18%', color: '#F59E0B', delay: '0s', tx: '-26px', ty: '-36px' },
  { left: '24%', top: '12%', color: '#3B82F6', delay: '0.05s', tx: '-14px', ty: '-44px' },
  { left: '42%', top: '8%', color: '#10B981', delay: '0.08s', tx: '-6px', ty: '-52px' },
  { left: '58%', top: '10%', color: '#EC4899', delay: '0.04s', tx: '8px', ty: '-48px' },
  { left: '74%', top: '14%', color: '#F59E0B', delay: '0.09s', tx: '22px', ty: '-40px' },
  { left: '86%', top: '20%', color: '#8B5CF6', delay: '0.06s', tx: '30px', ty: '-32px' },
  { left: '18%', top: '76%', color: '#10B981', delay: '0.1s', tx: '-28px', ty: '28px' },
  { left: '34%', top: '84%', color: '#F59E0B', delay: '0.12s', tx: '-12px', ty: '34px' },
  { left: '66%', top: '82%', color: '#3B82F6', delay: '0.07s', tx: '18px', ty: '30px' },
  { left: '82%', top: '74%', color: '#F43F5E', delay: '0.11s', tx: '28px', ty: '26px' },
];

export const PointsRewardModal: React.FC<PointsRewardModalProps> = ({
  open,
  pointsEarned = 10,
  examScoreLabel,
  language = 'en',
  onClose,
  onOpenScore,
}) => {
  const isBn = language === 'bn';
  const isHi = language === 'hi';

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      onClose();
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isBn ? 'বিদ্যা পয়েন্ট পুরস্কার' : 'Vidya Points Reward'}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 vp-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm bg-white rounded-3xl p-7 text-center shadow-2xl border border-amber-200 overflow-hidden vp-reward-pop"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center cursor-pointer z-10"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Confetti bursts */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {CONFETTI_DOTS.map((dot, idx) => (
            <span
              key={idx}
              className="absolute w-2.5 h-2.5 rounded-full vp-confetti"
              style={
                {
                  left: dot.left,
                  top: dot.top,
                  backgroundColor: dot.color,
                  animationDelay: dot.delay,
                  '--tx': dot.tx,
                  '--ty': dot.ty,
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        {/* Glowing Trophy + Floating +10 */}
        <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-amber-200/60 vp-pulse-ring" />
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 shadow-lg flex items-center justify-center vp-trophy-bounce">
            <Trophy className="w-10 h-10 text-white drop-shadow-sm" />
          </div>
          <span className="absolute -top-1 -right-2 px-2.5 py-0.5 rounded-full bg-[#1D4ED8] text-white text-sm font-extrabold shadow-md border-2 border-white tabular-nums vp-float-badge">
            +{pointsEarned}
          </span>
        </div>

        <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{isBn ? 'অভিনন্দন!' : isHi ? 'बधाई हो!' : 'Congratulations!'}</span>
        </p>

        <h2 className="mt-3 font-display text-3xl font-extrabold text-slate-900 tabular-nums">
          +{pointsEarned}{' '}
          {isBn ? 'বিদ্যা পয়েন্ট!' : isHi ? 'विद्या पॉइंट्स!' : 'Vidya Points!'}
        </h2>

        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          {isBn
            ? `পরীক্ষা সম্পন্ন করে তুমি +${pointsEarned} বিদ্যা পয়েন্ট পেয়েছ।`
            : isHi
              ? `परीक्षा पूरी करने पर आपको +${pointsEarned} विद्या पॉइंट्स मिले हैं।`
              : `You earned +${pointsEarned} Vidya Points for completing this exam.`}
        </p>

        <p className="mt-2 text-xs font-semibold text-slate-500 tabular-nums">
          {examScoreLabel}
        </p>

        <div className="mt-6 flex items-center gap-2.5">
          {onOpenScore && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenScore();
              }}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-bold hover:bg-amber-600 transition-colors cursor-pointer"
            >
              {isBn ? 'লিডারবোর্ড দেখো' : isHi ? 'लीडरबोर्ड देखें' : 'Leaderboard'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className={`${onOpenScore ? 'px-5' : 'w-full'} min-h-[44px] py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-bold hover:bg-[#1E40AF] transition-colors cursor-pointer`}
          >
            {isBn ? 'দারুণ!' : isHi ? 'बढ़िया!' : 'Awesome!'}
          </button>
        </div>
      </div>
    </div>
  );
};
