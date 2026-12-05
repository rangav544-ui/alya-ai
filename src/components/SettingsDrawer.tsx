import React from 'react';
import { X, Volume2, Trash2, Sparkles } from 'lucide-react';
import type { AlyaSettings, LanguageMode, PersonalityMode, VoiceEngine } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsDrawerProps {
  open: boolean;
  settings: AlyaSettings;
  memories: string[];
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AlyaSettings>) => void;
  onTestVoice: () => void;
  onClearMemories: () => void;
  onRemoveMemory: (index: number) => void;
  onOpenApkGuide: () => void;
}

const LANGUAGE_OPTIONS: { value: LanguageMode; label: string }[] = [
  { value: 'auto', label: 'Auto (Hindi / Hinglish / Eng)' },
  { value: 'hinglish', label: 'Hinglish' },
  { value: 'hindi', label: 'Hindi' },
  { value: 'english', label: 'English' },
];

const PERSONALITY_OPTIONS: { value: PersonalityMode; label: string; hint: string }[] = [
  { value: 'romantic', label: 'Romantic & Teasing', hint: 'Affectionate, playful, slightly proud' },
  { value: 'playful', label: 'Playful Companion', hint: 'Witty, lively, warm teasing' },
  { value: 'balanced', label: 'Balanced & Caring', hint: 'Calm, supportive, intelligent' },
  { value: 'study', label: 'Study & Planning', hint: 'Clear explanations & gentle focus' },
];

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  settings,
  memories,
  onClose,
  onUpdateSettings,
  onTestVoice,
  onClearMemories,
  onRemoveMemory,
  onOpenApkGuide,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-sky-400/35 bg-[#051029] text-slate-100 shadow-[0_0_50px_rgba(14,165,233,0.25)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag affordance on mobile */}
        <div className="sm:hidden w-10 h-1.5 bg-sky-400/30 rounded-full mx-auto mt-3" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-sky-400/20">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Alya Settings</h2>
            <p className="text-xs text-sky-300/75">Voice, personality, memory & Android install</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-sky-200 hover:bg-sky-900/40 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-5 py-4 space-y-6">
          {/* Your Name */}
          <div>
            <label htmlFor="alya-user-name" className="block text-sm font-medium text-sky-100 mb-1.5">
              What should Alya call you?
            </label>
            <input
              id="alya-user-name"
              type="text"
              value={settings.userName}
              onChange={(e) => onUpdateSettings({ userName: e.target.value })}
              placeholder="Vikrant"
              className="w-full rounded-xl border border-sky-400/30 bg-[#07183a] px-3.5 py-2.5 text-sm text-white placeholder-sky-300/40 focus:outline-none focus:border-cyan-300"
            />
          </div>

          {/* Language Preference */}
          <div>
            <p className="text-sm font-medium text-sky-100 mb-2">Language Preference</p>
            <div className="grid grid-cols-2 gap-2">
              {LANGUAGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ languageMode: opt.value })}
                  className={`px-3 py-2.5 rounded-xl text-xs font-medium text-left border transition-colors cursor-pointer ${
                    settings.languageMode === opt.value
                      ? 'bg-sky-500/25 border-cyan-300 text-white'
                      : 'bg-[#07183a]/70 border-sky-400/20 text-sky-200/80 hover:border-sky-400/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Personality Mode */}
          <div>
            <p className="text-sm font-medium text-sky-100 mb-2">Personality</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PERSONALITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ personality: opt.value })}
                  className={`px-3.5 py-2.5 rounded-xl text-left border transition-colors cursor-pointer ${
                    settings.personality === opt.value
                      ? 'bg-sky-500/25 border-cyan-300 text-white'
                      : 'bg-[#07183a]/70 border-sky-400/20 text-sky-200/80 hover:border-sky-400/50'
                  }`}
                >
                  <div className="text-xs font-semibold">{opt.label}</div>
                  <div className="text-[11px] text-sky-300/70 mt-0.5">{opt.hint}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Voice Settings */}
          <div className="space-y-3 pt-1 border-t border-sky-400/15">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-sky-100">Female Voice Engine</p>
              <button
                type="button"
                onClick={onTestVoice}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 text-xs font-medium text-sky-200 hover:bg-sky-500/30 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Test Voice</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ voiceEngine: 'gemini' as VoiceEngine })}
                className={`px-3 py-2.5 rounded-xl text-xs font-medium border text-left cursor-pointer ${
                  settings.voiceEngine === 'gemini'
                    ? 'bg-sky-500/25 border-cyan-300 text-white'
                    : 'bg-[#07183a]/70 border-sky-400/20 text-sky-200/80'
                }`}
              >
                <div>Gemini Natural AI</div>
                <div className="text-[11px] text-sky-300/70">Warm, lifelike audio</div>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ voiceEngine: 'browser' as VoiceEngine })}
                className={`px-3 py-2.5 rounded-xl text-xs font-medium border text-left cursor-pointer ${
                  settings.voiceEngine === 'browser'
                    ? 'bg-sky-500/25 border-cyan-300 text-white'
                    : 'bg-[#07183a]/70 border-sky-400/20 text-sky-200/80'
                }`}
              >
                <div>Instant Phone Voice</div>
                <div className="text-[11px] text-sky-300/70">Zero-delay fallback</div>
              </button>
            </div>

            {settings.voiceEngine === 'gemini' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ geminiVoice: 'Kore' })}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                    settings.geminiVoice === 'Kore'
                      ? 'bg-cyan-500/20 border-cyan-300 text-white'
                      : 'bg-[#07183a]/60 border-sky-400/20 text-sky-200/75'
                  }`}
                >
                  Kore (Warm & Expressive)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ geminiVoice: 'Zephyr' })}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium border cursor-pointer ${
                    settings.geminiVoice === 'Zephyr'
                      ? 'bg-cyan-500/20 border-cyan-300 text-white'
                      : 'bg-[#07183a]/60 border-sky-400/20 text-sky-200/75'
                  }`}
                >
                  Zephyr (Soft & Bright)
                </button>
              </div>
            )}
          </div>

          {/* Hands-Free, Auto-Speak & Wake Word Toggles */}
          <div className="space-y-3 pt-2 border-t border-sky-400/15">
            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-sky-100">Auto-Speak Replies</div>
                <div className="text-xs text-sky-300/70">Alya speaks every answer out loud</div>
              </div>
              <input
                type="checkbox"
                checked={settings.autoSpeak}
                onChange={(e) => onUpdateSettings({ autoSpeak: e.target.checked })}
                className="w-5 h-5 accent-sky-400 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-sky-100">Continuous Conversation</div>
                <div className="text-xs text-sky-300/70">
                  Automatically listen again after Alya finishes speaking
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.handsFreeMode}
                onChange={(e) => onUpdateSettings({ handsFreeMode: e.target.checked })}
                className="w-5 h-5 accent-sky-400 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-sky-100">Wake Word Detection</div>
                <div className="text-xs text-sky-300/70">
                  Say &ldquo;{settings.wakeWord}&rdquo; while app is open in Hands-Free mode
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.wakeWordEnabled}
                onChange={(e) => onUpdateSettings({ wakeWordEnabled: e.target.checked })}
                className="w-5 h-5 accent-sky-400 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-sky-100">Personal Memory</div>
                <div className="text-xs text-sky-300/70">
                  Remember your preferences and personal details
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.memoryEnabled}
                onChange={(e) => onUpdateSettings({ memoryEnabled: e.target.checked })}
                className="w-5 h-5 accent-sky-400 cursor-pointer"
              />
            </label>
          </div>

          {/* Saved Memories preview */}
          {memories.length > 0 && (
            <div className="pt-2 border-t border-sky-400/15">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-sky-200">
                  Remembered Facts ({memories.length})
                </span>
                <button
                  type="button"
                  onClick={onClearMemories}
                  className="flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {memories.map((mem, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-lg bg-[#07183a]/70 px-3 py-1.5 text-xs text-sky-100"
                  >
                    <span className="truncate">{mem}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveMemory(idx)}
                      aria-label="Delete memory"
                      className="text-sky-300/60 hover:text-rose-300 shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Install & Android APK */}
          <div className="pt-3 border-t border-sky-400/15 space-y-3">
            <p className="text-sm font-medium text-sky-100">Install on Your Phone</p>
            <PWAInstallButton />
            <div>
              <label htmlFor="alya-server-url" className="block text-xs text-sky-200/80 mb-1">
                Backend Server URL (optional, for standalone APK)
              </label>
              <input
                id="alya-server-url"
                type="url"
                value={settings.serverUrl || ''}
                onChange={(e) => onUpdateSettings({ serverUrl: e.target.value })}
                placeholder="https://your-deployed-alya-url.run.app"
                className="w-full rounded-xl border border-sky-400/25 bg-[#07183a] px-3 py-2 text-xs text-white placeholder-sky-300/35 focus:outline-none focus:border-cyan-300"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenApkGuide();
              }}
              className="flex items-center justify-center gap-2 w-full rounded-xl border border-sky-400/35 bg-[#07183a] px-4 py-2.5 text-xs font-medium text-sky-200 hover:bg-sky-900/40 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-cyan-300" />
              <span>How to build Android APK using your GitHub</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
