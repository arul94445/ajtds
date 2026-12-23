import { useEffect } from 'react';
import {
  Accessibility,
  ChevronDown,
  Contrast,
  EyeOff,
  Link2,
  Minus,
  Moon,
  MousePointer2,
  Plus,
  RotateCcw,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { DEFAULT_A11Y_SETTINGS, speakText, stopSpeaking } from '../services/accessibility';
import type { AccessibilitySettings } from '../types';

interface AccessibilityDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: AccessibilitySettings;
  onChange: (next: AccessibilitySettings) => void;
}

export function AccessibilityDrawer({
  open,
  onOpenChange,
  settings,
  onChange,
}: AccessibilityDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  const update = <K extends keyof AccessibilitySettings>(key: K, value: AccessibilitySettings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  const handleToggleTts = () => {
    const nextEnabled = !settings.ttsEnabled;
    update('ttsEnabled', nextEnabled);
    if (nextEnabled) {
      const heading = document.querySelector('h1, h2')?.textContent || 'TDS Portal';
      speakText(`Text to speech enabled. Viewing ${heading}.`);
    } else {
      stopSpeaking();
    }
  };

  const handleReset = () => {
    stopSpeaking();
    onChange({ ...DEFAULT_A11Y_SETTINGS });
  };

  const adjustFont = (delta: number) => {
    const next = Math.min(1.35, Math.max(0.85, Number((settings.fontScale + delta).toFixed(2))));
    update('fontScale', next);
  };

  const adjustSpacing = () => {
    const options = [0, 0.04, 0.08, 0.12];
    const idx = options.indexOf(settings.letterSpacing);
    update('letterSpacing', options[(idx + 1) % options.length]);
  };

  const adjustLineHeight = () => {
    const options = [1.5, 1.7, 1.9];
    const idx = options.indexOf(settings.lineHeight);
    update('lineHeight', options[(idx + 1) % options.length]);
  };

  return (
    <>
      {/* Floating bottom-right circular navy button with amber border */}
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        aria-label="Open accessibility settings"
        aria-expanded={open}
        className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 w-12 h-12 sm:w-13 sm:h-13 rounded-full bg-[#0f2a52] hover:bg-[#153668] text-white border-2 border-[#f59e0b] shadow-lg flex items-center justify-center transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
      >
        <Accessibility className="w-6 h-6 text-amber-300" />
      </button>

      {/* Backdrop & Slide-Over Drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Accessibility settings">
          <div
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-[1px]"
            onClick={() => onOpenChange(false)}
            aria-hidden="true"
          />
          <aside className="relative w-full max-w-[95vw] sm:max-w-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 h-[100dvh] shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 bg-[#0f2a52] dark:bg-[#08172e] text-white border-b border-amber-500/40">
              <div className="flex items-center gap-2.5">
                <Accessibility className="w-5 h-5 text-amber-400" />
                <h2 className="text-base font-bold">Accessibility</h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close accessibility drawer"
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/15 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto tds-scroll p-5 space-y-5">
              {/* Text Size */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span>Text Size</span>
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {Math.round(settings.fontScale * 100)}%
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => adjustFont(-0.1)}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-medium transition-colors"
                  >
                    <Minus className="w-4 h-4" />
                    Smaller Text
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustFont(0.1)}
                    className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-medium transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Bigger Text
                  </button>
                </div>
              </div>

              {/* Quick Toggle Grid */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={adjustSpacing}
                  aria-pressed={settings.letterSpacing > 0}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    settings.letterSpacing > 0
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <span className="block text-sm font-semibold">Text Spacing</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {settings.letterSpacing === 0 ? 'Normal' : `+${settings.letterSpacing}em`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={adjustLineHeight}
                  aria-pressed={settings.lineHeight > 1.5}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    settings.lineHeight > 1.5
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <span className="block text-sm font-semibold">Line Height</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {settings.lineHeight}×
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => update('darkMode', !settings.darkMode)}
                  aria-pressed={settings.darkMode}
                  className={`p-3 rounded-xl border text-left transition-colors flex flex-col gap-1 ${
                    settings.darkMode
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                  }`}
                >
                  {settings.darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-[#0f2a52] dark:text-slate-300" />}
                  <span className="text-sm font-semibold">
                    {settings.darkMode ? 'Dark Mode' : 'Light Mode'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => update('invertColors', !settings.invertColors)}
                  aria-pressed={settings.invertColors}
                  className={`p-3 rounded-xl border text-left transition-colors flex flex-col gap-1 ${
                    settings.invertColors
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <Contrast className="w-4 h-4" />
                  <span className="text-sm font-semibold">Invert Colors</span>
                </button>

                <button
                  type="button"
                  onClick={() => update('highlightLinks', !settings.highlightLinks)}
                  aria-pressed={settings.highlightLinks}
                  className={`p-3 rounded-xl border text-left transition-colors flex flex-col gap-1 ${
                    settings.highlightLinks
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <Link2 className="w-4 h-4" />
                  <span className="text-sm font-semibold">Highlight Links</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleTts}
                  aria-pressed={settings.ttsEnabled}
                  className={`p-3 rounded-xl border text-left transition-colors flex flex-col gap-1 ${
                    settings.ttsEnabled
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <Volume2 className="w-4 h-4" />
                  <span className="text-sm font-semibold">Text-to-Speech</span>
                </button>

                <button
                  type="button"
                  onClick={() => update('largeCursor', !settings.largeCursor)}
                  aria-pressed={settings.largeCursor}
                  className={`p-3 rounded-xl border text-left transition-colors flex flex-col gap-1 ${
                    settings.largeCursor
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <MousePointer2 className="w-4 h-4" />
                  <span className="text-sm font-semibold">Large Cursor</span>
                </button>

                <button
                  type="button"
                  onClick={() => update('dimGraphics', !settings.dimGraphics)}
                  aria-pressed={settings.dimGraphics}
                  className={`p-3 rounded-xl border text-left transition-colors flex flex-col gap-1 ${
                    settings.dimGraphics
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/60'
                  }`}
                >
                  <EyeOff className="w-4 h-4" />
                  <span className="text-sm font-semibold">Dim Graphics</span>
                </button>
              </div>

              {/* Color Saturation Selector */}
              <div className="space-y-2">
                <label htmlFor="a11y-saturation" className="block text-sm font-semibold">
                  Color Saturation
                </label>
                <div className="relative">
                  <select
                    id="a11y-saturation"
                    value={settings.saturation}
                    onChange={(e) =>
                      update('saturation', e.target.value as AccessibilitySettings['saturation'])
                    }
                    className="w-full min-h-[44px] appearance-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 pl-3 pr-10 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="normal">Normal Color</option>
                    <option value="low">Low Saturation</option>
                    <option value="grayscale">Grayscale</option>
                    <option value="high">High Saturation</option>
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="w-4 h-4 text-slate-500 dark:text-slate-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                  />
                </div>
              </div>

              {settings.ttsEnabled && (
                <button
                  type="button"
                  onClick={() => {
                    const text = document.querySelector('main')?.textContent?.slice(0, 450) || '';
                    if (text) speakText(text);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#0f2a52] hover:bg-[#153668] text-white text-sm font-semibold transition-colors"
                >
                  Read Current Page Aloud
                </button>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
              <button
                type="button"
                onClick={handleReset}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Reset All Settings
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
