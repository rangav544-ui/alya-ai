import React, { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="flex items-center gap-2 text-xs text-emerald-300 font-medium">
        <Smartphone className="w-4 h-4 shrink-0" />
        <span>Installed as standalone app</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-3 py-2 text-xs' : 'w-full px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install ALYA App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center justify-center gap-2 w-full rounded-xl border border-sky-400/50 bg-sky-950/50 px-4 py-2.5 text-sm font-medium text-sky-100 hover:bg-sky-900/50 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>Install on iPhone / iPad</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl border border-sky-400/40 bg-[#06122e] p-5 shadow-2xl">
              <h3 className="font-display text-lg font-semibold text-white">
                Add ALYA AI to Home Screen
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-sky-100/90 list-decimal list-inside">
                <li>Tap the Share icon in Safari at the bottom of your screen.</li>
                <li>Scroll down and tap Add to Home Screen.</li>
                <li>Tap Add in the top-right corner to launch ALYA fullscreen.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400 transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <p className="text-xs text-sky-200/75 leading-relaxed">
      On Android Chrome, tap the browser menu (three dots) and choose{' '}
      <span className="text-sky-200 font-medium">Install app</span> or{' '}
      <span className="text-sky-200 font-medium">Add to Home screen</span> for fullscreen voice mode.
    </p>
  );
};
