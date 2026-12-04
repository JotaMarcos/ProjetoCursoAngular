import {
  Component,
  Input,
  OnChanges,
  ChangeDetectionStrategy
} from '@angular/core';

@Component({
  selector: 'app-star',
  templateUrl: './star.component.html',
  styleUrls: ['./star.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})

export class StarComponent implements OnChanges {
  /** null: curso sem avaliação (importado do YouTube); mostra o texto em vez de estrelas vazias. */
  @Input()
  rating: number | null = 0;

  starWidth = 0;

  ngOnChanges(): void {
    this.starWidth = (this.rating ?? 0) * 74 / 5;
  }
}
