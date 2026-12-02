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
  @Input()
  rating: number = 0;

  starWidth = 0;

  ngOnChanges(): void {
    this.starWidth = this.rating * 74 / 5;
  }
}
