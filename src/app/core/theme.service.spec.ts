import { TestBed } from '@angular/core/testing';

import { memoryStorage } from './memory-storage.testing';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  let systemDark = false;
  let listeners: (() => void)[] = [];

  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
    systemDark = false;
    listeners = [];
    vi.stubGlobal('matchMedia', () => ({
      get matches() { return systemDark; },
      addEventListener: (_event: string, listener: () => void) => listeners.push(listener)
    }));
    TestBed.resetTestingModule();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('sem localStorage (navegação privada restrita), funciona com o padrão', () => {
    vi.stubGlobal('localStorage', undefined);
    const theme = TestBed.inject(ThemeService);
    expect(() => theme.setMode('dark')).not.toThrow();
    expect(root().getAttribute('data-bs-theme')).toBe('dark');
  });

  const root = () => document.documentElement;

  it('sem escolha salva, segue o dispositivo com a paleta padrão', () => {
    systemDark = true;
    TestBed.inject(ThemeService);
    expect(root().getAttribute('data-bs-theme')).toBe('dark');
    expect(root().getAttribute('data-mb-accent')).toBe('indigo');
  });

  it('"Conforme o dispositivo" acompanha a troca do sistema sem recarregar', () => {
    TestBed.inject(ThemeService);
    expect(root().getAttribute('data-bs-theme')).toBe('light');
    systemDark = true;
    listeners.forEach(listener => listener());
    expect(root().getAttribute('data-bs-theme')).toBe('dark');
  });

  it('modo escolhido vence o sistema e fica salvo no navegador', () => {
    const theme = TestBed.inject(ThemeService);
    theme.setMode('dark');
    theme.setAccent('contrast');
    expect(root().getAttribute('data-bs-theme')).toBe('dark');
    expect(root().getAttribute('data-mb-accent')).toBe('contrast');
    expect(localStorage.getItem('mb-theme-mode')).toBe('dark');
    expect(localStorage.getItem('mb-theme-accent')).toBe('contrast');
    systemDark = false;
    listeners.forEach(listener => listener());
    expect(root().getAttribute('data-bs-theme')).toBe('dark');
  });

  it('valor salvo desconhecido é ignorado', () => {
    localStorage.setItem('mb-theme-mode', 'roxo');
    localStorage.setItem('mb-theme-accent', '"><script>');
    const theme = TestBed.inject(ThemeService);
    expect(theme.mode()).toBe('system');
    expect(root().getAttribute('data-mb-accent')).toBe('indigo');
  });
});
