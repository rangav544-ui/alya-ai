import React from 'react';
import {
  Crown,
  Settings,
  HelpCircle,
  Power,
  Keyboard,
  Flashlight,
  Music,
  Volume2,
} from 'lucide-react';
import type { AssistantState } from '../types';

interface AlyaHudPortraitProps {
  userName: string;
  latestReply: string;
  liveTranscript: string;
  state: AssistantState;
  handsFreeActive: boolean;
  flashlightOn: boolean;
  musicPlaying: boolean;
  showTypeBox: boolean;
  onOpenSettings: () => void;
  onOpenHelp: () => void;
  onToggleHandsFree: () => void;
  onToggleTypeBox: () => void;
  onReplayReply: () => void;
  onToggleFlashlightQuick: () => void;
  onToggleMusicQuick: () => void;
}

const ALYA_PORTRAIT_SRC = '/assets/aistudio/file_000000007f3c8211b080a8705e46e3b7_020ee489.png';

export const AlyaHudPortrait: React.FC<AlyaHudPortraitProps> = ({
  userName,
  latestReply,
  liveTranscript,
  state,
  handsFreeActive,
  flashlightOn,
  musicPlaying,
  showTypeBox,
  onOpenSettings,
  onOpenHelp,
  onToggleHandsFree,
  onToggleTypeBox,
  onReplayReply,
  onToggleFlashlightQuick,
  onToggleMusicQuick,
}) => {
  return (
    <div className="relative w-full h-full flex flex-col justify-between overflow-hidden select-none">
      {/* Deep Futuristic Navy Atmosphere & Center HUD Halo */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(14,165,233,0.18) 0%, rgba(7,24,62,0.55) 38%, rgba(3,8,22,1) 78%)',
        }}
      />

      {/* Exact Approved Alya Character Layer with Seamless Perimeter Masking */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="relative w-full max-w-[540px] aspect-square flex items-center justify-center -translate-y-4 sm:-translate-y-6">
          {/* Dynamic outer glowing blue HUD ring reacting to Alya state */}
          <div
            className={`absolute inset-[10%] rounded-full border border-sky-400/45 transition-all duration-500 ${
              state === 'speaking'
                ? 'scale-105 border-cyan-300/80 shadow-[0_0_65px_rgba(56,189,248,0.45)]'
                : state === 'listening'
                ? 'scale-[1.03] border-cyan-400/75 shadow-[0_0_55px_rgba(34,211,238,0.4)]'
                : 'shadow-[0_0_40px_rgba(14,165,233,0.22)]'
            }`}
          />

          <img
            src={ALYA_PORTRAIT_SRC}
            alt="Alya — Silver-haired, blue-eyed personal AI companion"
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain object-center"
            style={{
              maskImage:
                'radial-gradient(ellipse 68% 66% at 50% 45%, rgba(0,0,0,1) 52%, rgba(0,0,0,0.85) 68%, rgba(0,0,0,0) 94%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 68% 66% at 50% 45%, rgba(0,0,0,1) 52%, rgba(0,0,0,0.85) 68%, rgba(0,0,0,0) 94%)',
            }}
          />

          {/* Soft dark-navy corner & bottom blend scrims so live HUD stays crisp over baked corners */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 12% 12%, #030816 0%, rgba(3,8,22,0.92) 16%, transparent 34%), radial-gradient(circle at 88% 12%, #030816 0%, rgba(3,8,22,0.92) 18%, transparent 38%), radial-gradient(circle at 6% 62%, #030816 0%, rgba(3,8,22,0.9) 10%, transparent 24%), linear-gradient(to top, #030816 14%, rgba(3,8,22,0.88) 28%, transparent 48%)',
            }}
          />
        </div>
      </div>

      {/* Subtle Floating Cherry Blossom Accent Petals */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <span
          className="animate-petal absolute top-[18%] left-[12%] w-2.5 h-1.5 rounded-full bg-pink-400/70 blur-[0.3px]"
          style={{ animationDelay: '0s' }}
        />
        <span
          className="animate-petal absolute top-[24%] right-[14%] w-2 h-1.5 rounded-full bg-pink-300/75"
          style={{ animationDelay: '3.2s' }}
        />
        <span
          className="animate-petal absolute top-[38%] left-[82%] w-2.5 h-1.5 rounded-full bg-pink-400/60"
          style={{ animationDelay: '6.1s' }}
        />
      </div>

      {/* TOP HUD ROW: Brand Title (Top-Left) + Live Chamfered Speech Bubble (Top-Right) */}
      <div className="relative z-20 flex items-start justify-between gap-3 px-4 pt-4 sm:px-6 sm:pt-5">
        {/* Top-Left Brand Lockup matching reference */}
        <div className="flex flex-col items-start shrink-0 pt-0.5">
          <div className="flex items-center gap-1.5 text-sky-300">
            <Crown className="w-5 h-5 drop-shadow-[0_0_8px_rgba(56,189,248,0.85)]" />
            <span className="font-display text-2xl sm:text-3xl font-bold tracking-[0.14em] text-white drop-shadow-[0_0_16px_rgba(56,189,248,0.7)]">
              ALYA
            </span>
          </div>
          <p className="text-[11px] sm:text-xs font-medium text-sky-200/85 tracking-wide leading-tight mt-0.5">
            Your Personal AI Assistant
          </p>
        </div>

        {/* Top-Right Chamfered Speech Bubble */}
        <button
          type="button"
          onClick={onReplayReply}
          title="Tap to replay Alya's voice"
          className="group relative max-w-[215px] sm:max-w-[280px] text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <div className="hud-chamfer relative bg-[#071633]/88 border border-sky-400/55 px-3.5 py-2.5 shadow-[0_0_24px_rgba(14,165,233,0.28)] backdrop-blur-md transition-colors group-hover:border-cyan-300/85">
            <p className="text-xs sm:text-[13px] leading-snug text-sky-50 font-medium line-clamp-4">
              {state === 'listening' && liveTranscript
                ? `“${liveTranscript}”`
                : latestReply || `“Hmph... So, what do you want, ${userName}?” ♥`}
            </p>
            <div className="mt-1 flex items-center justify-between gap-2 text-[10px] text-sky-300/80">
              <span>{state === 'listening' ? 'Hearing you...' : 'Alya'}</span>
              <Volume2 className="w-3 h-3 opacity-75 group-hover:opacity-100" />
            </div>
          </div>
        </button>
      </div>

      {/* MIDDLE HUD CONTROLS: Left Octagonal Stack + Right Quick Utility Triggers */}
      <div className="relative z-20 flex items-center justify-between px-3 sm:px-5 my-auto pointer-events-none">
        {/* Left Vertical Octagonal Buttons (Settings, Commands/History, Power/Hands-Free) */}
        <div className="flex flex-col gap-3 pointer-events-auto">
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Alya settings"
            className="hud-octagon group flex items-center justify-center w-12 h-12 bg-[#07183a]/85 border border-sky-400/65 text-sky-200 hover:text-white hover:bg-sky-900/70 hover:border-cyan-300 shadow-[0_0_18px_rgba(14,165,233,0.35)] backdrop-blur-md transition-all active:scale-95 cursor-pointer"
          >
            <Settings className="w-5 h-5 group-hover:rotate-45 transition-transform duration-300" />
          </button>

          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="Commands, history, and Android APK guide"
            className="hud-octagon group flex items-center justify-center w-12 h-12 bg-[#07183a]/85 border border-sky-400/65 text-sky-200 hover:text-white hover:bg-sky-900/70 hover:border-cyan-300 shadow-[0_0_18px_rgba(14,165,233,0.35)] backdrop-blur-md transition-all active:scale-95 cursor-pointer"
          >
            <HelpCircle className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onToggleHandsFree}
            aria-label={handsFreeActive ? 'Turn off hands-free mode' : 'Turn on hands-free mode'}
            title={handsFreeActive ? 'Hands-Free Mode: ON' : 'Hands-Free Mode: OFF'}
            className={`hud-octagon flex items-center justify-center w-12 h-12 border backdrop-blur-md transition-all active:scale-95 cursor-pointer ${
              handsFreeActive
                ? 'bg-cyan-500/25 border-cyan-300 text-cyan-200 shadow-[0_0_24px_rgba(34,211,238,0.65)]'
                : 'bg-[#07183a]/85 border-sky-400/65 text-sky-200 hover:text-white hover:bg-sky-900/70'
            }`}
          >
            <Power className="w-5 h-5" />
          </button>
        </div>

        {/* Right Side Minimalist Optional Controls (Keyboard toggle + active hardware toggles) */}
        <div className="flex flex-col gap-3 pointer-events-auto">
          <button
            type="button"
            onClick={onToggleTypeBox}
            aria-label={showTypeBox ? 'Hide text input' : 'Type a message instead of speaking'}
            title="Optional text input"
            className={`hud-octagon flex items-center justify-center w-11 h-11 border backdrop-blur-md transition-all active:scale-95 cursor-pointer ${
              showTypeBox
                ? 'bg-sky-500/25 border-cyan-300 text-white shadow-[0_0_18px_rgba(56,189,248,0.5)]'
                : 'bg-[#07183a]/75 border-sky-400/45 text-sky-200/90 hover:text-white hover:border-sky-300'
            }`}
          >
            <Keyboard className="w-4 h-4" />
          </button>

          {flashlightOn && (
            <button
              type="button"
              onClick={onToggleFlashlightQuick}
              aria-label="Turn off flashlight"
              title="Flashlight ON (Tap to turn off)"
              className="hud-octagon flex items-center justify-center w-11 h-11 bg-amber-400/25 border border-amber-300 text-amber-200 shadow-[0_0_18px_rgba(251,191,36,0.55)] backdrop-blur-md cursor-pointer"
            >
              <Flashlight className="w-4 h-4" />
            </button>
          )}

          {musicPlaying && (
            <button
              type="button"
              onClick={onToggleMusicQuick}
              aria-label="Pause ambient music"
              title="Music Playing (Tap to pause)"
              className="hud-octagon flex items-center justify-center w-11 h-11 bg-sky-500/25 border border-cyan-300 text-cyan-200 shadow-[0_0_18px_rgba(56,189,248,0.55)] backdrop-blur-md cursor-pointer"
            >
              <Music className="w-4 h-4 animate-pulse" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
