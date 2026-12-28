import type { Font } from '@kontique/shared';

const STORAGE_KEY = 'kq.font';

export function getStoredFont(): Font {
  return localStorage.getItem(STORAGE_KEY) === 'system' ? 'system' : 'brand';
}

/** 'brand' = Kontique's own typeface, 'system' = the device's native UI font. */
export function applyFont(font: Font) {
  document.documentElement.dataset.font = font;
}

export function setFont(font: Font) {
  localStorage.setItem(STORAGE_KEY, font);
  applyFont(font);
}

export function initFont() {
  applyFont(getStoredFont());
}
