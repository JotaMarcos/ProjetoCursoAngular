import { Injectable, signal } from '@angular/core';

// Aparência (ADR 0027). As mesmas chaves e valores são lidos por src/assets/theme-init.js,
// que aplica o tema antes do primeiro desenho; este serviço mantém o estado depois disso.

export type ThemeMode = 'system' | 'light' | 'dark';
export type ThemeAccent = 'indigo' | 'teal' | 'amber' | 'contrast';

export const THEME_MODES: { value: ThemeMode; label: string }[] = [
  { value: 'system', label: 'Conforme o dispositivo' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' }
];

export const THEME_ACCENTS: { value: ThemeAccent; label: string }[] = [
  { value: 'indigo', label: 'Índigo (padrão)' },
  { value: 'teal', label: 'Verde-azulado' },
  { value: 'amber', label: 'Âmbar' },
  { value: 'contrast', label: 'Alto contraste' }
];

const MODE_KEY = 'mb-theme-mode';
const ACCENT_KEY = 'mb-theme-accent';

const isMode = (value: string | null): value is ThemeMode => THEME_MODES.some(mode => mode.value === value);
const isAccent = (value: string | null): value is ThemeAccent => THEME_ACCENTS.some(accent => accent.value === value);

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly mode = signal<ThemeMode>('system');
  readonly accent = signal<ThemeAccent>('indigo');
  private readonly systemDark = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  constructor() {
    const savedMode = read(MODE_KEY);
    const savedAccent = read(ACCENT_KEY);
    this.mode.set(isMode(savedMode) ? savedMode : 'system');
    this.accent.set(isAccent(savedAccent) ? savedAccent : 'indigo');
    // "Conforme o dispositivo" acompanha a troca do sistema sem recarregar a página.
    this.systemDark?.addEventListener('change', () => this.apply());
    this.apply();
  }

  setMode(mode: ThemeMode): void {
    this.mode.set(mode);
    write(MODE_KEY, mode);
    this.apply();
  }

  setAccent(accent: ThemeAccent): void {
    this.accent.set(accent);
    write(ACCENT_KEY, accent);
    this.apply();
  }

  /** Modo efetivo agora: o do dispositivo resolvido para claro ou escuro. */
  effectiveMode(): 'light' | 'dark' {
    const mode = this.mode();
    if (mode !== 'system') {
      return mode;
    }
    return this.systemDark?.matches ? 'dark' : 'light';
  }

  private apply(): void {
    const root = document.documentElement;
    root.setAttribute('data-bs-theme', this.effectiveMode());
    root.setAttribute('data-mb-accent', this.accent());
  }
}

// Sem localStorage (navegação privada restrita), a escolha vale só até fechar a página.
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Mantém a escolha em memória.
  }
}
