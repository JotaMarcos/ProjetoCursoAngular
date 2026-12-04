import { TestBed } from '@angular/core/testing';

import { CoreModule } from '../../core.module';
import { memoryStorage } from '../../memory-storage.testing';
import { AppearanceMenuComponent } from './appearance-menu.component';

describe('AppearanceMenuComponent', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
    TestBed.configureTestingModule({ imports: [CoreModule] });
  });

  afterEach(() => vi.unstubAllGlobals());

  const setup = () => {
    const fixture = TestBed.createComponent(AppearanceMenuComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const toggle = root.querySelector<HTMLButtonElement>('.mb-appearance-toggle')!;
    return { fixture, root, toggle };
  };

  it('botão com estado aberto/fechado; o painel tem grupos com legenda', () => {
    const { fixture, root, toggle } = setup();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector('#painel-aparencia')).toBeNull();
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(Array.from(root.querySelectorAll('legend')).map(legend => legend.textContent!.trim())).toEqual(['Modo de cor', 'Cor de destaque']);
    expect(root.querySelectorAll('input[name="theme-mode"]')).toHaveLength(3);
    expect(root.querySelectorAll('input[name="theme-accent"]')).toHaveLength(4);
    expect(root.querySelector<HTMLInputElement>('#modo-system')!.checked).toBe(true);
  });

  it('escolher aplica na hora e anuncia ao leitor de tela', () => {
    const { fixture, root, toggle } = setup();
    toggle.click();
    fixture.detectChanges();
    root.querySelector<HTMLInputElement>('#modo-dark')!.click();
    root.querySelector<HTMLInputElement>('#destaque-teal')!.click();
    fixture.detectChanges();
    expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
    expect(document.documentElement.getAttribute('data-mb-accent')).toBe('teal');
    expect(root.querySelector('[aria-live="polite"]')!.textContent).toContain('Cor de destaque: Verde-azulado');
  });

  it('Esc fecha o painel e devolve o foco ao botão', () => {
    const { fixture, root, toggle } = setup();
    toggle.click();
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(root.querySelector('#painel-aparencia')).toBeNull();
    expect(document.activeElement).toBe(toggle);
  });
});
