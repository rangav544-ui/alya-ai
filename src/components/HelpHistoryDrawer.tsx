import React, { useState } from 'react';
import {
  X,
  MessageSquare,
  Smartphone,
  Terminal,
  Volume2,
  Trash2,
  CheckCircle2,
  ShieldAlert,
  Download,
} from 'lucide-react';
import type { ChatMessage } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface HelpHistoryDrawerProps {
  open: boolean;
  initialTab?: 'commands' | 'history' | 'apk';
  messages: ChatMessage[];
  memories: string[];
  onClose: () => void;
  onRunSampleCommand: (text: string) => void;
  onReplayMessage: (text: string) => void;
  onClearHistory: () => void;
}

const SAMPLE_COMMANDS = [
  { label: 'Romantic Hinglish chat', text: 'Alya, aaj ka din thoda tiring tha, kuch sweet bolo na' },
  { label: 'Turn on flashlight', text: 'Turn on flashlight' },
  { label: 'Open WhatsApp', text: 'Open WhatsApp' },
  { label: 'Open YouTube', text: 'YouTube kholo' },
  { label: 'Call with confirmation', text: 'Call 9876543210' },
  { label: 'Prepare SMS', text: 'Send SMS to 9876543210 saying Main 10 minute mein pahunch raha hoon' },
  { label: 'Play relaxing music', text: 'Play relaxing music' },
  { label: 'Set 1-min timer', text: 'Set a timer for 1 minute' },
  { label: 'Explain simply', text: 'Black hole kya hota hai? Hinglish mein simple samjhao' },
];

export const HelpHistoryDrawer: React.FC<HelpHistoryDrawerProps> = ({
  open,
  initialTab = 'commands',
  messages,
  memories,
  onClose,
  onRunSampleCommand,
  onReplayMessage,
  onClearHistory,
}) => {
  const [tab, setTab] = useState<'commands' | 'history' | 'apk'>(initialTab);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipError, setZipError] = useState<string | null>(null);

  const handleDownloadZip = async () => {
    setDownloadingZip(true);
    setZipError(null);
    try {
      const res = await fetch('/api/export-project.zip', { credentials: 'include' });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/zip')) {
        throw new Error('Could not fetch ZIP. Try opening ALYA in Chrome first.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'alya-ai-project.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err: unknown) {
      setZipError(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloadingZip(false);
    }
  };

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[88vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-sky-400/35 bg-[#051029] text-slate-100 shadow-[0_0_50px_rgba(14,165,233,0.25)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1.5 bg-sky-400/30 rounded-full mx-auto mt-3" />

        {/* Header + Tabs */}
        <div className="px-5 pt-4 pb-3 border-b border-sky-400/20 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-white">
              Alya Command Center
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-sky-200 hover:bg-sky-900/40 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#07183a]">
            <button
              type="button"
              onClick={() => setTab('commands')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tab === 'commands'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-sky-200 hover:text-white'
              }`}
            >
              <Terminal className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Commands</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('history')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tab === 'history'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-sky-200 hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">History ({messages.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('apk')}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                tab === 'apk'
                  ? 'bg-sky-500 text-slate-950 font-semibold'
                  : 'text-sky-200 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Android APK</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-5 py-4 space-y-5">
          {tab === 'commands' && (
            <>
              <div>
                <p className="text-xs text-sky-300/80 mb-3">
                  Tap any example below to test Alya immediately, or tap the glowing orb and speak in Hindi, Hinglish, or English:
                </p>
                <div className="space-y-2">
                  {SAMPLE_COMMANDS.map((cmd) => (
                    <button
                      key={cmd.text}
                      type="button"
                      onClick={() => {
                        onClose();
                        onRunSampleCommand(cmd.text);
                      }}
                      className="w-full flex items-center justify-between gap-3 rounded-xl border border-sky-400/20 bg-[#07183a]/75 px-3.5 py-3 text-left hover:border-cyan-300/60 hover:bg-sky-900/40 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-sky-300">{cmd.label}</div>
                        <div className="text-sm text-white truncate">&ldquo;{cmd.text}&rdquo;</div>
                      </div>
                      <span className="text-xs font-medium text-cyan-300 shrink-0">Try</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-sky-400/20 bg-[#07183a]/50 p-4 space-y-2.5">
                <h3 className="text-xs font-semibold text-sky-200">
                  Browser / PWA vs Native Android APK Permissions
                </h3>
                <div className="space-y-2 text-xs text-sky-100/85">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>
                      <strong>Works right now on your phone:</strong> Gemini AI brain, Hinglish/Hindi/English voice, female TTS, flashlight torch (Android Chrome) + screen-torch fallback, confirmed Call &amp; SMS launcher, WhatsApp/YouTube/Maps/Spotify deep links, music &amp; timers.
                    </span>
                  </div>
                  <div className="flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      <strong>Requires compiled Android APK:</strong> Background foreground service notification, always-on screen-off wake word, launching arbitrary installed apps without links, and direct silent system settings toggles (`RECORD_AUDIO`, `CAMERA`, `CALL_PHONE`, `FOREGROUND_SERVICE`).
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'history' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-sky-300/80">
                  {memories.length} saved memories active
                </span>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearHistory}
                    className="flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Chat</span>
                  </button>
                )}
              </div>

              {messages.length === 0 ? (
                <div className="py-10 text-center text-sm text-sky-300/70">
                  No conversations yet. Tap the glowing orb and say hi to Alya!
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-2xl px-4 py-3 text-sm ${
                        msg.role === 'user'
                          ? 'bg-sky-500/15 border border-sky-400/25 ml-6 text-sky-50'
                          : 'bg-[#07183a]/90 border border-cyan-400/30 mr-6 text-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1 text-[11px] text-sky-300/75">
                        <span>
                          {msg.role === 'user' ? 'You' : 'Alya'}
                          {msg.emotion ? ` · ${msg.emotion}` : ''}
                        </span>
                        {msg.role === 'alya' && (
                          <button
                            type="button"
                            onClick={() => onReplayMessage(msg.text)}
                            aria-label="Speak this reply"
                            className="flex items-center gap-1 text-cyan-300 hover:text-white cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Speak</span>
                          </button>
                        )}
                      </div>
                      <p className="leading-relaxed">{msg.text}</p>
                      {msg.actionSummary && (
                        <p className="mt-1.5 text-xs text-cyan-300/90">{msg.actionSummary}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'apk' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-cyan-400/30 bg-sky-950/40 p-4 space-y-2.5">
                <h3 className="font-display text-base font-semibold text-white">
                  Option 1: Install Instantly on Your Phone (10 Seconds)
                </h3>
                <p className="text-xs text-sky-100/85 leading-relaxed">
                  ALYA AI is already configured as a fullscreen Android web app (PWA). No laptop or coding needed:
                </p>
                <PWAInstallButton />
              </div>

              <div className="rounded-2xl border border-sky-400/25 bg-[#07183a]/70 p-4 space-y-3">
                <h3 className="font-display text-base font-semibold text-white">
                  Option 2: Real Android APK via Your GitHub Account
                </h3>
                <p className="text-xs text-sky-100/85 leading-relaxed">
                  Maine is project mein <span className="font-mono text-cyan-300">capacitor.config.json</span> aur automatic GitHub APK builder (<span className="font-mono text-cyan-300">.github/workflows/build-android-apk.yml</span>) pehle se add kar diya hai!
                </p>
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={downloadingZip}
                  className="flex items-center justify-center gap-2 w-full rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-slate-950 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{downloadingZip ? 'Preparing ZIP...' : 'Download ALYA Project (.zip)'}</span>
                </button>
                {zipError && (
                  <p className="text-xs text-rose-300">{zipError}</p>
                )}
                <ol className="space-y-2 text-xs text-sky-100/90 list-decimal list-inside leading-relaxed">
                  <li>
                    <strong>Step 1:</strong> Tap the button above to download <span className="font-mono text-cyan-300">alya-ai-project.zip</span>, extract it in your phone&apos;s Files app, and upload the files to a new repository on your GitHub account.
                  </li>
                  <li>
                    <strong>Step 2:</strong> Open your GitHub repository on your phone browser and tap the <strong>Actions</strong> tab.
                  </li>
                  <li>
                    <strong>Step 3:</strong> Tap <strong>Build ALYA AI Android APK</strong> &rarr; <strong>Run workflow</strong>.
                  </li>
                  <li>
                    <strong>Step 4:</strong> Wait ~2 minutes, then download <strong>alya-ai-android-apk</strong> (<span className="font-mono text-cyan-300">app-debug.apk</span>) and install it on your Android phone!
                  </li>
                </ol>
                <p className="text-[11px] text-amber-200/85 leading-relaxed">
                  Tip: Jab APK build karein, apna backend server URL (is app ka Deployed URL) set rakhein taaki Gemini API key server par safe rahe.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
