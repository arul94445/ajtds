import type { AccessibilitySettings } from '../types';

const STORAGE_KEY = 'tds_portal_a11y_v1';

export const DEFAULT_A11Y_SETTINGS: AccessibilitySettings = {
  fontScale: 1,
  letterSpacing: 0,
  lineHeight: 1.5,
  darkMode: false,
  invertColors: false,
  highlightLinks: false,
  ttsEnabled: false,
  largeCursor: false,
  dimGraphics: false,
  saturation: 'normal',
};

export function loadAccessibilitySettings(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_A11Y_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>;
    return { ...DEFAULT_A11Y_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_A11Y_SETTINGS };
  }
}

export function saveAccessibilitySettings(settings: AccessibilitySettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage error
  }
}

export function applyAccessibilitySettings(settings: AccessibilitySettings): void {
  const root = document.documentElement;
  root.style.setProperty('--a11y-font-scale', String(settings.fontScale));
  root.style.setProperty('--a11y-letter-spacing', `${settings.letterSpacing}em`);
  root.style.setProperty('--a11y-line-height', String(settings.lineHeight));
  root.style.setProperty('--a11y-invert', settings.invertColors ? '1' : '0');

  const saturationMap: Record<AccessibilitySettings['saturation'], string> = {
    normal: '1',
    low: '0.5',
    grayscale: '0',
    high: '1.6',
  };
  root.style.setProperty('--a11y-saturation', saturationMap[settings.saturation]);
  root.classList.toggle(
    'a11y-filtered',
    settings.invertColors || settings.saturation !== 'normal'
  );

  root.classList.toggle('dark', settings.darkMode);
  root.classList.toggle('a11y-highlight-links', settings.highlightLinks);
  root.classList.toggle('a11y-large-cursor', settings.largeCursor);
  root.classList.toggle('a11y-dim-graphics', settings.dimGraphics);
}

export function speakText(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    utterance.rate = 0.96;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore TTS failures
  }
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }
}
