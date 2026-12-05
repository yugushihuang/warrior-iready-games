import { Download, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-300/60 bg-amber-500/20 px-3 py-1 text-xs font-extrabold text-amber-100 transition-colors hover:bg-amber-500/30"
      >
        <Download className="h-3.5 w-3.5 text-amber-300" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-300/60 bg-amber-500/20 px-3 py-1 text-xs font-extrabold text-amber-100 transition-colors hover:bg-amber-500/30"
        >
          <Share className="h-3.5 w-3.5 text-amber-300" />
          Add App Icon
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl border-2 border-amber-300/70 bg-slate-900 p-5 text-left shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/apple-touch-icon.png"
                    alt="Warrior Quest app icon"
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 rounded-2xl border border-amber-300/50 object-cover shadow-md"
                  />
                  <div>
                    <h3
                      id="ios-install-title"
                      className="font-display m-0 text-base font-black text-amber-300"
                    >
                      Add to Home Screen
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Install WarriorQuest on iPhone or iPad
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/15 bg-slate-800 text-slate-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-2 text-sm text-slate-200">
                <li>
                  1. Tap the <strong className="text-white">Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  2. Scroll down and tap{' '}
                  <strong className="text-amber-300">Add to Home Screen</strong>.
                </li>
                <li>
                  3. Tap <strong className="text-white">Add</strong> to place the Warrior Quest icon on your home screen.
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[42px] w-full cursor-pointer rounded-xl border border-amber-200/70 bg-amber-400 px-4 py-2 text-sm font-black text-slate-950 transition-colors hover:bg-amber-300"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
