import React from 'react';
import { Mic, MicOff, Loader2, Volume2 } from 'lucide-react';
import type { AssistantState } from '../types';

interface AlyaOrbProps {
  state: AssistantState;
  audioLevel: number;
  handsFreeActive: boolean;
  onTapOrb: () => void;
}

const LEFT_BAR_WEIGHTS = [0.28, 0.45, 0.72, 0.96, 0.62, 0.85, 0.5, 0.35, 0.22];
const RIGHT_BAR_WEIGHTS = [0.22, 0.35, 0.5, 0.85, 0.62, 0.96, 0.72, 0.45, 0.28];

export const AlyaOrb: React.FC<AlyaOrbProps> = ({
  state,
  audioLevel,
  handsFreeActive,
  onTapOrb,
}) => {
  const clampedLevel = Math.min(1, Math.max(0, audioLevel));
  const orbScale =
    state === 'listening'
      ? 1 + clampedLevel * 0.14
      : state === 'speaking'
      ? 1 + clampedLevel * 0.18
      : state === 'thinking'
      ? 1.03
      : 1;

  const primaryLabel =
    state === 'listening'
      ? 'Listening... Tap to Stop'
      : state === 'thinking'
      ? 'Alya is Thinking...'
      : state === 'speaking'
      ? 'Alya is Speaking...'
      : 'Tap to Speak';

  const modeSubtitle =
    state === 'listening'
      ? 'Voice Mode · Listening'
      : state === 'thinking'
      ? 'Voice Mode · Thinking'
      : state === 'speaking'
      ? 'Voice Mode · Speaking'
      : handsFreeActive
      ? 'Hands-Free · Wake Mode Ready'
      : 'Voice Mode · Ready';

  const ringGlowClass =
    state === 'listening'
      ? 'shadow-[0_0_55px_rgba(34,211,238,0.85),0_0_110px_rgba(14,165,233,0.55)]'
      : state === 'speaking'
      ? 'shadow-[0_0_60px_rgba(56,189,248,0.9),0_0_120px_rgba(59,130,246,0.6)]'
      : state === 'thinking'
      ? 'shadow-[0_0_45px_rgba(96,165,250,0.75),0_0_90px_rgba(37,99,235,0.45)]'
      : 'shadow-[0_0_40px_rgba(14,165,233,0.65),0_0_85px_rgba(2,132,199,0.35)]';

  const renderWaveform = (weights: number[], side: 'left' | 'right') => (
    <div className="flex items-center gap-1 sm:gap-1.5 h-8" aria-hidden="true">
      {weights.map((weight, i) => {
        const dynamicHeight =
          state === 'listening' || state === 'speaking'
            ? Math.max(
                18,
                Math.min(
                  100,
                  Math.round(
                    (22 + clampedLevel * 78) *
                      weight *
                      (0.75 + 0.35 * Math.sin(Date.now() / 160 + i * 1.1))
                  )
                )
              )
            : state === 'thinking'
            ? Math.round(24 + weight * 38)
            : Math.round(16 + weight * 42);

        return (
          <span
            key={`${side}-${i}`}
            className={`w-[3px] rounded-full transition-all duration-150 ${
              state === 'listening'
                ? 'bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.8)]'
                : state === 'speaking'
                ? 'bg-sky-300 shadow-[0_0_8px_rgba(56,189,248,0.8)]'
                : state === 'thinking'
                ? 'bg-blue-400/80 animate-pulse'
                : 'bg-sky-400/75'
            }`}
            style={{ height: `${dynamicHeight}%` }}
          />
        );
      })}
    </div>
  );

  return (
    <div className="relative flex flex-col items-center select-none z-20">
      {/* Orbital Gyroscope Stage */}
      <div className="relative flex items-center justify-center w-64 h-36 sm:w-80 sm:h-40">
        {/* Horizontal JARVIS orbital perspective rings */}
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-center"
          style={{ perspective: '620px' }}
        >
          <div
            className={`w-60 h-60 sm:w-72 sm:h-72 rounded-full border-2 border-cyan-400/55 shadow-[0_0_24px_rgba(34,211,238,0.45)] ${
              state === 'listening' || state === 'speaking'
                ? 'animate-spin-fast'
                : 'animate-spin-slow'
            }`}
            style={{
              transform: 'rotateX(73deg)',
              borderStyle: 'dashed',
            }}
          />
        </div>
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 flex items-center justify-center"
          style={{ perspective: '620px' }}
        >
          <div
            className={`w-48 h-48 sm:w-56 sm:h-56 rounded-full border border-sky-300/60 shadow-[0_0_18px_rgba(56,189,248,0.45)] ${
              state === 'thinking' ? 'animate-spin-reverse-fast' : 'animate-spin-reverse-slow'
            }`}
            style={{
              transform: 'rotateX(73deg)',
            }}
          />
        </div>

        {/* Main Interactive JARVIS Energy Orb */}
        <button
          type="button"
          onClick={onTapOrb}
          aria-label={primaryLabel}
          className={`group relative flex items-center justify-center w-28 h-28 sm:w-32 sm:h-32 rounded-full cursor-pointer transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 ${ringGlowClass}`}
          style={{
            transform: `scale(${orbScale})`,
            background:
              'radial-gradient(circle at 38% 32%, rgba(186,230,253,0.95) 0%, rgba(56,189,248,0.85) 28%, rgba(2,132,199,0.88) 64%, rgba(7,26,64,0.96) 100%)',
          }}
        >
          {/* Outer rotating segmented HUD arc */}
          <svg
            viewBox="0 0 140 140"
            className={`pointer-events-none absolute -inset-3 w-[calc(100%+24px)] h-[calc(100%+24px)] ${
              state === 'listening'
                ? 'animate-spin-fast'
                : state === 'thinking'
                ? 'animate-spin-medium'
                : 'animate-spin-slow'
            }`}
          >
            <circle
              cx="70"
              cy="70"
              r="64"
              fill="none"
              stroke="rgba(125,211,252,0.75)"
              strokeWidth="2"
              strokeDasharray="34 14 10 14"
              strokeLinecap="round"
            />
            <circle
              cx="70"
              cy="70"
              r="56"
              fill="none"
              stroke="rgba(34,211,238,0.55)"
              strokeWidth="1.5"
              strokeDasharray="12 18"
            />
          </svg>

          {/* Counter-rotating inner technical dial */}
          <svg
            viewBox="0 0 120 120"
            className={`pointer-events-none absolute inset-1.5 w-[calc(100%-12px)] h-[calc(100%-12px)] ${
              state === 'thinking' ? 'animate-spin-reverse-fast' : 'animate-spin-reverse-slow'
            }`}
          >
            <circle
              cx="60"
              cy="60"
              r="52"
              fill="none"
              stroke="rgba(224,242,254,0.5)"
              strokeWidth="1.2"
              strokeDasharray="24 22 6 22"
            />
          </svg>

          {/* Listening sonar pulse ring */}
          {state === 'listening' && (
            <span className="pointer-events-none absolute -inset-4 rounded-full border border-cyan-300/70 animate-ping" />
          )}

          {/* Inner Glass Core */}
          <span className="relative z-10 flex items-center justify-center w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-sky-950/35 border border-sky-200/45 backdrop-blur-sm shadow-inner">
            {state === 'thinking' ? (
              <Loader2 className="w-8 h-8 text-white animate-spin drop-shadow-[0_0_10px_rgba(255,255,255,0.85)]" />
            ) : state === 'speaking' ? (
              <Volume2 className="w-8 h-8 text-white animate-pulse drop-shadow-[0_0_10px_rgba(255,255,255,0.85)]" />
            ) : state === 'listening' ? (
              <MicOff className="w-8 h-8 text-cyan-100 drop-shadow-[0_0_12px_rgba(34,211,238,0.95)]" />
            ) : (
              <Mic className="w-8 h-8 text-white group-hover:scale-110 transition-transform drop-shadow-[0_0_12px_rgba(186,230,253,0.95)]" />
            )}
          </span>
        </button>
      </div>

      {/* Bottom Status & Flanking Waveform Bars */}
      <div className="flex items-center justify-center gap-3 sm:gap-5 px-4 pt-0.5 pb-1">
        {renderWaveform(LEFT_BAR_WEIGHTS, 'left')}

        <div className="flex flex-col items-center text-center min-w-[152px]">
          <span className="font-display text-base sm:text-lg font-semibold tracking-wide text-white drop-shadow-[0_0_12px_rgba(56,189,248,0.6)] whitespace-nowrap">
            {primaryLabel}
          </span>
          <span className="text-xs sm:text-[13px] font-medium text-sky-300/90 tracking-wide whitespace-nowrap">
            {modeSubtitle}
          </span>
        </div>

        {renderWaveform(RIGHT_BAR_WEIGHTS, 'right')}
      </div>
    </div>
  );
};
