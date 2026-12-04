import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { glossary } from './glossary';
import { GlossaryComponent } from './glossary.component';
import { HelpModule } from './help.module';

describe('GlossaryComponent', () => {
  const render = () => {
    TestBed.configureTestingModule({ imports: [HelpModule], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(GlossaryComponent);
    fixture.detectChanges();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  };

  it('duas seções com títulos h2 e um h3 por termo, todos com exemplo', () => {
    const { root } = render();
    expect(Array.from(root.querySelectorAll('h2')).map(item => item.textContent!.trim())).toEqual(['Usando o site', 'Tecnologia em palavras simples']);
    const total = glossary().reduce((sum, section) => sum + section.terms.length, 0);
    expect(root.querySelectorAll('h3')).toHaveLength(total);
    expect(root.querySelector('[role="status"]')!.textContent).toContain(`${total} palavras encontradas.`);
    expect(glossary().every(section => section.terms.every(item => item.meaning && item.example))).toBe(true);
  });

  it('busca sem acento nem maiúsculas, no termo e na explicação', async () => {
    const { fixture, root } = render();
    fixture.componentInstance.filter = 'MATRICULA';
    fixture.detectChanges();
    expect(Array.from(root.querySelectorAll('h3')).map(item => item.textContent!.trim())).toEqual(['Matrícula']);
    fixture.componentInstance.filter = 'embaralhar';
    fixture.detectChanges();
    expect(root.querySelector('h3')!.textContent).toContain('Criptografia');
  });

  it('sem resultado: aviso e atalho para ver todas', () => {
    const { fixture, root } = render();
    fixture.componentInstance.filter = 'xyzw';
    fixture.detectChanges();
    expect(root.textContent).toContain('Nenhuma palavra com "xyzw"');
    root.querySelector<HTMLButtonElement>('.btn-link')!.click();
    fixture.detectChanges();
    expect(root.querySelectorAll('h3').length).toBeGreaterThan(10);
  });

  it('termos do site levam à página em que aparecem', () => {
    const { fixture, root } = render();
    fixture.componentInstance.filter = 'progresso';
    fixture.detectChanges();
    const link = root.querySelector<HTMLAnchorElement>('article a')!;
    expect(link.textContent!.trim()).toBe('Ver no site: Meus cursos');
    expect(link.getAttribute('href')).toBe('/my-courses');
  });

  it('ids únicos (âncoras e aria-labelledby)', () => {
    const ids = glossary().flatMap(section => [section.id, ...section.terms.map(item => item.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});