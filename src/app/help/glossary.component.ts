import { ChangeDetectionStrategy, Component } from '@angular/core';

import { glossary, GlossarySection } from './glossary';

/** Ajuda para quem tem pouca familiaridade com tecnologia: termos do site e da programação. */
@Component({
  templateUrl: './glossary.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class GlossaryComponent {
  readonly sections: GlossarySection[] = glossary();
  filter = '';

  /** Busca sem acento e sem diferenciar maiúsculas, no termo e na explicação. */
  visible(section: GlossarySection): GlossarySection['terms'] {
    const normalize = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    const query = normalize(this.filter.trim());
    return query ? section.terms.filter(item => normalize(`${item.term} ${item.meaning}`).includes(query)) : section.terms;
  }

  get total(): number {
    return this.sections.reduce((sum, section) => sum + this.visible(section).length, 0);
  }
}
